type Row=Record<string,any>;
// Validate the entire selection before adding it to the schedule transaction.
export async function scheduleTeamPlan({p,schedule,id,input,old,all,stmt,fail,at}:any){
 if(!Array.isArray(input)||input.length>500)fail('Selecione uma equipe válida de até 500 participantes.');
 const seen=new Set<string>();
 const choices:Row[]=input;
 for(const value of choices){
  if(!value||typeof value!=='object'||typeof value.member_id!=='string'||seen.has(value.member_id))fail('A equipe contém participante inválido ou repetido.');
  seen.add(value.member_id);
 }
 const [existing,members,links,roles]:Row[][]=await Promise.all([
  old?all('SELECT * FROM schedule_assignments WHERE church_id=? AND schedule_id=? AND deleted_at IS NULL',p.church_id,id):[],
  all('SELECT id,name,status FROM members WHERE church_id=? AND id IN (SELECT value FROM json_each(?)) AND deleted_at IS NULL',p.church_id,JSON.stringify([...seen])),
  all('SELECT member_id FROM ministry_members WHERE church_id=? AND ministry_id=? AND deleted_at IS NULL',p.church_id,schedule.ministry_id),
  all('SELECT id FROM ministry_roles WHERE church_id=? AND ministry_id=? AND deleted_at IS NULL',p.church_id,schedule.ministry_id),
 ]);
 const previousByMember=new Map(existing.map(row=>[row.member_id,row]));
 const membersById=new Map(members.map(row=>[row.id,row]));
 const linked=new Set(links.map(row=>row.member_id)),roleIds=new Set(roles.map(row=>row.id));
 const selected:Row[]=[];
 for(const value of choices){
  const member=membersById.get(value.member_id);
  if(!member)fail('Participante não encontrado. Remova-o da equipe e tente novamente.',404);
  const previous=previousByMember.get(value.member_id);
  const sameMinistry=!!previous&&old.ministry_id===schedule.ministry_id;
  if(member!.status!=='Ativo'&&!sameMinistry)fail(`${member!.name} não está ativo para receber uma nova escala.`);
  if(!sameMinistry&&!linked.has(member!.id))fail(`${member!.name} precisa estar vinculado ao ministério da escala.`);
  const roleId=value.role_id?String(value.role_id):null;
  if(roleId&&!roleIds.has(roleId)&&!(sameMinistry&&previous?.role_id===roleId))fail('A função deve pertencer ao ministério da escala.');
  selected.push({member_id:member!.id,role_id:roleId,previous});
 }
 if(schedule.status==='Publicada'&&!selected.length)fail('Selecione pelo menos um participante para publicar a escala.');
 const ops=[],beforeOps=[];
 for(const assignment of existing)if(!seen.has(assignment.member_id))beforeOps.push(stmt('UPDATE schedule_assignments SET deleted_at=?,updated_at=? WHERE id=? AND church_id=?',at,at,assignment.id,p.church_id));
 for(const row of selected){
  if(!row.previous)ops.push(stmt('INSERT INTO schedule_assignments (id,church_id,schedule_id,member_id,role_id,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)',crypto.randomUUID(),p.church_id,id,row.member_id,row.role_id,'Aguardando confirmação',at,at));
  else if(row.role_id!==row.previous.role_id)ops.push(stmt('UPDATE schedule_assignments SET role_id=?,updated_at=? WHERE id=? AND church_id=?',row.role_id,at,row.previous.id,p.church_id));
 }
 if(selected.length)ops.push(stmt("UPDATE profiles SET role='Integrante',updated_at=? WHERE church_id=? AND member_id IN (SELECT value FROM json_each(?)) AND role='Membro' AND deleted_at IS NULL",at,p.church_id,JSON.stringify([...seen])));
 return {ops,beforeOps,memberIds:[...seen]};
}
