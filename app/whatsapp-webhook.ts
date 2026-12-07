import {constantTimeEqual} from './auth-security';
type Row=Record<string,any>;
const callback='https://familiaigreja-eta.vercel.app/api/whatsapp/webhook';
const encoder=new TextEncoder();
const response=(text:string,status=200)=>new Response(text,{status,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const hex=(bytes:ArrayBuffer)=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
function fail(message:string,status=400):never{throw Object.assign(new Error(message),{status});}
export async function whatsappWebhook(request:Request,ctx:any){
 const {env,one,stmt,db,requestBody}=ctx;
 if(request.method==='GET'){
  const query=new URL(request.url).searchParams,token=query.get('hub.verify_token')||'',challenge=query.get('hub.challenge');
  if(typeof env.WHATSAPP_VERIFY_TOKEN!=='string'||env.WHATSAPP_VERIFY_TOKEN.length<32)return response('Verificação ainda não configurada.',503);
  if(query.get('hub.mode')!=='subscribe'||!challenge||challenge.length>1024||token.length>256||!constantTimeEqual(token,env.WHATSAPP_VERIFY_TOKEN))return response('Verificação inválida.',403);
  return response(challenge);
 }
 if(request.method!=='POST')return response('Método não permitido.',405);
 if(!request.headers.get('content-type')?.includes('application/json'))return response('Use JSON.',415);
 const signature=request.headers.get('x-hub-signature-256')||'';
 if(!/^sha256=[a-f0-9]{64}$/i.test(signature))return response('Assinatura obrigatória.',403);
 const row=await one("SELECT * FROM whatsapp_settings WHERE church_id='church' AND deleted_at IS NULL"),settings=JSON.parse(row?.settings||'{}');
 if(!settings.app_secret||!settings.waba_id||!settings.phone_number_id)return response('Configure o App Secret, WABA ID e Phone Number ID no aplicativo.',503);
 const raw=await requestBody(request,3145728);
 const key=await crypto.subtle.importKey('raw',encoder.encode(settings.app_secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const expected=hex(await crypto.subtle.sign('HMAC',key,encoder.encode(raw)));
 if(!constantTimeEqual(signature.slice(7).toLowerCase(),expected))return response('Assinatura inválida.',403);
 let body:Row;try{body=JSON.parse(raw);}catch{return response('JSON inválido.',400);}
 if(body?.object!=='whatsapp_business_account'||!Array.isArray(body.entry))return response('Evento inválido.',400);
 const events:Row[]=[];
 for(const entry of body.entry){
  if(!entry||typeof entry!=='object')continue;
  if(String(entry.id)!==settings.waba_id)continue;
  for(const change of Array.isArray(entry.changes)?entry.changes:[]){
   if(!change||typeof change!=='object')continue;const value=change.value;if(change.field!=='messages'||!value||String(value.metadata?.phone_number_id)!==settings.phone_number_id)continue;
   for(const message of Array.isArray(value.messages)?value.messages:[])if(message&&typeof message.id==='string'&&message.id.length<=1024)events.push({kind:'message',key:message.id,status:'received',payload:message});
   for(const status of Array.isArray(value.statuses)?value.statuses:[])if(status&&typeof status.id==='string'&&status.id.length<=1024&&['sent','delivered','read','failed','deleted'].includes(status.status))events.push({kind:'status',key:status.id+':'+status.status,status:status.status,payload:status});
  }
 }
 if(events.length>10000)return response('Lote muito grande.',413);
 const at=new Date().toISOString(),ops=[];
 for(const event of events){
  const payload=JSON.stringify(event.payload);if(payload.length>262144)return response('Evento muito grande.',413);
  const id=hex(await crypto.subtle.digest('SHA-256',encoder.encode('church:'+settings.waba_id+':'+settings.phone_number_id+':'+event.kind+':'+event.key)));
  ops.push(stmt('INSERT OR IGNORE INTO whatsapp_events (id,church_id,kind,status,payload,created_at,updated_at) VALUES (?,?,?,?,?,?,?)',id,'church',event.kind,event.status,payload,at,at));
 }
 // Acknowledge only after durable, encrypted storage. Retried messages are idempotent.
 for(let i=0;i<ops.length;i+=100)await db().batch(ops.slice(i,i+100));
 if(events.length)await stmt("UPDATE whatsapp_settings SET last_received_at=?,updated_at=? WHERE church_id='church' AND deleted_at IS NULL",at,at).run();
 return response('EVENT_RECEIVED');
}
export async function whatsappSettingsApi(ctx:any):Promise<Response|null>{
 const {path,request,body,p,one,all,stmt,db,json,audit,env,verifyAccount,throttle}=ctx;
 if(path[0]!=='whatsapp'||path[1]!=='settings')return null;
 if(p.church_id!=='church'||!['Administrador','Pastor'].includes(p.role)||p.demo)fail('Acesso restrito à administração da igreja.',403);
 const old=await one('SELECT * FROM whatsapp_settings WHERE church_id=? AND deleted_at IS NULL',p.church_id),settings=JSON.parse(old?.settings||'{}');
 if(request.method==='GET')return json({callback_url:callback,verify_token_configured:!!env.WHATSAPP_VERIFY_TOKEN,app_id:settings.app_id||'1688595012896073',waba_id:settings.waba_id||'',phone_number_id:settings.phone_number_id||'',app_secret_configured:!!settings.app_secret,last_received_at:old?.last_received_at||'',counts:await all('SELECT kind,status,COUNT(*) AS count FROM whatsapp_events WHERE church_id=? GROUP BY kind,status',p.church_id)});
 if(request.method!=='POST')fail('Método não permitido.',405);
 await throttle('whatsapp-settings:'+p.id,8);
 if(typeof body.current_password!=='string'||body.current_password.length>128||!await verifyAccount(body.current_password))fail('Confirme a senha atual da conta administrativa.',403);
 const values:Row={};for(const k of ['app_id','waba_id','phone_number_id']){if(typeof body[k]!=='string'||!/^\d{5,30}$/.test(body[k]))fail('Informe corretamente: '+k);values[k]=body[k];}
 if(body.app_secret){if(typeof body.app_secret!=='string'||!/^[a-f0-9]{32,128}$/i.test(body.app_secret))fail('App Secret inválido. Copie o segredo do aplicativo nas configurações básicas da Meta.');values.app_secret=body.app_secret;}
 else values.app_secret=settings.app_secret;
 if(!values.app_secret)fail('Cadastre o App Secret da Meta para verificar as assinaturas.');
 const at=new Date().toISOString(),id=old?.id||crypto.randomUUID();
 await db().batch([old?stmt('UPDATE whatsapp_settings SET settings=?,updated_at=? WHERE id=? AND church_id=?',JSON.stringify(values),at,id,p.church_id):stmt('INSERT INTO whatsapp_settings (id,church_id,settings,last_received_at,created_at,updated_at) VALUES (?,?,?,?,?,?)',id,p.church_id,JSON.stringify(values),'',at,at),audit(p,'Configuração de webhook WhatsApp atualizada','whatsapp_settings',id,{app_id:values.app_id,waba_id:values.waba_id,phone_number_id:values.phone_number_id,app_secret_configured:true})]);
 return json({ok:true});
}
