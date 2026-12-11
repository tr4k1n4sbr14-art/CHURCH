import {importantReminders,notificationKind,reminderStillRelevant} from './notification-reminders';
import {constantTimeEqual} from './auth-security';
type Row=Record<string,any>;
const encoder=new TextEncoder(),hex=(b:ArrayBuffer)=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
function fail(message:string,status=400):never{throw Object.assign(new Error(message),{status});}
const origins=['https://familiaigreja-eta.vercel.app','https://church-os-ministerial.tr4k1n4sbr14.chatgpt.site'];
export function validPushEndpoint(endpoint:any){try{const u=new URL(endpoint);return typeof endpoint==='string'&&endpoint.length<4096&&u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&(['fcm.googleapis.com','fcm-xmpp.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com'].includes(u.hostname)||/^[a-z0-9-]+\.notify\.windows\.com$/.test(u.hostname));}catch{return false;}}
function relayConfigured(env:Row){return !!env.PUSH_VAPID_PUBLIC_KEY&&typeof env.PUSH_RELAY_SECRET==='string'&&env.PUSH_RELAY_SECRET.length>=64&&env.PUSH_RELAY_URL==='https://familiaigreja-eta.vercel.app/push-relay';}
export async function dispatchPush({env,all,one,stmt,db}:any,testId?:string){
 if(!relayConfigured(env))return {sent:0,attempted:0};
 const at=new Date().toISOString(),lockUntil=new Date(Date.now()+90000).toISOString();
 await stmt("UPDATE push_outbox SET status=CASE WHEN attempts>=6 THEN 'failed' ELSE 'pending' END WHERE status='sending' AND locked_until<?",at).run();
 const queue:Row[]=await all(`SELECT q.*,s.subscription,s.active,s.profile_id AS owner_id,
    n.id AS notice_id,n.title,n.schedule_id,n.event_id,n.important,n.deleted_at AS notice_deleted,n.read_at,
    p.status AS profile_status,p.role,p.deleted_at AS profile_deleted
   FROM push_subscriptions s JOIN push_outbox q ON q.subscription_id=s.id AND q.church_id=s.church_id
   LEFT JOIN notifications n ON n.id=q.notification_id AND n.church_id=q.church_id
   LEFT JOIN profiles p ON p.id=q.profile_id AND p.church_id=q.church_id
   WHERE q.status='pending' AND q.next_attempt_at<=? AND q.attempts<6 ${testId?'AND q.id=?':''}
   ORDER BY q.created_at LIMIT 20`,at,...(testId?[testId]:[]));
 if(!queue.length)return {sent:0,attempted:0};

 const eligible=await Promise.all(queue.map(async item=>{
  if(!item.active||item.owner_id!==item.profile_id||!item.notice_id||item.notice_deleted||item.read_at||item.profile_status!=='Ativo'||item.profile_deleted)return false;
  // Queue rows have their own id. Relevance checks need the recipient profile id.
  return reminderStillRelevant({...item,id:item.notice_id},{...item,id:item.profile_id},one);
 }));
 const claims=await db().batch(queue.map((item,i)=>eligible[i]
  ?stmt("UPDATE push_outbox SET status='sending',locked_until=?,attempts=attempts+1,updated_at=? WHERE id=? AND status='pending' AND attempts=?",lockUntil,at,item.id,item.attempts)
  :stmt("UPDATE push_outbox SET status='cancelled',updated_at=? WHERE id=? AND status='pending'",at,item.id)));
 const deliveries=queue.flatMap((item,i)=>eligible[i]&&claims[i].meta.changes?[{
  id:item.id,
  subscription:JSON.parse(item.subscription),
  payload:{kind:notificationKind({...item,id:item.notice_id}),tag:item.notice_id},
 }]:[]);
 if(!deliveries.length)return {sent:0,attempted:queue.length};
 const raw=JSON.stringify({deliveries}),timestamp=String(Date.now()),nonce=crypto.randomUUID(),key=await crypto.subtle.importKey('raw',encoder.encode(env.PUSH_RELAY_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']),signature=hex(await crypto.subtle.sign('HMAC',key,encoder.encode(timestamp+'.'+nonce+'.'+raw)));
 let results:Row[]=[],relayStatus=0;
 try{
  const res=await fetch(env.PUSH_RELAY_URL,{method:'POST',redirect:'manual',signal:AbortSignal.timeout(testId?12000:25000),headers:{'Content-Type':'application/json','x-push-timestamp':timestamp,'x-push-nonce':nonce,'x-push-signature':signature},body:raw});
  relayStatus=res.status;
  if(res.ok){const value=await res.json() as Row;results=Array.isArray(value.results)?value.results:[];}
 }catch{}
 let sent=0;
 const ops=deliveries.flatMap(delivery=>{
  const result=results.find(r=>r.id===delivery.id),item=queue.find(r=>r.id===delivery.id)!;
  const providerStatus=Number(result?.status)||0;
  const accepted=providerStatus>=200&&providerStatus<300,expired=[404,410].includes(providerStatus),attempts=item.attempts+1;
  if(accepted)sent++;
  const state=accepted?'sent':expired?'expired':attempts>=6?'failed':'pending';
  const next=new Date(Date.now()+Math.min(21600000,60000*2**attempts)).toISOString();
  const writes=[stmt("UPDATE push_outbox SET status=?,next_attempt_at=?,last_status=?,updated_at=? WHERE id=? AND status='sending' AND locked_until=?",state,next,providerStatus||(relayStatus>=400?relayStatus:0),at,item.id,lockUntil)];
  if(expired)writes.push(stmt('UPDATE push_subscriptions SET active=0,updated_at=? WHERE id=? AND updated_at<=?',at,item.subscription_id,at));
  return writes;
 });
 await db().batch(ops);
 return {sent,attempted:queue.length};
}
export const pushReminders=importantReminders;
export async function drainPush(ctx:any,hop=0){
 if(!relayConfigured(ctx.env))return;
 const started=Date.now();
 for(let i=0;i<5;i++){const r=await dispatchPush(ctx);if(!r.attempted||r.attempted<20)break;if(Date.now()-started>15000)break;}
 if(hop>=50||!await ctx.one("SELECT id FROM push_outbox WHERE status='pending' AND next_attempt_at<=? AND attempts<6 LIMIT 1",new Date().toISOString()))return;
 // Continue a larger queue in another authenticated Worker request, without
 // holding the original business request or relying on an open browser.
 const raw=JSON.stringify({continuation:hop+1}),time=String(Date.now()),nonce=crypto.randomUUID(),key=await crypto.subtle.importKey('raw',encoder.encode(ctx.env.PUSH_RELAY_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']),signature=hex(await crypto.subtle.sign('HMAC',key,encoder.encode(time+'.'+nonce+'.'+raw)));
 try{await fetch('https://church-os-ministerial.tr4k1n4sbr14.chatgpt.site/api/push/dispatch',{method:'POST',redirect:'manual',signal:AbortSignal.timeout(5000),headers:{'Content-Type':'application/json','x-push-timestamp':time,'x-push-nonce':nonce,'x-push-signature':signature},body:raw});}catch{}
}
export async function pushCron(request:Request,ctx:any){
 const {env,requestBody}=ctx;if(request.method!=='POST')fail('Método não permitido.',405);
 const time=request.headers.get('x-push-timestamp')||'',nonce=request.headers.get('x-push-nonce')||'',sig=request.headers.get('x-push-signature')||'';
 if(!relayConfigured(env)||!/^\d{13}$/.test(time)||Math.abs(Date.now()-Number(time))>90000||!/^[-a-zA-Z0-9]{16,80}$/.test(nonce)||!/^[a-f0-9]{64}$/.test(sig))fail('Acesso restrito.',403);
 const raw=await requestBody(request,1000),key=await crypto.subtle.importKey('raw',encoder.encode(env.PUSH_RELAY_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']),expected=hex(await crypto.subtle.sign('HMAC',key,encoder.encode(time+'.'+nonce+'.'+raw)));if(!constantTimeEqual(sig,expected))fail('Acesso restrito.',403);
 let options:Row;try{options=JSON.parse(raw);}catch{fail('JSON inválido.');}if(options.health===true)return Response.json({ok:true,push_configured:relayConfigured(env)},{headers:{'Cache-Control':'no-store'}});
 const hop=Number(options.continuation||0);if(!Number.isInteger(hop)||hop<0||hop>50)fail('Continuação inválida.');
 if(!hop)await pushReminders(ctx);ctx.defer(drainPush(ctx,hop).catch(()=>{}));return Response.json({ok:true,queued:true},{headers:{'Cache-Control':'no-store'}});
}
export async function pushApi(ctx:any):Promise<Response|null>{
 const {path,p,request,body,env,all,one,stmt,db,json,hash,throttle}=ctx;if(path[0]!=='push')return null;
 if(p.demo||p.church_id!=='church')fail('Use uma conta oficial para ativar notificações.',403);
 const kind=path[1],at=new Date().toISOString();
 if(kind==='installation-guide'&&request.method==='POST'){const result=await stmt("UPDATE profiles SET install_guide_seen_at=? WHERE id=? AND church_id=? AND install_guide_seen_at=''",at,p.id,p.church_id).run();return json({show:result.meta.changes===1});}
 if(kind==='status'&&request.method==='GET')return json({configured:relayConfigured(env),public_key:env.PUSH_VAPID_PUBLIC_KEY||'',devices:(await all('SELECT id,label,created_at,updated_at FROM push_subscriptions WHERE church_id=? AND profile_id=? AND active=1',p.church_id,p.id))});
 if(kind==='current'&&request.method==='POST'){const id=await hash(String(body.endpoint||''));return json({active:!!await one('SELECT id FROM push_subscriptions WHERE id=? AND church_id=? AND profile_id=? AND active=1',id,p.church_id,p.id)});}
 if(!['subscriptions','test'].includes(kind))fail('Rota não encontrada.',404);
 await throttle('push-device:'+p.id,30);
 const endpoint=kind==='subscriptions'&&request.method==='POST'?body.subscription?.endpoint:body.endpoint;
 if(!validPushEndpoint(endpoint))fail('Endereço de notificação inválido.');const id=await hash(endpoint);
 if(kind==='subscriptions'&&request.method==='POST'){
  if(!relayConfigured(env))fail('Notificações ainda não configuradas no servidor.',503);
  const origin=request.headers.get('origin')||new URL(request.url).origin;if(!origins.includes(origin)&&!['church.test','127.0.0.1','localhost'].includes(new URL(origin).hostname))fail('Origem não autorizada.',403);
  const keys=body.subscription.keys;let valid=false;try{valid=/^[A-Za-z0-9_-]+$/.test(keys?.p256dh||'')&&/^[A-Za-z0-9_-]+$/.test(keys?.auth||'')&&atob(keys.p256dh.replace(/-/g,'+').replace(/_/g,'/')).length===65&&atob(keys.auth.replace(/-/g,'+').replace(/_/g,'/')).length===16;}catch{}
  if(valid)try{await crypto.subtle.importKey('raw',Uint8Array.from(atob(keys.p256dh.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),{name:'ECDH',namedCurve:'P-256'},false,[]);}catch{valid=false;}
  if(!valid)fail('Chaves da inscrição inválidas.');
  if(!await one('SELECT id FROM push_subscriptions WHERE id=? AND profile_id=?',id,p.id)&&(await all('SELECT id FROM push_subscriptions WHERE profile_id=? AND active=1',p.id)).length>=20)fail('Limite de dispositivos atingido. Desative uma inscrição antiga.');
  const subscription=JSON.stringify({endpoint,keys:{p256dh:keys.p256dh,auth:keys.auth}}),label=String(body.label||'Dispositivo').slice(0,80);
  await stmt('INSERT INTO push_subscriptions (id,church_id,profile_id,subscription,origin,label,active,created_at,updated_at) VALUES (?,?,?,?,?,?,1,?,?) ON CONFLICT(id) DO UPDATE SET church_id=excluded.church_id,profile_id=excluded.profile_id,subscription=excluded.subscription,origin=excluded.origin,label=excluded.label,active=1,updated_at=excluded.updated_at',id,p.church_id,p.id,subscription,origin,label,at,at).run();
  await importantReminders(ctx,new Date(),p.id);
  await stmt("INSERT OR IGNORE INTO push_outbox (id,church_id,profile_id,subscription_id,notification_id,status,attempts,next_attempt_at,locked_until,last_status,created_at,updated_at) SELECT n.id||':'||?,n.church_id,n.profile_id,?,n.id,'pending',0,?,'',0,?,? FROM notifications n WHERE n.church_id=? AND n.profile_id=? AND n.read_at IS NULL AND n.deleted_at IS NULL AND n.created_at>=? AND (n.important=1 OR n.schedule_id IS NOT NULL) ORDER BY n.created_at DESC LIMIT 20",id,id,at,at,at,p.church_id,p.id,new Date(Date.now()-86400000).toISOString()).run();return json({ok:true});
 }
 const sub=await one('SELECT * FROM push_subscriptions WHERE id=? AND profile_id=? AND church_id=?',id,p.id,p.church_id);if(!sub)fail('Inscrição não encontrada.',404);
 if(kind==='subscriptions'&&request.method==='DELETE'){await stmt('UPDATE push_subscriptions SET active=0,updated_at=? WHERE id=? AND profile_id=?',at,id,p.id).run();return json({ok:true});}
 if(kind==='test'&&request.method==='POST'){
  if(!relayConfigured(env))fail('Notificações ainda não configuradas no servidor.',503);
  await throttle('push-test:'+p.id,6);if(!sub.active)fail('Ative as notificações neste aparelho.');const nid=crypto.randomUUID();
  await db().batch([stmt('INSERT INTO notifications (id,church_id,profile_id,title,content,created_at,updated_at) VALUES (?,?,?,?,?,?,?)',nid,p.church_id,p.id,'Teste de notificação','Este aviso confirma o teste solicitado neste aparelho.',at,at),stmt('INSERT INTO push_outbox (id,church_id,profile_id,subscription_id,notification_id,status,attempts,next_attempt_at,locked_until,last_status,created_at,updated_at) VALUES (?,?,?,?,?,?,0,?,?,0,?,?)',nid+':'+id,p.church_id,p.id,id,nid,'pending',at,'',at,at)]);
  const deliveryId=nid+':'+id;
  await dispatchPush(ctx,deliveryId);
  const result=await one('SELECT status FROM push_outbox WHERE id=?',deliveryId);
  return json({ok:true,delivery:result?.status||'pending'});
 }
 fail('Método não permitido.',405);return null;
}
