import {createHmac,randomUUID,timingSafeEqual} from 'node:crypto';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');const expected='Bearer '+(process.env.CRON_SECRET||''),actual=req.headers.authorization||'';
 if(!process.env.CRON_SECRET||actual.length!==expected.length||!timingSafeEqual(Buffer.from(actual),Buffer.from(expected))){res.status(401).json({error:'Acesso restrito.'});return;}
 try{const raw=JSON.stringify(req.query?.health==='1'?{health:true}:{}),timestamp=String(Date.now()),nonce=randomUUID(),signature=createHmac('sha256',process.env.PUSH_RELAY_SECRET).update(timestamp+'.'+nonce+'.'+raw).digest('hex'),response=await fetch('https://church-os-ministerial.tr4k1n4sbr14.chatgpt.site/api/push/dispatch',{method:'POST',redirect:'error',signal:AbortSignal.timeout(55000),headers:{'Content-Type':'application/json','x-push-timestamp':timestamp,'x-push-nonce':nonce,'x-push-signature':signature},body:raw});res.status(response.status).json(await response.json());}catch{res.status(503).json({error:'Rotina de push indisponível.'});}
}
