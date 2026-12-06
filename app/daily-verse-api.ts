import catalogData from './bible-catalog.json';
import {brazilDate,dailyReading} from './bible-plan';
type Row=Record<string,any>;
const catalog:Row=catalogData;
export function validChapterReference(value:unknown){return typeof value==='string'&&value.length<=150&&Object.values(catalog).some((book:Row)=>Object.keys(book.chapters).some(chapter=>value===book.name+' '+chapter));}
export async function canChooseDaily(p:Row,one:any){
 if(p.demo)return false;
 if(['Administrador','Pastor','Líder','Vice-líder'].includes(p.role))return true;
 if(!p.member_id)return false;
 return !!await one("SELECT mm.id FROM ministry_members mm LEFT JOIN ministry_roles r ON r.id=mm.role_id AND r.church_id=mm.church_id AND r.ministry_id=mm.ministry_id AND r.deleted_at IS NULL JOIN members m ON m.id=mm.member_id AND m.church_id=mm.church_id JOIN ministries ministry ON ministry.id=mm.ministry_id AND ministry.church_id=mm.church_id WHERE mm.church_id=? AND mm.member_id=? AND mm.deleted_at IS NULL AND r.deleted_at IS NULL AND m.deleted_at IS NULL AND m.status='Ativo' AND ministry.deleted_at IS NULL AND ministry.status='Ativo' AND (mm.position IN ('Líder','Vice-líder') OR lower(trim(replace(r.name,'Á','á'))) IN ('diácono','diacono','diácona','diacona')) LIMIT 1",p.church_id,p.member_id);
}
export async function churchReading(p:Row,one:any,date=brazilDate()){
 const automatic=dailyReading(new Date(date+'T15:00:00Z'));
 const chosen=await one('SELECT d.*,p.name AS chosen_name FROM faith_daily_selections d LEFT JOIN profiles p ON p.id=d.updated_by AND p.church_id=d.church_id WHERE d.church_id=? AND d.reading_date=? AND d.deleted_at IS NULL',p.church_id,date);
 if(!chosen)return {...automatic,selection:'automatic'};
 const book=catalog[chosen.book_id],verse=book?.chapters[String(chosen.chapter)]?.find((v:Row)=>v.verse===chosen.verse);
 if(!verse)return {...automatic,selection:'automatic'};
 return {...automatic,book:book.name,chapter:chosen.chapter,verse:chosen.verse,text:verse.text,path:`/bible/arc1911/${chosen.book_id}-${chosen.chapter}.json`,reference:`${book.name} ${chosen.chapter}:${chosen.verse}`,chapterReference:`${book.name} ${chosen.chapter}`,selection:'leadership',chosenBy:chosen.chosen_name||'Liderança da igreja'};
}
export async function dailyVerseApi(ctx:any):Promise<Response|null>{
 const {path,request,body,p,one,stmt,db,fail,json,audit}=ctx;
 if(path[0]!=='faith'||path[1]!=='verse-editor')return null;
 if(path.length!==2)fail('Rota não encontrada.',404);
 if(!await canChooseDaily(p,one))fail('A escolha diária é reservada ao pastor, liderança e integrantes com a função Diácono.',403);
 const params=new URL(request.url).searchParams,today=brazilDate(),checkDate=(date:any)=>{const max=new Date(Date.parse(today+'T15:00:00Z')+365*86400000).toISOString().slice(0,10);if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T15:00:00Z'))||new Date(date+'T15:00:00Z').toISOString().slice(0,10)!==date||date<today||date>max)fail('Escolha uma data de hoje até os próximos 365 dias.');return date;};
 if(request.method==='GET'){
  const date=checkDate(params.get('date')||today),entry=await one('SELECT * FROM faith_daily_selections WHERE church_id=? AND reading_date=? AND deleted_at IS NULL',p.church_id,date);
  const bookId=params.get('book')||entry?.book_id||'JHN',chapter=Number(params.get('chapter')||entry?.chapter||3),book=catalog[bookId];
  if(!book||!Number.isInteger(chapter)||!book.chapters[chapter])fail('Livro ou capítulo inválido.');
  return json({date,entry:entry||null,books:Object.entries(catalog).map(([id,b])=>({id,name:b.name,chapters:Object.keys(b.chapters).map(Number)})),preview:{book_id:bookId,book:book.name,chapter,verses:book.chapters[chapter]},daily:await churchReading(p,one,date)});
 }
 if(request.method!=='POST')fail('Método não permitido.',405);
 const date=checkDate(body.reading_date),book=catalog[body.book_id],chapter=Number(body.chapter),verse=Number(body.verse);
 if(!book||!Number.isInteger(chapter)||!Number.isInteger(verse)||!book.chapters[chapter]?.some((v:Row)=>v.verse===verse))fail('Selecione um versículo existente.');
 const old=await one('SELECT * FROM faith_daily_selections WHERE church_id=? AND reading_date=? AND deleted_at IS NULL',p.church_id,date);
 if(old&&body.updated_at!==old.updated_at)fail('Outra pessoa alterou esta escolha. Reabra a data para conferir antes de publicar.',409);
 if(!old&&body.updated_at)fail('Reabra a data para conferir a escolha atual.',409);
 const at=new Date(Math.max(Date.now(),old?Date.parse(old.updated_at)+1:0)).toISOString(),id=old?.id||crypto.randomUUID();let operation;
 if(old)operation=stmt('UPDATE faith_daily_selections SET book_id=?,chapter=?,verse=?,updated_by=?,updated_at=? WHERE id=? AND church_id=? AND updated_at=? AND deleted_at IS NULL',body.book_id,chapter,verse,p.id,at,id,p.church_id,body.updated_at);
 else operation=stmt('INSERT INTO faith_daily_selections (id,church_id,reading_date,book_id,chapter,verse,updated_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)',id,p.church_id,date,body.book_id,chapter,verse,p.id,at,at);
 const result=await operation.run();if(old&&!result.meta.changes)fail('Outra pessoa alterou esta escolha. Reabra a data antes de publicar.',409);
 await audit(p,'Versículo diário escolhido','faith_daily_selections',id,{date,reference:`${book.name} ${chapter}:${verse}`}).run();
 return json({ok:true,daily:await churchReading(p,one,date),updated_at:at});
}
