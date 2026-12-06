// A separate tenant contains only synthetic examples. This verifier belongs to
// the intentionally shareable demo account and grants no access to the real church.
export const DEMO_CHURCH='demo-igreja-familia';
export const DEMO_EMAIL='teste@igrejafamilia.demo';
export const DEMO_HASH='65089c38-789b-4122-ac84-88b6a051a3d4:a8e930b0b0efcd86612eb6d0a809572d185a350546ae083abd2306f9c32ec7cf';
export async function ensureDemo(db:D1Database){
 const existing=await db.prepare('SELECT id FROM profiles WHERE id=? AND church_id=? AND deleted_at IS NULL').bind('demo-visitor',DEMO_CHURCH).first();if(existing){await refreshDemoDates(db);return;}
 const at=new Date().toISOString(),future=new Date();future.setUTCDate(future.getUTCDate()+3);future.setUTCHours(21,0,0,0);const past=new Date(future);past.setUTCMonth(past.getUTCMonth()-1);const next=new Date(future);next.setUTCDate(next.getUTCDate()+1);
 const ops:D1PreparedStatement[]=[];
 const add=(table:string,data:Record<string,any>,timed=true)=>{const row={...data,...(timed?{created_at:at,updated_at:at}:{})};ops.push(db.prepare(`INSERT OR IGNORE INTO ${table} (${Object.keys(row).join(',')}) VALUES (${Object.keys(row).map(()=>'?').join(',')})`).bind(...Object.values(row)));};
 const cid=DEMO_CHURCH;
 add('churches',{id:cid,name:'FAMILIA IGREJA — DEMONSTRAÇÃO',timezone:'America/Sao_Paulo',birthday_privacy:1});
 add('events',{id:'demo-event',church_id:cid,title:'Encontro de demonstração',type:'Culto',start_at:future.toISOString(),location:'Local de exemplo',description:'Evento fictício para avaliação das telas.'});
 const names=['Louvor','Mídia','Dança','Infantil','Diaconato'],roles=['Vocal','Operador de transmissão','Dançarino','Professor','Recepção'];
 for(let i=0;i<5;i++){
  const mid='demo-min-'+i,role='demo-role-'+i,sid='demo-schedule-'+i;
  add('ministries',{id:mid,church_id:cid,name:names[i],description:'Ministério de '+names[i]+' com informações inteiramente fictícias.',mission:'Demonstração de missão e propósito. A igreja pode personalizar este conteúdo.',objectives:'Apresentar as ferramentas específicas da equipe.',responsibilities:'Organizar, comunicar e acompanhar as atividades do ministério.',status:'Ativo'});
  add('ministry_roles',{id:role,church_id:cid,ministry_id:mid,name:roles[i]});
  add('schedules',{id:sid,church_id:cid,ministry_id:mid,event_id:'demo-event',title:['Louvor no culto · exemplo','Operação de mídia · exemplo','Apresentação de dança · exemplo','Equipe infantil · exemplo','Acolhimento · exemplo'][i],start_at:future.toISOString(),arrival_at:new Date(future.getTime()-3600000).toISOString(),location:'Local de exemplo',description:'Escala fictícia. Abra os detalhes para conhecer equipe e materiais.',status:i===2?'Rascunho':'Publicada'});
  for(let j=0;j<2;j++){
   const n=i*2+j+1,member='demo-member-'+n;
   add('members',{id:member,church_id:cid,name:'Pessoa exemplo '+String(n).padStart(2,'0'),email:'pessoa'+n+'@demo.invalid',birth_date:'2000-'+String(new Date().getUTCMonth()+1).padStart(2,'0')+'-'+(j?'18':'10'),joined_at:new Date().getUTCFullYear()+'-01-10',status:'Ativo',birthday_visible:1,notes:'Cadastro inteiramente fictício do ambiente de demonstração.'});
   add('ministry_members',{id:'demo-membership-'+n,church_id:cid,ministry_id:mid,member_id:member,role_id:role,position:j?'Integrante':'Líder'});
   add('schedule_assignments',{id:'demo-assignment-'+n,church_id:cid,schedule_id:sid,member_id:member,role_id:role,status:i===1||j===0?'Confirmado':'Aguardando confirmação'});
  }
  if(i<2){const hs='demo-history-'+i;add('schedules',{id:hs,church_id:cid,ministry_id:mid,title:'Participação anterior · exemplo',start_at:past.toISOString(),status:'Concluída'});for(let j=0;j<2;j++){const member='demo-member-'+(i*2+j+1);add('schedule_assignments',{id:'demo-history-assignment-'+i+'-'+j,church_id:cid,schedule_id:hs,member_id:member,role_id:role,status:j?'Ausente':'Presente'});add('attendance',{id:'demo-attendance-'+i+'-'+j,church_id:cid,schedule_id:hs,member_id:member,status:j?'Ausência justificada':'Presente'});}}
 }
 add('music_songs',{id:'demo-song',church_id:cid,ministry_id:'demo-min-0',title:'Cântico de demonstração',artist:'Referência musical de exemplo',musical_key:'G',youtube_url:'https://www.youtube.com/',notes:'Exemplo fictício. O link abre a plataforma, sem representar um repertório real.'});
 add('schedule_songs',{id:'demo-setlist',church_id:cid,schedule_id:'demo-schedule-0',song_id:'demo-song',vocal_id:'demo-member-1',musical_key:'G',sort_order:1,notes:'Espaço para orientações da equipe.'});
 add('choreographies',{id:'demo-choreography',church_id:cid,ministry_id:'demo-min-2',title:'Coreografia de demonstração',music:'Música de exemplo',description:'Biblioteca fictícia de coreografias.',reference_url:'https://www.youtube.com/'});
 add('dance_presentations',{id:'demo-presentation',church_id:cid,schedule_id:'demo-schedule-2',choreography_id:'demo-choreography',title:'Apresentação de demonstração',music:'Música de exemplo',costume:'Orientação de figurino de exemplo',instructions:'Referências e orientações ficam disponíveis para a equipe.',sequence:'Entrada, apresentação e encerramento.',rehearsal_at:new Date(future.getTime()-86400000).toISOString()});
 for(const [id,sid,title,member,done]of [['sound','demo-schedule-1','Testar som e microfones','demo-member-3',1],['stream','demo-schedule-1','Conferir transmissão','demo-member-4',0],['reception','demo-schedule-4','Preparar recepção','demo-member-9',0]]as const)add('operational_checklists',{id:'demo-task-'+id,church_id:cid,schedule_id:sid,title,phase:'Preparação',responsible_id:member,sort_order:1,done});
 add('children_classes',{id:'demo-class',church_id:cid,ministry_id:'demo-min-3',name:'Turma de demonstração',age_range:'Faixa etária de exemplo',responsible_id:'demo-member-7'});
 add('children_class_team',{id:'demo-teacher',church_id:cid,class_id:'demo-class',member_id:'demo-member-7',position:'Professor'});
 add('children_class_team',{id:'demo-helper',church_id:cid,class_id:'demo-class',member_id:'demo-member-8',position:'Auxiliar'});
 add('children_lessons',{id:'demo-lesson',church_id:cid,class_id:'demo-class',schedule_id:'demo-schedule-3',title:'Cuidado e amizade · exemplo',theme:'Amizade',bible_passage:'Referência definida pela equipe',objective:'Exemplo de planejamento de aula.',teacher_id:'demo-member-7',start_at:future.toISOString(),materials:'Papel e lápis de cor (exemplo)',activity:'Atividade de demonstração.'});
 add('children_enrollments',{id:'demo-child',church_id:cid,class_id:'demo-class',name:'Criança exemplo — fictícia',guardian_id:'demo-member-8',notes:'Não representa uma criança real.'});
 add('children_guardians',{id:'demo-guardian',church_id:cid,enrollment_id:'demo-child',member_id:'demo-member-8',relationship:'Responsável de exemplo',authorized:1});
 add('service_sectors',{id:'demo-sector',church_id:cid,ministry_id:'demo-min-4',name:'Recepção · exemplo',description:'Orientações fictícias de acolhimento.'});
 add('service_assignments',{id:'demo-service',church_id:cid,schedule_id:'demo-schedule-4',sector_id:'demo-sector',member_id:'demo-member-9',instructions:'Receber os visitantes (exemplo).'});
 add('library_materials',{id:'demo-material',church_id:cid,ministry_id:'demo-min-1',schedule_id:'demo-schedule-1',title:'Tutorial técnico · exemplo',category:'Treinamento',url:'https://www.youtube.com/',description:'Exemplo de material com link externo para a plataforma.',status:'Publicado'});
 add('meetings',{id:'demo-meeting',church_id:cid,ministry_id:'demo-min-0',title:'Alinhamento da equipe · exemplo',start_at:next.toISOString(),location:'Sala de exemplo',agenda:'Organizar as próximas atividades (demonstração).'});
 add('meeting_attendees',{id:'demo-meeting-person',church_id:cid,meeting_id:'demo-meeting',member_id:'demo-member-1'});
 add('meeting_minutes',{id:'demo-minute',church_id:cid,meeting_id:'demo-meeting',decisions:'Registrar referências e organizar o ensaio de demonstração.',responsible_id:'demo-member-1',deadline:next.toISOString().slice(0,10)});
 add('profiles',{id:'demo-visitor',church_id:cid,name:'Visitante de demonstração',email:DEMO_EMAIL,password_hash:DEMO_HASH,role:'Administrador',permissions:'{}',status:'Ativo'});
 add('announcements',{id:'demo-announcement',church_id:cid,title:'Bem-vindo à demonstração',content:'Todos os dados deste ambiente são fictícios. Explore as telas e envie suas sugestões à pessoa que compartilhou o acesso. Este login funciona somente para consulta.',priority:'Importante',author_id:'demo-visitor'});
 add('audit_logs',{id:'demo-audit',church_id:cid,actor_id:'demo-visitor',action:'Ambiente de demonstração preparado',entity:'churches',entity_id:cid,changes:'{"dados":"fictícios"}',created_at:at},false);
 // Under 100 statements. Inserts are idempotent, scoped to the demo tenant,
 // and committed together so concurrent first visits cannot create partial data.
 await db.batch(ops);
}

// Keep the read-only examples useful after their original event has passed.
// Only known synthetic records are moved; real church data and history stay intact.
async function refreshDemoDates(db:D1Database){
 const event=await db.prepare('SELECT start_at FROM events WHERE id=? AND church_id=? AND deleted_at IS NULL').bind('demo-event',DEMO_CHURCH).first<{start_at:string}>();
 if(!event||Date.parse(event.start_at)>Date.now())return;
 const future=new Date();future.setUTCDate(future.getUTCDate()+3);future.setUTCHours(21,0,0,0);
 const delta=future.getTime()-Date.parse(event.start_at),at=new Date().toISOString(),ops:D1PreparedStatement[]=[];
 const sets:[string,string[],string[]][]=[
  ['schedules',Array.from({length:5},(_,i)=>'demo-schedule-'+i),['start_at','end_at','arrival_at']],
  ['meetings',['demo-meeting'],['start_at']],
  ['children_lessons',['demo-lesson'],['start_at']],
  ['dance_presentations',['demo-presentation'],['rehearsal_at']],
  ['experience_availability',['demo-availability'],['start_at','end_at']],
 ];
 for(const [table,ids,fields] of sets){
  for(const id of ids){
   const row=await db.prepare(`SELECT * FROM ${table} WHERE id=? AND church_id=? AND deleted_at IS NULL`).bind(id,DEMO_CHURCH).first<Record<string,any>>();if(!row)continue;
   const values=fields.map(key=>row[key]?new Date(Date.parse(row[key])+delta).toISOString():row[key]);
   ops.push(db.prepare(`UPDATE ${table} SET ${fields.map(key=>key+'=?').join(',')},updated_at=? WHERE id=? AND church_id=? AND EXISTS (SELECT 1 FROM events WHERE id='demo-event' AND church_id=? AND start_at=?)`).bind(...values,at,id,DEMO_CHURCH,DEMO_CHURCH,event.start_at));
  }
 }
 // Advance the anchor last so simultaneous demo logins cannot shift twice.
 ops.push(db.prepare('UPDATE events SET start_at=?,updated_at=? WHERE id=? AND church_id=? AND start_at=?').bind(future.toISOString(),at,'demo-event',DEMO_CHURCH,event.start_at));
 await db.batch(ops);
}
