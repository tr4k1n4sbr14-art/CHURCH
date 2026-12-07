import forge from 'node-forge';
import {createHmac,timingSafeEqual,X509Certificate,createPrivateKey,createPublicKey,createHash} from 'node:crypto';
import https from 'node:https';
import {rootCertificates} from 'node:tls';
import {DOMParser} from '@xmldom/xmldom';
import {SignedXml} from 'xml-crypto';

const error=(message,status=400)=>Object.assign(new Error(message),{status});
const NS='http://www.portalfiscal.inf.br/nfe',DS='http://www.w3.org/2000/09/xmldsig#';
const replay=new Map();
export function authenticate(raw,headers,secret){
 if(typeof secret!=='string'||secret.length<64)throw error('Conector fiscal não configurado.',503);
 const time=headers['x-fiscal-timestamp'],nonce=headers['x-fiscal-nonce'],signature=headers['x-fiscal-signature'];
 if(!/^\d{13}$/.test(time||'')||Math.abs(Date.now()-Number(time))>90000||!/^[-a-zA-Z0-9]{16,80}$/.test(nonce||'')||!/^[a-f0-9]{64}$/.test(signature||''))throw error('Autenticação inválida.',401);
 const expected=createHmac('sha256',secret).update(time+'.'+nonce+'.'+raw).digest('hex');
 if(!timingSafeEqual(Buffer.from(signature),Buffer.from(expected)))throw error('Autenticação inválida.',401);
 for(const [key,expires]of replay)if(expires<Date.now())replay.delete(key);
 if(replay.has(nonce))throw error('Requisição já processada.',409);
 if(replay.size>5000)throw error('Conector ocupado. Tente novamente.',429);
 replay.set(nonce,Date.now()+90000);
}
function cnpjFromCertificate(cert){
 const san=cert.getExtension('subjectAltName');
 if(san?.value){
  let found='';
  const flatten=(node,depth=0)=>{if(depth>20)return '';if(typeof node?.value==='string')return node.value;return Array.isArray(node?.value)?node.value.map(n=>flatten(n,depth+1)).join(''):'';};
  const walk=(node,depth=0)=>{if(depth>20)return;const items=Array.isArray(node?.value)?node.value:[];if(items[0]?.type===forge.asn1.Type.OID&&forge.asn1.derToOid(items[0].value)==='2.16.76.1.3.3'){const match=flatten(items[1]).match(/\d{14}/);if(match)found=match[0];}for(const child of items)walk(child,depth+1);};
  try{walk(forge.asn1.fromDer(san.value));}catch{}
  if(found)return found;
 }
 return (cert.subject.getField('CN')?.value||'').match(/:(\d{14})\s*$/)?.[1]||'';
}
export function readCertificate(payload){
 if(typeof payload.pfx_base64!=='string'||!payload.pfx_base64.length||payload.pfx_base64.length>700000||!/^[A-Za-z0-9+/]*={0,2}$/.test(payload.pfx_base64)||typeof payload.password!=='string'||!payload.password.length||payload.password.length>256)throw error('Informe o certificado A1 e sua senha.');
 let p12;
 try{p12=forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(forge.util.decode64(payload.pfx_base64)),true,payload.password);}catch{throw error('Não foi possível abrir o certificado A1. Confira o arquivo e a senha.');}
 const keyBags=[...(p12.getBags({bagType:forge.pki.oids.pkcs8ShroudedKeyBag})[forge.pki.oids.pkcs8ShroudedKeyBag]||[]),...(p12.getBags({bagType:forge.pki.oids.keyBag})[forge.pki.oids.keyBag]||[])].filter(b=>b.key);
 const certs=(p12.getBags({bagType:forge.pki.oids.certBag})[forge.pki.oids.certBag]||[]).map(b=>b.cert).filter(Boolean);
 if(keyBags.length!==1||!certs.length)throw error('O arquivo deve conter uma chave privada e o certificado correspondente.');
 const key=keyBags[0].key;if(!key.n||key.n.bitLength()<2048)throw error('O certificado deve utilizar uma chave RSA de pelo menos 2048 bits.');
 const cert=certs.find(c=>c.publicKey.n?.equals(key.n)&&c.publicKey.e?.equals(key.e));if(!cert)throw error('A chave privada não corresponde ao certificado.');
 const pem=forge.pki.certificateToPem(cert),privatePem=forge.pki.privateKeyToPem(key),x509=new X509Certificate(pem);
 if(!x509.checkPrivateKey(createPrivateKey(privatePem)))throw error('Certificado e chave incompatíveis.');
 if(Date.parse(x509.validFrom)>Date.now()||Date.parse(x509.validTo)<=Date.now())throw error('O certificado ainda não é válido ou está vencido.');
 const cnpj=cnpjFromCertificate(cert);if(!cnpj)throw error('Não foi identificado um e-CNPJ no certificado. Utilize o certificado digital da igreja.');
 if(payload.expected_cnpj&&payload.expected_cnpj.replace(/\D/g,'')!==cnpj)throw error('O CNPJ do certificado difere do cadastro fiscal da igreja.');
 return {pem,privatePem,chain:[cert,...certs.filter(c=>c!==cert)].map(c=>forge.pki.certificateToPem(c)).join(''),metadata:{cnpj,subject:cert.subject.getField('CN')?.value||x509.subject,issuer:cert.issuer.getField('CN')?.value||x509.issuer,valid_from:new Date(x509.validFrom).toISOString(),valid_to:new Date(x509.validTo).toISOString(),fingerprint:x509.fingerprint256.replaceAll(':','').toLowerCase(),key_type:'RSA',key_bits:key.n.bitLength(),trust:'Confiança e credenciamento devem ser confirmados pelo serviço oficial.'}};
}
export function endpointAllowed(endpoint){
 try{const u=new URL(endpoint);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&['nfe.sefaz.mt.gov.br','nfce.sefaz.mt.gov.br','homologacao.sefaz.mt.gov.br'].includes(u.hostname)&&/^\/(nfews\/v2|nfcews)\/services\/(NfeAutorizacao4|NfeStatusServico4|NfeConsulta4|NfeRetAutorizacao4)$/.test(u.pathname);}catch{return false;}
}
function parseXml(xml){
 if(typeof xml!=='string'||xml.length>1000000||/<!DOCTYPE|<!ENTITY/i.test(xml))throw error('XML inválido ou maior que 1 MB.');
 let invalid=false;let doc;try{doc=new DOMParser({onError:()=>{invalid=true;}}).parseFromString(xml,'application/xml');}catch{invalid=true;}
 if(invalid||!doc?.documentElement)throw error('XML malformado.');return doc;
}
export function signNfe(xml,certificate,expectedCnpj){
 const doc=parseXml(xml),nfe=doc.getElementsByTagNameNS(NS,'NFe'),inf=doc.getElementsByTagNameNS(NS,'infNFe');
 if(nfe.length!==1||inf.length!==1||doc.getElementsByTagNameNS(DS,'Signature').length||nfe[0]!==doc.documentElement)throw error('Envie um único XML NFe ainda não assinado, sem envelope SOAP.');
 const id=inf[0].getAttribute('Id');if(!/^NFe\d{44}$/.test(id||'')||inf[0].parentNode!==nfe[0])throw error('A identificação da NF-e é inválida.');
 const emit=doc.getElementsByTagNameNS(NS,'emit')[0],cnpj=emit?.getElementsByTagNameNS(NS,'CNPJ')[0]?.textContent;
 if(cnpj!==certificate.metadata.cnpj||expectedCnpj&&cnpj!==expectedCnpj.replace(/\D/g,''))throw error('O CNPJ emitente não corresponde ao certificado.');
 const ids=new Set();for(const node of Array.from(doc.getElementsByTagName('*'))){const value=node.getAttribute('Id');if(value){if(ids.has(value))throw error('XML contém identificadores duplicados.');ids.add(value);}}
 const signature=new SignedXml({privateKey:certificate.privatePem,publicCert:certificate.pem,signatureAlgorithm:DS+'rsa-sha1',canonicalizationAlgorithm:'http://www.w3.org/TR/2001/REC-xml-c14n-20010315'});
 signature.addReference({xpath:"//*[local-name()='infNFe' and namespace-uri()='"+NS+"']",transforms:[DS+'enveloped-signature','http://www.w3.org/TR/2001/REC-xml-c14n-20010315'],digestAlgorithm:DS+'sha1'});
 signature.computeSignature(xml,{location:{reference:"//*[local-name()='NFe' and namespace-uri()='"+NS+"']",action:'append'}});
 const signed=signature.getSignedXml(),signedDoc=parseXml(signed),verifier=new SignedXml({publicCert:certificate.pem,getCertFromKeyInfo:()=>null});
 verifier.loadSignature(signedDoc.getElementsByTagNameNS(DS,'Signature')[0]);if(!verifier.checkSignature(signed))throw error('Não foi possível verificar a assinatura produzida.');
 return signed;
}
export function soapRequest(endpoint,xml,certificate,{caPem=process.env.FISCAL_SEFAZ_CA_PEM}={}){
 if(!endpointAllowed(endpoint))throw error('Endereço fiscal não permitido.');
 parseXml(xml);
 return new Promise((resolve,reject)=>{
  const action=endpoint.endsWith('NfeAutorizacao4')?'NFeAutorizacao4/nfeAutorizacaoLote':endpoint.endsWith('NfeStatusServico4')?'NFeStatusServico4/nfeStatusServicoNF':endpoint.endsWith('NfeConsulta4')?'NFeConsultaProtocolo4/nfeConsultaNF':'NFeRetAutorizacao4/nfeRetAutorizacaoLote';
  const req=https.request(endpoint,{method:'POST',cert:certificate.chain,key:certificate.privatePem,minVersion:'TLSv1.2',rejectUnauthorized:true,ca:caPem?[...rootCertificates,caPem]:undefined,timeout:25000,headers:{'Content-Type':'application/soap+xml; charset=utf-8; action="http://www.portalfiscal.inf.br/nfe/wsdl/'+action+'"','Content-Length':Buffer.byteLength(xml)}},res=>{
   let size=0;const chunks=[];res.on('data',b=>{size+=b.length;if(size>2000000){res.destroy();reject(error('Resposta fiscal maior que o limite.',502));}else chunks.push(b);});res.on('end',()=>resolve({status:res.statusCode||502,xml:Buffer.concat(chunks).toString('utf8')}));res.on('error',()=>reject(error('Falha ao receber o retorno da SEFAZ.',502)));
  });req.on('timeout',()=>req.destroy());req.on('error',()=>reject(error('Não foi possível estabelecer a conexão por certificado com a SEFAZ. Confira validade, cadeia e disponibilidade.',502)));req.end(xml);
 });
}
export async function executeFiscal(payload,{requestSoap=soapRequest}={}){
 if(!['inspect','sign','soap'].includes(payload.operation))throw error('Operação inválida.');
 const cert=readCertificate(payload);
 if(payload.operation==='inspect')return {metadata:cert.metadata};
 if(payload.operation==='sign')return {xml:signNfe(payload.xml,cert,payload.expected_cnpj),metadata:cert.metadata};
 return requestSoap(payload.endpoint,payload.xml,cert);
}
export async function handleFiscalRequest(raw,headers,secret=process.env.FISCAL_CONNECTOR_SECRET){
 if(typeof raw!=='string'||Buffer.byteLength(raw)>2000000)throw error('Requisição muito grande.',413);
 authenticate(raw,headers,secret);let body;try{body=JSON.parse(raw);}catch{throw error('JSON inválido.');}
 try{return await executeFiscal(body);}catch(e){if(e.status)throw e;throw error('Não foi possível processar o certificado ou XML. Confira os dados.',400);}
}
