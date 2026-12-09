'use client';
import {useProgressState} from './app-progress';

import {ministryIconList} from './module-icons';
import {ChildrenReception,MinistryPreparation} from './ministry-improvements';
import { useEffect, useState } from 'react';
import { Music, Camera, Sparkles, Baby, HandHeart, Church, ArrowLeft, ArrowRight, Plus, CalendarDays, Users, BookOpen, ShieldCheck, Lock, ArrowUpRight, Search, ClipboardCheck, FileText, Check, ChevronUp, ChevronDown, Upload, Download, Pencil, Trash2, Clock } from 'lucide-react';
import { catalog, labels } from './catalog';
type Row = Record<string, any>;
type Actions = {
    create: (r: string, d?: Row) => void;
    edit: (r: string, row: Row) => void;
    open: (r: string, row: Row) => void;
    patch: (r: string, id: string, body: Row) => Promise<any>;
    remove: (r: string, row: Row) => void;
};
const names = ['Louvor', 'Mídia', 'Dança', 'Infantil', 'Diaconato'], icons = ministryIconList;
const copy: Record<string, {
    headline: string;
    subtitle: string;
    tabs: string[][];
}> = {
    Louvor: { headline: 'Organização que dá espaço à adoração.', subtitle: 'Biblioteca musical, repertórios e ensaios conectados aos cultos.', tabs: [['music_songs', 'Biblioteca musical']] },
    Dança: { headline: 'Cada movimento carrega uma mensagem.', subtitle: 'Coreografias, apresentações, figurinos e ensaios no mesmo lugar.', tabs: [['choreographies', 'Coreografias'], ['dance_presentations', 'Apresentações']] },
    Mídia: { headline: 'Nos bastidores, tudo em sintonia.', subtitle: 'Operação técnica, checklists e referências para sua equipe.', tabs: [['operational_checklists', 'Operação técnica']] },
    Infantil: { headline: 'Ensinar com cuidado. Acolher com segurança.', subtitle: 'Turmas, planejamento de aulas e proteção em cada encontro.', tabs: [['children_classes', 'Turmas'], ['children_class_team', 'Professores e auxiliares'], ['children_lessons', 'Planejamento de aulas'], ['children_enrollments', 'Crianças'], ['children_guardians', 'Responsáveis autorizados'], ['children_visits', 'Entrada e saída']] },
    Diaconato: { headline: 'Servir bem começa com acolher.', subtitle: 'Setores, equipes de serviço e preparação dos cultos.', tabs: [['service_sectors', 'Setores'], ['service_assignments', 'Equipe por setor'], ['operational_checklists', 'Preparação e encerramento']] }
};
function minOf(data: Row, r: Row): any { if (r.ministry_id)
    return r.ministry_id; if (r.schedule_id)
    return data.schedules.find((s: Row) => s.id === r.schedule_id)?.ministry_id; if (r.class_id)
    return data.children_classes.find((s: Row) => s.id === r.class_id)?.ministry_id; if (r.enrollment_id) {
    const e = data.children_enrollments.find((e: Row) => e.id === r.enrollment_id);
    return e ? minOf(data, e) : null;
} return null; }
const when = (v: any) => v ? new Date(v.length === 10 ? v + 'T12:00:00' : v).toLocaleString('pt-BR', { day: '2-digit', month: 'short', ...(v.length > 10 ? { hour: '2-digit', minute: '2-digit' } : {}) }) : '—';
export function display(data: Row, key: string, value: any) { const refs: Row = { ministry_id: 'ministries', role_id: 'ministry_roles', event_id: 'events', member_id: 'members', responsible_id: 'members', vocal_id: 'members', teacher_id: 'members', guardian_id: 'members', song_id: 'music_songs', choreography_id: 'choreographies', sector_id: 'service_sectors', enrollment_id: 'children_enrollments', class_id: 'children_classes', schedule_id: 'schedules' }; if (refs[key]) {
    const v = (data[refs[key]] || []).find((x: Row) => x.id === value) || (refs[key] === 'members' ? (data.team_people || []).find((x: Row) => x.id === value) : null);
    return v?.name || v?.title || '—';
} if (key.endsWith('_at'))
    return when(value); if (['done', 'authorized'].includes(key))
    return value ? 'Sim' : 'Não'; return value ?? '—'; }
function ResourceList({ resource, rows, data, manage, actions, defaults = {} }: {
    resource: string;
    rows: Row[];
    data: Row;
    manage: boolean;
    actions: Actions;
    defaults?: Row;
}) { const [search, setSearch] = useProgressState('resource:'+resource+':'+(defaults.ministry_id||'')+':search',''), [category, setCategory] = useProgressState('resource:'+resource+':'+(defaults.ministry_id||'')+':category',''); const c = catalog[resource]; if (!c)
    return null; const records = rows.filter(r => (!search || [r.name, r.title, r.artist, r.music, r.theme, r.category, display(data, 'song_id', r.song_id)].filter(Boolean).join(' ').toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR'))) && (!category || r.category === category)); return <>{resource==='children_visits'&&<ChildrenReception rows={rows} data={data} actions={actions} manage={manage}/>}<section className="panel resource-panel"><div className="panel-title"><div><h2>{c.title}</h2><p>{c.description}</p></div>{manage && <button className="btn primary small" onClick={() => actions.create(resource, defaults)}><Plus size={15}/>{resource==='library_materials'?'Adicionar arquivo ou link':'Adicionar '+c.singular}</button>}</div><div className="filters"><div className="input-icon"><Search size={15}/><input aria-label={'Pesquisar ' + c.title} placeholder="Pesquisar na biblioteca…" value={search} onChange={e => setSearch(e.target.value)}/></div>{resource === 'library_materials' && <select aria-label="Categoria dos materiais" value={category} onChange={e => setCategory(e.target.value)}><option value="">Todas as categorias</option>{Array.from(new Set(rows.map(r => r.category))).map(v => <option key={v}>{v}</option>)}</select>}<span className="filter-count">{records.length} registros</span></div>{records.length ? <div className="table-scroll"><table><thead><tr>{c.columns.map(k => <th key={k}>{labels[k] || k}</th>)}<th>Detalhes</th></tr></thead><tbody>{records.map(r => <tr key={r.id}>{c.columns.map((k, i) => <td key={k}>{i === 0 ? <button className="cell-primary" onClick={() => actions.open(resource, r)}>{display(data, k, r[k])}</button> : k === 'done' ? <span className={'task-state ' + (r.done ? 'complete' : '')}>{r.done ? 'Concluído' : 'Pendente'}</span> : display(data, k, r[k])}</td>)}<td><button className="icon-btn" aria-label={'Abrir ' + (r.title || r.name || c.singular)} onClick={() => actions.open(resource, r)}><ArrowUpRight size={17}/></button></td></tr>)}</tbody></table></div> : <div className="workspace-empty"><BookOpen size={27}/><h3>{search ? 'Nenhum resultado encontrado' : 'Seu acervo começa aqui'}</h3><p>{search ? 'Ajuste a pesquisa ou a categoria.' : `Os registros de ${c.title.toLocaleLowerCase('pt-BR')} aparecerão aqui.`}</p></div>}</section></>; }
export function MinistryWorkspace({ data, ministryId, manage, childrenAccess, actions, onBack, initialSection="overview",onSectionChange }: {
    data: Row;
    ministryId: string;
    initialSection?:string;
    onSectionChange?:(section:string)=>void;
    manage: boolean;
    childrenAccess: boolean;
    actions: Actions;
    onBack: () => void;
}) {
    const [tab, setTab] = useState('overview'), [month, setMonth] = useProgressState('ministry:'+ministryId+':month',new Date().toISOString().slice(0, 7));
    useEffect(() => setTab(initialSection), [ministryId,initialSection]);
    const ministry = data.ministries.find((m: Row) => m.id === ministryId);
    if (!ministry)
        return <div className="workspace-empty"><h2>Ministério não disponível</h2><button className="btn secondary" onClick={onBack}>Voltar</button></div>;
    const config = copy[ministry.name] || { headline: 'Dons diferentes, um mesmo propósito.', subtitle: 'Organize sua equipe e seus compromissos.', tabs: [] }, i = names.indexOf(ministry.name), Icon = icons[i] || Church;
    const scoped = (r: string) => (data[r] || []).filter((x: Row) => minOf(data, x) === ministry.id), schedules = scoped('schedules'), ids = schedules.map((s: Row) => s.id), team = data.ministry_members.filter((m: Row) => m.ministry_id === ministry.id), records = data.attendance.filter((a: Row) => ids.includes(a.schedule_id)), pending = data.schedule_assignments.filter((a: Row) => ids.includes(a.schedule_id) && a.status === 'Aguardando confirmação').length;
    const leadership = team.filter((m: Row) => ['Líder', 'Vice-líder'].includes(m.position));
    const future = schedules.filter((s: Row) => Date.parse(s.start_at) >= Date.now()).sort((a: Row, b: Row) => a.start_at.localeCompare(b.start_at));
    const tabs = [['overview', 'Visão do ministério'], ['schedules', 'Escalas'], ...config.tabs.filter(([r]) => !r.startsWith('children_') || childrenAccess), ['library_materials', 'Materiais'], ['calendar', 'Calendário'], ['team', 'Equipe e funções'], ...(data.user.role !== 'Integrante' ? [['meetings', 'Ensaios e reuniões']] : []), ['announcements', 'Comunicados'], ...(data.user.role !== 'Integrante' ? [['reports', 'Participação'], ['history', 'Histórico']] : [])];
    const defaults = { ministry_id: ministry.id };
    const scopedActions: Actions = { ...actions, create: (r, d = {}) => actions.create(r, { ...defaults, ...d }) };
    const events = [...scoped('events').map((r: Row) => ({ ...r, resource: 'events' })), ...schedules.map((r: Row) => ({ ...r, resource: 'schedules' })), ...scoped('meetings').map((r: Row) => ({ ...r, resource: 'meetings' })),...scoped('children_lessons').map((r:Row)=>({...r,resource:'children_lessons'})),...scoped('dance_presentations').filter((r:Row)=>r.rehearsal_at).map((r:Row)=>({...r,start_at:r.rehearsal_at,title:'Ensaio: '+r.title,resource:'dance_presentations'}))].sort((a: Row, b: Row) => a.start_at.localeCompare(b.start_at));
    return <div className="ministry-workspace"><button className="workspace-back" onClick={onBack}><ArrowLeft size={15}/>Todos os ministérios</button><header className="ministry-hero"><div><span className={'workspace-ministry-icon color-' + i}><Icon size={28}/></span><div className="eyebrow">AMBIENTE DO MINISTÉRIO</div><h1>{ministry.name}</h1><p>{config.headline}</p><small>{config.subtitle}</small></div><div className="ministry-hero-actions">{manage && <button className="btn primary" onClick={() => scopedActions.create('schedules')}><Plus size={16}/>Nova escala</button>}{['Administrador','Pastor'].includes(data.user.role) && !data.user.demo && <button className="btn secondary" onClick={() => actions.edit('ministries', ministry)}><Pencil size={15}/>Missão e responsabilidades</button>}</div></header><div className="workspace-section-heading"><h2>{tabs.find(([key])=>key===tab)?.[1] || "Visão do ministério"}</h2></div>
 {tab === 'overview' ? <><div className="stats-grid workspace-stats">{[[team.length, 'Integrantes'], [future.length, 'Próximas escalas'], [pending, 'Respostas pendentes'], [records.length ? Math.round(records.filter((a: Row) => a.status === 'Presente').length / records.length * 100) + '%' : '—', 'Frequência registrada']].map(([n, l]) => <article className="stat" key={l}><span className="stat-label">{l}</span><strong>{n}</strong></article>)}</div><div className="workspace-overview"><section className="panel ministry-purpose"><h2>Nosso propósito</h2><p>{ministry.description || 'A descrição do ministério ainda não foi cadastrada.'}</p>{[['mission', 'Missão'], ['objectives', 'O que fazemos'], ['responsibilities', 'Responsabilidades da equipe']].map(([key, label]) => <div key={key}><h3>{label}</h3><p className="pre-line">{ministry[key] || 'A definir pela administração.'}</p></div>)}</section><section className="panel workspace-next"><div className="panel-title"><h2>Próximas escalas</h2><Icon size={19}/></div>{future.slice(0, 4).map((s: Row) => <button key={s.id} className="workspace-upcoming" onClick={() => actions.open('schedules', s)}><span><b>{s.title}</b><small>{when(s.start_at)} · {s.location || 'Local a definir'}</small></span><ArrowUpRight size={17}/></button>)}{!future.length && <div className="workspace-empty"><CalendarDays size={24}/><p>Nenhuma escala futura cadastrada.</p></div>}<div className="leadership-block"><h3>Liderança e vice-liderança</h3>{leadership.length ? leadership.map((m: Row) => <p key={m.id}><b>{display(data, 'member_id', m.member_id)}</b><span>{m.position}</span></p>) : <p>Liderança ainda não definida.</p>}</div></section></div><ResourceList resource={config.tabs[0]?.[0] || 'library_materials'} rows={scoped(config.tabs[0]?.[0] || 'library_materials').slice(0, 5)} data={data} manage={manage && (!config.tabs[0]?.[0].startsWith('children_') || childrenAccess)} actions={scopedActions} defaults={defaults}/></> :
            tab === 'schedules' ? <ResourceList resource="schedules" rows={schedules} data={data} manage={manage} actions={scopedActions} defaults={defaults}/> :
                tab === 'team' ? <><ResourceList resource="ministry_members" rows={team} data={data} manage={manage} actions={scopedActions} defaults={defaults}/><ResourceList resource="ministry_roles" rows={scoped('ministry_roles')} data={data} manage={manage} actions={scopedActions} defaults={defaults}/></> :
                    tab === 'calendar' ? <section className="panel"><div className="panel-title"><div><h2>Calendário do ministério</h2><p>Escalas, cultos, ensaios e reuniões.</p></div><input aria-label="Mês do calendário ministerial" type="month" value={month} onChange={e => setMonth(e.target.value)}/></div>{events.filter((e: Row) => e.start_at.slice(0, 7) === month).map((e: Row) => <button className="workspace-upcoming" key={e.resource + e.id} onClick={() => actions.open(e.resource, e)}><CalendarDays size={19}/><span><b>{e.title}</b><small>{when(e.start_at)} · {e.location || 'Local a definir'}</small></span><ArrowUpRight size={16}/></button>)}{!events.some((e: Row) => e.start_at.slice(0, 7) === month) && <div className="workspace-empty"><CalendarDays size={25}/><p>Nenhum compromisso neste mês.</p></div>}{manage && <div className="workspace-create-row"><button className="btn secondary" onClick={() => scopedActions.create('events', { type: 'Ensaio' })}><Plus size={14}/>Agendar ensaio / evento</button></div>}</section> :
                        tab === 'meetings' ? <><ResourceList resource="meetings" rows={scoped('meetings')} data={data} manage={manage} actions={scopedActions} defaults={defaults}/><ResourceList resource="events" rows={scoped('events').filter((e: Row) => e.type === 'Ensaio')} data={data} manage={manage} actions={scopedActions} defaults={{ ...defaults, type: 'Ensaio' }}/></> :
                            tab === 'reports' ? <section className="panel"><div className="panel-title"><div><h2>Participação da equipe</h2><p>Presenças e histórico de serviço no ministério.</p></div></div><div className="table-scroll"><table><thead><tr><th>Integrante</th><th>Escalas</th><th>Presenças</th><th>Frequência</th></tr></thead><tbody>{team.map((m: Row) => { const a = records.filter((a: Row) => a.member_id === m.member_id); return <tr key={m.id}><td>{display(data, 'member_id', m.member_id)}</td><td>{data.schedule_assignments.filter((a: Row) => ids.includes(a.schedule_id) && a.member_id === m.member_id).length}</td><td>{a.filter((a: Row) => a.status === 'Presente').length}</td><td>{a.length ? Math.round(a.filter((a: Row) => a.status === 'Presente').length / a.length * 100) + '%' : '—'}</td></tr>; })}</tbody></table></div>{!team.length && <div className="workspace-empty"><Users size={24}/><p>A participação aparecerá com os registros da equipe.</p></div>}</section> :
                                tab === 'history' ? <section className="panel"><div className="panel-title"><h2>Histórico do ministério</h2></div>{['schedules', 'events', 'announcements', 'library_materials'].flatMap(r => scoped(r).map((x: Row) => ({ ...x, resource: r }))).sort((a: Row, b: Row) => b.created_at.localeCompare(a.created_at)).slice(0, 50).map((r: Row) => <button className="workspace-upcoming" key={r.resource + r.id} onClick={() => actions.open(r.resource, r)}><BookOpen size={17}/><span><b>{r.title}</b><small>{catalog[r.resource]?.title} · {when(r.created_at)}</small></span><ArrowUpRight size={15}/></button>)}</section> :
                                    <ResourceList resource={tab} rows={scoped(tab)} data={data} manage={manage && (!tab.startsWith('children_') || childrenAccess)} actions={scopedActions} defaults={defaults}/>}
 </div>;
}
export function ScheduleExtras({ schedule, data, manage, actions }: {
    schedule: Row;
    data: Row;
    manage: boolean;
    actions: Actions;
}) {
    const ministry = data.ministries.find((m: Row) => m.id === schedule.ministry_id), name = ministry?.name, defaults = { schedule_id: schedule.id, ministry_id: schedule.ministry_id };
    const rows = (r: string) => (data[r] || []).filter((x: Row) => x.schedule_id === schedule.id);
    const patch = (r: string, id: string, b: Row) => actions.patch(r, id, b).catch(() => { });
    const songs = rows('schedule_songs').sort((a: Row, b: Row) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
    const move = (index: number, delta: number) => { const ordered = songs.map((r: Row) => r.id); [ordered[index], ordered[index + delta]] = [ordered[index + delta], ordered[index]]; actions.patch('schedules', schedule.id + '/reorder', { ids: ordered }).catch(() => { }); };
    const scopedActions = { ...actions, create: (r: string, d: Row = {}) => actions.create(r, { ...defaults, ...d }) };
    return <div className="schedule-specialized">{name === 'Louvor' && <section className="detail-section"><div className="section-title"><div><h3><Music size={17}/> Repertório musical</h3><p>Ordem, tons, vocais e referências.</p></div>{manage && <button className="btn secondary small" onClick={() => scopedActions.create('schedule_songs', { sort_order: songs.length + 1 })}><Plus size={14}/>Adicionar música</button>}</div>{songs.map((entry: Row, index: number) => { const song = data.music_songs.find((s: Row) => s.id === entry.song_id); return <article className="setlist-item" key={entry.id}><span className="setlist-number">{index + 1}</span><div><h4>{song?.title || 'Música indisponível'}</h4><p>{song?.artist || 'Referência não informada'} · Tom: <b>{entry.musical_key || song?.musical_key || 'A definir'}</b></p><small>Vocal: {display(data, 'vocal_id', entry.vocal_id)}</small><ResourceLinks row={song || {}}/>{entry.notes && <p className="pre-line">{entry.notes}</p>}</div>{manage && <div className="setlist-actions"><button aria-label="Mover música para cima" disabled={index === 0} onClick={() => move(index, -1)}><ChevronUp size={17}/></button><button aria-label="Mover música para baixo" disabled={index === songs.length - 1} onClick={() => move(index, 1)}><ChevronDown size={17}/></button><button aria-label="Editar música da escala" onClick={() => actions.edit('schedule_songs', entry)}><Pencil size={14}/></button><button aria-label="Remover música da escala" onClick={() => actions.remove('schedule_songs', entry)}><Trash2 size={14}/></button></div>}</article>; })}{!songs.length && <p className="muted">Nenhuma música adicionada ao repertório.</p>}{manage && <button className="text-btn" onClick={() => scopedActions.create('music_songs')}>Cadastrar música na biblioteca<ArrowUpRight size={14}/></button>}</section>}
 {name === 'Dança' && <section className="detail-section"><div className="section-title"><h3>Apresentações e figurinos</h3>{manage && <button className="btn secondary small" onClick={() => scopedActions.create('dance_presentations')}><Plus size={14}/>Apresentação</button>}</div>{rows('dance_presentations').map((r: Row) => <article className="presentation-card" key={r.id}><button className="card-heading" onClick={() => actions.open('dance_presentations', r)}>{r.title}<ArrowUpRight size={16}/></button><p>{r.music || display(data, 'choreography_id', r.choreography_id)}</p>{r.costume && <p><b>Figurino:</b> {r.costume}</p>}{r.rehearsal_at && <p><b>Ensaio:</b> {when(r.rehearsal_at)}</p>}{r.instructions && <p className="pre-line">{r.instructions}</p>}{r.sequence && <p className="pre-line"><b>Sequência:</b> {r.sequence}</p>}<ResourceLinks row={r}/></article>)}{!rows('dance_presentations').length && <p className="muted">As referências e orientações da apresentação aparecerão aqui.</p>}</section>}
 {['Mídia', 'Diaconato'].includes(name) && <section className="detail-section"><div className="section-title"><h3><ClipboardCheck size={17}/> Checklist operacional</h3>{manage && <button className="btn secondary small" onClick={() => scopedActions.create('operational_checklists', { sort_order: rows('operational_checklists').length + 1 })}><Plus size={14}/>Tarefa</button>}</div>{['Preparação', 'Operação', 'Encerramento'].map(phase => { const tasks = rows('operational_checklists').filter((r: Row) => r.phase === phase).sort((a: Row, b: Row) => a.sort_order - b.sort_order); return tasks.length ? <div className="checklist-phase" key={phase}><h4>{phase}<span>{tasks.filter((r: Row) => r.done).length}/{tasks.length}</span></h4>{tasks.map((r: Row) => <div className={'checklist-item ' + (r.done ? 'checked' : '')} key={r.id}><input type="checkbox" aria-label={'Concluir ' + r.title} checked={!!r.done} disabled={data.user.demo || (!manage && r.responsible_id !== data.user.member_id)} onChange={e => patch('operational_checklists', r.id, { done: e.target.checked ? 1 : 0 })}/><span><b>{r.title}</b><small>{display(data, 'responsible_id', r.responsible_id)}{r.done_at ? ' · Concluído em ' + when(r.done_at) : ''}</small></span>{manage && <button className="icon-btn" aria-label="Editar tarefa" onClick={() => actions.edit('operational_checklists', r)}><Pencil size={14}/></button>}</div>)}</div> : null; })}{!rows('operational_checklists').length && <p className="muted">Adicione as verificações necessárias para este culto ou evento.</p>}</section>}
 {name === 'Diaconato' && <ResourceList resource="service_assignments" rows={rows('service_assignments')} data={data} manage={manage} actions={scopedActions} defaults={defaults}/>}
 {name === 'Infantil' && data.children_lessons?.length > 0 && <ResourceList resource="children_lessons" rows={rows('children_lessons')} data={data} manage={manage} actions={scopedActions} defaults={defaults}/>}
 <section className="detail-section"><div className="section-title"><h3><BookOpen size={17}/> Materiais desta escala</h3>{manage && <button className="btn secondary small" onClick={() => scopedActions.create('library_materials')}><Plus size={14}/>Material</button>}</div>{rows('library_materials').map((m: Row) => <article className="material-tile" key={m.id}><div><h4>{m.title}</h4><small>{m.category} · {m.status}</small></div><ResourceLinks row={m}/>{m.file_key && <a className="btn secondary small" href={'/api/files/' + m.id} target="_blank" rel="noopener noreferrer"><Download size={14}/>{m.file_name}</a>}{manage && <button className="text-btn" onClick={() => actions.open('library_materials', m)}>Abrir material<ArrowUpRight size={13}/></button>}</article>)}{!rows('library_materials').length && <p className="muted">Links e arquivos publicados para a equipe aparecerão aqui.</p>}</section></div>;
}
export function ResourceLinks({ row }: {
    row: Row;
}) { const keys: Record<string, string> = { url: 'Abrir referência', youtube_url: 'YouTube', spotify_url: 'Spotify', chord_url: 'Cifra', lyrics_url: 'Letra', music_url: 'Música', choreography_url: 'Vídeo da coreografia', reference_url: 'Referência' }; return <div className="resource-links">{Object.entries(keys).filter(([k]) => row[k] && /^https?:\/\//i.test(row[k])).map(([k, label]) => <a key={k} href={row[k]} target="_blank" rel="noopener noreferrer">{label}<ArrowUpRight size={13}/></a>)}</div>; }
export function SpecializedRecord({ resource, row, data, manage, actions, upload, onRefresh }: {
    resource: string;
    row: Row;
    data: Row;
    manage: boolean;
    actions: Actions;
    upload: (id: string, file: File) => Promise<void>;
    onRefresh?: () => void;
}) {
    const [fileBusy, setFileBusy] = useState(false), [error, setError] = useState(''), [guardian, setGuardian] = useState('');
    const r = row;
    const history = resource === 'music_songs' ? (data.schedule_songs || []).filter((a: Row) => a.song_id === r.id) : resource === 'choreographies' ? (data.dance_presentations || []).filter((a: Row) => a.choreography_id === r.id) : [];
    return <><ResourceLinks row={r}/>{history.length > 0 && <section className="detail-section"><h3>Histórico de utilização</h3>{history.map((e: Row) => <button className="detail-link" key={e.id} onClick={() => { const s = data.schedules.find((s: Row) => s.id === e.schedule_id); if (s)
        actions.open('schedules', s); }}>{display(data, 'schedule_id', e.schedule_id)}<span>{when(data.schedules.find((s: Row) => s.id === e.schedule_id)?.start_at)}</span><ArrowUpRight size={14}/></button>)}</section>}
 {resource === 'library_materials' && <section className="detail-section"><h3>Arquivos e links do material</h3><p className="muted">Anexe um PDF, documento, imagem, áudio ou vídeo. Para vários arquivos, crie um material para cada um, com a mesma categoria. Links podem acompanhar o arquivo.</p>{manage&&<button className="btn secondary small" onClick={()=>actions.edit(resource,r)}>Adicionar ou editar link</button>}{r.file_key ? <a className="btn secondary" href={'/api/files/' + r.id} target="_blank" rel="noopener noreferrer"><Download size={16}/>{r.file_name}</a> : <p className="muted">Nenhum arquivo anexado. Você também pode publicar um link externo.</p>}{manage && <label className="file-upload-label"><Upload size={18}/>{fileBusy ? 'Enviando arquivo…' : r.file_key ? 'Substituir arquivo' : 'Anexar arquivo'}<input type="file" disabled={fileBusy} accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp3,.m4a,.mp4,.mov,.csv" onChange={async (e) => { const file = e.target.files?.[0]; if (!file)
        return; setError(''); if (file.size > 8388608) {
        setError('O limite por arquivo é de 8 MB.');
        return;
    } setFileBusy(true); try {
        await upload(r.id, file);
    }
    catch (e: any) {
        setError(e.message);
    }
    finally {
        setFileBusy(false);
    } }}/><small>Até 8 MB por arquivo. Documentos, imagens, áudio ou vídeo.</small></label>}{error && <div className="error-box">{error}</div>}</section>}
 {resource === 'children_visits' && manage && <section className="detail-section"><h3><ShieldCheck size={17}/> Registro de retirada</h3>{r.checked_out_at ? <div className="note"><div><b>Retirada em {when(r.checked_out_at)}</b><p>Responsável: {display(data, 'member_id', data.children_guardians.find((g: Row) => g.id === r.pickup_guardian_id)?.member_id)}</p></div></div> : <><p className="muted">Confira a identidade da pessoa e selecione uma autorização vigente antes de registrar a saída.</p><label className="pickup-select">Pessoa autorizada<select value={guardian} onChange={e => setGuardian(e.target.value)}><option value="">Selecione…</option>{data.children_guardians.filter((g: Row) => g.enrollment_id === r.enrollment_id && g.authorized === 1).map((g: Row) => <option key={g.id} value={g.id}>{display(data, 'member_id', g.member_id)} · {g.relationship}</option>)}</select></label><button className="btn primary" disabled={!guardian || fileBusy} onClick={async () => { setFileBusy(true); try {
        await actions.patch('children_visits', r.id + '/checkout', { pickup_guardian_id: guardian });
    }
    finally {
        setFileBusy(false);
    } }}><Check size={16}/>Confirmar retirada</button></>}</section>}
 {resource === 'children_classes' && manage && <section className="detail-section"><h3>Professores, auxiliares e planejamento</h3><div className="management-links"><button className="btn secondary small" onClick={() => actions.create('children_class_team', { class_id: r.id })}><Plus size={14}/>Vincular professor / auxiliar</button><button className="btn secondary small" onClick={() => actions.create('children_lessons', { class_id: r.id })}><Plus size={14}/>Planejar aula</button></div></section>}
 {resource === 'children_enrollments' && manage && <section className="detail-section"><h3>Proteção e permanência</h3><div className="management-links"><button className="btn secondary small" onClick={() => actions.create('children_guardians', { enrollment_id: r.id, authorized: true })}><ShieldCheck size={14}/>Autorizar responsável</button><button className="btn secondary small" onClick={() => actions.create('children_visits', { enrollment_id: r.id })}><Plus size={14}/>Registrar entrada</button></div></section>}</>;
}
