// Additional community workflows share the application's authenticated tenant and audit trail.
type Row = Record<string, any>;
const kinds = ['availability', 'preferences', 'feedback', 'run_items', 'groups', 'group_members', 'prayers', 'registrations'] as const;
export async function experienceApi(ctx: any): Promise<Response | null> {
    const {path, request, body, p, all, one, stmt, db, fail, json, ownRow, readAccess, scope, manages, audit} = ctx;
    if (path[0] !== 'experience') return null;
    const at = new Date().toISOString(), kind = path[1], id = path[2];
    const pastoral = ['Administrador', 'Pastor'].includes(p.role);
    const rows = (k: string) => all(`SELECT * FROM experience_${k} WHERE church_id=? AND deleted_at IS NULL`, p.church_id);
    const get = async (k: string, value: string) => {
        const row = await one(`SELECT * FROM experience_${k} WHERE id=? AND church_id=? AND deleted_at IS NULL`, value, p.church_id);
        if (!row) fail('Registro não encontrado.', 404);
        return row;
    };
    const canGroup = (r: Row) => pastoral || (manages(p) && r.ministry_id === p.ministry_id);
    const canReadGroup = async (r: Row) => pastoral || !r.ministry_id || r.ministry_id === p.ministry_id || !!await one('SELECT id FROM ministry_members WHERE church_id=? AND member_id=? AND ministry_id=? AND deleted_at IS NULL', p.church_id, p.member_id || '', r.ministry_id);
    const allowedSchedule = async (value: string) => { const s = await ownRow(p, 'schedules', value); await readAccess(p, 'schedules', s); if (p.role === 'Integrante' && s.status === 'Rascunho') fail('Escala ainda não publicada.', 403); return s; };
    if (request.method === 'GET' && kind === 'overview') {
        const result: Row = {};
        const groups = await rows('groups');
        result.groups = [];
        const memberships = await rows('group_members');
        for (const g of groups) if (await canReadGroup(g)) {
            const joined = memberships.some((r: Row) => r.group_id === g.id && r.member_id === p.member_id && r.status === 'Participante');
            result.groups.push({...g, location: canGroup(g) || joined ? g.location : '', participants: memberships.filter((r: Row) => r.group_id === g.id && r.status === 'Participante').length});
        }
        result.group_members = memberships.filter((r: Row) => r.member_id === p.member_id || groups.some((g: Row) => g.id === r.group_id && canGroup(g)));
        result.prayers = (await rows('prayers')).filter((r: Row) => pastoral || r.author_id === p.id || r.visibility === 'Compartilhado');
        result.availability = (await rows('availability')).filter((r: Row) => r.member_id === p.member_id);
        result.preferences = (await rows('preferences')).filter((r: Row) => r.member_id === p.member_id);
        result.registrations = [];
        for (const r of await rows('registrations')) {
            const e = await ownRow(p, 'events', r.event_id);
            if (r.member_id === p.member_id || (manages(p) && (pastoral || e.ministry_id === p.ministry_id))) result.registrations.push(r);
        }
        result.feedback = []; result.run_items = [];
        for (const k of ['feedback','run_items']) for (const r of await rows(k)) {
            const s = await ownRow(p, 'schedules', r.schedule_id);
            try { await allowedSchedule(s.id); if (k === 'run_items' || r.member_id === p.member_id || (manages(p) && (pastoral || s.ministry_id === p.ministry_id))) result[k].push(r); } catch (e: any) { if (e.status !== 403) throw e; }
        }
        return json(result);
    }
    if (request.method === 'GET' && kind === 'candidates' && id) {
        const s = await allowedSchedule(id); scope(p, s.ministry_id);
        const members = await all("SELECT m.id,m.name FROM members m JOIN ministry_members mm ON mm.member_id=m.id AND mm.church_id=m.church_id WHERE m.church_id=? AND mm.ministry_id=? AND m.status='Ativo' AND m.deleted_at IS NULL AND mm.deleted_at IS NULL GROUP BY m.id", p.church_id, s.ministry_id);
        const start = Date.parse(s.start_at), end = s.end_at ? Date.parse(s.end_at) : start + 7200000;
        const assignments = await all("SELECT a.member_id,s.id,s.start_at,s.end_at FROM schedule_assignments a JOIN schedules s ON s.id=a.schedule_id AND s.church_id=a.church_id WHERE a.church_id=? AND a.deleted_at IS NULL AND s.deleted_at IS NULL AND s.status!='Concluída' AND a.status!='Não poderá comparecer'", p.church_id);
        const windows = await rows('availability'), preferences = await rows('preferences');
        return json({candidates: members.map((m: Row) => {
            const overlaps = (r: Row) => Date.parse(r.start_at) < end && (r.end_at ? Date.parse(r.end_at) : Date.parse(r.start_at)+7200000) > start;
            const assigned = assignments.some((a: Row) => a.member_id === m.id && a.id === id);
            const conflict = assignments.some((a: Row) => a.member_id === m.id && a.id !== id && overlaps(a));
            const blocked = windows.some((w: Row) => w.member_id === m.id && w.kind === 'Indisponível' && overlaps(w));
            const available = windows.some((w: Row) => w.member_id === m.id && w.kind === 'Disponível' && Date.parse(w.start_at) <= start && Date.parse(w.end_at) >= end);
            const load = assignments.filter((a: Row) => a.member_id === m.id && a.start_at.slice(0,7) === s.start_at.slice(0,7)).length;
            const limit = preferences.find((r: Row) => r.member_id === m.id)?.max_month || 4;
            return {...m, assigned, conflict, blocked, available, load, limit, score: (assigned||conflict||blocked ? -1000 : 0)+(available?100:0)-load};
        }).sort((a: Row,b: Row) => b.score-a.score || a.name.localeCompare(b.name))});
    }
    if (!kinds.includes(kind)) fail('Recurso não encontrado.', 404);
    if (!['POST','PATCH','DELETE'].includes(request.method)) fail('Método não permitido.', 405);
    if ((request.method !== 'POST' && !id) || path.length > 3) fail('Caminho inválido.');
    const old = id ? await get(kind, id) : null;
    const r: Row = {...old};
    const text = (key: string, required = false, max = 3000) => {
        const value = body[key] ?? old?.[key] ?? '';
        if (typeof value !== 'string' || value.length > max || (required && !value.trim())) fail('Preencha corretamente: '+key);
        r[key] = value.trim();
    };
    const choice = (key: string, options: string[], fallback: string) => { text(key); r[key] ||= fallback; if (!options.includes(r[key])) fail('Opção inválida: '+key); };
    const self = () => { if (!p.member_id) fail('Peça ao administrador para vincular seu usuário a um integrante.', 403); r.member_id = old?.member_id || p.member_id; if (r.member_id !== p.member_id) fail('Acesso restrito ao próprio integrante.', 403); };
    const when = (key: string) => { text(key, true); if (!Number.isFinite(Date.parse(r[key])) || !r[key].includes('T')) fail('Informe uma data e horário válidos.'); r[key] = new Date(r[key]).toISOString(); };
    if (kind === 'availability') { self(); choice('kind',['Disponível','Indisponível'],'Indisponível'); when('start_at'); when('end_at'); if (r.end_at <= r.start_at) fail('O término deve ser posterior ao início.'); }
    if (kind === 'preferences') { self(); const n = Number(body.max_month ?? old?.max_month); if (!Number.isInteger(n) || n < 1 || n > 31) fail('Escolha entre 1 e 31 participações por mês.'); r.max_month=n; }
    if (['feedback','run_items'].includes(kind)) {
        text('schedule_id',true); if(old && r.schedule_id!==old.schedule_id) fail('A escala não pode ser alterada.'); const s = await allowedSchedule(r.schedule_id);
        if (kind === 'feedback') { self(); if (!await one('SELECT id FROM schedule_assignments WHERE church_id=? AND schedule_id=? AND member_id=? AND deleted_at IS NULL', p.church_id,s.id,p.member_id)) fail('O feedback é reservado à equipe escalada.',403); const n=Number(body.rating ?? old?.rating); if(!Number.isInteger(n)||n<1||n>5)fail('A avaliação deve ser entre 1 e 5.');r.rating=n;text('message',true); }
        else { scope(p,s.ministry_id); text('title',true,150);text('notes'); for(const key of ['sort_order','duration']){const n=Number(body[key]??old?.[key]??1);if(!Number.isInteger(n)||n<1||n>1440)fail('Informe uma ordem e duração válidas.');r[key]=n;} }
    }
    if (kind === 'groups') {
        text('ministry_id'); if(r.ministry_id) await ownRow(p,'ministries',r.ministry_id); scope(p,r.ministry_id); if(old)scope(p,old.ministry_id);
        text('name',true,150);choice('type',['Célula','Pequeno grupo','Discipulado','Equipe'],'Célula');text('description');text('meeting',true,200);text('location',false,200);
    }
    if (kind === 'group_members') {
        text('group_id',true);if(old&&r.group_id!==old.group_id)fail('O grupo não pode ser alterado.');const g=await get('groups',r.group_id);if(!await canReadGroup(g))fail('Acesso restrito.',403);
        if(old&&canGroup(g)){r.member_id=old.member_id;choice('status',['Solicitado','Participante','Inativo'],'Solicitado');}
        else {self();r.status=request.method==='DELETE'?'Inativo':'Solicitado';}
    }
    if (kind === 'prayers') {
        r.author_id=old?.author_id||p.id;
        if(old&&old.author_id!==p.id){if(!pastoral)fail('Acesso pastoral restrito.',403);r.title=old.title;r.content=old.content;r.visibility=old.visibility;}
        else {text('title',true,150);text('content',true);choice('visibility',['Privado','Compartilhado'],'Privado');}
        choice('status',['Recebido','Em acompanhamento','Concluído'],'Recebido');
    }
    if (kind === 'registrations') {
        self();text('event_id',true);if(old&&old.event_id!==r.event_id)fail('O evento não pode ser alterado.');const event=await ownRow(p,'events',r.event_id);
        if(event.ministry_id)await readAccess(p,'events',event);if(new Date(event.end_at||event.start_at).getTime()<Date.now()&&request.method==='POST')fail('Este evento já aconteceu.');choice('status',['Confirmada','Cancelada'],'Confirmada');
    }
    const allowed: Record<string,string[]> = {availability:['member_id','kind','start_at','end_at'],preferences:['member_id','max_month'],feedback:['schedule_id','member_id','rating','message'],run_items:['schedule_id','title','duration','sort_order','notes'],groups:['ministry_id','name','type','description','meeting','location'],group_members:['group_id','member_id','status'],prayers:['author_id','title','content','visibility','status'],registrations:['event_id','member_id','status']};
    const values = Object.fromEntries(allowed[kind].map(k=>[k,k==='ministry_id'?(r[k]||null):(r[k]??'')]));
    const rid=id||crypto.randomUUID();let operation;
    if(request.method==='DELETE')operation=stmt(`UPDATE experience_${kind} SET deleted_at=?,updated_at=? WHERE id=? AND church_id=?`,at,at,rid,p.church_id);
    else if(old)operation=stmt(`UPDATE experience_${kind} SET ${Object.keys(values).map(k=>k+'=?').join(',')},updated_at=? WHERE id=? AND church_id=?`,...Object.values(values),at,rid,p.church_id);
    else {const record={id:rid,church_id:p.church_id,...values,created_at:at,updated_at:at};operation=stmt(`INSERT INTO experience_${kind} (${Object.keys(record).join(',')}) VALUES (${Object.keys(record).map(()=>'?').join(',')})`,...Object.values(record));}
    // Prayer/feedback bodies do not enter the administrative audit feed.
    await db().batch([operation,audit(p,request.method,'experience_'+kind,rid,{status:r.status||'Atualizado'})]);
    return json({ok:true,id:rid});
}
