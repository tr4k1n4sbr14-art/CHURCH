type Row=Record<string,any>;
// Validate the entire selection before adding it to the schedule transaction.
export async function scheduleTeamPlan({p,schedule,id,input,old,all,one,stmt,fail,at}:any){
 if(!Array.isArray(input)||input.length>500)fail('Selecione uma equipe válida de até 500 participantes.');
 const existing:Row[]=old?await all('SELECT * FROM schedule_assignments WHERE church_id=? AND schedule_id=? AND deleted_at IS NULL',p.church_id,id):[],seen=new Set<string>(),selected:Row[]=[];
 for(const value of input){
  if(!value||typeof value!=='object'||typeof value.member_id!=='string'||seen.has(value.member_id))fail('A equipe contém participante inválido ou repetido.');seen.add(value.member_id);
  const member=await one('SELECT id,name,status FROM members WHERE id=? AND church_id=? AND deleted_at IS NULL',value.member_id,p.church_id);if(!member)fail('Participante não encontrado.',404);
  const previous=existing.find(a=>a.member_id===member.id);if(member.status!=='Ativo'&&!previous)fail(`${member.name} não está ativo para receber uma nova escala.`);
  if(!await one('SELECT id FROM ministry_members WHERE church_id=? AND member_id=? AND ministry_id=? AND deleted_at IS NULL',p.church_id,member.id,schedule.ministry_id))fail(`${member.name} precisa estar vinculado ao ministério da escala.`);
  const roleId=value.role_id?String(value.role_id):null;if(roleId&&!await one('SELECT id FROM ministry_roles WHERE id=? AND church_id=? AND ministry_id=? AND deleted_at IS NULL',roleId,p.church_id,schedule.ministry_id))fail('A função deve pertencer ao ministério da escala.');
  selected.push({member_id:member.id,role_id:roleId,previous});
 }
 if(schedule.status==='Publicada'&&!selected.length)fail('Selecione pelo menos um participante para publicar a escala.');
 const ops=[],beforeOps=[];
 for(const assignment of existing)if(!seen.has(assignment.member_id))beforeOps.push(stmt('UPDATE schedule_assignments SET deleted_at=?,updated_at=? WHERE id=? AND church_id=?',at,at,assignment.id,p.church_id));
 for(const row of selected)ops.push(row.previous?stmt('UPDATE schedule_assignments SET role_id=?,updated_at=? WHERE id=? AND church_id=?',row.role_id,at,row.previous.id,p.church_id):stmt('INSERT INTO schedule_assignments (id,church_id,schedule_id,member_id,role_id,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)',crypto.randomUUID(),p.church_id,id,row.member_id,row.role_id,'Aguardando confirmação',at,at));
 for(const row of selected)ops.push(stmt("UPDATE profiles SET role='Integrante',updated_at=? WHERE church_id=? AND member_id=? AND role='Membro' AND deleted_at IS NULL",at,p.church_id,row.member_id));
 return {ops,beforeOps,memberIds:selected.map(r=>r.member_id)};
}
