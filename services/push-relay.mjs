import * as webpush from 'web-push';
import {createHmac,timingSafeEqual} from 'node:crypto';
const fail=(message,status)=>Object.assign(Error(message),{status});
export function pushDestination(value){try{const u=new URL(value);return typeof value==='string'&&value.length<4096&&u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&(['fcm.googleapis.com','fcm-xmpp.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com'].includes(u.hostname)||/^[a-z0-9-]+\.notify\.windows\.com$/.test(u.hostname));}catch{return false;}}
export function relayAuth(raw,headers,secret){const time=headers['x-push-timestamp'],nonce=headers['x-push-nonce'],signature=headers['x-push-signature'];if(!secret||secret.length<64)throw fail('Push não configurado.',503);if(!/^\d{13}$/.test(time||'')||Math.abs(Date.now()-Number(time))>90000||!/^[-a-zA-Z0-9]{16,80}$/.test(nonce||'')||!/^[a-f0-9]{64}$/.test(signature||''))throw fail('Acesso restrito.',401);const expected=createHmac('sha256',secret).update(time+'.'+nonce+'.'+raw).digest('hex');if(!timingSafeEqual(Buffer.from(signature),Buffer.from(expected)))throw fail('Acesso restrito.',401);}
export async function sendPushBatch(body,env,{send=webpush.sendNotification.bind(webpush)}={}){
 if(!env.PUSH_VAPID_PUBLIC_KEY||!env.PUSH_VAPID_PRIVATE_KEY)throw fail('VAPID não configurado.',503);
 if(!Array.isArray(body.deliveries)||body.deliveries.length>60)throw fail('Lote inválido.',400);
 const results=[];
 for(let i=0;i<body.deliveries.length;i+=5)await Promise.all(body.deliveries.slice(i,i+5).map(async item=>{
  if(typeof item.id!=='string'||item.id.length>250||!pushDestination(item.subscription?.endpoint)||typeof item.subscription?.keys?.p256dh!=='string'||typeof item.subscription?.keys?.auth!=='string'){results.push({id:item.id,status:400});return;}
  // Never forward financial, children's or devotional data to a lock screen.
  const payload=JSON.stringify({title:'FAMILIA IGREJA',body:'Você tem um aviso importante. Abra o app para consultar os detalhes.',url:'/?page=notifications',tag:String(item.payload?.tag||item.id).slice(0,150)});
  try{const result=await send(item.subscription,payload,{TTL:86400,urgency:'high',contentEncoding:'aes128gcm',timeout:5000,vapidDetails:{subject:'https://familiaigreja-eta.vercel.app',publicKey:env.PUSH_VAPID_PUBLIC_KEY,privateKey:env.PUSH_VAPID_PRIVATE_KEY}});results.push({id:item.id,status:result.statusCode||201});}catch(error){results.push({id:item.id,status:Number(error.statusCode)||503});}
 }));
 return {results};
}
