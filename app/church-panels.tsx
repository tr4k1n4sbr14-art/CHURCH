'use client';
import { Activity, ArrowUpRight, CalendarDays } from 'lucide-react';
import { catalog } from './catalog';
type Row = Record<string, any>;
export function ActivityPanel({ data, open }: {
    data: Row;
    open: (resource: string, row: Row) => void;
}) {
    const items: Row[] = (data.audit_logs?.length ? data.audit_logs.map((a: Row) => ({ id: a.id, title: `${catalog[a.entity]?.singular || 'Registro'} · ${a.action.toLowerCase()}`, name: a.actor_name || 'Administrador', at: a.created_at })) : ['schedules', 'announcements', 'events'].flatMap(r => (data[r] || []).map((v: Row) => ({ id: v.id, title: v.title, name: catalog[r].title, at: v.created_at, resource: r, row: v })))).sort((a: Row, b: Row) => b.at.localeCompare(a.at)).slice(0, 5);
    const upcoming = (data.events || []).filter((e: Row) => new Date(e.start_at).getTime() > Date.now()).sort((a: Row, b: Row) => a.start_at.localeCompare(b.start_at)).slice(0, 3);
    return <div className="dashboard-bottom activity-section"><section className="panel"><div className="panel-title"><div><h2>Atividades recentes</h2><p>Os últimos movimentos da comunidade.</p></div><Activity size={17}/></div>{items.length ? <div className="activity-list">{items.map(a => <div className="activity-item" key={a.id}><i className="dot dot-0"/><span><b>{a.title}</b><small>{a.name}</small></span><time>{new Date(a.at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</time></div>)}</div> : <div className="quiet-empty"><Activity size={20}/><p>As atividades aparecerão conforme a equipe usar o sistema.</p></div>}</section><section className="panel"><div className="panel-title"><div><h2>Próximos compromissos</h2><p>Encontros para estarmos mais próximos.</p></div><CalendarDays size={17}/></div>{upcoming.length ? <div className="compact-list">{upcoming.map((e: Row) => <button key={e.id} onClick={() => open('events', e)}><span className="soft-icon"><CalendarDays size={18}/></span><span><strong>{e.title}</strong><small>{new Date(e.start_at).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {e.location || 'Local a definir'}</small></span><ArrowUpRight size={15}/></button>)}</div> : <div className="quiet-empty"><CalendarDays size={20}/><p>Nenhum evento futuro cadastrado por enquanto.</p></div>}</section></div>;
}
export function MinistryParticipation({ data, start, end, ministry }: {
    data: Row;
    start: string;
    end: string;
    ministry: string;
}) { const schedules = data.schedules.filter((s: Row) => s.start_at.slice(0, 10) >= start && s.start_at.slice(0, 10) <= end), rows = data.ministries.filter((m: Row) => !ministry || m.id === ministry).map((m: Row) => { const ids = schedules.filter((s: Row) => s.ministry_id === m.id).map((s: Row) => s.id), records = data.attendance.filter((a: Row) => ids.includes(a.schedule_id)); return { ...m, total: records.length, present: records.filter((a: Row) => a.status === 'Presente').length }; }); return <section className="panel ministry-report"><div className="panel-title"><div><h2>Participação por ministério</h2><p>Presenças e total de registros no período selecionado.</p></div></div><div className="participation-bars">{rows.map((m: Row) => <div key={m.id}><span>{m.name}</span><div><i style={{ width: (m.total ? m.present / m.total * 100 : 0) + '%' }}/></div><b>{m.total ? Math.round(m.present / m.total * 100) + '%' : '—'}</b><small>{m.present}/{m.total}</small></div>)}</div></section>; }
