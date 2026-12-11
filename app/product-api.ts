type Row=Record<string,any>;
// Product workflows use the same authenticated church, encryption and audit trail.
export async function productApi(ctx:any):Promise<Response|null>{
 const {path,request,body,p,all,one,stmt,db,fail,json,ownRow,readAccess,scope,manages,memberIn,audit}=ctx;
 if(path[0]!=='product')return null;
 const kind=path[1],id=path[2],at=new Date().toISOString(),uuid=()=>crypto.randomUUID();
 const rows=(table:string)=>all(`SELECT * FROM ${table} WHERE church_id=? AND deleted_at IS NULL`,p.church_id);
 const text=(key:string,max=1000)=>{const value=body[key];if(typeof value!=='string'||!value.trim()||value.length>max)fail('Preencha corretamente: '+key);return value.trim();};
 const notify=(profile:string,title:string,content:string,scheduleId:string|null=null)=>stmt('INSERT INTO notifications (id,church_id,profile_id,title,content,schedule_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)',uuid(),p.church_id,profile,title,content,scheduleId,at,at);
 const readable=async(s:Row)=>{try{await readAccess(p,'schedules',s);return p.role!=='Integrante'||s.status!=='Rascunho';}catch(e:any){if(e.status===403)return false;throw e;}};
 if(kind==='replacements'&&request.method==='POST'){
  const original=await ownRow(p,'schedule_assignments',id),s=await ownRow(p,'schedules',original.schedule_id);scope(p,s.ministry_id);
  if(original.status!=='Não poderá comparecer'||s.status!=='Publicada'||Date.parse(s.start_at)<=Date.now())fail('A substituição exige uma escala futura publicada e um impedimento informado.',409);
  if(await one('SELECT id FROM schedule_assignments WHERE church_id=? AND replaces_id=? AND deleted_at IS NULL',p.church_id,original.id))fail('Esta vaga já recebeu uma substituição. Confira a equipe atual.',409);
  const memberId=text('member_id',100);await memberIn(p,memberId,s.ministry_id);
  if(await one('SELECT id FROM schedule_assignments WHERE church_id=? AND schedule_id=? AND member_id=? AND deleted_at IS NULL',p.church_id,s.id,memberId))fail('Esta pessoa já está na escala.',409);
  const start=Date.parse(s.start_at),end=s.end_at?Date.parse(s.end_at):start+7200000;
  const overlaps=(r:Row)=>Date.parse(r.start_at)<end&&(r.end_at?Date.parse(r.end_at):Date.parse(r.start_at)+7200000)>start;
  const other=await all("SELECT s.start_at,s.end_at FROM schedule_assignments a JOIN schedules s ON s.id=a.schedule_id AND s.church_id=a.church_id WHERE a.church_id=? AND a.member_id=? AND a.deleted_at IS NULL AND s.deleted_at IS NULL AND s.status!='Concluída' AND a.status!='Não poderá comparecer'",p.church_id,memberId);
  const unavailable=await all("SELECT start_at,end_at FROM experience_availability WHERE church_id=? AND member_id=? AND kind='Indisponível' AND deleted_at IS NULL",p.church_id,memberId);
  if(other.some(overlaps)||unavailable.some(overlaps))fail('Esta pessoa tem conflito de horário ou informou indisponibilidade. Escolha outra pessoa.',409);
  const rid=uuid(),ops=[stmt('INSERT INTO schedule_assignments (id,church_id,schedule_id,member_id,role_id,status,replaces_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)',rid,p.church_id,s.id,memberId,original.role_id,'Aguardando confirmação',original.id,at,at),audit(p,'Substituição confirmada pela liderança','schedules',s.id,{original_assignment_id:original.id,replacement_id:rid,member_id:memberId})];
  const people=await all("SELECT id,member_id FROM profiles WHERE church_id=? AND member_id IN (?,?) AND status='Ativo' AND role!='Membro' AND deleted_at IS NULL",p.church_id,memberId,original.member_id);
  for(const person of people)ops.push(notify(person.id,person.member_id===memberId?'Convite para substituição':'Sua vaga recebeu uma substituição',s.title+(person.member_id===memberId?' · Confirme sua participação.':' · Sua liderança reorganizou a equipe.'),s.id));
  await db().batch(ops);return json({ok:true,id:rid});
 }
 if(kind==='attention'&&request.method==='GET'){
  // Deleted schedules keep their requirements for history, not dashboard actions.
  const [savedRequirements,activeSchedules]:Row[][]=await Promise.all([rows('service_requirements'),rows('schedules')]);
  const schedulesById=new Map(activeSchedules.map(s=>[s.id,s])),requirements=[];
  for(const r of savedRequirements){const s=schedulesById.get(r.schedule_id);if(s&&await readable(s))requirements.push(r);}
  return json({requirements,linkRequests:p.role==='Administrador'?(await rows('church_link_requests')).filter((r:Row)=>r.status==='Pendente').length:0});
 }
 if(kind==='links'){
  if(request.method==='GET'&&!id)return json({requests:(await rows('church_link_requests')).filter((r:Row)=>p.role==='Administrador'||r.profile_id===p.id),people:p.role==='Administrador'?await all('SELECT id,name,email FROM profiles WHERE church_id=? AND deleted_at IS NULL',p.church_id):[]});
  if(request.method==='POST'&&!id){
   if(await one("SELECT id FROM church_link_requests WHERE church_id=? AND profile_id=? AND status='Pendente' AND deleted_at IS NULL",p.church_id,p.id))fail('Você já tem uma solicitação aguardando conferência.',409);
   const requestId=uuid(),message=text('message');
   await db().batch([stmt('INSERT INTO church_link_requests (id,church_id,profile_id,message,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?)',requestId,p.church_id,p.id,message,'Pendente',at,at),audit(p,'Vínculo de integrante solicitado','church_link_requests',requestId,{status:'Pendente'})]);return json({ok:true,id:requestId});
  }
  if(request.method==='POST'&&id&&path[3]==='resolve'){
   if(p.role!=='Administrador')fail('Somente a administração pode conferir o vínculo.',403);
   const r=await ownRow(p,'church_link_requests',id);if(r.status!=='Pendente')fail('Esta solicitação já foi resolvida.',409);
   const decision=text('decision',30);if(!['Aprovado','Recusado'].includes(decision))fail('Decisão inválida.');
   const target=await ownRow(p,'profiles',r.profile_id),ops:any[]=[];
   if(decision==='Aprovado'){
    const member=await ownRow(p,'members',text('member_id',100));if(member.status!=='Ativo')fail('Selecione um integrante ativo.');
    if(await one("SELECT id FROM profiles WHERE church_id=? AND member_id=? AND id!=? AND deleted_at IS NULL",p.church_id,member.id,target.id))fail('Este integrante já está vinculado a outra conta. Confira a duplicidade antes de continuar.',409);
    if(target.member_id&&target.member_id!==member.id){
     const previous=await ownRow(p,'members',target.member_id);
     // Empty self-registration duplicates can be archived; histories are never silently discarded.
     if(previous.notes?.startsWith('Autocadastro público.')){
      if(await one('SELECT id FROM profiles WHERE church_id=? AND member_id=? AND id!=? AND deleted_at IS NULL',p.church_id,previous.id,target.id))fail('O autocadastro está vinculado a outra conta. Confira a duplicidade antes de continuar.',409);
      const references:Record<string,string[]>={ministry_members:['member_id'],schedule_assignments:['member_id'],attendance:['member_id'],absence_requests:['member_id'],meeting_attendees:['member_id'],children_classes:['responsible_id'],children_enrollments:['guardian_id'],children_lessons:['teacher_id'],children_class_team:['member_id'],service_assignments:['member_id'],children_guardians:['member_id'],schedule_songs:['vocal_id'],schedules:['responsible_id'],meeting_minutes:['responsible_id'],experience_availability:['member_id'],experience_preferences:['member_id'],experience_feedback:['member_id'],experience_group_members:['member_id'],experience_registrations:['member_id']};
      for(const [table,columns]of Object.entries(references))if(await one(`SELECT id FROM ${table} WHERE church_id=? AND (${columns.map(c=>c+'=?').join(' OR ')}) AND deleted_at IS NULL LIMIT 1`,p.church_id,...columns.map(()=>previous.id)))fail('O autocadastro já possui participações. Confira e reconcilie esses registros antes de mudar o vínculo.',409);
      ops.push(stmt("UPDATE members SET status='Inativo',deleted_at=?,updated_at=? WHERE id=? AND church_id=?",at,at,previous.id,p.church_id));
     }
    }
    ops.push(stmt('UPDATE profiles SET member_id=?,updated_at=? WHERE id=? AND church_id=? AND EXISTS (SELECT 1 FROM church_link_requests WHERE id=? AND church_id=? AND status=?)',member.id,at,target.id,p.church_id,id,p.church_id,'Pendente'));
   }
   const response=typeof body.response==='string'?body.response.trim().slice(0,1000):'';
   ops.push(stmt("UPDATE church_link_requests SET status=?,member_id=?,response=?,resolved_by=?,updated_at=? WHERE id=? AND church_id=? AND status='Pendente'",decision,decision==='Aprovado'?body.member_id:'',response,p.id,at,id,p.church_id),notify(target.id,'Solicitação de vínculo: '+decision,response||'A administração conferiu sua solicitação. Consulte Minha conta.'),audit(p,'Solicitação de vínculo conferida','church_link_requests',id,{status:decision,profile_id:target.id,member_id:decision==='Aprovado'?body.member_id:null}));
   ops.unshift(stmt('INSERT INTO security_tasks (name,cursor,status,updated_at) VALUES (?,?,?,?)','link-resolution:'+id,'{}','completed',at));
   await db().batch(ops);return json({ok:true});
  }
 }
 if(kind==='requirements'){
  const s=await ownRow(p,'schedules',id);await readAccess(p,'schedules',s);
  if(request.method==='GET')return json({requirements:await all('SELECT * FROM service_requirements WHERE church_id=? AND schedule_id=? AND deleted_at IS NULL',p.church_id,s.id)});
  if(request.method==='POST'){
   scope(p,s.ministry_id);const role=await ownRow(p,'ministry_roles',text('role_id',100));if(role.ministry_id!==s.ministry_id)fail('A função deve pertencer ao ministério da escala.');
   const quantity=Number(body.quantity);if(!Number.isInteger(quantity)||quantity<0||quantity>99)fail('Informe uma quantidade entre 0 e 99.');
   const old=await one('SELECT id FROM service_requirements WHERE church_id=? AND schedule_id=? AND role_id=? AND deleted_at IS NULL',p.church_id,s.id,role.id),rid=old?.id||uuid();
   await db().batch([old?stmt('UPDATE service_requirements SET quantity=?,updated_at=? WHERE id=? AND church_id=?',quantity,at,rid,p.church_id):stmt('INSERT INTO service_requirements (id,church_id,schedule_id,role_id,quantity,created_at,updated_at) VALUES (?,?,?,?,?,?,?)',rid,p.church_id,s.id,role.id,quantity,at,at),stmt('UPDATE schedules SET updated_at=? WHERE id=? AND church_id=?',at,s.id,p.church_id),audit(p,'Funções necessárias atualizadas','schedules',s.id,{role_id:role.id,quantity})]);return json({ok:true,id:rid});
  }
 }
 if(kind==='templates'){
  if(!manages(p))fail('Acesso restrito à gestão ministerial.',403);
  if(request.method==='GET'&&!id)return json({templates:(await rows('service_templates')).filter((r:Row)=>r.created_by===p.id||p.role==='Administrador'||p.role==='Pastor')});
  if(request.method==='POST'&&!id){
   const event=await ownRow(p,'events',text('event_id',100));await readAccess(p,'events',event);
   const schedules=(await rows('schedules')).filter((s:Row)=>s.event_id===event.id&&(p.role==='Administrador'||p.role==='Pastor'&&manages(p)||s.ministry_id===p.ministry_id));
   if(!schedules.length)fail('Vincule ao evento pelo menos uma escala do seu acesso.');
   const config:Row={type:event.type||'Culto',location:event.location||'',description:event.description||'',duration:event.end_at?Math.max(0,Date.parse(event.end_at)-Date.parse(event.start_at)):7200000,schedules:[]};
   for(const s of schedules){scope(p,s.ministry_id);config.schedules.push({ministry_id:s.ministry_id,title:s.title,location:s.location||'',description:s.description||'',offset:Date.parse(s.start_at)-Date.parse(event.start_at),duration:s.end_at?Math.max(0,Date.parse(s.end_at)-Date.parse(s.start_at)):7200000,requirements:await all('SELECT role_id,quantity FROM service_requirements WHERE church_id=? AND schedule_id=? AND deleted_at IS NULL',p.church_id,s.id),run:await all('SELECT title,duration,sort_order,notes FROM experience_run_items WHERE church_id=? AND schedule_id=? AND deleted_at IS NULL',p.church_id,s.id)});}
   const tid=uuid();await db().batch([stmt('INSERT INTO service_templates (id,church_id,name,config,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?)',tid,p.church_id,text('name',150),JSON.stringify(config),p.id,at,at),audit(p,'Modelo de culto salvo','service_templates',tid,{source_event_id:event.id})]);return json({ok:true,id:tid});
  }
  if(request.method==='POST'&&id&&path[3]==='instantiate'){
   const t=await ownRow(p,'service_templates',id);if(t.created_by!==p.id&&!['Administrador','Pastor'].includes(p.role))fail('Acesso restrito.',403);
   const start=Date.parse(text('start_at',100));if(!Number.isFinite(start))fail('Data inválida.');
   const config=JSON.parse(t.config),eventId=uuid(),iso=(offset:number)=>new Date(start+offset).toISOString();
   const ops=[stmt('INSERT INTO events (id,church_id,ministry_id,title,type,start_at,end_at,location,description,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',eventId,p.church_id,['Administrador','Pastor'].includes(p.role)?null:p.ministry_id,text('title',150),config.type,iso(0),iso(config.duration),config.location,config.description,at,at)];
   for(const s of config.schedules){scope(p,s.ministry_id);await ownRow(p,'ministries',s.ministry_id);const sid=uuid();ops.push(stmt('INSERT INTO schedules (id,church_id,ministry_id,event_id,title,start_at,end_at,location,description,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',sid,p.church_id,s.ministry_id,eventId,s.title,iso(s.offset),iso(s.offset+s.duration),s.location,s.description,'Rascunho',at,at));for(const r of s.requirements){const role=await ownRow(p,'ministry_roles',r.role_id);if(role.ministry_id!==s.ministry_id)fail('Revise as funções deste modelo.');ops.push(stmt('INSERT INTO service_requirements (id,church_id,schedule_id,role_id,quantity,created_at,updated_at) VALUES (?,?,?,?,?,?,?)',uuid(),p.church_id,sid,r.role_id,r.quantity,at,at));}for(const r of s.run)ops.push(stmt('INSERT INTO experience_run_items (id,church_id,schedule_id,title,duration,sort_order,notes,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)',uuid(),p.church_id,sid,r.title,r.duration,r.sort_order,r.notes,at,at));}
   ops.push(audit(p,'Culto criado a partir de modelo','events',eventId,{template_id:t.id}));await db().batch(ops);return json({ok:true,id:eventId});
  }
 }
 if(kind==='service'&&request.method==='GET'){
  const event=await ownRow(p,'events',id);await readAccess(p,'events',event);
  if(p.role==='Membro')return json({event,teams:[],run:[],songs:[]});
  const schedules=(await rows('schedules')).filter((s:Row)=>s.event_id===id),visible:Row[]=[];
  for(const s of schedules)if(await readable(s))visible.push(s);
  if(!visible.length)return json({event,teams:[],run:[],songs:[]});
  const ministries=await rows('ministries'),assignments=await rows('schedule_assignments'),requirements=await rows('service_requirements'),checklists=await rows('operational_checklists');
  const teams=schedules.filter((s:Row)=>s.status!=='Rascunho'||visible.some(v=>v.id===s.id)).map((s:Row)=>{const assigned=assignments.filter((a:Row)=>a.schedule_id===s.id&&a.status!=='Não poderá comparecer'),req=requirements.filter((r:Row)=>r.schedule_id===s.id),checks=checklists.filter((r:Row)=>r.schedule_id===s.id);return {id:s.id,title:s.title,ministry:ministries.find((m:Row)=>m.id===s.ministry_id)?.name,status:s.status,canOpen:visible.some(v=>v.id===s.id),vacancies:req.reduce((n:number,r:Row)=>n+Math.max(0,r.quantity-assigned.filter((a:Row)=>a.role_id===r.role_id).length),0),pending:assigned.filter((a:Row)=>a.status==='Aguardando confirmação').length,ready:checks.length>0&&checks.every((c:Row)=>c.done),updated_at:s.updated_at};});
  // Only participants of an event see the shared, published order and approved music references.
  const shared=schedules.filter((s:Row)=>s.status==='Publicada'||visible.some(v=>v.id===s.id));
  const run=(await rows('experience_run_items')).filter((r:Row)=>shared.some((s:Row)=>s.id===r.schedule_id));
  const selections=(await rows('schedule_songs')).filter((r:Row)=>shared.some((s:Row)=>s.id===r.schedule_id)),songs=await rows('music_songs');
  return json({event,teams,run,songs:selections.map((r:Row)=>{const song=songs.find((s:Row)=>s.id===r.song_id);return {id:r.id,title:song?.title,musical_key:r.musical_key||song?.musical_key,sort_order:r.sort_order,youtube_url:song?.youtube_url,chord_url:song?.chord_url,lyrics_url:song?.lyrics_url,updated_at:r.updated_at};})});
 }
 fail('Rota não encontrada.',404);return null;
}
