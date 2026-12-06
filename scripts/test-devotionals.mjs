export async function testDevotionals({call,assert:baseAssert,ac,nl,pc,changed,db}){
 let extra=0;const assert=new Proxy(baseAssert,{get(target,key){const value=target[key];return typeof value==='function'?(...args)=>{extra++;return value.apply(target,args);}:value;}});
 const mc=changed.cookie,daily=await call('faith/daily','GET',undefined,mc),date=daily.daily.date;
 const payload={reading_date:date,reflection:'Reflexão estritamente privada',application:'Aplicação do meu dia',prayer:'Minha oração pessoal',notes:'Minhas notas particulares',status:'Rascunho',profile_id:'outra-conta'};
 await call('faith/devotionals','GET',undefined,null,401);
 assert.equal((await call('faith/devotionals?date='+date,'GET',undefined,mc)).entry,null);
 const saved=await call('faith/devotionals','POST',payload,mc);
 const user=(await call('boot','GET',undefined,mc)).user;
 assert.equal(saved.entry.profile_id,user.id);assert.equal(saved.entry.reflection,payload.reflection);assert.equal(saved.entry.reference,daily.daily.chapterReference);
 const list=await call('faith/devotionals','GET',undefined,mc);assert.equal(list.entries.length,1);assert.equal(list.entries[0].reading_date,date);assert.ok(!JSON.stringify(list).includes('estritamente privada'));
 for(const cookie of [ac,nl,pc]){assert.equal((await call('faith/devotionals','GET',undefined,cookie)).entries.length,0);assert.equal((await call('faith/devotionals?date='+date,'GET',undefined,cookie)).entry,null);}
 await call('faith/devotionals/'+saved.entry.id,'GET',undefined,ac,404);
 await call('faith/devotionals/'+saved.entry.id,'PATCH',payload,ac,404);
 await call('faith/devotionals','POST',{...payload,updated_at:'versão incorreta'},mc,409);
 const updated=await call('faith/devotionals','POST',{...payload,notes:'Minha edição privada',status:'Concluído',updated_at:saved.entry.updated_at},mc);
 assert.equal(updated.entry.status,'Concluído');assert.equal(updated.entry.notes,'Minha edição privada');assert.notEqual(updated.entry.updated_at,saved.entry.updated_at);
 await call('faith/devotionals','POST',{...payload,updated_at:saved.entry.updated_at},mc,409);
 assert.equal((await call('faith/devotionals?date='+date,'GET',undefined,mc)).entry.notes,'Minha edição privada');
 await call('faith/devotionals','POST',{...payload,reading_date:'2099-01-01'},mc,400);
 await call('faith/devotionals','POST',{...payload,reading_date:'2026-02-30'},mc,400);
 await call('faith/devotionals?date=2026-02-30','GET',undefined,mc,400);
 await call('faith/devotionals?before=inválido','GET',undefined,mc,400);
 await call('faith/devotionals','POST',{...payload,reading_date:'2026-01-01',notes:'x'.repeat(8001)},mc,400);
 await call('faith/devotionals','POST',{reading_date:'2026-01-01',reflection:' ',status:'Rascunho'},mc,400);
 await call('faith/devotionals','POST',{...payload,reading_date:'2026-01-01',status:'Compartilhado'},mc,400);
 // Historical edits and pagination must stay within the current person's account.
 for(let day=1;day<=21;day++)await call('faith/devotionals','POST',{...payload,reading_date:'2026-01-'+String(day).padStart(2,'0')},mc);
 const page1=await call('faith/devotionals','GET',undefined,mc);assert.equal(page1.entries.length,20);assert.ok(page1.next);
 const page2=await call('faith/devotionals?before='+page1.next,'GET',undefined,mc);assert.equal(page2.entries.length,2);assert.equal(page2.next,null);assert.ok(!page2.entries.some(x=>page1.entries.some(y=>x.id===y.id)));
 const old=await call('faith/devotionals?date=2026-01-01','GET',undefined,mc);assert.equal(old.entry.reflection,payload.reflection);
 const logs=db.prepare("SELECT changes FROM audit_logs WHERE entity='faith_devotionals'").all();assert.ok(!JSON.stringify(logs).includes('privada'));assert.ok(!JSON.stringify(logs).includes('oração pessoal'));
 const demo=await call('auth/demo','POST',{});assert.equal((await call('faith/devotionals','GET',undefined,demo.cookie)).entries.length,0);await call('faith/devotionals','POST',payload,demo.cookie,403);
 const churchMember=await call('auth/login','POST',{email:'membroigreja@example.test',password:'Senha-de-teste-123!'});
 await call('faith/devotionals','POST',{...payload,notes:'Devocional do perfil Membro'},churchMember.cookie);
 assert.equal((await call('faith/devotionals?date='+date,'GET',undefined,churchMember.cookie)).entry.notes,'Devocional do perfil Membro');
 assert.equal((await call('faith/devotionals?date='+date,'GET',undefined,mc)).entry.notes,'Minha edição privada');
 return extra;
}
