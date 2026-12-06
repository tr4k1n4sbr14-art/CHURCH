import {churchReading,validChapterReference} from './daily-verse-api';
import {brazilDate,dailyReading} from './bible-plan';
export async function devotionalApi(ctx:any):Promise<Response|null>{
 const {path,request,body,p,all,one,stmt,db,fail,json,audit}=ctx;
 if(path[0]!=='faith'||path[1]!=='devotionals')return null;
 if(path.length!==2)fail('Rota não encontrada.',404);
 const params=new URL(request.url).searchParams;
 const checkDate=(value:any)=>{if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(Date.parse(value+'T15:00:00Z'))||new Date(value+'T15:00:00Z').toISOString().slice(0,10)!==value||value>brazilDate())fail('Escolha uma data válida até hoje.');return value;};
 if(request.method==='GET'){
  if(params.has('date')){const date=checkDate(params.get('date'));const entry=await one('SELECT * FROM faith_devotionals WHERE church_id=? AND profile_id=? AND reading_date=? AND deleted_at IS NULL',p.church_id,p.id,date);return json({entry:entry||null,reference:entry?.reference||(await churchReading(p,one,date)).chapterReference,date});}
  const before=params.get('before');if(before)checkDate(before);
  const records=await all('SELECT id,reading_date,reference,status,updated_at FROM faith_devotionals WHERE church_id=? AND profile_id=? AND deleted_at IS NULL'+(before?' AND reading_date<?':'')+' ORDER BY reading_date DESC LIMIT 21',p.church_id,p.id,...(before?[before]:[]));
  return json({entries:records.slice(0,20),next:records.length>20?records[19].reading_date:null});
 }
 if(request.method!=='POST')fail('Método não permitido.',405);
 const date=checkDate(body.reading_date),old=await one('SELECT * FROM faith_devotionals WHERE church_id=? AND profile_id=? AND reading_date=? AND deleted_at IS NULL',p.church_id,p.id,date);
 const values:Record<string,any>={};for(const key of ['reflection','application','prayer','notes']){const value=body[key]??'';if(typeof value!=='string'||value.length>8000)fail('Cada campo pode ter até 8.000 caracteres.');values[key]=value.trim();}
 if(!Object.values(values).some(Boolean))fail('Escreva sua reflexão ou uma anotação antes de salvar.');
 if(body.reference!==undefined&&!validChapterReference(body.reference))fail('Referência bíblica inválida.');
 const status=body.status??'Rascunho';if(!['Rascunho','Concluído'].includes(status))fail('Situação inválida.');
 if(old&&body.updated_at!==old.updated_at)fail('Este devocional foi alterado em outra janela. Reabra a data para carregar a versão salva antes de editar.',409);
 if(!old&&body.updated_at)fail('Não foi possível localizar a versão anterior.',409);
 const at=new Date(Math.max(Date.now(),old?Date.parse(old.updated_at)+1:0)).toISOString(),reference=old?.reference||body.reference||(await churchReading(p,one,date)).chapterReference,id=old?.id||crypto.randomUUID();
 if(old){const result=await stmt('UPDATE faith_devotionals SET reflection=?,application=?,prayer=?,notes=?,status=?,updated_at=? WHERE id=? AND church_id=? AND profile_id=? AND updated_at=? AND deleted_at IS NULL',values.reflection,values.application,values.prayer,values.notes,status,at,id,p.church_id,p.id,body.updated_at).run();if(!result.meta.changes)fail('Este devocional foi alterado em outra janela. Reabra a data antes de editar.',409);}
 else await stmt('INSERT INTO faith_devotionals (id,church_id,profile_id,reading_date,reference,reflection,application,prayer,notes,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',id,p.church_id,p.id,date,reference,values.reflection,values.application,values.prayer,values.notes,status,at,at).run();
 // Record only the action/date, never the person's reflections or prayer text.
 await audit(p,'Devocional salvo','faith_devotionals',id,{date,status}).run();
 const entry=await one('SELECT * FROM faith_devotionals WHERE id=? AND church_id=? AND profile_id=?',id,p.church_id,p.id);
 return json({ok:true,entry});
}
