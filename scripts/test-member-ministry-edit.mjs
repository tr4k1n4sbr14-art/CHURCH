export async function testMemberMinistryEdit({call,assert:base,ac,pc,louvor,midia,db}){
 let n=0;const assert=new Proxy(base,{get(t,k){const v=t[k];return typeof v==='function'?(...args)=>{n++;return v.apply(t,args);}:v;}});
 const lc=(await call('auth/login','POST',{email:'leader@example.test',password:'Nova-senha-teste-123!'})).cookie,member=await call('members','POST',{name:'Integrante editor piloto'},ac),roles=(await call('boot','GET',undefined,ac)).ministry_roles,role=roles.find(r=>r.ministry_id===louvor).id,wrong=roles.find(r=>r.ministry_id===midia).id;
 await call('members/'+member.id,'PATCH',{name:'Nome que não deve salvar',ministry_assignment:{ministry_id:louvor,role_id:wrong,position:'Integrante'}},ac,400);
 assert.equal(db.prepare('SELECT name FROM members WHERE id=?').get(member.id).name,'Integrante editor piloto');assert.equal(db.prepare('SELECT count(*) AS n FROM ministry_members WHERE member_id=?').get(member.id).n,0);
 await call('members/'+member.id,'PATCH',{name:'Integrante editado',ministry_assignment:{ministry_id:louvor,role_id:role,position:'Integrante'}},ac);
 let links=db.prepare('SELECT * FROM ministry_members WHERE member_id=? AND deleted_at IS NULL').all(member.id);assert.equal(links.length,1);assert.equal(links[0].role_id,role);const membership=links[0].id;
 await call('members/'+member.id,'PATCH',{ministry_assignment:{membership_id:membership,ministry_id:louvor,role_id:'',position:'Integrante'}},lc);assert.equal(db.prepare('SELECT role_id FROM ministry_members WHERE id=?').get(membership).role_id,null);
 await call('members/'+member.id,'PATCH',{ministry_assignment:{membership_id:membership,ministry_id:midia,position:'Integrante'}},lc,403);
 await call('members/'+member.id,'PATCH',{ministry_assignment:{membership_id:membership,ministry_id:louvor,position:'Líder'}},lc,403);
 await call('members/'+member.id,'PATCH',{ministry_assignment:{ministry_id:midia,role_id:wrong,position:'Integrante'}},pc);links=db.prepare('SELECT * FROM ministry_members WHERE member_id=? AND deleted_at IS NULL').all(member.id);assert.equal(links.length,2);
 await call('members/'+member.id,'PATCH',{status:'Ativo',ministry_assignment:{membership_id:membership,ministry_id:louvor,role_id:role,position:'Integrante'}},lc);
 await call('members/'+member.id,'PATCH',{status:'Inativo',ministry_assignment:{membership_id:membership,ministry_id:louvor,role_id:role,position:'Integrante'}},lc,403);
 await call('members/'+member.id,'PATCH',{ministry_assignment:{membership_id:membership,ministry_id:midia,role_id:wrong,position:'Integrante'}},ac,409);assert.equal(db.prepare('SELECT ministry_id FROM ministry_members WHERE id=?').get(membership).ministry_id,louvor);
 const profile=await call('profiles','POST',{name:'Conta editor piloto',email:'member-editor@example.test',password:'Senha-editor-piloto-123!',role:'Membro',member_id:member.id},ac),mc=(await call('auth/login','POST',{email:'member-editor@example.test',password:'Senha-editor-piloto-123!'})).cookie;
 await call('members/'+member.id,'PATCH',{ministry_assignment:{membership_id:membership,ministry_id:louvor,position:'Integrante'}},mc,403);
 await call('members/'+member.id,'PATCH',{ministry_assignment:{membership_id:membership,ministry_id:louvor,position:'Líder'}},pc);let p=db.prepare('SELECT role,ministry_id FROM profiles WHERE id=?').get(profile.id);assert.equal(p.role,'Líder');assert.equal(p.ministry_id,louvor);
 await call('members/'+member.id,'PATCH',{ministry_assignment:{membership_id:membership,ministry_id:louvor,position:'Integrante'}},lc,403);
 await call('members/'+member.id,'PATCH',{ministry_assignment:{membership_id:membership,ministry_id:louvor,position:'Integrante'}},pc);p=db.prepare('SELECT role,ministry_id FROM profiles WHERE id=?').get(profile.id);assert.equal(p.role,'Integrante');assert.equal(p.ministry_id,null);assert.equal(db.prepare('SELECT count(*) AS n FROM ministry_members WHERE member_id=? AND deleted_at IS NULL').get(member.id).n,2);
 await call('members/'+member.id,'PATCH',{ministry_assignment:{membership_id:membership,ministry_id:louvor,position:'Integrante'}},mc,403);
 const protectedMember=await call('members','POST',{name:'Administrador vinculado piloto'},ac),protectedProfile=await call('profiles','POST',{name:'Admin editor piloto',email:'admin-editor@example.test',password:'Senha-editor-piloto-123!',role:'Administrador',member_id:protectedMember.id},ac);
 await call('members/'+protectedMember.id,'PATCH',{ministry_assignment:{ministry_id:louvor,position:'Líder'}},ac);assert.equal(db.prepare('SELECT role FROM profiles WHERE id=?').get(protectedProfile.id).role,'Administrador');
 return n;
}
