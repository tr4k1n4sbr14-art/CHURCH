import {relayAuth,sendPushBatch} from '../services/push-relay.mjs';
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');if(req.method!=='POST'){res.status(405).json({error:'Método não permitido.'});return;}
 try{const raw=typeof req.body==='string'?req.body:JSON.stringify(req.body||{});if(Buffer.byteLength(raw)>400000)throw Object.assign(Error('Lote muito grande.'),{status:413});relayAuth(raw,req.headers,process.env.PUSH_RELAY_SECRET);res.status(200).json(await sendPushBatch(JSON.parse(raw),process.env));}catch(e){res.status(e.status||500).json({error:e.status?e.message:'Serviço de push indisponível.'});}
}
