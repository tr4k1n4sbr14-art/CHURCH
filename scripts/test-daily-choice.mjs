import {readFileSync} from 'node:fs';
export async function testDailyChoice({call,assert:baseAssert,ac,nl,pc,vc,changed,mediaCookie,m2,midia,member,db}){
 let extra=0;const assert=new Proxy(baseAssert,{get(target,key){const value=target[key];return typeof value==='function'?(...args)=>{extra++;return value.apply(target,args);}:value;}});
 const mc=changed.cookie,automatic=await call('faith/daily','GET',undefined,mc),date=automatic.daily.date;
 assert.equal(automatic.daily.selection,'automatic');assert.equal(automatic.canChoose,false);
 await call('faith/verse-editor','GET',undefined,mc,403);
 await call('faith/verse-editor','GET',undefined,mediaCookie,403);
 const editor=await call('faith/verse-editor','GET',undefined,pc);assert.equal(editor.books.length,66);assert.ok(editor.books.some(b=>b.id==='GEN'));assert.equal(editor.entry,null);
 await call('faith/verse-editor','GET',undefined,vc);
 const initial=await call('faith/verse-editor?book=PSA&chapter=121','GET',undefined,nl);assert.equal(initial.preview.book,'Salmos');assert.equal(initial.preview.verses.length,8);
 const oldNotes=await call('faith/devotionals?date='+date,'GET',undefined,mc);
 const picked=await call('faith/verse-editor','POST',{reading_date:date,book_id:'PSA',chapter:121,verse:2,text:'Texto adulterado',church_id:'outro'},pc);
 assert.equal(picked.daily.reference,'Salmos 121:2');assert.ok(!picked.daily.text.includes('adulterado'));assert.equal(picked.daily.selection,'leadership');
 const chapter=JSON.parse(readFileSync('public'+picked.daily.path,'utf8'));assert.equal(chapter.verses.find(v=>v.verse===2).text,picked.daily.text);
 for(const cookie of [ac,nl,pc,mc,mediaCookie]){const daily=await call('faith/daily','GET',undefined,cookie);assert.equal(daily.daily.reference,'Salmos 121:2');assert.equal(daily.daily.text,picked.daily.text);}
 assert.equal((await call('faith/devotionals?date='+date,'GET',undefined,mc)).entry.reference,oldNotes.entry.reference);
 const ad=await call('faith/devotionals','POST',{reading_date:date,reflection:'Minha reflexão na leitura escolhida'},ac);assert.equal(ad.entry.reference,'Salmos 121');
 await call('faith/verse-editor','POST',{reading_date:date,book_id:'PSA',chapter:121,verse:3},mc,403);
 await call('faith/verse-editor','POST',{reading_date:date,book_id:'PSA',chapter:121,verse:3,updated_at:'versão antiga'},nl,409);
 await call('faith/verse-editor','POST',{reading_date:date,book_id:'GEN',chapter:999,verse:1,updated_at:picked.updated_at},nl,400);
 await call('faith/verse-editor','POST',{reading_date:date,book_id:'GEN',chapter:1,verse:999,updated_at:picked.updated_at},nl,400);
 await call('faith/verse-editor','POST',{reading_date:'2026-02-30',book_id:'GEN',chapter:1,verse:1},nl,400);
 await call('faith/verse-editor','POST',{reading_date:'2000-01-01',book_id:'GEN',chapter:1,verse:1},nl,400);
 await call('faith/verse-editor?book=INV&chapter=1','GET',undefined,nl,400);
 const tomorrow=new Date(Date.parse(date+'T15:00:00Z')+86400000).toISOString().slice(0,10);
 const future=await call('faith/verse-editor','POST',{reading_date:tomorrow,book_id:'GEN',chapter:1,verse:1},nl);assert.equal(future.daily.reference,'Gênesis 1:1');assert.equal((await call('faith/daily','GET',undefined,mc)).daily.reference,'Salmos 121:2');
 // A ministry function, not a user-supplied role name, enables a deacon.
 const role=await call('ministry_roles','POST',{ministry_id:midia,name:'DIÁCONO'},ac);
 const boot=await call('boot','GET',undefined,ac),membership=boot.ministry_members.find(m=>m.ministry_id===midia&&m.member_id===m2.id);
 await call('ministry_members/'+membership.id,'PATCH',{role_id:role.id},ac);
 assert.equal((await call('faith/daily','GET',undefined,mediaCookie)).canChoose,true);
 const deacon=await call('faith/verse-editor','POST',{reading_date:date,book_id:'JHN',chapter:3,verse:16,updated_at:picked.updated_at},mediaCookie);assert.equal(deacon.daily.reference,'João 3:16');
 assert.equal((await call('faith/daily','GET',undefined,mc)).read,false);
 await call('faith/readings','POST',{},mc);assert.equal((await call('faith/daily','GET',undefined,mc)).read,true);
 await call('faith/readings','POST',{},mc,409);
 await call('ministry_roles/'+role.id,'DELETE',{},ac);assert.equal((await call('faith/daily','GET',undefined,mediaCookie)).canChoose,false);await call('faith/verse-editor','GET',undefined,mediaCookie,403);
 await call('ministry_members/'+membership.id,'PATCH',{role_id:null,position:'Vice-líder'},ac);assert.equal((await call('faith/daily','GET',undefined,mediaCookie)).canChoose,true);
 await call('ministry_members/'+membership.id,'PATCH',{position:'Integrante'},ac);assert.equal((await call('faith/daily','GET',undefined,mediaCookie)).canChoose,false);
 const demo=await call('auth/demo','POST',{});const demoDaily=await call('faith/daily','GET',undefined,demo.cookie);assert.equal(demoDaily.daily.selection,'automatic');assert.equal(demoDaily.canChoose,false);await call('faith/verse-editor','POST',{reading_date:date,book_id:'GEN',chapter:1,verse:1},demo.cookie,403);
 const publicMember=await call('auth/login','POST',{email:'membroigreja@example.test',password:'Senha-de-teste-123!'});assert.equal((await call('faith/daily','GET',undefined,publicMember.cookie)).daily.reference,'João 3:16');
 const oldReadingRef=oldNotes.entry.reference;assert.equal((await call('faith/devotionals?date='+date,'GET',undefined,mc)).entry.reference,oldReadingRef);
 return extra;
}
