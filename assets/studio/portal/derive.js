// Coach portal: everything worked out from rows, never stored. Pure functions only: no DOM, no clock, no adapter.
// Rows are shaped like the tables (docs/coach-portal-data-contract.md). Dates are 'YYYY-MM-DD' strings and every
// function that needs "today" takes it as an argument, so the demo and the live adapter always agree and tests
// can pin the day. `days` is the table's bitmask: Monday = 1, Tuesday = 2 ... Sunday = 64, every day = 127.

export const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const XP_CHECK = 10;
export const XP_UPLOAD = 25;
export const XP_LEVEL = 250;

/* ---------- Dates ---------- */
const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDate = (s) => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return iso(d); };
export const diffDays = (a, b) => Math.round((parseDate(a) - parseDate(b)) / 864e5);
// Monday = 0 ... Sunday = 6, the same order as the bitmask.
export const weekday = (s) => (parseDate(s).getDay() + 6) % 7;
export const dayBit = (wd) => 1 << wd;
export const monday = (s) => addDays(s, -weekday(s));
export const daysText = (mask) => (mask === 127 ? 'every day' : mask === 31 ? 'weekdays' : DAY.filter((_, i) => mask & (1 << i)).join(', '));
// 'HH:MM' or 'HH:MM:SS' to minutes after midnight, and back.
export const toMin = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
export const toTime = (min) => { const m = ((min % 1440) + 1440) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };

/* ---------- Logs ---------- */
export const logKey = (assignmentId, date) => `${assignmentId}|${date}`;
// Accepts the rows from listLogs, or a Map already built by this function.
export function indexLogs(logs) {
  if (logs instanceof Map) return logs;
  const m = new Map();
  for (const l of logs || []) m.set(logKey(l.assignment_id, l.on_date), l);
  return m;
}
const doneOn = (idx, a, date) => !!idx.get(logKey(a.id, date))?.done;
const valueOn = (idx, a, date) => { const l = idx.get(logKey(a.id, date)); return l?.done ? Number(l.value || 0) : 0; };

// Homework due on a date: active, that weekday is in the bitmask, and the date is inside starts_on to ends_on.
export function dueOn(assignments, date) {
  const bit = dayBit(weekday(date));
  return (assignments || []).filter((a) => a.active !== false && (a.days & bit) && (!a.starts_on || date >= a.starts_on) && (!a.ends_on || date <= a.ends_on));
}
// { due, done } counts for one day.
export function dayCount(assignments, logs, date) {
  const idx = indexLogs(logs), due = dueOn(assignments, date);
  return { due: due.length, done: due.filter((a) => doneOn(idx, a, date)).length };
}

/* ---------- Streak ----------
   Counts full days back from today. A day with nothing due (a rest day) is skipped, never a break. Today does not
   break the streak while it is still unfinished. One missed day is forgiven, and another only after 7 more counted
   days; a second miss inside that window ends the count. */
export function streak(assignments, logs, today) {
  const idx = indexLogs(logs);
  let n = 0, saved = -1;
  for (let i = 0; i < 400; i++) {
    const d = addDays(today, -i), due = dueOn(assignments, d);
    if (!due.length) continue;
    if (due.every((a) => doneOn(idx, a, d))) n++;
    else if (i === 0) continue;
    else if (saved < 0 || n - saved >= 7) saved = n;
    else break;
  }
  return n;
}

// Percent of this week's homework done, Monday up to and including today.
export function weekPct(assignments, logs, today) {
  const idx = indexLogs(logs), start = monday(today);
  let due = 0, done = 0;
  for (let i = 0; i <= weekday(today); i++) {
    const d = addDays(start, i);
    for (const a of dueOn(assignments, d)) { due++; if (doneOn(idx, a, d)) done++; }
  }
  return due ? Math.round((done / due) * 100) : 0;
}

/* ---------- XP and level: 10 per check-off, 25 per upload, 250 a level ---------- */
export function xp(logs, submissions) {
  let done = 0;
  for (const l of indexLogs(logs).values()) if (l.done) done++;
  return done * XP_CHECK + (submissions || []).length * XP_UPLOAD;
}
export const level = (points) => ({ level: Math.floor(points / XP_LEVEL) + 1, into: points % XP_LEVEL, per: XP_LEVEL });

/* ---------- The counted habit (the first homework measured in reps) ---------- */
export const repsAssignment = (assignments) => (assignments || []).find((a) => a.target_unit === 'reps') || null;
export const waterAssignment = (assignments) => (assignments || []).find((a) => a.target_unit === 'glasses') || null;
// "10 push-ups" reads as "push-ups" in a label.
export const noun = (title) => String(title || '').replace(/^\s*\d+[\d.,]*\s*/, '') || String(title || '');
export function monthTotal(a, logs, today) {
  if (!a) return 0;
  let n = 0; const ym = today.slice(0, 7);
  for (const l of indexLogs(logs).values()) if (l.assignment_id === a.id && l.done && l.on_date.slice(0, 7) === ym) n += Number(l.value || 0);
  return n;
}
// Last 14 days of one homework's logged value (0 when not done).
export function spark(a, logs, today, n = 14) {
  const idx = indexLogs(logs);
  return Array.from({ length: n }, (_, i) => (a ? valueOn(idx, a, addDays(today, i - (n - 1))) : 0));
}

/* ---------- Badges: always computed, never stored ---------- */
export function badges(assignments, logs, submissions, today) {
  const idx = indexLogs(logs), reps = repsAssignment(assignments);
  let checks = 0; for (const l of idx.values()) if (l.done) checks++;
  return [
    { id: 'week', name: 'Full week', on: streak(assignments, idx, today) >= 7 },
    { id: 'clip', name: 'First clip', on: (submissions || []).length > 0 },
    { id: 'reps100', name: reps ? `100 ${noun(reps.title)}` : '100 reps', on: monthTotal(reps, idx, today) >= 100 },
    { id: 'checks150', name: '150 done', on: checks >= 150 },
  ];
}

/* ---------- Records ----------
   best_run: the longest run of full days in the last 10 weeks (today unfinished does not reset it).
   reps: the best single day of the counted habit; is_new when today's value beats every earlier day.
   rounds and mobility_minutes: totals so far. */
export function records(assignments, logs, today) {
  const idx = indexLogs(logs);
  let best = 0, run = 0;
  for (let i = 70; i >= 0; i--) {
    const d = addDays(today, -i), due = dueOn(assignments, d);
    if (!due.length) continue;
    if (due.every((a) => doneOn(idx, a, d))) { run++; best = Math.max(best, run); } else if (i) run = 0;
  }
  const rows = (pick) => { const ids = new Set((assignments || []).filter(pick).map((a) => a.id)); return [...idx.values()].filter((l) => l.done && ids.has(l.assignment_id)); };
  const sum = (pick) => rows(pick).reduce((n, l) => n + Number(l.value || 0), 0);
  const ra = repsAssignment(assignments);
  let reps = null;
  if (ra) {
    const mine = rows((a) => a.id === ra.id);
    const max = (list) => Math.max(0, ...list.map((l) => Number(l.value || 0)));
    const all = max(mine), before = max(mine.filter((l) => l.on_date !== today));
    reps = { assignment_id: ra.id, title: ra.title, value: all, is_new: all > before };
  }
  return { best_run: best, reps, rounds: sum((a) => a.target_unit === 'rounds'), mobility_minutes: sum((a) => a.kind === 'mobility' && a.target_unit === 'minutes') };
}

/* ---------- Trends: the last 7 days against the 7 before, per kind, with four weekly bars ---------- */
export const KINDS = ['workout', 'mobility', 'habit', 'nutrition'];
export function trends(assignments, logs, today) {
  const idx = indexLogs(logs);
  const count = (kind, j) => {
    let due = 0, done = 0;
    for (let i = 0; i < 7; i++) { const d = addDays(today, -i - 7 * j); for (const a of dueOn(assignments, d)) if (a.kind === kind) { due++; if (doneOn(idx, a, d)) done++; } }
    return { due, done };
  };
  const win = (kind, j) => { const c = count(kind, j); return c.due ? Math.round((c.done / c.due) * 100) : null; };
  // done and due are the real counts behind `now` (the last 7 days), so a screen can say "9 of 9" instead of a percent.
  return KINDS.map((kind) => { const weeks = [3, 2, 1, 0].map((j) => win(kind, j)), c = count(kind, 0); return { kind, weeks, now: weeks[3], done: c.done, due: c.due, delta: weeks[2] === null || weeks[3] === null ? 0 : weeks[3] - weeks[2] }; })
    .filter((t) => t.now !== null);
}

/* ---------- The 12 weeks ---------- */
export const currentWeek = (startedOn, today) => Math.max(1, Math.min(12, Math.floor(diffDays(today, startedOn) / 7) + 1));
// Share of homework done in program week w (1-based, counted from started_on), 0 to 1. Days after today do not count.
export function weekStats(assignments, logs, startedOn, w, today) {
  const idx = indexLogs(logs), start = addDays(startedOn, (w - 1) * 7);
  let due = 0, done = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(start, i); if (d > today) break;
    for (const a of dueOn(assignments, d)) { due++; if (doneOn(idx, a, d)) done++; }
  }
  return due ? done / due : 0;
}

/* ---------- This week so far (the recap card) ---------- */
export function weekRecap(assignments, logs, today) {
  const idx = indexLogs(logs), start = monday(today), ra = repsAssignment(assignments);
  const r = { due: 0, done: 0, reps: 0, rounds: 0, best_date: null, best_n: -1 };
  for (let i = 0; i <= weekday(today); i++) {
    const d = addDays(start, i); let n = 0;
    for (const a of dueOn(assignments, d)) {
      r.due++;
      if (!doneOn(idx, a, d)) continue;
      r.done++; n++;
      const v = valueOn(idx, a, d);
      if (ra && a.id === ra.id) r.reps += v;
      if (a.target_unit === 'rounds') r.rounds += v;
    }
    if (n > r.best_n) { r.best_n = n; r.best_date = d; }
  }
  return r;
}

/* ---------- Calendars ---------- */
// Seven bars, Monday to Sunday: { p: 0 to 1, future, today }.
export function weekBars(assignments, logs, today) {
  const start = monday(today);
  return DAY.map((name, i) => { const d = addDays(start, i), c = dayCount(assignments, logs, d); return { name, date: d, p: d > today || !c.due ? 0 : c.done / c.due, future: d > today, today: d === today }; });
}
// The last seven days, oldest first: 'on' (all done), 'miss', 'rest' (nothing due) or '' (today, still open).
export function lastSeven(assignments, logs, today) {
  return Array.from({ length: 7 }, (_, i) => { const d = addDays(today, i - 6), c = dayCount(assignments, logs, d); return { date: d, state: !c.due ? 'rest' : c.done === c.due ? 'on' : d === today ? '' : 'miss' }; });
}
// Four weeks ending this Sunday: p is -1 for a day still to come, -2 for a rest day, else 0 to 1.
export function heat(assignments, logs, today) {
  const start = addDays(monday(today), -21);
  return Array.from({ length: 28 }, (_, i) => { const d = addDays(start, i), c = dayCount(assignments, logs, d); return { date: d, p: d > today ? -1 : c.due ? c.done / c.due : -2 }; });
}
// The month grid, Monday first, with the days of the months either side that fill its weeks.
export function monthDays(assignments, logs, today) {
  const first = today.slice(0, 8) + '01', start = monday(first), out = [];
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    if (i >= 28 && weekday(d) === 0 && d.slice(0, 7) !== today.slice(0, 7)) break;
    const c = dayCount(assignments, logs, d);
    out.push({ date: d, out: d.slice(0, 7) !== today.slice(0, 7), today: d === today, due: c.due, done: c.done, p: d > today || !c.due ? 0 : c.done / c.due });
  }
  return out;
}
