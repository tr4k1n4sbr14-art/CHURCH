import {dailyVerseApi,churchReading,canChooseDaily} from './daily-verse-api';
import {devotionalApi} from './devotional-api';
import {dailyReading} from './bible-plan';
type Row=Record<string,any>;
export async function faithApi(ctx:any):Promise<Response|null>{
 const {path,request,body,p,all,one,stmt,db,fail,json,audit,manages}=ctx;
 if(path[0]!=='faith')return null;
 const editorial=await dailyVerseApi(ctx);if(editorial)return editorial;
 const devotional=await devotionalApi(ctx);if(devotional)return devotional;
 const kind=path[1],id=path[2],at=new Date().toISOString();
 const teacher=p.role==='Administrador'||(p.role==='Pastor'&&manages(p));
 const rows=(table:string)=>all(`SELECT * FROM faith_${table} WHERE church_id=? AND deleted_at IS NULL`,p.church_id);
 const get=async(table:string,id:string)=>{const r=await one(`SELECT * FROM faith_${table} WHERE id=? AND church_id=? AND deleted_at IS NULL`,id,p.church_id);if(!r)fail('Registro não encontrado.',404);return r;};
 const published=async(courseId:string)=>{const c=await get('courses',courseId);if(!teacher&&c.status!=='Publicado')fail('Curso ainda não publicado.',403);return c;};
 if(kind==='daily'&&request.method==='GET') {const daily=await churchReading(p,one);const read=await one('SELECT id,reference FROM faith_readings WHERE church_id=? AND profile_id=? AND reading_date=? AND deleted_at IS NULL',p.church_id,p.id,daily.date);return json({daily,read:!!read&&read.reference===daily.chapterReference,canChoose:await canChooseDaily(p,one)});}
 if(kind==='overview'&&request.method==='GET'){
  const courses=(await rows('courses')).filter((r:Row)=>teacher||r.status==='Publicado'),ids=courses.map((r:Row)=>r.id);
  const lessons=(await rows('lessons')).filter((r:Row)=>ids.includes(r.course_id)&&(teacher||r.status==='Publicado'));
  const enrollments=(await rows('enrollments')).filter((r:Row)=>ids.includes(r.course_id)&&(teacher||r.profile_id===p.id));
  const progress=(await rows('progress')).filter((r:Row)=>lessons.some((l:Row)=>l.id===r.lesson_id)&&(teacher||r.profile_id===p.id));
  const names:Row={};if(teacher&&enrollments.length){for(const r of await all('SELECT id,name FROM profiles WHERE church_id=? AND deleted_at IS NULL',p.church_id))names[r.id]=r.name;}
  return json({courses,lessons,enrollments,progress,names,canTeach:teacher&&!p.demo});
 }
 if(path.length>3||!['POST','PATCH','DELETE'].includes(request.method))fail('Rota não encontrada.',404);
 const allowed:Record<string,string[]>={courses:['title','kind','description','instructor','start_at','location','status'],lessons:['course_id','title','content','bible_reference','resource_url','sort_order','status'],enrollments:['course_id','profile_id','status'],progress:['lesson_id','profile_id','done'],readings:['profile_id','reading_date','reference']};
 if(!allowed[kind])fail('Recurso não encontrado.',404);
 if((request.method!=='POST'&&!id)||(request.method==='POST'&&id))fail('Caminho inválido.');
 const old=id?await get(kind,id):null,r:Row={...old};
 const text=(key:string,required=false,max=6000)=>{const value=body[key]??old?.[key]??'';if(typeof value!=='string'||value.length>max||(required&&!value.trim()))fail('Preencha corretamente: '+key);r[key]=value.trim();};
 const option=(key:string,choices:string[],fallback:string)=>{text(key);r[key]||=fallback;if(!choices.includes(r[key]))fail('Opção inválida: '+key);};
 if(['courses','lessons'].includes(kind)){
  if(!teacher)fail('Somente a administração e pastores com gestão podem organizar a formação.',403);
  text('title',true,150);option('status',['Rascunho','Publicado'],'Rascunho');
  if(kind==='courses'){option('kind',['Escola Bíblica','Curso para Batismo'],'Escola Bíblica');text('description');text('instructor',false,150);text('location',false,200);text('start_at');if(r.start_at){if(!r.start_at.includes('T')||!Number.isFinite(Date.parse(r.start_at)))fail('Data inválida.');r.start_at=new Date(r.start_at).toISOString();}}
  else{text('course_id',true);await get('courses',r.course_id);if(old&&old.course_id!==r.course_id)fail('O curso não pode ser alterado.');text('content',true);text('bible_reference',false,200);text('resource_url');if(r.resource_url){let u;try{u=new URL(r.resource_url);}catch{fail('Link inválido.');}if(!u||!['https:','http:'].includes(u.protocol)||u.username||u.password)fail('Link inválido.');}r.sort_order=Number(body.sort_order??old?.sort_order??1);if(!Number.isInteger(r.sort_order)||r.sort_order<1||r.sort_order>999)fail('Informe uma ordem válida.');}
 }else{
  r.profile_id=old?.profile_id||p.id;
  if(kind==='enrollments'){
   text('course_id',true);await published(r.course_id);if(old&&old.course_id!==r.course_id)fail('O curso não pode ser alterado.');
   if(teacher&&old&&body.status==='Concluído')r.status='Concluído';
   else{if(r.profile_id!==p.id)fail('Você só pode alterar sua própria inscrição.',403);option('status',['Inscrito','Cancelado'],'Inscrito');}
  }else{
   if(r.profile_id!==p.id)fail('Acesso restrito ao próprio usuário.',403);
   if(kind==='progress'){text('lesson_id',true);if(old&&old.lesson_id!==r.lesson_id)fail('A aula deste registro não pode ser alterada.');const l=await get('lessons',r.lesson_id);await published(l.course_id);if(l.status!=='Publicado')fail('Aula ainda não publicada.',403);if(!await one("SELECT id FROM faith_enrollments WHERE church_id=? AND profile_id=? AND course_id=? AND status IN ('Inscrito','Concluído') AND deleted_at IS NULL",p.church_id,p.id,l.course_id))fail('Inscreva-se no curso para registrar sua leitura.',403);if(![true,false,0,1].includes(body.done))fail('Informe a conclusão da aula.');r.done=body.done?1:0;}
   else {const reading=await churchReading(p,one);r.reading_date=reading.date;r.reference=reading.chapterReference;const previous=await one('SELECT id,reference FROM faith_readings WHERE church_id=? AND profile_id=? AND reading_date=? AND deleted_at IS NULL',p.church_id,p.id,reading.date);if(previous&&request.method==='POST'){if(previous.reference===reading.chapterReference)fail('Leitura de hoje já concluída.',409);await stmt('UPDATE faith_readings SET reference=?,updated_at=? WHERE id=? AND church_id=? AND profile_id=?',reading.chapterReference,at,previous.id,p.church_id,p.id).run();return json({ok:true,id:previous.id});}}
  }
 }
 const values=Object.fromEntries(allowed[kind].map(k=>[k,r[k]??''])),rid=id||crypto.randomUUID();let op;
 if(request.method==='DELETE')op=stmt(`UPDATE faith_${kind} SET deleted_at=?,updated_at=? WHERE id=? AND church_id=?`,at,at,rid,p.church_id);
 else if(old)op=stmt(`UPDATE faith_${kind} SET ${Object.keys(values).map(k=>k+'=?').join(',')},updated_at=? WHERE id=? AND church_id=?`,...Object.values(values),at,rid,p.church_id);
 else{const record={id:rid,church_id:p.church_id,...values,created_at:at,updated_at:at};op=stmt(`INSERT INTO faith_${kind} (${Object.keys(record).join(',')}) VALUES (${Object.keys(record).map(()=>'?').join(',')})`,...Object.values(record));}
 await db().batch([op,audit(p,request.method,'faith_'+kind,rid,{status:r.status||'Atualizado'})]);return json({ok:true,id:rid});
}
