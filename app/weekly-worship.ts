type Row = Record<string, any>;
export const weeklyWorship = [
    { day: 3, time: '19:30', title: 'QUARTA PROFÉTICA' },
    { day: 0, time: '19:00', title: 'DOMINGO DE ADORAÇÃO' },
];
export function upcomingWorshipDates(now = new Date()) {
    const local = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Cuiaba', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
    const midnight = new Date(local + 'T12:00:00Z');
    const dates: Row[] = [];
    for (let i = 0; i < 91; i++) {
        const date = new Date(midnight.getTime() + i * 86400000);
        const rule = weeklyWorship.find(r => r.day === date.getUTCDay());
        if (!rule) continue;
        const day = date.toISOString().slice(0, 10);
        const start_at = new Date(day + 'T' + rule.time + ':00-04:00').toISOString();
        if (Date.parse(start_at) >= now.getTime()) dates.push({ ...rule, date: day, start_at });
    }
    return dates;
}
export async function ensureWeeklyWorship(churchId: string, ctx: any) {
    const { one, all, stmt, db } = ctx;
    const settings = await one('SELECT * FROM worship_schedule_settings WHERE church_id=?', churchId);
    if (!settings?.enabled) return settings;
    const dates = upcomingWorshipDates();
    const existing = await all("SELECT id,title,start_at FROM events WHERE church_id=? AND type='Culto' AND ministry_id IS NULL AND start_at>=?", churchId, dates[0]?.start_at || new Date().toISOString());
    const at = new Date().toISOString();
    const ops = dates.filter(d => !existing.some((e: Row) => e.id === `weekly:${churchId}:${d.date}` || e.title === d.title && e.start_at === d.start_at)).map(d => stmt('INSERT OR IGNORE INTO events (id,church_id,ministry_id,title,type,start_at,location,description,created_at,updated_at) VALUES (?,?,NULL,?,?,?,?,?,?,?)', `weekly:${churchId}:${d.date}`, churchId, d.title, 'Culto', d.start_at, settings.location || '', 'Culto semanal · Horário de Água Boa (MT).', at, at));
    if (ops.length) await db().batch(ops);
    return settings;
}
