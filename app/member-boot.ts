type Row=Record<string,any>;
// A church member gets community publications, never operational ministry data.
export async function memberBoot(p:Row,fields:Row,all:any,church:Row){
 const data:Row={user:Object.fromEntries(Object.entries(p).filter(([k])=>k!=='password_hash')),church};
 for(const table of Object.keys(fields))data[table]=[];
 const rows=(table:string)=>all(`SELECT * FROM ${table} WHERE church_id=? AND deleted_at IS NULL`,p.church_id);
 data.members=p.member_id?(await rows('members')).filter((r:Row)=>r.id===p.member_id).map(({notes,...r}:Row)=>r):[];
 data.events=(await rows('events')).filter((r:Row)=>!r.ministry_id);
 data.announcements=(await rows('announcements')).filter((r:Row)=>!r.ministry_id);
 data.meetings=(await rows('meetings')).filter((r:Row)=>r.community_visible===1);
 data.meeting_minutes=(await rows('meeting_minutes')).filter((r:Row)=>r.community_visible===1&&data.meetings.some((m:Row)=>m.id===r.meeting_id));
 data.birthdays=church.birthday_privacy?await all("SELECT id,name,photo,substr(birth_date,6) AS birthday FROM members WHERE church_id=? AND birthday_visible=1 AND status='Ativo' AND deleted_at IS NULL",p.church_id):[];
 data.notifications=await all('SELECT * FROM notifications WHERE church_id=? AND profile_id=? AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 100',p.church_id,p.id);
 data.notifications=data.notifications.filter((n:Row)=>!n.schedule_id&&(!n.event_id||data.events.some((e:Row)=>e.id===n.event_id)));
 data.schedule_summary=[];data.audit_logs=[];return data;
}
