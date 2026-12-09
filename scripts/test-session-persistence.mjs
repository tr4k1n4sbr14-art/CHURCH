import {createHash} from 'node:crypto';
export async function testSessionPersistence({call,assert,route,db}){
 let checks=0;
 const login=await call('auth/login','POST',{email:'admin@example.test',password:'Senha-de-teste-123!'});
 const cookie=login.cookie,token=cookie.split('=')[1],id=createHash('sha256').update(token).digest('hex');
 const response=()=>route.GET(new Request('https://church.test/api/auth/session',{headers:{cookie}}));
 let r=await response();assert.equal(r.status,200);assert.equal(r.headers.get('Set-Cookie'),null);checks+=2;
 const initial=db.prepare('SELECT * FROM sessions WHERE id=?').get(id);
 assert.ok(Date.parse(initial.expires_at)-Date.now()>29*86400000);checks++;
 db.prepare('UPDATE sessions SET expires_at=? WHERE id=?').run(new Date(Date.now()+3600000).toISOString(),id);
 r=await response();assert.equal(r.status,200);assert.match(r.headers.get('Set-Cookie'),/HttpOnly/);assert.match(r.headers.get('Set-Cookie'),/Secure/);assert.match(r.headers.get('Set-Cookie'),/Max-Age=25\d{5}/);checks+=4;
 const user=await r.json();
 db.prepare('UPDATE sessions SET expires_at=? WHERE id=?').run(new Date(Date.now()+3600000).toISOString(),id);
 const invalid=await route.GET(new Request('https://church.test/api/not-a-resource',{headers:{cookie}}));assert.ok(invalid.status>=400);assert.match(invalid.headers.get('Set-Cookie'),/Max-Age=/);checks+=2;
assert.ok(!JSON.stringify(user).includes('session_expires'));assert.ok(!JSON.stringify(user).includes('password_hash'));checks+=2;
 assert.ok(Date.parse(db.prepare('SELECT expires_at FROM sessions WHERE id=?').get(id).expires_at)>Date.now()+29*86400000);checks++;
 db.prepare('UPDATE sessions SET expires_at=? WHERE id=?').run(new Date(Date.now()-1000).toISOString(),id);assert.equal((await response()).status,401);checks++;
 db.prepare('UPDATE sessions SET expires_at=?,created_at=? WHERE id=?').run(new Date(Date.now()+86400000).toISOString(),new Date(Date.now()-91*86400000).toISOString(),id);assert.equal((await response()).status,401);checks++;
 db.prepare('UPDATE sessions SET expires_at=?,created_at=? WHERE id=?').run(new Date(Date.now()+86400000).toISOString(),new Date().toISOString(),id);
 const profile=db.prepare('SELECT profile_id FROM sessions WHERE id=?').get(id).profile_id;db.prepare("UPDATE profiles SET status='Inativo' WHERE id=?").run(profile);assert.equal((await response()).status,401);checks++;db.prepare("UPDATE profiles SET status='Ativo' WHERE id=?").run(profile);
 await call('auth/logout','POST',{},cookie);assert.equal((await response()).status,401);checks++;
 return checks;
}
