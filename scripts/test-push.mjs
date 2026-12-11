import {createHmac,randomBytes,randomUUID} from 'node:crypto';
import * as webpush from 'web-push';
import {relayAuth,sendPushBatch,pushDestination} from '../services/push-relay.mjs';
export async function testPush({call,assert:base,ac,db,route}){
 let checks=0;const assert=new Proxy(base,{get(t,k){const v=t[k];return typeof v==='function'?(...args)=>{checks++;return v.apply(t,args);}:v;}}),env=globalThis.__churchTestEnv,previous={...env},originalFetch=globalThis.fetch;
 const vapid=webpush.generateVAPIDKeys(),subscriber=webpush.generateVAPIDKeys(),subscription={endpoint:'https://fcm.googleapis.com/fcm/send/synthetic-push-test',keys:{p256dh:subscriber.publicKey,auth:randomBytes(16).toString('base64url')}};
 const settle=async()=>{while(globalThis.__churchBackground?.length)await Promise.all(globalThis.__churchBackground.splice(0));};
 await settle();
 try{
  env.PUSH_VAPID_PUBLIC_KEY=vapid.publicKey;env.PUSH_RELAY_SECRET=randomBytes(48).toString('hex');env.PUSH_RELAY_URL='https://familiaigreja-eta.vercel.app/push-relay';
  let relayStatus=201,received=[];
  globalThis.fetch=async(url,options)=>{assert.equal(url,env.PUSH_RELAY_URL);assert.equal(options.redirect,'manual');relayAuth(options.body,Object.fromEntries(new Headers(options.headers)),env.PUSH_RELAY_SECRET);const body=JSON.parse(options.body);received.push(...body.deliveries);return Response.json({results:body.deliveries.map(d=>({id:d.id,status:relayStatus}))});};
  const person=await call('auth/register','POST',{name:'Pessoa push piloto',email:'push-person@example.test',password:'Senha-push-piloto-123!'}),cookie=person.cookie;await settle();
  await call('push/installation-guide','POST',{},undefined,401);
  assert.equal((await call('push/installation-guide','POST',{},cookie)).show,true);
  assert.equal((await call('push/installation-guide','POST',{},cookie)).show,false);
  const reentry=await call('auth/login','POST',{email:'push-person@example.test',password:'Senha-push-piloto-123!'});
  assert.equal((await call('push/installation-guide','POST',{},reentry.cookie)).show,false);
  assert.equal((await call('push/installation-guide','POST',{},ac)).show,false);
  await call('push/status','GET',undefined,undefined,401);
  const status=await call('push/status','GET',undefined,cookie);assert.equal(status.configured,true);assert.equal(status.public_key,vapid.publicKey);assert.ok(!JSON.stringify(status).includes(env.PUSH_RELAY_SECRET));
  await call('push/subscriptions','POST',{subscription:{...subscription,endpoint:'https://127.0.0.1/private'}},cookie,400);await call('push/subscriptions','POST',{subscription:{...subscription,keys:{p256dh:'bad',auth:'bad'}}},cookie,400);
  await call('push/subscriptions','POST',{subscription,label:'Android piloto'},cookie);await settle();
  const saved=db.prepare('SELECT * FROM push_subscriptions WHERE profile_id=?').get(person.user.id);assert.ok(saved.subscription.startsWith('ifenc:v1:'));assert.ok(!saved.subscription.includes(subscription.endpoint));
  assert.equal((await call('push/current','POST',{endpoint:subscription.endpoint},cookie)).active,true);await settle();
  const another=await call('auth/login','POST',{email:'public-member@example.test',password:'Senha-publica-isolada-123!'});await settle();await call('push/subscriptions','DELETE',{endpoint:subscription.endpoint},another.cookie,404);
  const before=received.length,sentBefore=db.prepare("SELECT COUNT(*) AS n FROM push_outbox WHERE status='sent'").get().n;
  await call('announcements','POST',{title:'Aviso comum do piloto',content:'Sem push',priority:'Normal'},ac);await settle();assert.equal(received.length,before);
  await call('announcements','POST',{title:'Aviso reservado piloto',content:'Detalhe confidencial fictício',priority:'Urgente'},ac);await settle();assert.equal(received.length,before+1);assert.ok(!JSON.stringify(received).includes('Detalhe confidencial fictício'));assert.equal(db.prepare("SELECT COUNT(*) AS n FROM push_outbox WHERE status='sent'").get().n,sentBefore+1);
  assert.equal((await call('push/test','POST',{endpoint:subscription.endpoint},cookie)).delivery,'sent');await settle();assert.equal(received.length,before+2);
  relayStatus=410;assert.equal((await call('push/test','POST',{endpoint:subscription.endpoint},cookie)).delivery,'expired');await settle();assert.equal(db.prepare('SELECT active FROM push_subscriptions WHERE id=?').get(saved.id).active,0);
  relayStatus=503;await call('push/subscriptions','POST',{subscription,label:'Android piloto'},cookie);await settle();assert.equal((await call('push/test','POST',{endpoint:subscription.endpoint},cookie)).delivery,'pending');await settle();assert.ok(db.prepare("SELECT COUNT(*) AS n FROM push_outbox WHERE status='pending'").get().n>0);
  relayStatus=201;db.prepare("UPDATE push_outbox SET next_attempt_at='2020-01-01T00:00:00.000Z' WHERE status='pending'").run();await call('push/current','POST',{endpoint:subscription.endpoint},cookie);await settle();assert.equal(db.prepare("SELECT COUNT(*) AS n FROM push_outbox WHERE status='pending'").get().n,0);
  await call('push/subscriptions','DELETE',{endpoint:subscription.endpoint},cookie);await settle();const paused=received.length;await call('announcements','POST',{title:'Aviso após pausa piloto',content:'Não deve enviar',priority:'Importante'},ac);await settle();assert.equal(received.length,paused);
  await call('push/subscriptions','POST',{subscription},cookie);await settle();
  const upcoming=await call('events','POST',{title:'Culto lembrete push piloto',type:'Culto',start_at:new Date(Date.now()+12*3600000).toISOString(),location:'Templo piloto'},ac);await settle();
  const cronRaw='{}',cronTime=String(Date.now()),cronNonce=randomUUID(),cronSignature=createHmac('sha256',env.PUSH_RELAY_SECRET).update(cronTime+'.'+cronNonce+'.'+cronRaw).digest('hex');
  const cronRequest=()=>new Request('https://church.test/api/push/dispatch',{method:'POST',headers:{'Content-Type':'application/json','x-push-timestamp':cronTime,'x-push-nonce':cronNonce,'x-push-signature':cronSignature},body:cronRaw});
  assert.equal((await route.POST(cronRequest())).status,200);assert.equal((await route.POST(cronRequest())).status,200);assert.equal(db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE profile_id=? AND event_id=? AND id LIKE 'event-reminder:%'").get(person.user.id,upcoming.id).n,1);
  await call('auth/logout','POST',{push_endpoint:subscription.endpoint},cookie);await settle();assert.equal(db.prepare('SELECT active FROM push_subscriptions WHERE id=?').get(saved.id).active,0);
  const detail=webpush.generateRequestDetails(subscription,'{"test":true}',{vapidDetails:{subject:'https://familiaigreja-eta.vercel.app',publicKey:vapid.publicKey,privateKey:vapid.privateKey},TTL:3600,urgency:'high'});assert.ok(detail.body.length>10);assert.ok(!detail.body.toString().includes('"test":true'));assert.equal(detail.headers['Content-Encoding'],'aes128gcm');
  const relay=await sendPushBatch({deliveries:[{id:'synthetic',subscription,payload:{body:'PRIVATE MUST NOT LEAK',tag:'test'}}]},{PUSH_VAPID_PUBLIC_KEY:vapid.publicKey,PUSH_VAPID_PRIVATE_KEY:vapid.privateKey},{send:async(sub,payload,options)=>{assert.equal(sub.endpoint,subscription.endpoint);assert.ok(!payload.includes('PRIVATE MUST NOT LEAK'));assert.equal(options.urgency,'high');return {statusCode:201};}});assert.equal(relay.results[0].status,201);
  for(const url of ['https://localhost/private','https://169.254.169.254/latest','http://fcm.googleapis.com/x','https://fcm.googleapis.com:444/x','https://evil.example/push'])assert.equal(pushDestination(url),false);assert.equal(pushDestination('https://web.push.apple.com/test'),true);
  const raw='{}',time=String(Date.now()),nonce=randomUUID(),sig=createHmac('sha256',env.PUSH_RELAY_SECRET).update(time+'.'+nonce+'.'+raw).digest('hex');relayAuth(raw,{'x-push-timestamp':time,'x-push-nonce':nonce,'x-push-signature':sig},env.PUSH_RELAY_SECRET);assert.throws(()=>relayAuth(raw,{'x-push-timestamp':time,'x-push-nonce':nonce,'x-push-signature':'0'.repeat(64)},env.PUSH_RELAY_SECRET),/restrito/);
  const healthRaw=JSON.stringify({health:true}),healthTime=String(Date.now()),healthNonce=randomUUID(),healthSignature=createHmac('sha256',env.PUSH_RELAY_SECRET).update(healthTime+'.'+healthNonce+'.'+healthRaw).digest('hex');const health=await route.POST(new Request('https://church.test/api/push/dispatch',{method:'POST',headers:{'x-push-timestamp':healthTime,'x-push-nonce':healthNonce,'x-push-signature':healthSignature},body:healthRaw}));assert.equal(health.status,200);assert.equal((await health.json()).push_configured,true);
  const denied=await route.POST(new Request('https://church.test/api/push/dispatch',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}));assert.equal(denied.status,403);
 }finally{await settle();globalThis.fetch=originalFetch;for(const k of Object.keys(env))if(!Object.hasOwn(previous,k))delete env[k];Object.assign(env,previous);}
 return checks;
}
