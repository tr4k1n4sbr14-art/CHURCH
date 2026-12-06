import {DEMO_CHURCH} from './demo';
export async function ensureFaithDemo(db:D1Database){
 const at=new Date().toISOString(),ops:D1PreparedStatement[]=[];
 const add=(table:string,values:Record<string,any>)=>{const r={church_id:DEMO_CHURCH,...values,created_at:at,updated_at:at};ops.push(db.prepare(`INSERT OR IGNORE INTO faith_${table} (${Object.keys(r).join(',')}) VALUES (${Object.keys(r).map(()=>'?').join(',')})`).bind(...Object.values(r)));};
 for(const [id,kind,title]of [['demo-faith-school','Escola Bíblica','Conhecendo as Escrituras · exemplo'],['demo-faith-baptism','Curso para Batismo','Preparação para o batismo · exemplo']]){
  add('courses',{id,kind,title,description:'Turma fictícia para conhecer as telas. Conteúdo, doutrina e datas reais são definidos pela liderança da igreja.',instructor:'Responsável de demonstração',start_at:'',location:'Local fictício de exemplo',status:'Publicado'});
  add('lessons',{id:id+'-lesson',course_id:id,title:'Primeiro encontro · exemplo',content:'Esta é uma aula de demonstração. A equipe pastoral pode cadastrar aqui o conteúdo aprovado pela igreja, as referências bíblicas e as orientações para o próximo encontro.',bible_reference:'João 3',resource_url:'',sort_order:1,status:'Publicado'});
 }
 await db.batch(ops);
}
