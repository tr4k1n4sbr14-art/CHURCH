import {ensureWeeklyWorship} from '../../weekly-worship';
import {churchCommunityApi} from '../../church-community-api';
import {memberMinistryEditOps} from '../../member-ministry-edit';
import {scheduleTeamPlan} from '../../schedule-team-save';
import {pushApi,pushCron,drainPush} from '../../push-api';
import {whatsappWebhook,whatsappSettingsApi} from '../../whatsapp-webhook';
import {productApi} from '../../product-api';
import {administrativeReminders} from '../../admin-reminders';
import {ensureAdminDemo} from '../../admin-demo';
import {adminApi} from '../../admin-api';
import {adminPermissionKeys} from '../../admin-model';
import {ensureFaithDemo} from '../../faith-demo';
import {faithApi} from '../../faith-api';
import {memberBoot} from '../../member-boot';
import {ensureExperienceDemo} from '../../experience-demo';
import {experienceApi} from '../../experience-api';
import { env, waitUntil } from 'cloudflare:workers';
import {dataProtection} from '../../data-protection';
import {passwordHash,verifyPassword} from '../../auth-security';
import {registerMember,activateOwner,activationAvailable,allowedOrigin,demoEnabled,trustedGateway,clientAddress} from '../../official-access';
import {DEMO_CHURCH,DEMO_EMAIL,DEMO_HASH,ensureDemo} from '../../demo';
import { specialFields, specialRequired, specialRefs, specialKind, validLink } from '../../specialized-config';
export const dynamic = 'force-dynamic';
type Row = Record<string, any>;
const now = () => new Date().toISOString(), uuid = () => crypto.randomUUID();
let protectionConfig:string|undefined,protectionInstance:ReturnType<typeof dataProtection>|undefined;
const protection = () => {if(!protectionInstance||protectionConfig!==env.DATA_ENCRYPTION_KEYS){protectionConfig=env.DATA_ENCRYPTION_KEYS;protectionInstance=dataProtection(protectionConfig);}return protectionInstance;};
const protectedDb = () => protection().database(env.DB!);
const db = () => protectedDb() as unknown as D1Database;
const bucket = () => protection().bucket(env.BUCKET);
async function all(sql: string, ...args: any[]): Promise<Row[]> { return (await db().prepare(sql).bind(...args).all()).results as Row[]; }
async function one(sql: string, ...args: any[]) { return (await all(sql, ...args))[0]; }
const stmt = (sql: string, ...args: any[]) => db().prepare(sql).bind(...args);
function fail(message: string, status = 400): never { throw Object.assign(new Error(message), { status }); }
const json = (data: any, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' } });
const safe = (p: Row) => Object.fromEntries(Object.entries(p).filter(([k]) => k !== 'password_hash'));
async function hash(v: string) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))), b => b.toString(16).padStart(2, '0')).join(''); }
const password = (v:string) => passwordHash(v,env.AUTH_PEPPER);
function passwordCheck(v: any) {
    if (typeof v !== 'string' || v.length < 12 || v.length > 128)
        fail('A senha deve ter entre 12 e 128 caracteres.');
}
const SESSION_DAYS=30, SESSION_ABSOLUTE_DAYS=90;
const sessionCookies=new WeakMap<Request,string>();
const sessionCookie=(token:string,request:Request,seconds:number)=>`church_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${seconds}${new URL(request.url).protocol==='https:'?'; Secure':''}`;
async function session(p: Row, request: Request) { const token = uuid() + uuid(); await stmt('INSERT INTO sessions (id,church_id,profile_id,expires_at,created_at) VALUES (?,?,?,?,?)', await hash(token), p.church_id, p.id, new Date(Date.now() + SESSION_DAYS*86400000).toISOString(), now()).run(); const res = json({ user: safe(p) }); res.headers.set('Set-Cookie', sessionCookie(token,request,SESSION_DAYS*86400)); return res; }
async function throttle(key:string,limit:number){
 const id=await hash('security:'+key),at=Date.now();
 await stmt('INSERT INTO auth_attempts (id,attempts,until) VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET attempts=CASE WHEN until<? THEN 1 ELSE attempts+1 END,until=CASE WHEN until<? THEN ? ELSE until END',id,at+900000,at,at,at+900000).run();
 const record=await one('SELECT attempts FROM auth_attempts WHERE id=?',id);if(record.attempts>limit)fail('Muitas tentativas. Aguarde 15 minutos.',429);return id;
}
async function requestBody(request:Request,limit:number){
 const reader=request.body?.getReader();if(!reader)return '';
 const chunks:Uint8Array[]=[];let length=0;try{while(true){const chunk=await reader.read();if(chunk.done)break;length+=chunk.value.byteLength;if(length>limit){await reader.cancel();fail('Formulário muito grande.',413);}chunks.push(chunk.value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return new TextDecoder().decode(bytes);
}
async function auth(request: Request) {
    const token = request.headers.get('cookie')?.match(/(?:^|;\s*)church_session=([^;]+)/)?.[1];
    if (!token)
        fail('Entre para continuar.', 401);
    const p = await one('SELECT p.*,s.expires_at AS session_expires,s.created_at AS session_created FROM sessions s JOIN profiles p ON p.id=s.profile_id AND p.church_id=s.church_id WHERE s.id=? AND s.expires_at>? AND p.status=? AND p.deleted_at IS NULL', await hash(token), now(), 'Ativo');
    if (!p)
        fail('Sua sessão expirou. Entre novamente.', 401);
    const absolute=Date.parse(p.session_created)+SESSION_ABSOLUTE_DAYS*86400000;
    if(absolute<=Date.now())fail('Sua sessão expirou. Entre novamente.',401);
    if(Date.parse(p.session_expires)-Date.now()<7*86400000){
        const expires=Math.min(Date.now()+SESSION_DAYS*86400000,absolute);
        const result=await stmt('UPDATE sessions SET expires_at=? WHERE id=? AND expires_at>?',new Date(expires).toISOString(),await hash(token),now()).run();
        if(!result.meta.changes)fail('Sua sessão foi encerrada.',401);
        sessionCookies.set(request,sessionCookie(token,request,Math.floor((expires-Date.now())/1000)));
    }
    delete p.session_expires;delete p.session_created;
    p.permissions = JSON.parse(p.permissions || '{}');
    p.demo=p.church_id===DEMO_CHURCH;
    return p;
}
function globalRead(p: Row) { return ['Administrador', 'Pastor'].includes(p.role); }
function manages(p: Row) { return globalRead(p) || p.role === 'Líder' || (p.role === 'Vice-líder' && p.permissions.manage); }
function scope(p: Row, m: any) {
    if (globalRead(p))
        return;
    if (!manages(p) || !m || m !== p.ministry_id)
        fail('Você não tem permissão para alterar este ministério.', 403);
}
const fields: Record<string, string[]> = {
    ministries: ['name', 'description', 'status'], members: ['name', 'email', 'phone', 'photo', 'birth_date', 'joined_at', 'status', 'notes', 'birthday_visible'], profiles: ['name', 'email', 'role', 'member_id', 'ministry_id', 'permissions', 'status'], ministry_roles: ['ministry_id', 'name'], ministry_members: ['ministry_id', 'member_id', 'role_id', 'position'], events: ['ministry_id', 'title', 'type', 'start_at', 'end_at', 'location', 'description'], schedules: ['ministry_id', 'event_id', 'title', 'start_at', 'end_at', 'location', 'description', 'responsible_id', 'status'], schedule_assignments: ['schedule_id', 'member_id', 'role_id', 'status'], attendance: ['schedule_id', 'member_id', 'status'], absence_requests: ['schedule_id', 'member_id', 'reason', 'status'], announcements: ['ministry_id', 'title', 'content', 'priority'], meetings: ['ministry_id', 'title', 'start_at', 'location', 'agenda'], meeting_attendees: ['meeting_id', 'member_id'], meeting_minutes: ['meeting_id', 'decisions', 'responsible_id', 'deadline'], children_classes: ['ministry_id', 'name', 'responsible_id', 'age_range'], children_enrollments: ['class_id', 'name', 'birth_date', 'guardian_id', 'notes'], ministry_resources: ['ministry_id', 'title', 'type', 'content']
};
const required: Record<string, string[]> = { ministries: ['name'], members: ['name'], profiles: ['name', 'email', 'role'], ministry_roles: ['ministry_id', 'name'], ministry_members: ['ministry_id', 'member_id'], events: ['title', 'start_at'], schedules: ['ministry_id', 'title', 'start_at'], schedule_assignments: ['schedule_id', 'member_id'], attendance: ['schedule_id', 'member_id', 'status'], absence_requests: ['schedule_id', 'member_id'], announcements: ['title', 'content'], meetings: ['ministry_id', 'title', 'start_at'], meeting_attendees: ['meeting_id', 'member_id'], meeting_minutes: ['meeting_id', 'decisions'], children_classes: ['ministry_id', 'name'], children_enrollments: ['class_id', 'name', 'guardian_id'], ministry_resources: ['ministry_id', 'title', 'type'] };
const enums: Record<string, Record<string, string[]>> = { members: { status: ['Ativo', 'Inativo', 'Afastado'] }, profiles: { role: ['Administrador', 'Pastor', 'Líder', 'Vice-líder', 'Integrante', 'Membro'], status: ['Ativo', 'Inativo'] }, ministries: { status: ['Ativo', 'Inativo'] }, ministry_members: { position: ['Integrante', 'Líder', 'Vice-líder'] }, events: { type: ['Culto', 'Ensaio', 'Evento', 'Apresentação', 'Reunião', 'Atividade especial'] }, schedules: { status: ['Rascunho', 'Publicada', 'Concluída'] }, schedule_assignments: { status: ['Aguardando confirmação', 'Confirmado', 'Não poderá comparecer', 'Ausente', 'Presente'] }, attendance: { status: ['Presente', 'Ausente', 'Ausência justificada'] }, absence_requests: { status: ['Pendente', 'Aprovada', 'Recusada'] }, announcements: { priority: ['Normal', 'Importante', 'Urgente'] }, ministry_resources: { type: ['Repertório', 'Coreografia', 'Figurino', 'Setor', 'Atividade', 'Outro'] } };
Object.assign(fields, specialFields);
Object.assign(required, specialRequired);
fields.ministries.push('mission', 'objectives', 'responsibilities');
fields.schedules.push('arrival_at');
fields.meetings.push('community_visible');
fields.meeting_minutes.push('community_visible');
Object.assign(enums, { library_materials: { status: ['Rascunho', 'Publicado'] }, operational_checklists: { phase: ['Preparação', 'Operação', 'Encerramento'] }, children_class_team: { position: ['Professor', 'Auxiliar'] } });
function audit(p: Row, action: string, entity: string, id: string, changes: any) { return stmt('INSERT INTO audit_logs (id,church_id,actor_id,action,entity,entity_id,changes,created_at) VALUES (?,?,?,?,?,?,?,?)', uuid(), p.church_id, p.id, action, entity, id, JSON.stringify(changes), now()); }
async function ownRow(p: Row, t: string, id: string) {
    const r = await one(`SELECT * FROM ${t} WHERE id=? AND church_id=? AND deleted_at IS NULL`, id, p.church_id);
    if (!r)
        fail('Registro não encontrado.', 404);
    return r;
}
async function ministryOf(p: Row, t: string, r: Row) {
    if (t === 'ministries')
        return r.id;
    if (r.ministry_id)
        return r.ministry_id;
    if (r.schedule_id)
        return (await ownRow(p, 'schedules', r.schedule_id)).ministry_id;
    if (r.meeting_id)
        return (await ownRow(p, 'meetings', r.meeting_id)).ministry_id;
    if (r.class_id)
        return (await ownRow(p, 'children_classes', r.class_id)).ministry_id;
    if (r.enrollment_id) {
        const e = await ownRow(p, 'children_enrollments', r.enrollment_id);
        return (await ownRow(p, 'children_classes', e.class_id)).ministry_id;
    }
    return null;
}
async function memberIn(p: Row, member: string, m: string) {
    if (!await one('SELECT id FROM ministry_members WHERE church_id=? AND member_id=? AND ministry_id=? AND deleted_at IS NULL', p.church_id, member, m))
        fail('O integrante deve estar vinculado a este ministério.');
}
function canChildren(p: Row) { return globalRead(p) || (manages(p) && p.permissions.children === true); }
async function accessible(p: Row, t: string, r: Row, write = false) {
    if (['profiles', 'ministries'].includes(t)) {
        if (!globalRead(p))
            fail('Acesso exclusivo do administrador.', 403);
        return;
    }
    if (t.startsWith('children_') && !canChildren(p))
        fail('Acesso restrito aos dados infantis.', 403);
    if (t === 'members') {
        if (!manages(p))
            fail('Acesso restrito.', 403);
        if (!globalRead(p) && !await one('SELECT id FROM ministry_members WHERE church_id=? AND member_id=? AND ministry_id=? AND deleted_at IS NULL', p.church_id, r.id, p.ministry_id))
            fail('Este integrante pertence a outro ministério.', 403);
        return;
    }
    const m = await ministryOf(p, t, r);
    scope(p, m);
}
async function notify(p: Row, title: string, content: string, filter: string, args: any[], target: Row = {}) { const targets = await all('SELECT id FROM profiles WHERE church_id=? AND deleted_at IS NULL AND status=? AND (' + filter + ') AND (role!=? OR ?=1)', p.church_id, 'Ativo', ...args, 'Membro', (filter==='1=1'||target.includeMembers===true)?1:0); return targets.map(t => stmt('INSERT INTO notifications (id,church_id,profile_id,title,content,created_at,updated_at,schedule_id,event_id,important) VALUES (?,?,?,?,?,?,?,?,?,?)', uuid(), p.church_id, t.id, title, content, now(), now(),target.schedule_id||null,target.event_id||null,target.important?1:0)); }
async function readAccess(p: Row, t: string, r: Row) { if(t==='events'&&!r.ministry_id)return; if(p.role==='Membro'){if(t==='events'&&!r.ministry_id)return;fail('Seu acesso é à comunidade da igreja.',403);} if (t.startsWith('children_') && !canChildren(p))
    fail('Acesso infantil restrito.', 403); const m = await ministryOf(p, t, r); if (!globalRead(p)) {
    const allowed = p.role === 'Integrante' ? !!await one('SELECT id FROM ministry_members WHERE church_id=? AND member_id=? AND ministry_id=? AND deleted_at IS NULL', p.church_id, p.member_id || '', m) : p.ministry_id === m;
    if (!allowed)
        fail('Acesso restrito ao ministério.', 403);
} if (r.schedule_id) {
    const s = await ownRow(p, 'schedules', r.schedule_id);
    if (p.role === 'Integrante' && s.status === 'Rascunho')
        fail('Escala ainda não publicada.', 403);
} if (t === 'library_materials' && !manages(p) && r.status !== 'Publicado')
    fail('Material ainda não publicado.', 403); }
async function boot(p: Row, reminders:Promise<void>) {
    const [church]=await Promise.all([
        one('SELECT * FROM churches WHERE id=?',p.church_id),
        ensureWeeklyWorship(p.church_id,{one,all,stmt,db}),
    ]);
    if(p.role==='Membro'){await reminders;return memberBoot(p,fields,all,church);}
    const store=protectedDb();
    const tables=Object.keys(fields).filter(t=>!['profiles','ministry_members','members'].includes(t)&&!(t.startsWith('children_')&&!canChildren(p))&&!(p.role==='Integrante'&&['meeting_minutes','meetings','meeting_attendees','ministry_resources'].includes(t)));
    const membersQuery=p.role==='Integrante'
        ? store.prepare('SELECT * FROM members WHERE church_id=? AND deleted_at IS NULL AND id=?').bind(p.church_id,p.member_id||'')
        : store.prepare('SELECT * FROM members WHERE church_id=? AND deleted_at IS NULL').bind(p.church_id);
    const [memberships,members,profiles,...rowsByTable]:Row[][]=await store.readBatch([
        store.prepare('SELECT * FROM ministry_members WHERE church_id=? AND deleted_at IS NULL').bind(p.church_id),
        membersQuery,
        store.prepare('SELECT id,church_id,member_id,ministry_id,name,email,role,permissions,status,created_at,updated_at FROM profiles WHERE church_id=? AND deleted_at IS NULL AND ?=1').bind(p.church_id,globalRead(p)?1:0),
        ...tables.map(t=>store.prepare(`SELECT * FROM ${t} WHERE church_id=? AND deleted_at IS NULL`).bind(p.church_id)),
    ]);
    const mine = memberships.filter(r => r.member_id === p.member_id).map(r => r.ministry_id);
    const allowed = globalRead(p) ? null : p.role === 'Integrante' ? mine : [p.ministry_id].filter(Boolean);
    const inScope = (m: any) => allowed === null || allowed.includes(m);
    const data: Row = { user: safe(p), church };
    const prefetched:Record<string,Row[]>=Object.fromEntries(tables.map((t,i)=>[t,rowsByTable[i]]));
    const schedulesById=new Map(prefetched.schedules.map(row=>[row.id,row]));
    const classesById=new Map((prefetched.children_classes||[]).map(row=>[row.id,row]));
    const enrollmentsById=new Map((prefetched.children_enrollments||[]).map(row=>[row.id,row]));
    const scopedMembers=new Set(memberships.filter(row=>inScope(row.ministry_id)).map(row=>row.member_id));
    const visibleSchedules=new Set<string>();
    const bootMinistry=(r:Row):any=>r.ministry_id||(r.schedule_id?schedulesById.get(r.schedule_id)?.ministry_id:r.class_id?classesById.get(r.class_id)?.ministry_id:r.enrollment_id?bootMinistry(enrollmentsById.get(r.enrollment_id)||{}):null);
    for (const t of Object.keys(fields)) {
        if (t === 'profiles') {
            data[t] = profiles;
            continue;
        }
        if (t === 'ministry_members') {
            data[t] = memberships.filter(r => inScope(r.ministry_id));
            continue;
        }
        if (t === 'members') {
            if (p.role === 'Integrante') {
                data[t] = p.member_id ? members : [];
                data[t].forEach((r: Row) => delete r.notes);
            }
            else {
                data[t] = members.filter(r => allowed === null || scopedMembers.has(r.id));
                if (p.role !== 'Administrador')
                    data[t].forEach((r: Row) => delete r.notes);
            }
            continue;
        }
        if (t.startsWith('children_') && !canChildren(p)) {
            data[t] = [];
            continue;
        }
        if (['meeting_minutes', 'meetings', 'meeting_attendees', 'ministry_resources'].includes(t) && p.role === 'Integrante') {
            data[t] = [];
            continue;
        }
        let rows = prefetched[t] || [];
        if (specialFields[t]) {
            const scoped = [];
            for (const r of rows) {
                let m;
                try {
                    m = bootMinistry(r);
                }
                catch {
                    continue;
                }
                if (!inScope(m))
                    continue;
                if (r.schedule_id && !visibleSchedules.has(r.schedule_id))
                    continue;
                if (t === 'library_materials' && !manages(p) && r.status !== 'Publicado')
                    continue;
                scoped.push(r);
            }
            data[t] = scoped;
            continue;
        }
        if (t === 'ministries')
            rows = rows.filter(r => inScope(r.id));
        else if (['schedules', 'events', 'announcements', 'ministry_roles', 'meetings', 'children_classes', 'ministry_resources'].includes(t))
            rows = rows.filter(r => inScope(r.ministry_id) || (!r.ministry_id && ['events', 'announcements'].includes(t)));
        else if (['schedule_assignments', 'attendance', 'absence_requests'].includes(t))
            rows = rows.filter(r => visibleSchedules.has(r.schedule_id) && (p.role !== 'Integrante' || r.member_id === p.member_id));
        else if (['meeting_attendees', 'meeting_minutes'].includes(t))
            rows = rows.filter(r => data.meetings?.some((m: Row) => m.id === r.meeting_id));
        else if (t === 'children_enrollments')
            rows = rows.filter(r => data.children_classes?.some((m: Row) => m.id === r.class_id));
        if (t === 'schedules' && p.role === 'Integrante')
            rows = rows.filter(r => r.status !== 'Rascunho');
        if(t==='schedules')for(const row of rows)visibleSchedules.add(row.id);
        data[t] = rows;
    }
    // Team labels exclude contacts, birthdays and private member records.
    const [teamPeople,birthdays,summary,auditLogs]=await Promise.all([
        p.role === 'Integrante' && allowed?.length ? all('SELECT DISTINCT m.id,m.name FROM members m JOIN ministry_members mm ON mm.member_id=m.id AND mm.church_id=m.church_id WHERE m.church_id=? AND m.deleted_at IS NULL AND mm.deleted_at IS NULL AND mm.ministry_id IN (' + allowed.map(() => '?').join(',') + ')', p.church_id, ...allowed) : [],
        church.birthday_privacy ? all('SELECT id,name,photo,substr(birth_date,6) AS birthday FROM members WHERE church_id=? AND birthday_visible=1 AND status=? AND deleted_at IS NULL' + (allowed === null ? '' : ' AND id IN (SELECT member_id FROM ministry_members WHERE church_id=? AND deleted_at IS NULL AND ministry_id IN (' + (allowed.length ? allowed.map(() => '?').join(',') : 'NULL') + '))'), p.church_id, 'Ativo', ...(allowed === null ? [] : [p.church_id, ...allowed])) : [],
        all("SELECT schedule_id,COUNT(*) AS total,SUM(CASE WHEN status IN ('Confirmado','Presente') THEN 1 ELSE 0 END) AS confirmed,SUM(CASE WHEN status='Aguardando confirmação' THEN 1 ELSE 0 END) AS pending,SUM(CASE WHEN status='Não poderá comparecer' THEN 1 ELSE 0 END) AS unavailable FROM schedule_assignments WHERE church_id=? AND deleted_at IS NULL GROUP BY schedule_id", p.church_id),
        globalRead(p) ? all('SELECT a.*, p.name AS actor_name FROM audit_logs a LEFT JOIN profiles p ON p.id=a.actor_id WHERE a.church_id=? ORDER BY a.created_at DESC LIMIT 150', p.church_id) : [],
    ]);
    await reminders;
    const notifications=await all('SELECT * FROM notifications WHERE church_id=? AND profile_id=? AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 100',p.church_id,p.id);
    Object.assign(data,{team_people:teamPeople,birthdays,schedule_summary:summary.filter(r=>visibleSchedules.has(r.schedule_id)),audit_logs:auditLogs,notifications});
    return data;
}
async function handleInner(request: Request) {
    try {
        const path = new URL(request.url).pathname.replace(/^\/api\//, '').split('/'), action = path.join('/');
        if(action==='push/dispatch')return await pushCron(request,{env,all,one,stmt,db,requestBody,defer:waitUntil});
        if(action==='whatsapp/webhook')return await whatsappWebhook(request,{env,one,stmt,db,requestBody});
        const uploadRequest = (path[0] === 'library_materials' && path[2] === 'file') || (path[0]==='administrative'&&path[1]==='documents'&&request.method==='POST');
        const bodyLimit = uploadRequest ? 12000000 : 2000000;
        if (request.method !== 'GET') {
            if (!allowedOrigin(request,env))
                fail('Origem inválida.', 403);
            if (!request.headers.get('content-type')?.includes('application/json'))
                fail('Use JSON.', 415);
            const len = Number(request.headers.get('content-length') || 0);
            if (len > bodyLimit)
                fail('Arquivo ou formulário muito grande.', 413);
        }
        let body: Row = {};
        if (!['GET', 'HEAD'].includes(request.method)) {
            const raw = await requestBody(request,bodyLimit);
            if (raw.length > bodyLimit)
                fail('Formulário muito grande.', 413);
            try {
                body = JSON.parse(raw);
                if(!body||typeof body!=='object'||Array.isArray(body))fail('Envie um objeto JSON.');
            }
            catch {
                fail('JSON inválido.');
            }
        }
        if (action === 'auth/status')
            return json({ configured: !!await one("SELECT id FROM churches WHERE id='church' LIMIT 1"),demo_available:demoEnabled(env),owner_activation_available:await activationAvailable(env,one),gateway:trustedGateway(request,env),data_protection:{enabled:protection().configured(),migration:(await one("SELECT status FROM security_tasks WHERE name='storage-encryption-v1'"))?.status||'pending'} });
        if(action==='auth/register')return await registerMember({request,body,env,one,stmt,db,password,passwordCheck,throttle,audit,fail,session});
        if(action==='auth/activate-owner')return await activateOwner({request,body,env,one,stmt,db,hash,password,passwordCheck,throttle,audit,fail,session});
        if (action === 'auth/setup' && request.method === 'POST') {
            if (await one("SELECT id FROM churches WHERE id='church' LIMIT 1"))
                fail('A igreja já foi configurada.', 409);
            const hostId = request.headers.get('oai-authenticated-user-id');
            if (!hostId)
                fail('Entre pela proteção da hospedagem antes de configurar a igreja.', 403);
            passwordCheck(body.password);
            if (!body.church_name?.trim() || !body.name?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email || ''))
                fail('Preencha igreja, nome e e-mail válido.');
            const cid = 'church', pid = uuid(), at = now();
            const p = { id: pid, church_id: cid, name: body.name.trim(), email: body.email.trim().toLowerCase(), role: 'Administrador', permissions: '{}', status: 'Ativo', password_hash: await password(body.password), created_at: at, updated_at: at };
            const batch = [stmt('INSERT INTO churches (id,name,created_at,updated_at) VALUES (?,?,?,?)', cid, 'FAMILIA IGREJA', at, at), stmt('INSERT INTO profiles (id,church_id,name,email,role,permissions,status,password_hash,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)', pid, cid, p.name, p.email, p.role, '{}', 'Ativo', p.password_hash, at, at)];
            const seed: Record<string, string[]> = { 'Louvor': ['Vocal', 'Vocal de apoio', 'Tecladista', 'Guitarrista', 'Baixista', 'Baterista', 'Violonista'], 'Mídia': ['Operador de som', 'Operador de transmissão', 'Projeção', 'Fotografia', 'Filmagem', 'Operador de câmera', 'Designer'], 'Dança': ['Dançarino', 'Coreógrafo', 'Responsável'], 'Infantil': ['Professor', 'Auxiliar', 'Responsável de turma'], 'Diaconato': ['Diácono', 'Recepção', 'Organização', 'Acolhimento', 'Apoio aos cultos', 'Responsável de setor'] };
            for (const [name, roles] of Object.entries(seed)) {
                const mid = uuid();
                batch.push(stmt('INSERT INTO ministries (id,church_id,name,status,created_at,updated_at) VALUES (?,?,?,?,?,?)', mid, cid, name, 'Ativo', at, at));
                for (const role of roles)
                    batch.push(stmt('INSERT INTO ministry_roles (id,church_id,ministry_id,name,created_at,updated_at) VALUES (?,?,?,?,?,?)', uuid(), cid, mid, role, at, at));
            }
            await db().batch(batch);
            return session(p, request);
        }
        if (action === 'auth/login' && request.method === 'POST') {
            const email = String(body.email || '').trim().toLowerCase();
            if(email===DEMO_EMAIL&&!demoEnabled(env))fail('A demonstração não está disponível nesta entrada oficial.',403);
            if(email.length>254||typeof body.password!=='string'||body.password.length>128)fail('E-mail ou senha inválidos.',401);
            const ip=clientAddress(request,env);await throttle('login-ip:'+ip,120);
            const key=await throttle('login-account:'+email,8);
            if(email===DEMO_EMAIL){if(!await verifyPassword(body.password,DEMO_HASH))fail('E-mail ou senha inválidos.',401);await ensureDemo(db());await ensureExperienceDemo(db());await ensureFaithDemo(db());await ensureAdminDemo(db());}
            const p = await one('SELECT * FROM profiles WHERE email=? AND status=? AND deleted_at IS NULL', email, 'Ativo');
            const expected = p?.password_hash || ('dummy:0');
            const valid = await verifyPassword(body.password,expected,env.AUTH_PEPPER);
            if (!p || !valid)
                fail('E-mail ou senha inválidos.', 401);
            if(p.church_id!==DEMO_CHURCH&&!p.password_hash.startsWith('v2:')){p.password_hash=await password(body.password);await stmt('UPDATE profiles SET password_hash=?,updated_at=? WHERE id=? AND password_hash=?',p.password_hash,now(),p.id,expected).run();}
            await stmt('DELETE FROM auth_attempts WHERE id=?', key).run();
            return session(p, request);
        }
        if(action==='auth/demo'&&request.method==='POST'){
            if(!demoEnabled(env))fail('A demonstração não está disponível nesta entrada oficial.',403);
            await throttle('demo-ip:'+clientAddress(request,env),30);
            await ensureDemo(db());await ensureExperienceDemo(db());await ensureFaithDemo(db());await ensureAdminDemo(db());const visitor=await one('SELECT * FROM profiles WHERE id=? AND church_id=? AND status=? AND deleted_at IS NULL','demo-visitor',DEMO_CHURCH,'Ativo');if(!visitor)fail('A demonstração está indisponível.',503);return session(visitor,request);
        }
        if (action === 'auth/reset' && request.method === 'POST') {
            await throttle('reset-ip:'+clientAddress(request,env),12);
            passwordCheck(body.password);
            const reset = await one('SELECT * FROM password_resets WHERE id=? AND used_at IS NULL AND expires_at>?', await hash(String(body.token || '')), now());
            if (!reset)
                fail('Código inválido ou expirado. Solicite outro ao administrador.');
            const result=await db().batch([stmt('UPDATE profiles SET password_hash=?,updated_at=? WHERE id=? AND EXISTS (SELECT 1 FROM password_resets WHERE id=? AND used_at IS NULL AND expires_at>?)',await password(body.password),now(),reset.profile_id,reset.id,now()),stmt('DELETE FROM sessions WHERE profile_id=? AND EXISTS (SELECT 1 FROM password_resets WHERE id=? AND used_at IS NULL)',reset.profile_id,reset.id),stmt('UPDATE password_resets SET used_at=? WHERE id=? AND used_at IS NULL',now(),reset.id)]);
            if(!result[0].meta.changes)fail('Código inválido ou expirado. Solicite outro ao administrador.');
            return json({ ok: true });
        }
        const p = await auth(request);
        if(p.demo&&!demoEnabled(env)&&action!=='auth/logout'){const response=json({error:'Entre com sua conta oficial para continuar.'},401);response.headers.set('Set-Cookie','church_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0; Secure');return response;}
        if(p.demo&&request.method!=='GET'&&!['auth/logout','notifications/read'].includes(action))fail('Este acesso de demonstração permite somente consulta. Os cadastros reais permanecem protegidos.',403);
        if(p.role==='Membro'&&request.method!=='GET'&&!['auth/logout','auth/password','notifications/read'].includes(action)&&!action.startsWith('church-community/')&&!action.startsWith('push/')&&!action.startsWith('product/')&&!action.startsWith('faith/')&&!action.startsWith('administrative/')&&!/^experience\/(prayers|registrations|group_members)(\/|$)/.test(action))fail('O perfil Membro tem acesso à comunidade, agenda e formação cristã.',403);
        const community=await churchCommunityApi({path,p,request,body,all,one,stmt,db,fail,json,audit});if(community)return community;
        const push=await pushApi({path,p,request,body,env,all,one,stmt,db,json,hash,throttle});if(push)return push;
        const whatsapp=await whatsappSettingsApi({path,request,body,p,one,all,stmt,db,json,audit,env,verifyAccount:(v:string)=>verifyPassword(v,p.password_hash,env.AUTH_PEPPER),throttle});if(whatsapp)return whatsapp;
        const product=await productApi({path,request,body,p,all,one,stmt,db,fail,json,ownRow,readAccess,scope,manages,memberIn,audit});if(product)return product;
        const administrative=await adminApi({path,request,body,p,all,one,stmt,db,fail,json,audit,ownRow,bucket:bucket(),mtls:(env as any).FISCAL_MTLS,fiscalEnv:env,verifyFiscalAccount:(v:string)=>verifyPassword(v,p.password_hash,env.AUTH_PEPPER),throttleFiscal:throttle});
        if(administrative)return administrative;
        const faith = await faithApi({path,request,body,p,all,one,stmt,db,fail,json,audit,manages});
        if(faith)return faith;
        const experience = await experienceApi({path,request,body,p,all,one,stmt,db,fail,json,ownRow,readAccess,scope,manages,audit});
        if (experience) return experience;
        if(action==='auth/session'&&request.method==='GET')return json({user:safe(p)});
        if (action === 'boot' && request.method === 'GET')return json(await boot(p,administrativeReminders(p,all,stmt,db).catch(()=>{})));
        if (action === 'auth/logout' && request.method === 'POST') {
            const token = request.headers.get('cookie')?.match(/(?:^|;\s*)church_session=([^;]+)/)?.[1] || '';
            if(typeof body.push_endpoint==='string')await stmt('UPDATE push_subscriptions SET active=0,updated_at=? WHERE id=? AND profile_id=?',now(),await hash(body.push_endpoint),p.id).run();
            await stmt('DELETE FROM sessions WHERE id=?', await hash(token)).run();
            const r = json({ ok: true });
            r.headers.set('Set-Cookie', 'church_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
            return r;
        }
        if (action === 'auth/password' && request.method === 'POST') {
            await throttle('password-profile:'+p.id,8);
            passwordCheck(body.password);
            if (!await verifyPassword(String(body.current||'').slice(0,128),p.password_hash,env.AUTH_PEPPER))
                fail('Senha atual incorreta.');
            await db().batch([stmt('UPDATE profiles SET password_hash=?,updated_at=? WHERE id=?', await password(body.password), now(), p.id), stmt('DELETE FROM sessions WHERE profile_id=?', p.id), audit(p, 'Senha alterada', 'profiles', p.id, {})]);
            return session(p, request);
        }
        if (action === 'auth/recovery' && request.method === 'POST') {
            if (!globalRead(p))
                fail('Acesso restrito.', 403);
            const target = await ownRow(p, 'profiles', body.profile_id);
            const token = uuid() + uuid();
            await db().batch([stmt('UPDATE password_resets SET used_at=? WHERE church_id=? AND profile_id=? AND used_at IS NULL',now(),p.church_id,target.id),stmt('INSERT INTO password_resets (id,church_id,profile_id,expires_at,created_at) VALUES (?,?,?,?,?)', await hash(token), p.church_id, target.id, new Date(Date.now() + 1800000).toISOString(), now()), audit(p, 'Código de recuperação gerado', 'profiles', target.id, {})]);
            return json({ token, expires: '30 minutos' });
        }
        if (action === 'notifications/read' && request.method === 'POST') {
            await stmt('UPDATE notifications SET read_at=?,updated_at=? WHERE church_id=? AND profile_id=?', now(), now(), p.church_id, p.id).run();
            return json({ ok: true });
        }
        if (action === 'settings' && request.method === 'PATCH') {
            if (!globalRead(p))
                fail('Acesso restrito.', 403);
            if (!body.name?.trim())
                fail('Informe o nome da igreja.');
            await db().batch([stmt('UPDATE churches SET name=?,birthday_privacy=?,updated_at=? WHERE id=?', String(body.name).slice(0, 150), body.birthday_privacy ? 1 : 0, now(), p.church_id), audit(p, 'Configurações atualizadas', 'churches', p.church_id, { name: body.name, birthday_privacy: !!body.birthday_privacy })]);
            return json({ ok: true });
        }
        if (path[0] === 'files' && request.method === 'GET') {
            const material = await ownRow(p, 'library_materials', path[1]);
            await readAccess(p, 'library_materials', material);
            if (!env.BUCKET || !material.file_key)
                fail('Arquivo não encontrado.', 404);
            const object = await bucket()!.get(material.file_key);
            if (!object)
                fail('Arquivo não encontrado.', 404);
            return new Response(object.body, { headers: { 'Content-Type': 'application/octet-stream', 'Content-Disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(material.file_name), 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
        }
        if (uploadRequest && request.method === 'POST') {
            const material = await ownRow(p, 'library_materials', path[1]);
            await accessible(p, 'library_materials', material, true);
            if (!env.BUCKET)
                fail('Armazenamento de arquivos indisponível.', 503);
            if (typeof body.base64 !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(body.base64) || !body.base64.length)
                fail('Arquivo inválido.');
            const fileName = String(body.name || 'arquivo').replace(/[\r\n/\\]/g, '_').slice(0, 180);
            if (!/\.(pdf|png|jpe?g|webp|txt|docx?|xlsx?|pptx?|mp3|m4a|mp4|mov|csv)$/i.test(fileName))
                fail('Formato não permitido. Use documento, imagem, áudio ou vídeo.');
            const bytes = Uint8Array.from(atob(body.base64), c => c.charCodeAt(0));
            if (bytes.length > 8388608)
                fail('O limite por arquivo é de 8 MB.', 413);
            const key = p.church_id + '/' + material.id + '/' + uuid();
            await bucket()!.put(key, bytes);
            try {
                await db().batch([stmt('UPDATE library_materials SET file_key=?,file_name=?,file_type=?,file_size=?,updated_at=? WHERE id=? AND church_id=?', key, fileName, String(body.type || 'application/octet-stream').slice(0, 120), bytes.length, now(), material.id, p.church_id), audit(p, 'Arquivo anexado', 'library_materials', material.id, { name: fileName, size: bytes.length })]);
            }
            catch (error) {
                await env.BUCKET.delete(key);
                throw error;
            }
            if (material.file_key)
                await env.BUCKET.delete(material.file_key);
            return json({ ok: true });
        }
        if (path[0] === 'schedules' && path[2] === 'reorder' && request.method === 'POST') {
            const s = await ownRow(p, 'schedules', path[1]);
            scope(p, s.ministry_id);
            const rows = await all('SELECT id FROM schedule_songs WHERE church_id=? AND schedule_id=? AND deleted_at IS NULL', p.church_id, s.id);
            if (!Array.isArray(body.ids) || body.ids.length !== rows.length || new Set(body.ids).size !== rows.length || body.ids.some((id: any) => !rows.some(r => r.id === id)))
                fail('O repertório foi alterado. Atualize a página e tente novamente.');
            await db().batch([...body.ids.map((id: string, i: number) => stmt('UPDATE schedule_songs SET sort_order=?,updated_at=? WHERE id=? AND church_id=?', i + 1, now(), id, p.church_id)), audit(p, 'Repertório reorganizado', 'schedules', s.id, { ids: body.ids })]);
            return json({ ok: true });
        }
        if (path[0] === 'children_visits' && path[2] === 'checkout' && request.method === 'POST') {
            const v = await ownRow(p, 'children_visits', path[1]);
            await accessible(p, 'children_visits', v, true);
            if (v.checked_out_at)
                fail('A retirada já foi registrada.', 409);
            const g = await ownRow(p, 'children_guardians', body.pickup_guardian_id);
            if (g.enrollment_id !== v.enrollment_id || g.authorized !== 1)
                fail('A retirada exige um responsável autorizado para esta criança.', 403);
            const at = now();
            const result = await stmt('UPDATE children_visits SET checked_out_at=?,checked_out_by=?,pickup_guardian_id=?,updated_at=? WHERE id=? AND church_id=? AND checked_out_at IS NULL', at, p.id, g.id, at, v.id, p.church_id).run();
            if (!result.meta.changes)
                fail('A retirada já foi registrada.', 409);
            await audit(p, 'Retirada registrada', 'children_visits', v.id, { pickup_guardian_id: g.id, checked_out_at: at }).run();
            return json({ ok: true });
        }
        const t = path[0], id = path[1];
        if (path.length > 2)
            fail('Rota não encontrada.', 404);
        if (!fields[t] || !['POST', 'PATCH', 'DELETE'].includes(request.method))
            fail('Rota não encontrada.', 404);
        if (request.method === 'POST' && id)
            fail('Rota inválida.', 404);
        if (request.method !== 'POST' && !id)
            fail('Informe o registro.');
        const old = id ? await ownRow(p, t, id) : null;
        if (t === 'schedules' && old) {
            scope(p, old.ministry_id);
            if (request.method === 'DELETE') {
                const at=now();
                await db().batch([
                    stmt('UPDATE schedules SET deleted_at=?,updated_at=? WHERE id=? AND church_id=? AND deleted_at IS NULL',at,at,id,p.church_id),
                    audit(p,'Desativado','schedules',id,{before:{title:old.title,status:old.status}}),
                ]);
                return json({ok:true,id});
            }
        }
        const vals: Row = {};
        for (const k of fields[t])
            if (Object.hasOwn(body, k)) {
                let v = body[k];
                if (v === undefined)
                    v = null;
                if (typeof v === 'string') {
                    v = v.trim();
                    if (v.length > 1500000)
                        fail('Campo muito longo.');
                    if (!v && k.endsWith('_id'))
                        v = null;
                }
                if(t==='schedules'&&old&&((old[k]??'')===(v??'')||(['start_at','end_at','arrival_at'].includes(k)&&v&&old[k]&&Date.parse(v)===Date.parse(old[k]))))continue;
                vals[k] = v;
            }
        if (t === 'profiles' && vals.permissions !== undefined) {
            const perms = typeof vals.permissions === 'string' ? JSON.parse(vals.permissions) : vals.permissions;
            vals.permissions = JSON.stringify({ manage: perms?.manage === true, children: perms?.children === true,...Object.fromEntries(adminPermissionKeys.map(k=>[k,perms?.[k]===true])) });
        }
        const merged = { ...old, ...vals };
        if (request.method !== 'DELETE') {
            for (const key of required[t] || [])
                if (!merged[key])
                    fail('Preencha todos os campos obrigatórios.');
            for (const [k, values] of Object.entries(enums[t] || {}))
                if (merged[k] && !values.includes(merged[k]))
                    fail('Valor inválido para ' + k);
            if (merged.email) {
                merged.email = String(merged.email).toLowerCase();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(merged.email))
                    fail('E-mail inválido.');
                if (vals.email)
                    vals.email = merged.email;
            }
            if (vals.email === '')
                vals.email = null;
            for (const k of ['start_at', 'end_at', 'birth_date', 'joined_at', 'deadline', 'arrival_at', 'rehearsal_at', 'walkthrough_at'])
                if (merged[k] && !Number.isFinite(Date.parse(merged[k])))
                    fail('Data inválida.');
            if (merged.end_at && Date.parse(merged.end_at) <= Date.parse(merged.start_at))
                fail('O término deve ser posterior ao início.');
            if (merged.birth_date && merged.birth_date > now().slice(0, 10))
                fail('A data de nascimento não pode ser futura.');
            if (vals.photo && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(vals.photo))
                fail('Use uma imagem PNG, JPEG ou WebP.');
            for (const [k, v] of Object.entries(merged))
                if ((k === 'url' || k.endsWith('_url')) && v && !validLink(v))
                    fail('Use links HTTP ou HTTPS válidos.');
            const refs: Record<string, string> = { ministry_id: 'ministries', member_id: 'members', role_id: 'ministry_roles', event_id: 'events', schedule_id: 'schedules', responsible_id: 'members', meeting_id: 'meetings', class_id: 'children_classes', guardian_id: 'members', ...specialRefs };
            for (const [k, rt] of Object.entries(refs))
                if (merged[k] && (t !== 'schedules' || k !== 'event_id' && (!old || Object.hasOwn(vals,k) || Object.hasOwn(vals,'ministry_id'))))
                    await ownRow(p, rt, merged[k]);
        }
        for (const [k, v] of Object.entries(vals)) {
            if (['birthday_visible', 'done', 'authorized','community_visible'].includes(k)) {
                if (![0, 1, true, false].includes(v))
                    fail('Preferência de privacidade inválida.');
                vals[k] = v ? 1 : 0;
            }
            else if (k === 'sort_order') {
                if (!Number.isInteger(Number(v)) || Number(v) < 1 || Number(v) > 1000)
                    fail('A ordem deve estar entre 1 e 1000.');
                vals[k] = Number(v);
            }
            else if (v !== null && typeof v !== 'string')
                fail('Formato inválido para ' + k);
            if (typeof v === 'string' && k !== 'photo' && v.length > 20000)
                fail('Texto muito longo.');
        }
        const mid = await ministryOf(p, t, merged);
        const ownChecklist = t === 'operational_checklists' && old && request.method === 'PATCH' && old.responsible_id === p.member_id && Object.keys(vals).length === 1 && Object.hasOwn(vals, 'done') && (await ownRow(p, 'schedules', old.schedule_id)).status === 'Publicada';
        // Individual actions deliberately bypass management only for the authenticated member.
        const ownAssignment = t === 'schedule_assignments' && old && old.member_id === p.member_id && request.method === 'PATCH' && Object.keys(vals).every(k => k === 'status') && ['Confirmado', 'Não poderá comparecer'].includes(vals.status);
        const ownAbsence = t === 'absence_requests' && request.method === 'POST' && merged.member_id === p.member_id;
        if (old && !ownAssignment && !ownChecklist)
            await accessible(p, t, old, true);
        if (ownChecklist) {
            await readAccess(p, t, old);
        }
        else if (ownAssignment) {
            const s = await ownRow(p, 'schedules', old.schedule_id);
            if (s.status !== 'Publicada' || s.start_at < now().slice(0, 16))
                fail('Esta escala não está aberta para confirmação.');
        }
        else if (ownAbsence) {
            const a = await one('SELECT a.id FROM schedule_assignments a JOIN schedules s ON s.id=a.schedule_id WHERE a.church_id=? AND a.member_id=? AND a.schedule_id=? AND a.deleted_at IS NULL AND s.status=?', p.church_id, p.member_id, merged.schedule_id, 'Publicada');
            if (!a)
                fail('Você não está nesta escala.', 403);
            vals.status = 'Pendente';
        }
        else if (t === 'members' && !old) {
            if (!manages(p))
                fail('Acesso restrito.', 403);
            if (!globalRead(p))
                scope(p, body.ministry_id);
        }
        else
            await accessible(p, t, { ...merged, id: id || '' }, true);
        if (specialKind[t] && !specialKind[t].includes((await ownRow(p, 'ministries', mid)).name))
            fail('Este recurso não pertence ao ministério selecionado.');
        if (specialFields[t]) {
            if (merged.song_id && (await ownRow(p, 'music_songs', merged.song_id)).ministry_id !== mid)
                fail('A música pertence a outro ministério.');
            if (merged.choreography_id && (await ownRow(p, 'choreographies', merged.choreography_id)).ministry_id !== mid)
                fail('A coreografia pertence a outro ministério.');
            if (merged.sector_id && (await ownRow(p, 'service_sectors', merged.sector_id)).ministry_id !== mid)
                fail('O setor pertence a outro ministério.');
            if (merged.schedule_id && (await ownRow(p, 'schedules', merged.schedule_id)).ministry_id !== mid)
                fail('A escala pertence a outro ministério.');
            if (merged.class_id && (await ownRow(p, 'children_classes', merged.class_id)).ministry_id !== mid)
                fail('A turma pertence a outro ministério.');
            if (merged.enrollment_id) {
                const e = await ownRow(p, 'children_enrollments', merged.enrollment_id);
                if ((await ownRow(p, 'children_classes', e.class_id)).ministry_id !== mid)
                    fail('A criança pertence a outra turma ministerial.');
            }
            for (const k of ['vocal_id', 'teacher_id'])
                if (merged[k])
                    await memberIn(p, merged[k], mid);
            if (['service_assignments', 'children_class_team'].includes(t))
                await memberIn(p, merged.member_id, mid);
            if (t === 'service_assignments' && !await one('SELECT id FROM schedule_assignments WHERE church_id=? AND schedule_id=? AND member_id=? AND deleted_at IS NULL', p.church_id, merged.schedule_id, merged.member_id))
                fail('Adicione o integrante à equipe da escala antes de definir seu setor.');
            if (t === 'operational_checklists' && Object.hasOwn(vals, 'done')) {
                vals.done_at = vals.done ? now() : null;
                vals.completed_by = vals.done ? p.id : null;
            }
            if (t === 'children_visits') {
                if (request.method === 'PATCH')
                    fail('Use o registro de retirada para encerrar a permanência.');
                if (request.method === 'DELETE' && old && !old.checked_out_at)
                    fail('Registre a retirada antes de desativar esta entrada.');
                if (request.method === 'POST') {
                    if (vals.pickup_guardian_id)
                        fail('O responsável pela retirada é informado somente na saída.');
                    vals.checked_in_at = now();
                    vals.checked_in_by = p.id;
                }
            }
        }
        if (t === 'members' && p.role !== 'Administrador') {
            delete vals.notes;
            if (old && !globalRead(p)) {
                if (request.method === 'DELETE')
                    fail('Somente o administrador pode desativar o cadastro pessoal. Remova o vínculo com seu ministério.', 403);
                for (const k of Object.keys(vals))
                    if (!['status'].includes(k))
                        fail('Somente o administrador pode alterar dados pessoais compartilhados. O líder pode alterar o status e os vínculos ministeriais.', 403);
                if (vals.status && vals.status!==old.status && (await all('SELECT id FROM ministry_members WHERE church_id=? AND member_id=? AND deleted_at IS NULL', p.church_id, old.id)).length > 1)
                    fail('Este integrante participa de mais de um ministério. Solicite a alteração de status ao administrador.', 403);
            }
        }
        if (t === 'members' && request.method === 'POST') {
            const dup = await one('SELECT id FROM members WHERE church_id=? AND lower(name)=lower(?) AND deleted_at IS NULL', p.church_id, merged.name);
            if (dup)
                fail('Já existe um integrante com este nome. Confira o cadastro para evitar duplicidade.', 409);
        }
        if (t === 'profiles') {
            if (!old) {
                passwordCheck(body.password);
                vals.password_hash = await password(body.password);
            }
            if (['Líder', 'Vice-líder'].includes(merged.role) && !merged.ministry_id)
                fail('Selecione o ministério do líder.');
            if (['Integrante','Membro'].includes(merged.role) && !merged.member_id)
                fail('Associe o usuário a um integrante.');
            if (old?.id === p.id && (request.method === 'DELETE' || vals.status === 'Inativo' || (vals.role && vals.role !== p.role)))
                fail('Você não pode remover seu próprio acesso de administrador.');
        }
        if (t === 'ministry_members' && !globalRead(p))
            await memberIn(p, merged.member_id, mid);
        if(t==='ministry_members'&&!globalRead(p)&&((merged.position||'Integrante')!=='Integrante'||old&&old.position!=='Integrante'))fail('Somente Administrador ou Pastor atribui responsabilidades de liderança.',403);
        if (['ministry_members', 'schedule_assignments'].includes(t) && merged.role_id) {
            const role = await ownRow(p, 'ministry_roles', merged.role_id);
            if (role.ministry_id !== mid)
                fail('A função pertence a outro ministério.');
        }
        if (merged.responsible_id && mid && !(t==='schedules'&&old&&!Object.hasOwn(vals,'responsible_id')&&!Object.hasOwn(vals,'ministry_id')))
            await memberIn(p, merged.responsible_id, mid);
        if (t === 'schedules' && merged.event_id && (!old||Object.hasOwn(vals,'event_id')||Object.hasOwn(vals,'ministry_id'))) {
            const event = await ownRow(p, 'events', merged.event_id);
            if (event.ministry_id && event.ministry_id !== mid)
                fail('O evento pertence a outro ministério.');
        }
        if (['schedule_assignments', 'attendance', 'meeting_attendees'].includes(t))
            await memberIn(p, merged.member_id, mid);
        if (t === 'attendance' && !await one('SELECT id FROM schedule_assignments WHERE church_id=? AND schedule_id=? AND member_id=? AND deleted_at IS NULL', p.church_id, merged.schedule_id, merged.member_id))
            fail('Selecione um integrante escalado.');
        if (t === 'children_classes' && (await ownRow(p, 'ministries', merged.ministry_id)).name !== 'Infantil')
            fail('As turmas devem pertencer ao ministério Infantil.');
        if (t === 'absence_requests' && !ownAbsence && request.method === 'POST')
            fail('A solicitação deve ser feita pelo próprio integrante.', 403);
        if (t === 'schedule_assignments' && request.method === 'POST')
            vals.status = 'Aguardando confirmação';
        const rid = id || uuid(), at = now(), ops: any[] = [];
        const teamPlan=t==='schedules'&&request.method!=='DELETE'&&body.schedule_team!==undefined?await scheduleTeamPlan({p,schedule:merged,id:rid,input:body.schedule_team,old,all,one,stmt,fail,at}):null;
        if(teamPlan)ops.push(...teamPlan.beforeOps);
        if(t==='schedules'&&request.method!=='DELETE'&&merged.status==='Publicada'&&old?.status!=='Publicada'&&!teamPlan&&!await one('SELECT id FROM schedule_assignments WHERE church_id=? AND schedule_id=? AND deleted_at IS NULL',p.church_id,rid))fail('Selecione pelo menos um participante para publicar a escala.');
        if(t==='members'&&request.method==='PATCH'&&body.ministry_assignment!==undefined)ops.push(...await memberMinistryEditOps({p,memberId:rid,input:body.ministry_assignment,one,stmt,fail,at}));
        if (request.method === 'DELETE') {
            ops.push(stmt(`UPDATE ${t} SET deleted_at=?,updated_at=? WHERE id=? AND church_id=?`, at, at, rid, p.church_id));
        }
        else if (old) {
            const keys = Object.keys(vals);
            if (!keys.length&&!ops.length&&!teamPlan&&t!=='schedules')
                fail('Nenhuma alteração informada.');
            if(keys.length)ops.push(stmt(`UPDATE ${t} SET ${keys.map(k => k + '=?').join(',')},updated_at=? WHERE id=? AND church_id=?`, ...keys.map(k => vals[k]), at, rid, p.church_id));
        }
        else {
            if (t === 'announcements')
                vals.author_id = p.id;
            const record = { id: rid, church_id: p.church_id, ...vals, created_at: at, updated_at: at };
            ops.push(stmt(`INSERT INTO ${t} (${Object.keys(record).join(',')}) VALUES (${Object.keys(record).map(() => '?').join(',')})`, ...Object.values(record)));
            if (t === 'members' && body.ministry_id) {
                scope(p, body.ministry_id);
                await ownRow(p, 'ministries', body.ministry_id);
                if (body.role_id) {
                    const role = await ownRow(p, 'ministry_roles', body.role_id);
                    if (role.ministry_id !== body.ministry_id)
                        fail('Função inválida.');
                }
                ops.push(stmt('INSERT INTO ministry_members (id,church_id,ministry_id,member_id,role_id,position,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)', uuid(), p.church_id, body.ministry_id, rid, body.role_id || null, 'Integrante', at, at));
            }
        }
        if(teamPlan)ops.push(...teamPlan.ops);
        if (t === 'absence_requests' && vals.status === 'Aprovada' && request.method === 'PATCH')
            ops.push(stmt('UPDATE schedule_assignments SET status=?,updated_at=? WHERE church_id=? AND schedule_id=? AND member_id=? AND deleted_at IS NULL', 'Não poderá comparecer', at, p.church_id, merged.schedule_id, merged.member_id));
        if (t === 'attendance' && request.method !== 'DELETE')
            ops.push(stmt('UPDATE schedule_assignments SET status=?,updated_at=? WHERE church_id=? AND schedule_id=? AND member_id=? AND deleted_at IS NULL', merged.status === 'Presente' ? 'Presente' : 'Ausente', at, p.church_id, merged.schedule_id, merged.member_id));
        if (t === 'profiles' && old && old.id !== p.id)
            ops.push(stmt('DELETE FROM sessions WHERE profile_id=?', old.id));
        ops.push(audit(p, request.method === 'DELETE' ? 'Desativado' : old ? 'Atualizado' : 'Criado', t, rid, { before: old ? Object.fromEntries(Object.keys(vals).filter(k => k !== 'password_hash').map(k => [k, old[k]])) : null, after: Object.fromEntries(Object.entries(vals).filter(([k]) => !['password_hash', 'photo'].includes(k))) }));
        if (request.method !== 'DELETE') {
            if (t === 'schedules' && merged.status === 'Publicada')
                ops.push(...await notify(p, old ? 'Escala atualizada' : 'Nova escala publicada', merged.title, teamPlan?'member_id IN (SELECT value FROM json_each(?))':'member_id IN (SELECT member_id FROM schedule_assignments WHERE schedule_id=? AND deleted_at IS NULL)',teamPlan?[JSON.stringify(teamPlan.memberIds)]:[rid],{schedule_id:rid,includeMembers:!!teamPlan}));
            if (t === 'schedule_assignments' && (ownAssignment || (await ownRow(p, 'schedules', merged.schedule_id)).status === 'Publicada'))
                ops.push(...await notify(p, ownAssignment ? 'Resposta de escala' : 'Você foi escalado', ownAssignment ? `${p.name}: ${vals.status}` : 'Consulte suas próximas escalas.', ownAssignment ? 'role=? OR ministry_id=?' : 'member_id=?', ownAssignment ? ['Administrador', mid] : [merged.member_id],{schedule_id:merged.schedule_id}));
            if (t === 'events')
                ops.push(...await notify(p, old ? 'Evento atualizado' : 'Novo evento', merged.title, mid ? 'ministry_id=? OR member_id IN (SELECT member_id FROM ministry_members WHERE ministry_id=? AND deleted_at IS NULL)' : '1=1', mid ? [mid, mid] : [],{event_id:rid,important:true}));
            if (t === 'announcements')
                ops.push(...await notify(p, 'Novo comunicado', merged.title, mid ? 'ministry_id=? OR member_id IN (SELECT member_id FROM ministry_members WHERE ministry_id=? AND deleted_at IS NULL)' : '1=1', mid ? [mid, mid] : [],{important:merged.priority!=='Normal'}));
            if (t === 'absence_requests')
                ops.push(...await notify(p, old ? 'Solicitação de ausência analisada' : 'Nova solicitação de ausência', vals.status || 'Pendente', old ? 'member_id=?' : 'role=? OR ministry_id=?', old ? [merged.member_id] : ['Administrador', mid]));
        }
        if(t==='schedule_songs'){
            const originalSchedule=await ownRow(p,'schedules',merged.schedule_id);
            if(originalSchedule.event_id&&originalSchedule.status==='Publicada'){
                const targets=await all("SELECT s.id,s.ministry_id FROM schedules s JOIN ministries m ON m.id=s.ministry_id AND m.church_id=s.church_id WHERE s.church_id=? AND s.event_id=? AND m.name='Mídia' AND s.status='Publicada' AND s.deleted_at IS NULL",p.church_id,originalSchedule.event_id);
                const song=await ownRow(p,'music_songs',merged.song_id);
                for(const target of targets)ops.push(...await notify(p,'Repertório do culto atualizado',song.title+' · '+(request.method==='DELETE'?'removida do repertório':'Tom: '+(merged.musical_key||song.musical_key||'a definir'))+'. Confira as referências antes da projeção.','ministry_id=? OR member_id IN (SELECT member_id FROM schedule_assignments WHERE schedule_id=? AND deleted_at IS NULL)',[target.ministry_id,target.id],{schedule_id:target.id}));
            }
        }
        await db().batch(ops);
        return json({ok:true,id:rid,...(t==='schedules'?{row:{...merged,...vals,id:rid,updated_at:at}}:{})});
    }
    catch (error: any) {
        if (error.status)
            return json({ error: error.message }, error.status);
        if(/CHURCH_LINK_CONFLICT/.test(error.message))return json({error:'Este integrante foi vinculado a outra conta. Atualize os dados e confira a duplicidade.'},409);
        if(/ADMIN_STALE_CLOSING/.test(error.message))return json({error:'As movimentações mudaram durante o fechamento. Atualize os dados e tente novamente.'},409);
        if(/ADMIN_CLOSED_PERIOD/.test(error.message))return json({error:'Este mês está fechado.'},409);
        if(/ADMIN_OVERPAYMENT/.test(error.message))return json({error:'O valor excede o saldo da conta a pagar.'},409);
        if(/ADMIN_ALREADY_COMPLETED/.test(error.message))return json({error:'Esta operação já foi concluída.'},409);
        if (/VOLUNTEER_CONFLICT/.test(error.message)) return json({error:'Conflito de horário: este integrante está indisponível ou já está escalado no período.'},409);
        if (/UNIQUE constraint/.test(error.message))
            return json({ error: 'Este registro já existe. Edite o cadastro existente.' }, 409);
        if (/FOREIGN KEY/.test(error.message))
            return json({ error: 'O registro possui vínculos inválidos.' }, 400);
        console.error('CHURCH API: internal operation failed');
        return json({ error: 'Não foi possível concluir. Tente novamente ou contate o administrador.' }, 500);
    }
}
async function handle(request:Request){const result=await handleInner(request);const renewed=sessionCookies.get(request);if(renewed&&!result.headers.has('Set-Cookie'))result.headers.set('Set-Cookie',renewed);const action=new URL(request.url).pathname;if(result.ok&&(request.method!=='GET'||action==='/api/boot')&&!['/api/push/dispatch','/api/push/test','/api/push/installation-guide','/api/whatsapp/webhook'].includes(action)){waitUntil(drainPush({env,all,one,stmt,db}).catch(()=>{}));}return result;}
export const GET = handle, POST = handle, PATCH = handle, DELETE = handle;
