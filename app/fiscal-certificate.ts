type Row=Record<string,any>;
const encoder=new TextEncoder();
function fail(message:string,status=400):never{throw Object.assign(new Error(message),{status});}
export function fiscalConnectorConfigured(env:Row){try{const u=new URL(env.FISCAL_CONNECTOR_URL);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&typeof env.FISCAL_CONNECTOR_SECRET==='string'&&env.FISCAL_CONNECTOR_SECRET.length>=64;}catch{return false;}}
export async function callFiscalConnector(env:Row,payload:Row){
 if(!fiscalConnectorConfigured(env))fail('O conector fiscal do servidor ainda não foi ativado. O certificado permanece protegido, aguardando configuração.',503);
 const raw=JSON.stringify(payload),timestamp=String(Date.now()),nonce=crypto.randomUUID();
 const key=await crypto.subtle.importKey('raw',encoder.encode(env.FISCAL_CONNECTOR_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(timestamp+'.'+nonce+'.'+raw))),signature=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 let response:Response;try{response=await fetch(env.FISCAL_CONNECTOR_URL,{method:'POST',redirect:'manual',signal:AbortSignal.timeout(35000),headers:{'Content-Type':'application/json','x-fiscal-timestamp':timestamp,'x-fiscal-nonce':nonce,'x-fiscal-signature':signature},body:raw});}catch{fail('O conector fiscal não respondeu. O sistema não confirmou emissão nem autorização.',503);}
 if(Number(response.headers.get('content-length')||0)>2500000)fail('Resposta do conector excede o limite.',502);
 const text=await response.text();if(text.length>2500000)fail('Resposta do conector excede o limite.',502);
 let result:Row;try{result=JSON.parse(text);}catch{fail('O conector retornou uma resposta inválida. Confira a implantação e a proteção da Vercel.',502);}
 if(!response.ok)fail(response.status===400?String(result.error||'Certificado ou XML inválido.').slice(0,500):'A conexão fiscal falhou. Confira a configuração do conector e a disponibilidade do serviço.',response.status===400?400:503);
 return result;
}
export async function fiscalTransport({binding,env,one,bucket,p}:any){
 const row=await one('SELECT * FROM admin_fiscal_certificates WHERE church_id=? AND deleted_at IS NULL',p.church_id);
 if(!row)return binding;
 const metadata=JSON.parse(row.metadata||'{}');
 if(row.status!=='Validado'||Date.parse(metadata.valid_to)<=Date.now()||!fiscalConnectorConfigured(env))return undefined;
 const readSettings=await one('SELECT settings FROM admin_fiscal_settings WHERE church_id=? AND deleted_at IS NULL',p.church_id),settings=JSON.parse(readSettings?.settings||'{}');
 if(settings.cnpj?.replace(/\D/g,'')!==metadata.cnpj)return undefined;
 return {fetch:async(endpoint:string,init:RequestInit)=>{const object=await bucket?.get(row.file_key);if(!object)fail('Certificado protegido indisponível.',503);const certificate=JSON.parse(await object.text());const result=await callFiscalConnector(env,{operation:'soap',...certificate,expected_cnpj:metadata.cnpj,endpoint,xml:init.body});return new Response(result.xml,{status:result.status,headers:{'Content-Type':'application/xml'}});}};
}
function statusEndpoint(settings:Row){const nfce=settings.model==='NFC-e',host=settings.environment==='Produção'?(nfce?'nfce.sefaz.mt.gov.br':'nfe.sefaz.mt.gov.br'):'homologacao.sefaz.mt.gov.br';return 'https://'+host+(nfce?'/nfcews':'/nfews/v2')+'/services/NfeStatusServico4';}
export async function fiscalCertificateApi(ctx:any):Promise<Response|null>{
 const {kind,action,request,body,p,one,stmt,db,bucket,json,audit,env,rights,settings,saveSettings,verifyAccount,throttle}=ctx;
 if(kind!=='fiscal-certificate')return null;
 if(!rights.fiscal)fail('Acesso restrito à área fiscal.',403);
 const at=new Date().toISOString(),row=await one('SELECT * FROM admin_fiscal_certificates WHERE church_id=? AND deleted_at IS NULL',p.church_id);
 const view=(r:Row|null)=>({connector_configured:fiscalConnectorConfigured(env),certificate:r?{name:r.file_name,status:r.status,metadata:JSON.parse(r.metadata||'{}'),validated_at:r.validated_at,tested_at:r.tested_at,last_status:r.last_status,updated_at:r.updated_at}:null});
 if(request.method==='GET')return json(view(row));
 if(!rights.full)fail('Somente Administrador e Pastor podem alterar o certificado da igreja.',403);
 await throttle('fiscal-certificate:'+p.id,12);
 if(!bucket)fail('Armazenamento seguro indisponível.',503);
 if(request.method==='DELETE'||request.method==='POST'&&!action){
  if(typeof body.current_password!=='string'||body.current_password.length>128||!await verifyAccount(body.current_password))fail('Confirme a senha atual da sua conta para alterar o certificado.',403);
 }
 if(request.method==='DELETE'){
  if(row){await db().batch([stmt('UPDATE admin_fiscal_certificates SET deleted_at=?,updated_at=? WHERE id=? AND church_id=?',at,at,row.id,p.church_id),audit(p,'Certificado fiscal removido','admin_fiscal_certificates',row.id,{removed:true})]);await bucket.delete(row.file_key);}
  return json({ok:true,...view(null)});
 }
 if(request.method!=='POST')fail('Método não permitido.',405);
 let certificate:Row;
 if(!action){
  if(typeof body.name!=='string'||!/^.{1,180}\.(pfx|p12)$/i.test(body.name)||typeof body.base64!=='string'||body.base64.length>700000||!/^[A-Za-z0-9+/]*={0,2}$/.test(body.base64)||!body.base64.length||typeof body.password!=='string'||!body.password.length||body.password.length>256)fail('Envie um certificado A1 .pfx ou .p12 de até 512 KB e sua senha.');
  let decoded='';try{decoded=atob(body.base64);}catch{fail('Arquivo inválido.');}if(decoded.length>524288)fail('O certificado deve ter até 512 KB.');
  if(decoded.charCodeAt(0)!==48)fail('O arquivo não possui um contêiner de certificado reconhecido.');
  certificate={pfx_base64:body.base64,password:body.password};
 }else{if(!row)fail('Cadastre o certificado A1 antes de continuar.',409);const object=await bucket.get(row.file_key);if(!object)fail('Certificado protegido indisponível.',503);certificate=JSON.parse(await object.text());}
 if(action==='sign'){
  if(!body.draft_id)fail('Selecione o rascunho fiscal.');
  const draft=await one('SELECT * FROM admin_fiscal_drafts WHERE church_id=? AND id=? AND deleted_at IS NULL',p.church_id,body.draft_id);if(!draft)fail('Rascunho não encontrado.',404);
  if(['Autorizada','Em processamento','Transmitindo','Envio a conferir'].includes(draft.status))fail('Este documento já foi enviado ou exige conferência.',409);
  if(draft.model==='NFS-e')fail('NFS-e exige integração municipal ou nacional específica.',409);
  const result=await callFiscalConnector(env,{operation:'sign',...certificate,expected_cnpj:settings.cnpj,xml:body.xml}),key=p.church_id+'/fiscal/xml/'+crypto.randomUUID();
  await bucket.put(key,result.xml);try{await db().batch([stmt('UPDATE admin_fiscal_drafts SET xml_key=?,updated_at=? WHERE id=? AND church_id=?',key,at,draft.id,p.church_id),audit(p,'XML assinado com certificado A1','admin_fiscal_drafts',draft.id,{signed:true})]);}catch(e){await bucket.delete(key);throw e;}
  if(draft.xml_key)await bucket.delete(draft.xml_key);return json({ok:true,message:'XML assinado e armazenado. Nenhuma nota foi transmitida.'});
 }
 if(action==='validate'&&!fiscalConnectorConfigured(env))fail('O conector fiscal do servidor ainda não foi ativado.',503);
 if(action&&action!=='validate')fail('Operação inválida.',404);
 let metadata:Row={},status='Aguardando validação',lastStatus='Certificado armazenado; conector ainda não ativado.',testedAt='';
 if(fiscalConnectorConfigured(env)){
  const result=await callFiscalConnector(env,{operation:'inspect',...certificate,expected_cnpj:settings.cnpj||undefined});metadata=result.metadata;status='Validado';lastStatus='Certificado lido; consulta ao serviço ainda não realizada.';
  if(settings.model!=='NFS-e'){
   const environment=settings.environment==='Produção'?'1':'2',xml=`<?xml version="1.0" encoding="UTF-8"?><soap12:Envelope xmlns:soap12="http://www.w3.org/2003/05/soap-envelope"><soap12:Body><nfeDadosMsg xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/NFeStatusServico4"><consStatServ xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><tpAmb>${environment}</tpAmb><cUF>51</cUF><xServ>STATUS</xServ></consStatServ></nfeDadosMsg></soap12:Body></soap12:Envelope>`;
   try{const reply=await callFiscalConnector(env,{operation:'soap',...certificate,expected_cnpj:metadata.cnpj,endpoint:statusEndpoint(settings),xml});testedAt=at;const code=reply.xml.match(/<(?:\w+:)?cStat>(\d+)<\//)?.[1],message=reply.xml.match(/<(?:\w+:)?xMotivo>([^<]+)<\//)?.[1];lastStatus=reply.status===200&&code?'SEFAZ '+code+': '+(message||'Resposta recebida'):'Consulta sem retorno fiscal válido. Confira o serviço.';}catch{lastStatus='Certificado validado localmente. Consulta à SEFAZ indisponível; nenhuma emissão confirmada.';}
  }else lastStatus='Certificado validado. NFS-e depende da configuração municipal ou nacional.';
 }
 const id=row?.id||crypto.randomUUID(),key=action?row.file_key:p.church_id+'/fiscal/certificados/'+crypto.randomUUID();
 if(!action)await bucket.put(key,JSON.stringify(certificate));
 try{
  const values={file_key:key,file_name:action?row.file_name:body.name,status,metadata:JSON.stringify(metadata),validated_at:status==='Validado'?at:'',tested_at:testedAt,last_status:lastStatus};
  const fields=Object.keys(values),ops=[row?stmt('UPDATE admin_fiscal_certificates SET '+fields.map(k=>k+'=?').join(',')+',updated_at=? WHERE id=? AND church_id=?',...Object.values(values),at,id,p.church_id):stmt('INSERT INTO admin_fiscal_certificates (id,church_id,file_key,file_name,status,metadata,validated_at,tested_at,last_status,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',id,p.church_id,...Object.values(values),p.id,at,at),audit(p,action?'Certificado fiscal validado':'Certificado fiscal cadastrado','admin_fiscal_certificates',id,{status,cnpj:metadata.cnpj||null,fingerprint:metadata.fingerprint||null})];
  if(status==='Validado')ops.push(await saveSettings({...settings,cnpj:settings.cnpj||metadata.cnpj,certificate_alias:metadata.fingerprint.slice(0,16),certificate_expires:metadata.valid_to.slice(0,10)}));
  await db().batch(ops);
 }catch(e){if(!action)await bucket.delete(key);throw e;}
 if(!action&&row&&row.file_key!==key)await bucket.delete(row.file_key);
 return json({ok:true,...view({...row,file_name:action?row.file_name:body.name,status,metadata:JSON.stringify(metadata),validated_at:status==='Validado'?at:'',tested_at:testedAt,last_status:lastStatus,updated_at:at})});
}
