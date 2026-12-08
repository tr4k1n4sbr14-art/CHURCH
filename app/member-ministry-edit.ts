type Row=Record<string,any>;
// Joins the existing member save transaction. Other ministry memberships stay intact.
export async function memberMinistryEditOps({p,memberId,input,one,stmt,fail,at}:any){
 const global=['Administrador','Pastor'].includes(p.role),leader=global||p.role==='Líder'||p.role==='Vice-líder'&&p.permissions.manage;
 if(!leader)fail('Acesso da liderança.',403);
 if(!input||typeof input!=='object'||Array.isArray(input))fail('Vínculo ministerial inválido.');
 const mid=String(input.ministry_id||''),roleId=String(input.role_id||''),id=String(input.membership_id||''),position=String(input.position||'Integrante');
 if(!mid||!['Integrante','Líder','Vice-líder'].includes(position))fail('Selecione o ministério e um cargo válido.');
 if(!global&&(mid!==p.ministry_id||position!=='Integrante'))fail('O líder pode atribuir funções de voluntário somente ao próprio ministério.',403);
 if(!await one('SELECT id FROM ministries WHERE id=? AND church_id=? AND deleted_at IS NULL',mid,p.church_id))fail('Ministério não encontrado.',404);
 const old=id?await one('SELECT * FROM ministry_members WHERE id=? AND member_id=? AND church_id=? AND deleted_at IS NULL',id,memberId,p.church_id):null;
 if(id&&!old)fail('Vínculo não encontrado.',404);
 if(old&&!global&&(old.ministry_id!==p.ministry_id||old.position!=='Integrante'))fail('Apenas a administração altera o vínculo de uma liderança.',403);
 if(roleId&&!await one('SELECT id FROM ministry_roles WHERE id=? AND ministry_id=? AND church_id=? AND deleted_at IS NULL',roleId,mid,p.church_id))fail('A função deve pertencer ao ministério selecionado.');
 const existing=await one('SELECT * FROM ministry_members WHERE member_id=? AND ministry_id=? AND church_id=? AND deleted_at IS NULL',memberId,mid,p.church_id);
 if(old&&existing&&existing.id!==old.id)fail('Este integrante já possui vínculo com o ministério selecionado.',409);
 const target=old||existing;
 if(target&&!global&&target.position!=='Integrante')fail('Apenas a administração altera o vínculo de uma liderança.',403);
 const ops=[target?stmt('UPDATE ministry_members SET ministry_id=?,role_id=?,position=?,updated_at=? WHERE id=? AND church_id=?',mid,roleId||null,position,at,target.id,p.church_id):stmt('INSERT INTO ministry_members (id,church_id,ministry_id,member_id,role_id,position,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)',crypto.randomUUID(),p.church_id,mid,memberId,roleId||null,position,at,at)];
 const elevated=global&&['Líder','Vice-líder'].includes(position);
 ops.push(stmt("UPDATE profiles SET role=CASE WHEN role IN ('Administrador','Pastor') THEN role WHEN ?=1 THEN ? WHEN role='Membro' THEN 'Integrante' ELSE role END,ministry_id=CASE WHEN role NOT IN ('Administrador','Pastor') AND ?=1 THEN ? WHEN role IN ('Líder','Vice-líder') AND ministry_id=? AND ?=1 THEN NULL ELSE ministry_id END,updated_at=? WHERE member_id=? AND church_id=? AND deleted_at IS NULL",elevated?1:0,position,elevated?1:0,mid,old?.ministry_id||'',global&&!elevated&&!!old&&old.position!=='Integrante'?1:0,at,memberId,p.church_id));
 // When replacing an old leadership assignment with a volunteer assignment,
 // revoke only that ministry's leadership profile; never touch administrative roles.
 if(global&&!elevated&&old&&old.position!=='Integrante')ops.unshift(stmt("UPDATE profiles SET role='Integrante',ministry_id=NULL,updated_at=? WHERE member_id=? AND church_id=? AND ministry_id=? AND role IN ('Líder','Vice-líder')",at,memberId,p.church_id,old.ministry_id));
 return ops;
}
