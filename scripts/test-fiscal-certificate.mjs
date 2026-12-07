import {randomBytes} from 'node:crypto';
import {authenticate,executeFiscal} from '../services/fiscal-connector.mjs';
import {fiscalFixture,unsignedFixture} from './fiscal-fixture.mjs';
export async function testFiscalCertificate({call,assert:base,ac,db,files}){
 let extra=0;const assert=new Proxy(base,{get(target,key){const v=target[key];return typeof v==='function'?(...args)=>{extra++;return v.apply(target,args);}:v;}});
 const env=globalThis.__churchTestEnv,previous={...env},originalFetch=globalThis.fetch,fixture=fiscalFixture();
 const password='Operador-fiscal-teste-123!';
 try{
  await call('profiles','POST',{name:'Operador fiscal piloto',email:'fiscal-certificate@example.test',password,role:'Administrador',status:'Ativo',permissions:{}},ac);
  const login=await call('auth/login','POST',{email:'fiscal-certificate@example.test',password}),cookie=login.cookie;
  const delegatedMember=await call('members','POST',{name:'Integrante fiscal delegado piloto'},ac);
  const delegate=await call('profiles','POST',{name:'Fiscal delegado piloto',email:'fiscal-delegate@example.test',password,member_id:delegatedMember.id,role:'Integrante',status:'Ativo',permissions:{admin_fiscal:true}},ac);
  const delegated=await call('auth/login','POST',{email:'fiscal-delegate@example.test',password});
  const upload={name:'certificado-sintetico.pfx',base64:fixture.pfx_base64,password:fixture.password,current_password:password};
  await call('administrative/fiscal-certificate','GET',undefined,undefined,401);
  await call('administrative/fiscal-certificate','POST',upload,delegated.cookie,403);
  await call('administrative/fiscal-certificate','POST',{...upload,current_password:'incorreta'},cookie,403);
  await call('administrative/fiscal-certificate','POST',{...upload,name:'imagem.png'},cookie,400);
  await call('administrative/fiscal-certificate','POST',{...upload,base64:'AAAA'},cookie,400);
  delete env.FISCAL_CONNECTOR_URL;delete env.FISCAL_CONNECTOR_SECRET;
  const stored=await call('administrative/fiscal-certificate','POST',upload,cookie);assert.equal(stored.certificate.status,'Aguardando validação');assert.equal(stored.connector_configured,false);
  const row=db.prepare("SELECT * FROM admin_fiscal_certificates WHERE church_id='church' AND deleted_at IS NULL").get();assert.ok(row);const raw=files.get(row.file_key);assert.ok(new TextDecoder().decode(raw).startsWith('iffile:v1:'));assert.ok(!new TextDecoder().decode(raw).includes(fixture.password));
  const read=await call('administrative/fiscal-certificate','GET',undefined,delegated.cookie);assert.ok(!JSON.stringify(read).includes(fixture.password));assert.ok(!JSON.stringify(read).includes(fixture.pfx_base64));assert.ok(!JSON.stringify(read).includes('file_key'));
  await call('administrative/fiscal-certificate/validate','POST',{},cookie,503);
  env.FISCAL_CONNECTOR_URL='https://fiscal.example.test/fiscal-connector';env.FISCAL_CONNECTOR_SECRET=randomBytes(48).toString('hex');
  globalThis.fetch=async(url,init)=>{assert.equal(url,env.FISCAL_CONNECTOR_URL);const raw=init.body,headers=Object.fromEntries(new Headers(init.headers));authenticate(raw,headers,env.FISCAL_CONNECTOR_SECRET);try{return Response.json(await executeFiscal(JSON.parse(raw),{requestSoap:async()=>({status:200,xml:'<retConsStatServ><cStat>107</cStat><xMotivo>Servico em Operacao</xMotivo></retConsStatServ>'})}));}catch(e){return Response.json({error:e.message},{status:e.status||500});}};
  const validated=await call('administrative/fiscal-certificate/validate','POST',{},cookie);assert.equal(validated.certificate.status,'Validado');assert.equal(validated.certificate.metadata.cnpj,fixture.expected_cnpj);assert.ok(validated.certificate.last_status.includes('107'));
  const metadata=db.prepare('SELECT metadata FROM admin_fiscal_certificates WHERE id=?').get(row.id).metadata;assert.ok(metadata.startsWith('ifenc:v1:'));
  const settings=await call('administrative/settings','GET',undefined,cookie);assert.equal(settings.status.connected,true);assert.equal(settings.settings.certificate_alias,validated.certificate.metadata.fingerprint.slice(0,16));
  const draft=await call('administrative/fiscal_drafts','POST',{model:'NF-e',title:'Somente teste de assinatura',issued_date:'2026-12-07',recipient_name:'Destinatário fictício',amount_cents:10000},cookie);
  await call('administrative/fiscal-certificate/sign','POST',{draft_id:draft.id,xml:unsignedFixture()},cookie);
  const signedDraft=db.prepare('SELECT * FROM admin_fiscal_drafts WHERE id=?').get(draft.id);assert.ok(signedDraft.xml_key);assert.equal(signedDraft.status,'Rascunho');assert.equal(signedDraft.protocol,'');assert.ok(new TextDecoder().decode(files.get(signedDraft.xml_key)).startsWith('iffile:v1:'));
  await call('administrative/fiscal-certificate','POST',{...upload,password:'incorreta'},cookie,400);assert.equal((await call('administrative/fiscal-certificate','GET',undefined,cookie)).certificate.status,'Validado');
  await call('administrative/fiscal-certificate','DELETE',{current_password:'incorreta'},cookie,403);
  await call('administrative/fiscal-certificate','DELETE',{current_password:password},cookie);assert.equal((await call('administrative/fiscal-certificate','GET',undefined,cookie)).certificate,null);assert.ok(!files.has(row.file_key));
 }finally{globalThis.fetch=originalFetch;for(const key of Object.keys(env))if(!Object.hasOwn(previous,key))delete env[key];Object.assign(env,previous);}
 return extra;
}
