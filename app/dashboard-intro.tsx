'use client';
import {BookOpen,CalendarDays,Plus} from 'lucide-react';
type Row=Record<string,any>;
export function DashboardIntro({user,manage,go,create}:{user:Row,manage:boolean,go:(page:string)=>void,create:()=>void}){
 const now=new Date(),hour=Number(new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Cuiaba',hour:'numeric',hourCycle:'h23'}).format(now)),greeting=hour<12?'Bom dia':hour<18?'Boa tarde':'Boa noite';
 return <header className="dashboard-intro"><div className="dashboard-intro-copy"><span className="eyebrow">PESSOAS. DONS. PROPÓSITO.</span><h1>{greeting}, {user.name?.trim().split(/\s+/)[0]||'família'}<span>.</span></h1><p>Seu lugar para caminhar com a comunidade, organizar o serviço e cuidar de pessoas.</p><span className="intro-date"><CalendarDays size={15} aria-hidden="true"/>{now.toLocaleDateString('pt-BR',{timeZone:'America/Cuiaba',weekday:'long',day:'numeric',month:'long'})}</span></div><div className="dashboard-intro-actions"><span className="intro-brand" aria-hidden="true"><img src="/logo-igreja-familia.png" alt="" width={58} height={68}/></span><div><button className="btn primary" onClick={manage?create:()=>go('bible')}>{manage?<Plus size={18}/>:<BookOpen size={18}/>} {manage?'Nova escala':'Bíblia de hoje'}</button><button className="btn secondary" onClick={()=>go('calendar')}><CalendarDays size={17}/>Minha agenda</button></div></div></header>;
}
