type Row=Record<string,any>;
export function scheduleIndex(data:Row){
 const teams=new Map<string,Row[]>(),stats=new Map<string,Row>(),materials=new Map<string,number>(),checklists=new Map<string,Row[]>(),own=new Set<string>();
 for(const a of data.schedule_assignments||[]){
  if(a.deleted_at)continue;
  const scheduleId=a.schedule_id;
  const team=teams.get(scheduleId)||[];team.push(a);teams.set(scheduleId,team);
  const count=stats.get(scheduleId)||{total:0,confirmed:0,pending:0,unavailable:0};
  count.total++;if(['Confirmado','Presente'].includes(a.status))count.confirmed++;if(a.status==='Aguardando confirmação')count.pending++;if(a.status==='Não poderá comparecer')count.unavailable++;stats.set(scheduleId,count);
  if(a.member_id===data.user.member_id)own.add(scheduleId);
 }
 for(const row of data.schedule_summary||[])stats.set(row.schedule_id,row);
 for(const key of ['library_materials','schedule_songs','dance_presentations'])for(const row of data[key]||[])if(!row.deleted_at&&row.schedule_id)materials.set(row.schedule_id,(materials.get(row.schedule_id)||0)+1);
 for(const row of data.operational_checklists||[]){if(row.deleted_at)continue;const list=checklists.get(row.schedule_id)||[];list.push(row);checklists.set(row.schedule_id,list);}
 return {teams,stats,materials,checklists,own,members:new Map<string,Row>((data.members||[]).map((m:Row)=>[m.id,m])),ministries:new Map<string,Row>((data.ministries||[]).map((m:Row)=>[m.id,m]))};
}
