import {createHash,randomBytes} from 'node:crypto';
export async function testOfficial({call,assert:baseAssert,ac,db}){
 let extra=0;const assert=new Proxy(baseAssert,{get(target,key){const value=target[key];return typeof value==='function'?(...args)=>{extra++;return value.apply(target,args);}:value;}});
 const env=globalThis.__churchTestEnv,previous={...env};
 try{
  const demo=await call('auth/demo','POST',{});env.DEMO_ENABLED='false';
  assert.equal((await call('auth/status')).demo_available,false);
  await call('auth/demo','POST',{},undefined,403);
  await call('auth/login','POST',{email:'teste@igrejafamilia.demo',password:'Familia#Teste2026!'},undefined,403);
  const rejected=await call('boot','GET',undefined,demo.cookie,401);assert.ok(rejected.cookie.startsWith('church_session='));
  assert.equal((await call('boot','GET',undefined,ac)).user.role,'Administrador');
  env.CHURCH_GATEWAY_SECRET=randomBytes(32).toString('hex');
  const forwarded={origin:'https://igreja-familia-test.vercel.app','sec-fetch-site':'same-origin','x-church-gateway':env.CHURCH_GATEWAY_SECRET};
  await call('notifications/read','POST',{},ac,403,{...forwarded,'x-church-gateway':'invalid'});
  await call('notifications/read','POST',{},ac,403,{...forwarded,'sec-fetch-site':'cross-site'});
  await call('notifications/read','POST',{},ac,403,{...forwarded,'sec-fetch-site':'none'});
  await call('notifications/read','POST',{},ac,200,forwarded);
  assert.equal((await call('auth/status','GET',undefined,undefined,200,forwarded)).gateway,true);
  assert.equal((await call('auth/status')).gateway,false);
  assert.equal((await call('auth/status')).owner_activation_available,false);
  const token=randomBytes(32).toString('hex');env.OWNER_ACTIVATION_HASH=createHash('sha256').update(token).digest('hex');env.OWNER_ACTIVATION_EMAIL='official-owner@example.test';env.OWNER_ACTIVATION_EXPIRES_AT=new Date(Date.now()+3600000).toISOString();
  const payload={name:'Proprietário de teste oficial',email:env.OWNER_ACTIVATION_EMAIL,token,password:'Senha-oficial-isolada-123!'};
  let status=await call('auth/status');assert.equal(status.owner_activation_available,true);assert.ok(!JSON.stringify(status).includes(payload.email));assert.ok(!JSON.stringify(status).includes(token));
  await call('auth/activate-owner','POST',{...payload,token:'0'.repeat(64)},undefined,403);
  await call('auth/activate-owner','POST',{...payload,email:'another@example.test'},undefined,403);
  await call('auth/activate-owner','POST',{...payload,password:'weak'},undefined,400);
  env.OWNER_ACTIVATION_EXPIRES_AT='2020-01-01T00:00:00Z';await call('auth/activate-owner','POST',payload,undefined,403);assert.equal((await call('auth/status')).owner_activation_available,false);env.OWNER_ACTIVATION_EXPIRES_AT=new Date(Date.now()+3600000).toISOString();
  const activated=await call('auth/activate-owner','POST',{...payload,token:' '+token.toUpperCase()+' '});assert.equal(activated.user.role,'Administrador');assert.equal(activated.user.email,payload.email);assert.ok(activated.cookie);
  const official=await call('boot','GET',undefined,activated.cookie);assert.equal(official.user.demo,false);assert.equal(official.church.id,'church');assert.equal(official.user.role,'Administrador');
  const person=await call('members','POST',{name:'Cadastro oficial isolado',notes:'Operação real somente no teste'},activated.cookie);assert.ok(person.id);
  const full=await call('administrative/overview?month=2026-12','GET',undefined,activated.cookie);assert.equal(full.rights.full,true);
  assert.equal((await call('auth/status')).owner_activation_available,false);await call('auth/activate-owner','POST',payload,undefined,403);
  const login=await call('auth/login','POST',{email:payload.email,password:payload.password});assert.equal(login.user.role,'Administrador');
  const count=db.prepare("SELECT COUNT(*) AS n FROM profiles WHERE church_id='church' AND email=?").get(payload.email).n;
  const next=randomBytes(32).toString('hex');env.OWNER_ACTIVATION_HASH=createHash('sha256').update(next).digest('hex');
  const recovered=await call('auth/activate-owner','POST',{...payload,token:next,password:'Outra-senha-oficial-123!'});assert.equal(recovered.user.id,activated.user.id);assert.equal(db.prepare("SELECT COUNT(*) AS n FROM profiles WHERE church_id='church' AND email=?").get(payload.email).n,count);
  await call('boot','GET',undefined,activated.cookie,401);await call('boot','GET',undefined,recovered.cookie);
  const newLogin=await call('auth/login','POST',{email:payload.email,password:'Outra-senha-oficial-123!'});assert.equal(newLogin.user.role,'Administrador');
  assert.ok(!JSON.stringify(await call('boot','GET',undefined,newLogin.cookie)).includes(next));
 }finally{for(const key of Object.keys(env))if(!Object.hasOwn(previous,key))delete env[key];Object.assign(env,previous);}
 return extra;
}
