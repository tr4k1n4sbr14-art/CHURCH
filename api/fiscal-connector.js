import {handleFiscalRequest} from '../services/fiscal-connector.mjs';
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='POST'){res.status(405).json({error:'Método não permitido.'});return;}
 try{
  let raw;
  if(req.body!==undefined)raw=typeof req.body==='string'?req.body:Buffer.isBuffer(req.body)?req.body.toString('utf8'):JSON.stringify(req.body);
  else{let size=0;const parts=[];for await(const part of req){const bytes=Buffer.from(part);size+=bytes.length;if(size>2000000)throw Object.assign(Error('Requisição muito grande.'),{status:413});parts.push(bytes);}raw=Buffer.concat(parts).toString('utf8');}
  res.status(200).json(await handleFiscalRequest(raw,req.headers));
 }catch(e){res.status(e.status||500).json({error:e.status?e.message:'Conector fiscal indisponível.'});}
}
