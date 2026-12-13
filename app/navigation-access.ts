// Shared by the sidebar and quick navigation; shortcuts never widen access.
export function visibleNavigation(id:string,role:string){
 if(role==='Membro')return ['worship','giving','solidarity','dashboard','calendar','events','community','announcements','meetings','birthdays','bible','school','baptism'].includes(id);
 if(role==='Integrante')return ['worship','giving','solidarity','dashboard','ministries','schedules','calendar','events','absence_requests','announcements','birthdays','serve','community','bible','school','baptism'].includes(id);
 return ['Administrador','Pastor'].includes(role)||!['profiles','audit','settings'].includes(id);
}
export const normalizeNavigation=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
export type NavigationTarget={id:string;label:string;group:string;page:string;ministry?:string;section?:string;admin?:string};
export function searchNavigation(items:NavigationTarget[],query:string){
 const words=normalizeNavigation(query).split(/\s+/).filter(Boolean);
 const aliases:Record<string,string>={calendar:'agenda encontros',bible:'devocional versiculo leitura biblia',giving:'pix dizimos ofertas contribuir',worship:'transmissao live youtube gravacoes',solidarity:'campanhas doacoes acoes solidarias',profiles:'usuarios cargos permissoes',members:'integrantes equipe voluntarios',school:'escola biblica cursos',baptism:'batismo cursos',schedules:'escala escalas confirmacao participar'};
 return items.filter(item=>words.every(word=>normalizeNavigation(item.label+' '+item.group+' '+(aliases[item.section||item.page]||'')).includes(word)));
}
