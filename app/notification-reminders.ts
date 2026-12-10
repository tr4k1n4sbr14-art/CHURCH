import {ensureWeeklyWorship} from './weekly-worship';
import {brazilDate} from './bible-plan';
type Row=Record<string,any>;
const zone='America/Cuiaba';
export const churchDate=(date:Date)=>new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
export function notificationKind(n:Row){return n.id?.startsWith('bible-day:')?'bible':n.schedule_id?'schedule':n.event_id?'event':'important';}
export async function importantReminders(ctx:any,clock=new Date(),profileId?:string){
 const {all,one,stmt,db}=ctx,at=clock.toISOString(),today=churchDate(clock),tomorrow=churchDate(new Date(clock.getTime()+86400000)),hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',hourCycle:'h23'}).format(clock));
 // Also maintain the rolling agenda when nobody opens the app.
 await ensureWeeklyWorship('church',ctx);
 const profiles=(await all("SELECT id,member_id FROM profiles WHERE church_id='church' AND status='Ativo' AND deleted_at IS NULL")).filter((p:Row)=>!profileId||p.id===profileId);
 const ops:any[]=[];
 const add=(id:string,profile:string,title:string,content:string,schedule:string|null=null,event:string|null=null)=>ops.push(stmt('INSERT OR IGNORE INTO notifications (id,church_id,profile_id,title,content,schedule_id,event_id,important,created_at,updated_at) VALUES (?,?,?,?,?,?,?,1,?,?)',id,'church',profile,title,content,schedule,event,at,at));
 if(hour>=7&&hour<22){
  const readingDate=brazilDate(clock),readers=await all("SELECT profile_id FROM faith_readings WHERE church_id='church' AND reading_date=? AND deleted_at IS NULL",readingDate),read=new Set(readers.map((r:Row)=>r.profile_id));
  for(const p of profiles)if(!read.has(p.id))add(`bible-day:${p.id}:${readingDate}`,p.id,'Bíblia diária','Separe um momento para ler a Bíblia diária e fazer seu devocional. Abra a leitura de hoje.');
 }
 const events=await all("SELECT id,title,type,start_at FROM events WHERE church_id='church' AND ministry_id IS NULL AND deleted_at IS NULL AND julianday(start_at)>julianday(?) AND julianday(start_at)<julianday(?)",at,tomorrow+'T23:59:59-04:00');
 for(const event of events){
  const day=churchDate(new Date(event.start_at)),stage=day===today?'today':day===tomorrow?'before':null;if(!stage)continue;
  const time=new Date(event.start_at).toLocaleTimeString('pt-BR',{timeZone:zone,hour:'2-digit',minute:'2-digit'});
  for(const p of profiles)add(`event-reminder:${p.id}:${event.id}:${event.start_at}:${stage}`,p.id,event.type==='Culto'?(stage==='today'?'O culto é hoje':'Amanhã temos culto'):(stage==='today'?'O evento é hoje':'Amanhã temos evento'),`${event.title} · ${stage==='today'?'hoje':'amanhã'}, às ${time}. Horário de Água Boa (MT).`,null,event.id);
 }
 const schedules=await all("SELECT s.id,s.title,s.start_at,p.id AS profile_id,a.status FROM schedules s JOIN schedule_assignments a ON a.schedule_id=s.id AND a.church_id=s.church_id JOIN profiles p ON p.member_id=a.member_id AND p.church_id=s.church_id WHERE s.church_id='church' AND s.status='Publicada' AND s.deleted_at IS NULL AND julianday(s.start_at)>julianday(?) AND a.deleted_at IS NULL AND a.status IN ('Aguardando confirmação','Confirmado') AND p.status='Ativo' AND p.role!='Membro' AND p.deleted_at IS NULL AND (p.role IN ('Administrador','Pastor') OR p.role='Integrante' AND EXISTS (SELECT 1 FROM ministry_members mm WHERE mm.church_id=s.church_id AND mm.member_id=p.member_id AND mm.ministry_id=s.ministry_id AND mm.deleted_at IS NULL) OR p.role IN ('Líder','Vice-líder') AND p.ministry_id=s.ministry_id)",at);
 const invitations=await all("SELECT profile_id,schedule_id FROM notifications WHERE church_id='church' AND schedule_id IS NOT NULL AND title IN ('Nova escala publicada','Escala atualizada','Você foi escalado','Convite para confirmar escala') AND deleted_at IS NULL");
 for(const s of schedules.filter((r:Row)=>!profileId||r.profile_id===profileId)){
  const waiting=s.status==='Aguardando confirmação',day=churchDate(new Date(s.start_at)),stage=day===today?'today':day===tomorrow?'before':null;
  if(waiting&&!invitations.some((n:Row)=>n.profile_id===s.profile_id&&n.schedule_id===s.id))add(`scale-invite:${s.profile_id}:${s.id}:${s.start_at}`,s.profile_id,'Convite para confirmar escala',`${s.title}. Informe se poderá participar.`,s.id);
  if(stage){const time=new Date(s.start_at).toLocaleTimeString('pt-BR',{timeZone:zone,hour:'2-digit',minute:'2-digit'});add(`schedule-reminder:${s.profile_id}:${s.id}:${s.start_at}:${stage}`,s.profile_id,waiting?'Confirme sua participação na escala':stage==='today'?'Sua escala é hoje':'Sua escala é amanhã',`${s.title} · ${stage==='today'?'hoje':'amanhã'}, às ${time}. ${waiting?'Confirme sua presença ou avise se não poderá participar.':'Confira as orientações da sua equipe.'}`,s.id);}
 }
 for(let i=0;i<ops.length;i+=100)await db().batch(ops.slice(i,i+100));
 return ops.length;
}
export async function reminderStillRelevant(n:Row,p:Row,one:any,clock=new Date()){
 if(['reminder:','push-day:','invitation:'].some(prefix=>n.id?.startsWith(prefix)))return false;
 if(n.id?.startsWith('bible-day:')){const date=n.id.slice(-10);return date===brazilDate(clock)&&!await one('SELECT id FROM faith_readings WHERE church_id=? AND profile_id=? AND reading_date=? AND deleted_at IS NULL',n.church_id,n.profile_id,date);}
 if(n.id?.startsWith('event-reminder:')||n.event_id&&['Novo evento','Evento atualizado'].includes(n.title)){const e=await one('SELECT start_at FROM events WHERE church_id=? AND id=? AND deleted_at IS NULL',n.church_id,n.event_id);return !!e&&Date.parse(e.start_at)>clock.getTime()&&(!n.id.startsWith('event-reminder:')||n.id.includes(':'+e.start_at+':'));}
 if(n.id?.startsWith('schedule-reminder:')||n.id?.startsWith('scale-invite:')||n.schedule_id&&['Nova escala publicada','Escala atualizada','Você foi escalado'].includes(n.title)){if(p.role==='Membro')return false;const s=await one("SELECT s.start_at,a.status FROM schedules s JOIN schedule_assignments a ON a.church_id=s.church_id AND a.schedule_id=s.id JOIN profiles p ON p.member_id=a.member_id AND p.church_id=s.church_id WHERE s.church_id=? AND s.id=? AND p.id=? AND s.status='Publicada' AND s.deleted_at IS NULL AND a.deleted_at IS NULL AND a.status IN ('Aguardando confirmação','Confirmado')",n.church_id,n.schedule_id,p.id);return !!s&&Date.parse(s.start_at)>clock.getTime()&&(!n.id.startsWith('schedule-reminder:')&&!n.id.startsWith('scale-invite:')||n.id.includes(':'+s.start_at))&&(!['Confirme sua participação na escala','Convite para confirmar escala'].includes(n.title)||s.status==='Aguardando confirmação');}
 return true;
}
