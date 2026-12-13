'use client';
import {ministryIconList} from './module-icons';
import {Music,Camera,Sparkles,Baby,HandHeart,Church,ChevronDown} from 'lucide-react';
type Row=Record<string,any>;
export function ministrySections(name:string,role:string,childrenAccess:boolean){
const special:Record<string,string[][]>={Louvor:[['music_songs','Biblioteca musical']],Mídia:[['operational_checklists','Operação técnica']],Dança:[['choreographies','Coreografias'],['dance_presentations','Apresentações']],Infantil:childrenAccess?[['children_classes','Turmas'],['children_class_team','Professores e auxiliares'],['children_lessons','Planejamento de aulas'],['children_enrollments','Crianças'],['children_guardians','Responsáveis autorizados'],['children_visits','Entrada e saída']]:[],Diaconato:[['service_sectors','Setores de serviço'],['service_assignments','Equipe por setor'],['operational_checklists','Checklist']]};
return [['overview','Visão do ministério'],['schedules','Escalas'],...(special[name]||[]),['library_materials','Materiais'],['calendar','Calendário'],['team','Equipe e funções'],...(role!=='Integrante'?[['meetings','Ensaios e reuniões']]:[]),['announcements','Comunicados'],...(role!=='Integrante'?[['reports','Participação'],['history','Histórico']]:[])];
}
export function MinistryNavigation({data,selected,section,active,childrenAccess,open}:{data:Row,selected:string,section:string,active:boolean,childrenAccess:boolean,open:(id:string,section:string)=>void}){
const names=['Louvor','Mídia','Dança','Infantil','Diaconato'],icons=ministryIconList;
return <div className="nav-group ministry-sidebar-group"><span>MINISTÉRIOS</span>{data.ministries.map((m:Row)=>{const Icon=icons[names.indexOf(m.name)]||Church,isOpen=active&&selected===m.id;const sections=ministrySections(m.name,data.user.role,childrenAccess);return <div key={m.id} className="ministry-sidebar-item"><button className={'ministry-sidebar-parent '+(isOpen?'active':'')} aria-expanded={isOpen} onClick={()=>open(m.id,'overview')}><Icon size={18}/><span>{m.name}</span><ChevronDown size={14} className={isOpen?'expanded':''}/></button>{isOpen&&<div className="ministry-sidebar-sections">{sections.map(([key,label])=><button key={key} aria-current={section===key?'page':undefined} className={section===key?'active':''} onClick={()=>open(m.id,key)}>{label}</button>)}</div>}</div>;})}</div>;
}
