import {constantTimeEqual} from './auth-security';
type Row=Record<string,any>;
export function demoEnabled(env:Row){return env.DEMO_ENABLED!=='false';}
export function trustedGateway(request:Request,env:Row){const expected=env.CHURCH_GATEWAY_SECRET;return typeof expected==='string'&&expected.length>=40&&constantTimeEqual(request.headers.get('x-church-gateway')||'',expected);}
export function clientAddress(request:Request,env:Row){const forwarded=request.headers.get('x-real-ip')||request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();if(trustedGateway(request,env)&&forwarded&&/^[a-fA-F0-9:.]{3,64}$/.test(forwarded))return forwarded;return request.headers.get('cf-connecting-ip')||'local';}
export function allowedOrigin(request:Request,env:Row){
 const origin=request.headers.get('origin'),site=request.headers.get('sec-fetch-site');if(site==='cross-site')return false;
 if(!origin||origin===new URL(request.url).origin)return true;
 if(!trustedGateway(request,env)||site!=='same-origin')return false;
 try{const url=new URL(origin),backend=new URL(request.url);return url.origin===origin&&(url.protocol==='https:'||(backend.protocol==='http:'&&['127.0.0.1','localhost'].includes(backend.hostname)&&['127.0.0.1','localhost'].includes(url.hostname)));}catch{return false;}
}
export async function activationAvailable(env:Row,one:any){
 return typeof env.OWNER_ACTIVATION_HASH==='string'&&/^[a-f0-9]{64}$/.test(env.OWNER_ACTIVATION_HASH)&&typeof env.OWNER_ACTIVATION_EMAIL==='string'&&env.OWNER_ACTIVATION_EMAIL.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.OWNER_ACTIVATION_EMAIL)&&Date.parse(env.OWNER_ACTIVATION_EXPIRES_AT)>Date.now()&&!await one('SELECT name FROM security_tasks WHERE name=?','owner-activation:'+env.OWNER_ACTIVATION_HASH);
}
export async function activateOwner(ctx:any){
 const {request,body,env,one,stmt,db,hash,password,passwordCheck,throttle,audit,fail,session}=ctx;
 if(request.method!=='POST')fail('Método não permitido.',405);
 await throttle('owner-activation-ip:'+clientAddress(request,env),12);
 const token=typeof body.token==='string'?body.token.trim().toLowerCase():'';
 if(!/^[a-f0-9]{64}$/.test(token)||!await activationAvailable(env,one)||!constantTimeEqual(await hash(token),env.OWNER_ACTIVATION_HASH)||String(body.email||'').trim().toLowerCase()!==env.OWNER_ACTIVATION_EMAIL.toLowerCase())fail('Código de ativação inválido, expirado ou já utilizado.',403);
 if(!await one("SELECT id FROM churches WHERE id='church'"))fail('Configure a igreja antes de ativar o administrador.',409);
 passwordCheck(body.password);
 const existing=await one("SELECT * FROM profiles WHERE church_id='church' AND email=?",env.OWNER_ACTIVATION_EMAIL.toLowerCase());
 const name=String(body.name||existing?.name||'').trim();if(!name||name.length>150)fail('Informe seu nome completo.');
 const at=new Date().toISOString(),profile={...existing,id:existing?.id||crypto.randomUUID(),church_id:'church',name,email:env.OWNER_ACTIVATION_EMAIL.toLowerCase(),role:'Administrador',permissions:'{}',status:'Ativo',password_hash:await password(body.password),created_at:existing?.created_at||at,updated_at:at};
 const operations=[stmt('INSERT INTO security_tasks (name,cursor,status,updated_at) VALUES (?,?,?,?)','owner-activation:'+env.OWNER_ACTIVATION_HASH,JSON.stringify({profile_id:profile.id}),'completed',at)];
 operations.push(existing?stmt("UPDATE profiles SET name=?,role='Administrador',permissions='{}',status='Ativo',password_hash=?,updated_at=?,deleted_at=NULL WHERE id=? AND church_id='church'",name,profile.password_hash,at,profile.id):stmt('INSERT INTO profiles (id,church_id,name,email,role,permissions,status,password_hash,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)',profile.id,'church',name,profile.email,'Administrador','{}','Ativo',profile.password_hash,at,at));
 operations.push(stmt("DELETE FROM sessions WHERE profile_id=? AND church_id='church'",profile.id),audit(profile,'Administrador ativado pelo proprietário','profiles',profile.id,{email:profile.email}));
 await db().batch(operations);return session(profile,request);
}
