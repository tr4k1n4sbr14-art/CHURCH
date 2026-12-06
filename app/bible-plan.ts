import plan from './bible-plan.json';
export function brazilDate(date=new Date()) {
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
 const value=(type:string)=>parts.find(p=>p.type===type)!.value;
 return `${value('year')}-${value('month')}-${value('day')}`;
}
export function dailyReading(date=new Date()) {
 const day=brazilDate(date),index=((Math.floor((Date.parse(day+'T12:00:00Z')-Date.parse('2026-01-01T12:00:00Z'))/86400000)%plan.length)+plan.length)%plan.length;
 return {...plan[index],date:day,reference:`${plan[index].book} ${plan[index].chapter}:${plan[index].verse}`,chapterReference:`${plan[index].book} ${plan[index].chapter}`,translation:'Almeida Revista e Corrigida, Lisboa 1911',source:'https://github.com/seven1m/open-bibles/blob/master/por-arc1911.usfx.xml',license:'Domínio público'};
}
