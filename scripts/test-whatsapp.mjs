import {createHmac,randomBytes} from 'node:crypto';
export async function testWhatsApp({call,assert:base,ac,db,route}){
 let checks=0;const assert=new Proxy(base,{get(t,k){const v=t[k];return typeof v==='function'?(...a)=>{checks++;return v.apply(t,a);}:v;}});
 const env=globalThis.__churchTestEnv,previous={...env},secret=randomBytes(16).toString('hex'),verify=randomBytes(24).toString('hex');
 const hook=async(raw,{method='POST',signature,query='',expected=200}={})=>{const res=await route[method](new Request('https://church.test/api/whatsapp/webhook'+query,{method,headers:method==='GET'?{}:{'Content-Type':'application/json',...(signature?{'x-hub-signature-256':signature}:{})},...(method==='GET'?{}:{body:raw})}));assert.equal(res.status,expected);return res;};
 const signature=raw=>'sha256='+createHmac('sha256',secret).update(raw).digest('hex');
 const send=async(body,expected=200)=>{const raw=JSON.stringify(body);return hook(raw,{signature:signature(raw),expected});};
 try{
  delete env.WHATSAPP_VERIFY_TOKEN;await hook(undefined,{method:'GET',query:'?hub.mode=subscribe&hub.challenge=123&hub.verify_token='+verify,expected:503});
  env.WHATSAPP_VERIFY_TOKEN=verify;const challenge=await hook(undefined,{method:'GET',query:'?hub.mode=subscribe&hub.challenge=123456789&hub.verify_token='+verify});assert.equal(await challenge.text(),'123456789');assert.match(challenge.headers.get('content-type'),/text\/plain/);assert.equal(challenge.headers.get('set-cookie'),null);
  await hook(undefined,{method:'GET',query:'?hub.mode=subscribe&hub.challenge=123&hub.verify_token=wrong',expected:403});
  await hook('{}',{expected:403});await hook('{}',{signature:'sha256='+'0'.repeat(64),expected:503});
  const password='Webhook-admin-isolado-123!';await call('profiles','POST',{name:'Administrador webhook piloto',email:'webhook-admin@example.test',password,role:'Administrador',status:'Ativo',permissions:{}},ac);const login=await call('auth/login','POST',{email:'webhook-admin@example.test',password}),cookie=login.cookie;
  await call('whatsapp/settings','GET',undefined,undefined,401);
  const settings={app_id:'1688595012896073',waba_id:'1111122222',phone_number_id:'3333344444',app_secret:secret,current_password:password};
  await call('whatsapp/settings','POST',{...settings,current_password:'errada'},cookie,403);await call('whatsapp/settings','POST',{...settings,waba_id:'invalido'},cookie,400);
  await call('whatsapp/settings','POST',settings,cookie);
  assert.ok(db.prepare("SELECT settings FROM whatsapp_settings WHERE church_id='church'").get().settings.startsWith('ifenc:v1:'));
  const view=await call('whatsapp/settings','GET',undefined,cookie);assert.equal(view.app_secret_configured,true);assert.equal(view.verify_token_configured,true);assert.ok(!JSON.stringify(view).includes(secret));assert.ok(!JSON.stringify(view).includes(verify));
  const demo=await call('auth/demo','POST',{});await call('whatsapp/settings','GET',undefined,demo.cookie,403);
  const before=db.prepare('SELECT COUNT(*) AS n FROM whatsapp_events').get().n;
  const payload={object:'whatsapp_business_account',entry:[{id:settings.waba_id,changes:[{field:'messages',value:{metadata:{phone_number_id:settings.phone_number_id},messages:[{id:'wamid.webhook-test-1',from_user_id:'business-scoped-user-pilot',type:'text',text:{body:'Conteúdo privado fictício'}}],statuses:[{id:'wamid.outgoing-pilot',status:'delivered',recipient_id:'5555000000000'}]}}]}]};
  const raw=JSON.stringify(payload);await hook(raw,{signature:'sha256='+'0'.repeat(64),expected:403});assert.equal(db.prepare('SELECT COUNT(*) AS n FROM whatsapp_events').get().n,before);
  const received=await hook(raw,{signature:signature(raw)});assert.equal(await received.text(),'EVENT_RECEIVED');assert.equal(db.prepare('SELECT COUNT(*) AS n FROM whatsapp_events').get().n,before+2);
  await send(payload);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM whatsapp_events').get().n,before+2);
  assert.ok(db.prepare("SELECT payload FROM whatsapp_events WHERE kind='message'").get().payload.startsWith('ifenc:v1:'));assert.ok(!JSON.stringify(db.prepare('SELECT * FROM whatsapp_events').all()).includes('Conteúdo privado fictício'));
  const other=structuredClone(payload);other.entry[0].id='9999999999';await send(other);other.entry[0].id=settings.waba_id;other.entry[0].changes[0].value.metadata.phone_number_id='9999999999';await send(other);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM whatsapp_events').get().n,before+2);
  const updated=structuredClone(payload);updated.entry[0].changes[0].value.messages=[];updated.entry[0].changes[0].value.statuses[0].status='read';await send(updated);assert.equal(db.prepare("SELECT COUNT(*) AS n FROM whatsapp_events WHERE status='read'").get().n,1);
  await send({object:'wrong',entry:[]},400);await send({object:'whatsapp_business_account',entry:[null,{id:settings.waba_id,changes:[null]}]});
  await hook('{',{signature:signature('{'),expected:400});await hook('x'.repeat(3145729),{signature:'sha256='+'0'.repeat(64),expected:413});
  const many=structuredClone(payload);many.entry[0].changes[0].value.statuses=[];many.entry[0].changes[0].value.messages=Array.from({length:201},(_,i)=>({id:'wamid.batch-pilot-'+i,type:'text',from_user_id:'pilot-batch',text:{body:'Registro sintético '+i}}));
  const batch=env.DB.batch;let n=0;env.DB.batch=(ops)=>{if(++n===2)throw Error('simulated storage failure');return batch(ops);};try{await send(many,500);}finally{env.DB.batch=batch;}
  await send(many);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM whatsapp_events').get().n,before+204);
  const final=await call('whatsapp/settings','GET',undefined,cookie);assert.ok(final.last_received_at);assert.equal(final.counts.filter(r=>r.kind==='message').reduce((sum,r)=>sum+r.count,0),202);
 }finally{for(const k of Object.keys(env))if(!Object.hasOwn(previous,k))delete env[k];Object.assign(env,previous);}
 return checks;
}
