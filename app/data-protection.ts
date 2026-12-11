// Server-only authenticated encryption. Runtime keys must never enter a client bundle.
type Row = Record<string, any>;
const encoder = new TextEncoder(), decoder = new TextDecoder();
export const encryptedFields: Record<string, string[]> = {
 giving_settings:['pix_key','receiver_name'],
 push_subscriptions:['subscription'],
 whatsapp_settings:['settings'],whatsapp_events:['payload'],
 church_link_requests: ['message','response'], service_templates: ['config'],
 members: ['phone','photo','notes'],
 children_enrollments: ['name','birth_date','notes'],
 absence_requests: ['reason'], meeting_minutes: ['decisions'],
 faith_devotionals: ['reflection','application','prayer','notes'],
 experience_prayers: ['title','content'],
 audit_logs: ['changes'],
 admin_accounts: ['name'], admin_transactions: ['party','description'],
 admin_payables: ['title','supplier'], admin_purchases: ['justification','decision_reason'],
 admin_quotes: ['supplier','notes'], admin_assets: ['name','serial','location','notes','retired_reason'],
 admin_loans: ['purpose'], admin_maintenance: ['description','location','resolution'],
 admin_movements: ['details'], admin_documents: ['name'], admin_fiscal_settings: ['settings'],
 admin_fiscal_certificates: ['metadata','last_status'],
 admin_fiscal_drafts: ['recipient_name','recipient_document','description'],
};
const prefix = 'ifenc:v1:';
const filePrefix = 'iffile:v1:';
const unavailable = () => Object.assign(new Error('Proteção de dados indisponível. Contate o administrador.'), {status:503});
const b64 = (bytes:Uint8Array) => { let value='';for(let i=0;i<bytes.length;i+=8192)value+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(value); };
const unb64 = (value:string) => Uint8Array.from(atob(value), c=>c.charCodeAt(0));

export function dataProtection(serialized?:string) {
 let keys: {active:string,keys:Record<string,string>}|undefined;
 const imported = new Map<string,Promise<CryptoKey>>();
 function config(){
  if(keys)return keys;
  try {const value=JSON.parse(serialized||'');if(!/^[a-zA-Z0-9_-]{1,40}$/.test(value.active)||!value.keys||typeof value.keys!=='object'||Array.isArray(value.keys)||!Object.hasOwn(value.keys,value.active))throw Error();for(const [id,key]of Object.entries(value.keys)){if(!/^[a-zA-Z0-9_-]{1,40}$/.test(id)||typeof key!=='string'||unb64(key).length!==32)throw Error();}keys=value;return keys!;}catch{throw unavailable();}
 }
 const key=(id:string)=>{const value=config().keys[id];if(!value)throw unavailable();if(!imported.has(id))imported.set(id,crypto.subtle.importKey('raw',unb64(value),{name:'AES-GCM'},false,['encrypt','decrypt']));return imported.get(id)!;};
 async function seal(value:string,context:string){
  if(!value)return value;
  const id=config().active,iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode('igreja-familia:'+context),tagLength:128},await key(id),encoder.encode(value));
  return prefix+id+':'+b64(iv)+':'+b64(new Uint8Array(cipher));
 }
 async function open(value:any,context:string){
  if(typeof value!=='string'||!value.startsWith(prefix))return value;
  try {const parts=value.slice(prefix.length).split(':');if(parts.length!==3)throw Error();const [id,iv,cipher]=parts;if(unb64(iv).length!==12)throw Error();return decoder.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv),additionalData:encoder.encode('igreja-familia:'+context),tagLength:128},await key(id),unb64(cipher)));}catch{throw unavailable();}
 }
 async function readRow(sql:string,row:Row|null){
  if(!row)return row;
  const table=sql.match(/\bFROM\s+[`"]?([a-z_]+)[`"]?/i)?.[1];
  for(const column of encryptedFields[table||'']||[])if(Object.hasOwn(row,column))row[column]=await open(row[column],table+'.'+column);
  return row;
 }
 // Only parameterized INSERT VALUES and direct UPDATE assignments may write
 // protected columns. Reject unsupported expressions instead of saving plaintext.
 function protectedParameters(sql:string):{index:number,context:string}[]{
  const insert=sql.match(/^\s*INSERT\s+(?:OR\s+\w+\s+)?INTO\s+[`"]?([a-z_]+)[`"]?\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/i);
  if(insert){const columns=insert[2].split(',').map(v=>v.trim().replace(/[`"\s]/g,'')),values=insert[3].split(',').map(v=>v.trim());let offset=0;const result:{index:number,context:string}[]=[];for(let i=0;i<columns.length;i++){if(encryptedFields[insert[1]]?.includes(columns[i])){if(values[i]!=='?')throw unavailable();result.push({index:offset,context:insert[1]+'.'+columns[i]});}offset+=(values[i]?.match(/\?/g)||[]).length;}return result;}
  const update=sql.match(/^\s*UPDATE\s+[`"]?([a-z_]+)[`"]?\s+SET\s+([\s\S]+?)\s+WHERE\s/i);
  if(update){const columns=encryptedFields[update[1]]||[],result:{index:number,context:string}[]=[];for(const column of columns){const assignment=new RegExp('(?:^|,)\\s*[`"]?'+column+'[`"]?\\s*=\\s*([^,]+)','i').exec(update[2]);if(!assignment)continue;if(assignment[1].trim()!=='?')throw unavailable();const start=assignment.index+assignment[0].indexOf('=')+1;result.push({index:(update[2].slice(0,start).match(/\?/g)||[]).length,context:update[1]+'.'+column});}return result;}
  const target=sql.match(/^\s*(?:INSERT\s+(?:OR\s+\w+\s+)?INTO|UPDATE)\s+[`"]?([a-z_]+)[`"]?/i)?.[1];
  if(target&&encryptedFields[target]?.some(column=>new RegExp('\\b'+column+'\\b','i').test(sql)))throw unavailable();
  return [];
 }
 function database(raw:any){
  class Prepared {
   constructor(readonly sql:string,readonly args:any[]=[]){ }
   bind(...args:any[]){return new Prepared(this.sql,args);}
   async native(){const args=[...this.args];for(const item of protectedParameters(this.sql)){const value=args[item.index];if(value!=null&&value!==''){if(typeof value!=='string')throw unavailable();args[item.index]=await seal(value,item.context);}}return raw.prepare(this.sql).bind(...args);}
   async all(){const r=await (await this.native()).all();r.results=await Promise.all((r.results||[]).map((row:Row)=>readRow(this.sql,row)));return r;}
   async first(column?:string){const row=await readRow(this.sql,await (await this.native()).first());return column?row?.[column]??null:row;}
   async run(){return (await this.native()).run();}
  }
  const batch=async(queries:Prepared[])=>raw.batch(await Promise.all(queries.map(q=>q.native())));
  return {
   prepare:(sql:string)=>new Prepared(sql),
   batch,
   async readBatch(queries:Prepared[]){
    const results=await batch(queries);
    return Promise.all(queries.map((q,i)=>Promise.all((results[i].results||[]).map((row:Row)=>readRow(q.sql,row)))));
   },
  };
 }
 function bucket(raw:any){
  if(!raw)return undefined;
  return {
   async put(name:string,value:any){
    const bytes=typeof value==='string'?encoder.encode(value):value instanceof Uint8Array?value:value instanceof ArrayBuffer?new Uint8Array(value):new Uint8Array(await new Response(value).arrayBuffer());
    if(bytes.byteLength>12*1024*1024)throw Object.assign(new Error('Arquivo excede o limite de proteção.'),{status:413});
    const id=config().active,iv=crypto.getRandomValues(new Uint8Array(12)),header=encoder.encode(filePrefix+id+':'+b64(iv)+'\n');
    const cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode('igreja-familia:file:'+name),tagLength:128},await key(id),new Uint8Array(bytes)));
    const encrypted=new Uint8Array(header.length+cipher.length);encrypted.set(header);encrypted.set(cipher,header.length);
    return raw.put(name,encrypted,{httpMetadata:{contentType:'application/octet-stream'},customMetadata:{protection:'aes-256-gcm-v1'}});
   },
   async get(name:string){const object=await raw.get(name);if(!object)return null;const bytes=new Uint8Array(await new Response(object.body).arrayBuffer());let clear=bytes;
    if(decoder.decode(bytes.subarray(0,filePrefix.length))===filePrefix){try{const newline=bytes.indexOf(10);if(newline<0||newline>100)throw Error();const parts=decoder.decode(bytes.subarray(filePrefix.length,newline)).split(':');if(parts.length!==2||unb64(parts[1]).length!==12)throw Error();clear=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(parts[1]),additionalData:encoder.encode('igreja-familia:file:'+name),tagLength:128},await key(parts[0]),bytes.subarray(newline+1)));}catch{throw unavailable();}}
    else if(decoder.decode(bytes.subarray(0,prefix.length))===prefix)clear=unb64(await open(decoder.decode(bytes),'file:'+name));
    return {...object,body:new Blob([clear]).stream(),size:clear.length,text:async()=>decoder.decode(clear),arrayBuffer:async()=>clear.slice().buffer};},
   delete:(name:string)=>raw.delete(name),
  };
 }
 // Bounded, idempotent migration; compare the old value to avoid overwriting edits.
 async function migrate(raw:any,rawBucket?:any,limit=30){
  config();let changed=0;
  const task=await raw.prepare("SELECT cursor,status FROM security_tasks WHERE name='storage-encryption-v1'").bind().first();
  if(task?.status==='completed')return {changed:0,completed:true};
  const cursor=task?.cursor?JSON.parse(task.cursor):{table:0,file:''};
  const tables=Object.entries(encryptedFields);
  for(let index=cursor.table;index<tables.length;index++){
   if(changed>=limit)break;
   const [table,columns]=tables[index];cursor.table=index;
   const available=limit-changed;
   const pending=columns.map(c=>`(${c} IS NOT NULL AND ${c}!='' AND substr(${c},1,9)!='${prefix}')`).join(' OR ');
   const result=await raw.prepare(`SELECT id,${columns.join(',')} FROM ${table} WHERE ${pending} LIMIT ?`).bind(limit-changed).all();
   const operations=[];
   for(const row of result.results){for(const column of columns){const value=row[column];if(typeof value==='string'&&value&&!value.startsWith(prefix)){operations.push(raw.prepare(`UPDATE ${table} SET ${column}=? WHERE id=? AND ${column}=?`).bind(await seal(value,table+'.'+column),row.id,value));}}changed++;}
   if(operations.length)await raw.batch(operations);
   if(result.results.length<available)cursor.table=index+1;
  }
  let completed=false;
  if(cursor.table>=tables.length&&changed<limit){
   const remaining=limit-changed;
   const result=await raw.prepare("SELECT key FROM (SELECT file_key AS key FROM library_materials WHERE file_key IS NOT NULL AND file_key!='' UNION SELECT file_key AS key FROM admin_documents WHERE file_key!='' UNION SELECT xml_key AS key FROM admin_fiscal_drafts WHERE xml_key!='' UNION SELECT response_key AS key FROM admin_fiscal_drafts WHERE response_key!='') WHERE key>? ORDER BY key LIMIT ?").bind(cursor.file,remaining).all();
   if(result.results.length&&!rawBucket)throw unavailable();
   for(const row of result.results){const object=await rawBucket.get(row.key);if(object){const bytes=new Uint8Array(await new Response(object.body).arrayBuffer());if(decoder.decode(bytes.subarray(0,filePrefix.length))!==filePrefix&&decoder.decode(bytes.subarray(0,prefix.length))!==prefix)await bucket(rawBucket)!.put(row.key,bytes);}cursor.file=row.key;changed++;}
   completed=result.results.length<remaining;
  }
  await raw.prepare("INSERT INTO security_tasks (name,cursor,status,updated_at) VALUES ('storage-encryption-v1',?,?,?) ON CONFLICT(name) DO UPDATE SET cursor=excluded.cursor,status=excluded.status,updated_at=excluded.updated_at").bind(JSON.stringify(cursor),completed?'completed':'pending',new Date().toISOString()).run();
  return {changed,completed};
 }
 return {seal,open,database,bucket,migrate,configured:()=>{try{config();return true;}catch{return false;}}};
}
