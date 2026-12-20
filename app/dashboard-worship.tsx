'use client';
import {useEffect,useState} from 'react';
import {Church,Clock,MapPin} from 'lucide-react';

type Row=Record<string,any>;
const zone='America/Cuiaba';
const dayFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
const localDay=(date:Date)=>dayFormatter.formatToParts(date).filter(part=>['year','month','day'].includes(part.type)).map(part=>[part.type,part.value]);
function dateKey(date:Date){const parts=Object.fromEntries(localDay(date));return parts.year+'-'+parts.month+'-'+parts.day;}
export function todayWorship(events:Row[],now=new Date()){
 const today=dateKey(now);
 return events.filter(event=>event.type==='Culto'&&!event.ministry_id&&!event.deleted_at&&Number.isFinite(Date.parse(event.start_at))&&dateKey(new Date(event.start_at))===today).slice().sort((a,b)=>Date.parse(a.start_at)-Date.parse(b.start_at));
}
export function WorshipToday({events,go,now=new Date()}:{events:Row[];go:(page:string)=>void;now?:Date}){
 const worship=todayWorship(events,now);if(!worship.length)return null;
 return <section className="worship-today" aria-labelledby="worship-today-heading"><span className="worship-today-icon" aria-hidden="true"><Church size={26}/></span><div className="worship-today-content"><h2 id="worship-today-heading">Hoje é dia de culto</h2><p>Vamos adorar juntos. Horário de Água Boa (MT).</p><ul>{worship.map(event=><li key={event.id}><strong>{event.title||'Culto da Família Igreja'}</strong><time dateTime={event.start_at}><Clock size={15} aria-hidden="true"/>{new Date(event.start_at).toLocaleTimeString('pt-BR',{timeZone:zone,hour:'2-digit',minute:'2-digit'})}</time>{event.location&&<span className="worship-today-location"><MapPin size={15} aria-hidden="true"/>{event.location}</span>}</li>)}</ul></div><button className="btn primary" onClick={()=>go('worship')}>Ver cultos</button></section>;
}
export function DashboardWorship({events,go}:{events:Row[];go:(page:string)=>void}){
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{
  const update=()=>{if(document.visibilityState==='visible')setNow(new Date());};
  const timer=window.setInterval(update,60000);window.addEventListener('focus',update);document.addEventListener('visibilitychange',update);
  return()=>{window.clearInterval(timer);window.removeEventListener('focus',update);document.removeEventListener('visibilitychange',update);};
 },[]);
 return <WorshipToday events={events} go={go} now={now}/>;
}
