export async function testChurchCommunity({call,assert:base,ac,pc,lc,mc,louvor,midia,db}){
 mc=(await call('auth/login','POST',{email:'membroigreja@example.test',password:'Senha-de-teste-123!'})).cookie;
 lc=(await call('auth/login','POST',{email:'leader@example.test',password:'Nova-senha-teste-123!'})).cookie;
 let n=0;const assert=new Proxy(base,{get(t,k){const v=t[k];return typeof v==='function'?(...args)=>{n++;return v.apply(t,args);}:v;}}),prefix='church-community/';
 const newUser=await call('auth/register','POST',{name:'Voluntário comunidade piloto',email:'community-pilot@example.test',password:'Senha-comunidade-piloto-123!',birth_date:'2001-12-07',birthday_visible:true});
 let cookie=newUser.cookie;const person=newUser.user;
 let b=await call('boot','GET',undefined,cookie);assert.equal(b.members[0].birth_date,'2001-12-07');assert.equal(b.members[0].birthday_visible,1);assert.equal(b.birthdays.find(v=>v.id===person.member_id).birthday,'12-07');assert.equal(b.profiles.length,0);assert.equal(b.ministries.length,0);
 await call('auth/register','POST',{name:'Data inválida',email:'invalid-bday@example.test',password:'Senha-comunidade-piloto-123!',birth_date:'2025-02-30'},undefined,400);
 await call('auth/register','POST',{name:'Sem nascimento',email:'empty-bday@example.test',password:'Senha-comunidade-piloto-123!',birth_date:''},undefined,400);
 await call(prefix+'birthday','PATCH',{birth_date:'2001-12-07',birthday_visible:false},cookie);b=await call('boot','GET',undefined,cookie);assert.ok(!b.birthdays.some(v=>v.id===person.member_id));
 for(const c of [cookie,mc]){await call(prefix+'volunteers','GET',undefined,c,403);await call(prefix+'volunteers','POST',{profile_id:person.id,ministry_id:louvor},c,403);await call('profiles/'+person.id,'PATCH',{role:'Administrador'},c,403);await call('ministry_members','POST',{member_id:person.member_id,ministry_id:louvor},c,403);}
 const directory=await call(prefix+'volunteers','GET',undefined,lc);assert.ok(directory.people.some(p=>p.id===person.id));assert.ok(directory.people.every(p=>Object.keys(p).sort().join(',')==='id,name'));
 await call(prefix+'volunteers','POST',{profile_id:person.id,ministry_id:midia},lc,403);
 await call(prefix+'volunteers','POST',{profile_id:person.id,ministry_id:louvor,role_id:(await call('boot','GET',undefined,ac)).ministry_roles.find(r=>r.ministry_id===midia).id},lc,400);
 await call(prefix+'volunteers','POST',{profile_id:person.id,ministry_id:louvor,position:'Administrador'},lc);b=await call('boot','GET',undefined,cookie);assert.equal(b.user.role,'Integrante');assert.equal(b.profiles.length,0);assert.equal(b.members.length,1);assert.ok(b.ministry_members.some(m=>m.member_id===person.member_id&&m.ministry_id===louvor&&m.position==='Integrante'));
 await call(prefix+'volunteers','GET',undefined,cookie,403);await call('profiles/'+person.id,'PATCH',{role:'Administrador'},cookie,403);
 await call(prefix+'volunteers','POST',{profile_id:'demo-admin',ministry_id:louvor},ac,404);
 await call(prefix+'volunteers','POST',{profile_id:person.id,ministry_id:midia,position:'Líder'},pc);assert.equal(db.prepare('SELECT position FROM ministry_members WHERE ministry_id=? AND member_id=? AND deleted_at IS NULL').get(midia,person.member_id).position,'Líder');
 await call('profiles/'+person.id,'PATCH',{role:'Integrante'},pc);cookie=(await call('auth/login','POST',{email:'community-pilot@example.test',password:'Senha-comunidade-piloto-123!'})).cookie;
 await call('ministry_members/'+b.ministry_members.find(m=>m.member_id===person.member_id&&m.ministry_id===louvor).id,'PATCH',{position:'Líder'},lc,403);
 await call(prefix+'volunteers','POST',{profile_id:person.id,ministry_id:louvor,position:'Líder'},ac);
 await call(prefix+'volunteers','POST',{profile_id:person.id,ministry_id:louvor},lc,403);
 await call(prefix+'giving','POST',{pix_key:'donations@example.test',key_type:'E-mail',receiver_name:'FAMILIA IGREJA TESTE',city:'AGUA BOA',enabled:false},cookie,403);
 const settings={pix_key:'donations@example.test',key_type:'E-mail',receiver_name:'FAMILIA IGREJA TESTE',city:'AGUA BOA',message:'Mensagem piloto',enabled:false};await call(prefix+'giving','POST',settings,pc);assert.equal((await call(prefix+'giving','GET',undefined,cookie)).settings,null);
 await call(prefix+'giving','POST',{...settings,enabled:true},ac);const giving=await call(prefix+'giving','GET',undefined,cookie);assert.equal(giving.settings.receiver_name,settings.receiver_name);assert.ok(giving.payload.startsWith('000201'));assert.ok(giving.payload.includes('br.gov.bcb.pix'));assert.ok(giving.payload.includes(settings.pix_key));assert.ok(/6304[A-F0-9]{4}$/.test(giving.payload));assert.ok(db.prepare('SELECT pix_key FROM giving_settings WHERE church_id=?').get('church').pix_key.startsWith('ifenc:v1:'));
 const event=await call('events','POST',{title:'Culto comunidade piloto',type:'Culto',start_at:'2030-12-08T22:00:00Z',location:'Rua da Igreja, Água Boa'},pc);
 await call(prefix+'worship/'+event.id,'POST',{state:'Ao vivo',url:'https://youtube.com/watch?v=pilot'},mc,403);
 await call(prefix+'worship/'+event.id,'POST',{state:'Ao vivo',url:'javascript:alert(1)'},ac,400);
 await call(prefix+'worship/'+event.id,'POST',{state:'Ao vivo',url:'https://youtube.com/watch?v=pilot',message_title:'Mensagem piloto',preacher:'Pregador piloto'},ac);
 let worship=await call(prefix+'worship','GET',undefined,cookie);assert.equal(worship.events.find(e=>e.id===event.id).state,'Ao vivo');
 await call(prefix+'worship/'+event.id,'POST',{state:'Encerrado',url:'https://youtube.com/watch?v=pilot'},ac);worship=await call(prefix+'worship','GET',undefined,cookie);assert.equal(worship.events.find(e=>e.id===event.id).state,'Encerrado');
 await call(prefix+'worship/'+event.id,'POST',{state:'Gravado',recording_url:'https://youtube.com/watch?v=pilot'},pc);await call(prefix+'saved/'+event.id,'POST',{saved:true},cookie);worship=await call(prefix+'worship','GET',undefined,cookie);assert.equal(worship.events.find(e=>e.id===event.id).saved,1);assert.equal((await call(prefix+'worship','GET',undefined,mc)).events.find(e=>e.id===event.id).saved,0);
 await call(prefix+'saved/'+event.id,'POST',{saved:false},cookie);assert.equal((await call(prefix+'worship','GET',undefined,cookie)).events.find(e=>e.id===event.id).saved,0);
 await call(prefix+'campaigns','POST',{title:'Inválida',status:'Ativa'},lc,403);const campaign=await call(prefix+'campaigns','POST',{title:'Cesta piloto',description:'Arroz e óleo',status:'Ativa'},ac);await call(prefix+'items','POST',{campaign_id:campaign.id,name:'Arroz',unit:'pacotes',target:8},pc);let s=await call(prefix+'solidarity','GET',undefined,cookie),item=s.items.find(i=>i.campaign_id===campaign.id);assert.equal(item.delivered,0);
 await call(prefix+'pledges','POST',{item_id:item.id,quantity:9},cookie,409);await call(prefix+'pledges','POST',{item_id:item.id,quantity:3},cookie);s=await call(prefix+'solidarity','GET',undefined,cookie);const q=s.pledges.find(q=>q.item_id===item.id);assert.equal(s.items.find(i=>i.id===item.id).promised,3);assert.equal(s.items.find(i=>i.id===item.id).delivered,0);assert.ok(!(await call(prefix+'solidarity','GET',undefined,mc)).pledges.some(v=>v.id===q.id));
 await call(prefix+'pledges/'+q.id,'PATCH',{status:'Entregue'},cookie,403);await call(prefix+'pledges/'+q.id,'PATCH',{status:'Cancelado'},mc,403);await call(prefix+'pledges/'+q.id,'PATCH',{status:'Entregue'},pc);s=await call(prefix+'solidarity','GET',undefined,cookie);assert.equal(s.items.find(i=>i.id===item.id).delivered,3);assert.equal(s.items.find(i=>i.id===item.id).promised,0);await call(prefix+'pledges/'+q.id,'PATCH',{status:'Entregue'},ac,409);
 await call(prefix+'pledges','POST',{item_id:item.id,quantity:2},cookie);s=await call(prefix+'solidarity','GET',undefined,cookie);const cancel=s.pledges.find(q=>q.status==='Prometido');await call(prefix+'pledges/'+cancel.id,'PATCH',{status:'Cancelado'},cookie);assert.equal((await call(prefix+'solidarity','GET',undefined,cookie)).items.find(i=>i.id===item.id).promised,0);
 await call(prefix+'campaigns/'+campaign.id,'POST',{title:'Cesta piloto',status:'Encerrada'},pc);await call(prefix+'pledges','POST',{item_id:item.id,quantity:1},cookie,409);
 const weeklyConfig={enabled:true,channel_url:'https://www.youtube.com/@familiaigreja-o8t?si=tracking',location:'Rua de teste'};
 await call(prefix+'worship-settings','POST',weeklyConfig,mc,403);await call(prefix+'worship-settings','POST',weeklyConfig,lc,403);
 await call(prefix+'worship-settings','POST',{...weeklyConfig,channel_url:'https://example.test/@fake'},ac,400);
 await call(prefix+'worship-settings','POST',weeklyConfig,pc);
 let weekly=await call(prefix+'worship','GET',undefined,mc);const dates=weekly.events.filter(e=>e.id.startsWith('weekly:'));assert.ok(dates.length>=24);assert.equal(weekly.settings.channel_url,'https://www.youtube.com/@familiaigreja-o8t');
 for(const e of dates){const local=new Date(Date.parse(e.start_at)-4*3600000);assert.equal(local.getUTCDay(),e.title==='QUARTA PROFÉTICA'?3:0);assert.equal(local.getUTCHours(),19);assert.equal(local.getUTCMinutes(),e.title==='QUARTA PROFÉTICA'?30:0);assert.equal(e.location,'Rua de teste');}
 await call(prefix+'worship-settings','POST',weeklyConfig,ac);weekly=await call(prefix+'worship','GET',undefined,mc);assert.equal(weekly.events.filter(e=>e.id.startsWith('weekly:')).length,dates.length);
 const weeklyId=dates[0].id;await call('events/'+weeklyId,'DELETE',{},ac);weekly=await call(prefix+'worship','GET',undefined,mc);assert.ok(!weekly.events.some(e=>e.id===weeklyId));
 const memberAgenda=await call('boot','GET',undefined,mc);assert.ok(memberAgenda.events.some(e=>e.id.startsWith('weekly:')));
 return n;
}
