import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {transform} from 'esbuild';
const moduleFrom=async path=>{const {code}=await transform(readFileSync(path,'utf8'),{loader:'ts',format:'esm'});return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));};
export async function testSecurity({call,assert:baseAssert,ac,changed,db,route,member,files}){
 let extra=0;const assert=new Proxy(baseAssert,{get(target,key){const value=target[key];return typeof value==='function'?(...args)=>{extra++;return value.apply(target,args);}:value;}});
 const {dataProtection,encryptedFields}=await moduleFrom('app/data-protection.ts');
 const protection=dataProtection(globalThis.__churchTestEnv.DATA_ENCRYPTION_KEYS),raw=globalThis.__churchTestEnv.DB;
 for(const [table,columns]of Object.entries(encryptedFields)){const existing=db.prepare(`PRAGMA table_info(${table})`).all().map(c=>c.name);for(const column of columns)assert.ok(existing.includes(column),table+'.'+column);}
 const cipher=await protection.seal('Informação privada','test.context');
 assert.ok(cipher.startsWith('ifenc:v1:'));assert.ok(!cipher.includes('Informação'));assert.equal(await protection.open(cipher,'test.context'),'Informação privada');
 assert.notEqual(await protection.seal('Informação privada','test.context'),cipher);
 await assert.rejects(()=>protection.open(cipher,'different.context'),e=>e.status===503);
 const parts=cipher.split(':');const bytes=Buffer.from(parts.at(-1),'base64');bytes[0]^=1;parts[parts.length-1]=bytes.toString('base64');
 await assert.rejects(()=>protection.open(parts.join(':'),'test.context'),e=>e.status===503);
 await assert.rejects(()=>dataProtection().seal('Segredo','context'),e=>e.status===503);
 const oldConfig=JSON.parse(globalThis.__churchTestEnv.DATA_ENCRYPTION_KEYS),nextKey=randomBytes(32).toString('base64');
 const rotated=dataProtection(JSON.stringify({active:'next',keys:{...oldConfig.keys,next:nextKey}}));
 assert.equal(await rotated.open(cipher,'test.context'),'Informação privada');assert.ok((await rotated.seal('Novo','test.context')).startsWith('ifenc:v1:next:'));
 await assert.rejects(()=>dataProtection(JSON.stringify({active:'next',keys:{next:nextKey}})).open(cipher,'test.context'),e=>e.status===503);
 assert.ok(db.prepare('SELECT notes FROM members WHERE id=?').get(member.id).notes.startsWith('ifenc:v1:'));
 const journal=db.prepare("SELECT * FROM faith_devotionals WHERE reflection!='' LIMIT 1").get();assert.ok(journal.reflection.startsWith('ifenc:v1:'));assert.ok(journal.notes.startsWith('ifenc:v1:'));
 assert.ok(db.prepare("SELECT settings FROM admin_fiscal_settings WHERE church_id='church'").get().settings.startsWith('ifenc:v1:'));
 assert.ok(db.prepare('SELECT changes FROM audit_logs LIMIT 1').get().changes.startsWith('ifenc:v1:'));
 assert.ok(db.prepare("SELECT password_hash FROM profiles WHERE church_id='church' LIMIT 1").get().password_hash.startsWith('v2:'));
 for(const bytes of files.values())assert.ok(Buffer.from(bytes).toString().startsWith('iffile:v1:'));
 const bucket=protection.bucket(globalThis.__churchTestEnv.BUCKET);
 await bucket.put('test-private-file','Documento reservado');assert.equal(await (await bucket.get('test-private-file')).text(),'Documento reservado');
 const binary=Uint8Array.from([0,255,128,10,13,0,65]);await bucket.put('test-binary',binary);assert.deepEqual(new Uint8Array(await (await bucket.get('test-binary')).arrayBuffer()),binary);
 const damaged=new Uint8Array(files.get('test-binary'));damaged[damaged.length-1]^=1;files.set('test-binary',damaged);await assert.rejects(()=>bucket.get('test-binary'),e=>e.status===503);files.delete('test-binary');
 files.set('test-wrong-context',files.get('test-private-file'));await assert.rejects(()=>bucket.get('test-wrong-context'),e=>e.status===503);files.delete('test-wrong-context');files.delete('test-private-file');
 await assert.rejects(()=>protection.database(raw).prepare("UPDATE members SET notes='plain' WHERE id=?").bind(member.id).run(),e=>e.status===503);
 // Legacy plaintext migrates in small batches while reads and role checks work.
 db.prepare('UPDATE members SET notes=?,phone=? WHERE id=?').run('Nota antiga a proteger','(66) 99999-9999',member.id);
 const oldFile=db.prepare("SELECT file_key FROM library_materials WHERE church_id='church' AND file_key!='' LIMIT 1").get();files.set(oldFile.file_key,new TextEncoder().encode('Arquivo antigo a proteger'));
 let complete=false;for(let i=0;i<80;i++){const result=await protection.migrate(raw,globalThis.__churchTestEnv.BUCKET,3);if(result.completed){complete=true;break;}}
 assert.equal(complete,true);assert.ok(db.prepare('SELECT notes FROM members WHERE id=?').get(member.id).notes.startsWith('ifenc:v1:'));
 assert.equal((await call('boot','GET',undefined,ac)).members.find(m=>m.id===member.id).notes,'Nota antiga a proteger');
 assert.equal(await (await bucket.get(oldFile.file_key)).text(),'Arquivo antigo a proteger');
 assert.equal((await protection.migrate(raw,globalThis.__churchTestEnv.BUCKET,3)).changed,0);
 const configuredKeys=globalThis.__churchTestEnv.DATA_ENCRYPTION_KEYS;delete globalThis.__churchTestEnv.DATA_ENCRYPTION_KEYS;
 try{await call('members','POST',{name:'Não salvar sem chave',notes:'Privado'},ac,503);assert.equal(db.prepare("SELECT COUNT(*) AS n FROM members WHERE name='Não salvar sem chave'").get().n,0);}finally{globalThis.__churchTestEnv.DATA_ENCRYPTION_KEYS=configuredKeys;}
 for(const [table,columns]of Object.entries(encryptedFields))for(const column of columns)assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ${column} IS NOT NULL AND ${column}!='' AND substr(${column},1,9)!='ifenc:v1:'`).get().n,0,table+'.'+column);
 // Malformed JSON and cross-site writes fail before reaching any business action.
 const request=(body,extra={})=>new Request('https://church.test/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:'https://church.test',...extra},body});
 for(const body of ['null','[]','42','"texto"','{'])assert.equal((await route.POST(request(body))).status,400);
 assert.equal((await route.POST(request('{}',{'sec-fetch-site':'cross-site'}))).status,403);
 assert.equal((await route.POST(request(JSON.stringify({padding:'x'.repeat(2000001)})))).status,413);
 for(let i=0;i<8;i++)await call('auth/login','POST',{email:'bruteforce@example.test',password:'Senha-errada-123!'},null,401,{'cf-connecting-ip':'192.0.2.'+(i+1)});
 await call('auth/login','POST',{email:'bruteforce@example.test',password:'Senha-errada-123!'},null,429,{'cf-connecting-ip':'192.0.2.99'});
 const {passwordHash,verifyPassword,constantTimeEqual}=await moduleFrom('app/auth-security.ts');
 const hashed=await passwordHash('Senha-só-no-teste-123!',globalThis.__churchTestEnv.AUTH_PEPPER);
 assert.equal(await verifyPassword('Senha-só-no-teste-123!',hashed,globalThis.__churchTestEnv.AUTH_PEPPER),true);
 assert.equal(await verifyPassword('Senha-errada',hashed,globalThis.__churchTestEnv.AUTH_PEPPER),false);assert.equal(await verifyPassword('Senha-só-no-teste-123!',hashed,'d'.repeat(64)),false);
 assert.equal(constantTimeEqual('a','a'),true);assert.equal(constantTimeEqual('a','aa'),false);
 const legacy=await call('profiles','POST',{name:'Perfil legado isolado',email:'legacy-security@example.test',role:'Pastor',password:'Senha-legada-isolada-123!'},ac);
 const legacyKey=await crypto.subtle.importKey('raw',new TextEncoder().encode('Senha-legada-isolada-123!'),'PBKDF2',false,['deriveBits']);
 const legacyBits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode('legacy-test-salt'),iterations:100000,hash:'SHA-256'},legacyKey,256);
 db.prepare('UPDATE profiles SET password_hash=? WHERE id=?').run('legacy-test-salt:'+Buffer.from(legacyBits).toString('hex'),legacy.id);
 await call('auth/login','POST',{email:'legacy-security@example.test',password:'Senha-legada-isolada-123!'});
 assert.ok(db.prepare('SELECT password_hash FROM profiles WHERE id=?').get(legacy.id).password_hash.startsWith('v2:'));
 // Reset codes are single-use even when submitted concurrently.
 const target=(await call('boot','GET',undefined,changed.cookie)).user.id;
 const superseded=await call('auth/recovery','POST',{profile_id:target},ac);
 const reset=await call('auth/recovery','POST',{profile_id:target},ac);
 await call('auth/reset','POST',{token:superseded.token,password:'Senha-antiga-recusada-123!'},null,400);
 const requests=await Promise.all([route.POST(new Request('https://church.test/api/auth/reset',{method:'POST',headers:{'content-type':'application/json',origin:'https://church.test','cf-connecting-ip':'192.0.2.200'},body:JSON.stringify({token:reset.token,password:'Nova-senha-isolada-123!'})})),route.POST(new Request('https://church.test/api/auth/reset',{method:'POST',headers:{'content-type':'application/json',origin:'https://church.test','cf-connecting-ip':'192.0.2.201'},body:JSON.stringify({token:reset.token,password:'Outra-senha-isolada-123!'})}))]);
 assert.deepEqual(requests.map(r=>r.status).sort(),[200,400]);await call('boot','GET',undefined,changed.cookie,401);
 const {secureResponse}=await moduleFrom('app/security-headers.ts');const response=secureResponse(new Response('<html/>',{headers:{'content-type':'text/html'}}),new Request('https://church.test/'));
 assert.equal(response.headers.get('x-content-type-options'),'nosniff');assert.equal(response.headers.get('strict-transport-security'),'max-age=31536000');assert.ok(response.headers.get('content-security-policy').includes("object-src 'none'"));assert.equal(response.headers.get('cache-control'),'private, no-store');
 return extra;
}
