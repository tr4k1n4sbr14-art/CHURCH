import {DEMO_CHURCH} from './demo';
export async function ensureExperienceDemo(db:D1Database){
 const schedule:any=await db.prepare('SELECT start_at FROM schedules WHERE id=? AND church_id=?').bind('demo-schedule-0',DEMO_CHURCH).first();if(!schedule)return;
 const at=new Date().toISOString(),ops:D1PreparedStatement[]=[];
 const add=(kind:string,values:Record<string,any>)=>{const r={church_id:DEMO_CHURCH,...values,created_at:at,updated_at:at};ops.push(db.prepare(`INSERT OR IGNORE INTO experience_${kind} (${Object.keys(r).join(',')}) VALUES (${Object.keys(r).map(()=>'?').join(',')})`).bind(...Object.values(r)));};
 add('groups',{id:'demo-group-family',ministry_id:null,name:'Família em conexão · exemplo',type:'Pequeno grupo',description:'Grupo fictício para conhecer a experiência de comunhão e acompanhamento.',meeting:'Quarta-feira, às 19h30',location:'Local fictício de demonstração'});
 add('group_members',{id:'demo-group-person',group_id:'demo-group-family',member_id:'demo-member-1',status:'Participante'});
 add('group_members',{id:'demo-group-pending',group_id:'demo-group-family',member_id:'demo-member-2',status:'Solicitado'});
 add('prayers',{id:'demo-prayer',author_id:'demo-visitor',title:'Nossa comunidade · exemplo',content:'Pedido inteiramente fictício para demonstrar o acompanhamento da equipe pastoral.',visibility:'Compartilhado',status:'Em acompanhamento'});
 add('availability',{id:'demo-availability',member_id:'demo-member-1',kind:'Disponível',start_at:schedule.start_at,end_at:new Date(Date.parse(schedule.start_at)+10800000).toISOString()});
 add('preferences',{id:'demo-preference',member_id:'demo-member-1',max_month:3});
 add('feedback',{id:'demo-feedback',schedule_id:'demo-history-0',member_id:'demo-member-1',rating:5,message:'Exemplo fictício: orientações claras e uma boa preparação ajudaram a equipe.'});
 add('registrations',{id:'demo-registration',event_id:'demo-event',member_id:'demo-member-1',status:'Confirmada'});
 for(const [i,title,duration] of [[1,'Acolhimento e oração',10],[2,'Momento de louvor',25],[3,'Mensagem e encerramento',40]] as const)add('run_items',{id:'demo-run-'+i,schedule_id:'demo-schedule-0',title,duration,sort_order:i,notes:'Etapa fictícia para visualizar o roteiro.'});
 await db.batch(ops);
}
