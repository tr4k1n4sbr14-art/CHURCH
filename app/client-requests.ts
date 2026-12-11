// Short-lived in-memory deduplication only. No API response is stored on disk.
let account='',epoch=0;
const cache=new Map<string,{expires:number,response:Response}>(),pending=new Map<string,Promise<Response>>();
export function setRequestAccount(next:string){if(next!==account){account=next;epoch++;cache.clear();pending.clear();}}
export function resetRequests(){epoch++;cache.clear();pending.clear();}
export async function sessionFetch(input:string,init:RequestInit={}):Promise<Response>{
 const method=init.method||'GET';
 if(method!=='GET'){resetRequests();return fetch(input,{...init,credentials:'same-origin'});}
 const allowed=!!account&&/^\/api\/(church-community\/(worship|giving|solidarity)|administrative\/overview|product\/attention|experience\/overview|faith\/(overview|daily))(\?|$)/.test(input);
 if(!allowed)return fetch(input,{...init,credentials:'same-origin'});
 const key=account+':'+input,hit=cache.get(key);if(hit&&hit.expires>Date.now())return hit.response.clone();
 const previous=pending.get(key);if(previous)return (await previous).clone();
 const started=epoch;
 const request=fetch(input,{...init,credentials:'same-origin'}).then(r=>{if(epoch!==started)throw new Error('A sessão mudou. Reabra esta tela.');if(r.ok)cache.set(key,{response:r.clone(),expires:Date.now()+10000});return r;}).finally(()=>{if(pending.get(key)===request)pending.delete(key);});
 pending.set(key,request);return (await request).clone();
}
