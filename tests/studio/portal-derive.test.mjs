// Coach portal: the derived numbers (streak, week percent, XP, records). Pure functions, pinned dates.
// Run with: node --test tests/studio/portal-derive.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as D from '../../assets/studio/portal/derive.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const TODAY = '2026-12-23'; // a Wednesday
const A = (id, extra = {}) => ({ id, kind: 'habit', title: '10 push-ups', target_value: 10, target_unit: 'reps', days: 127, starts_on: '2026-01-01', ends_on: null, active: true, ...extra });
const log = (assignment_id, on_date, done = true, value = 10) => ({ assignment_id, on_date, done, value });
// Every day from `from` days ago to `to` days ago (inclusive) done, except the days listed in `skip`.
const run = (a, from, to, skip = []) => { const out = []; for (let i = from; i >= to; i--) if (!skip.includes(i)) out.push(log(a.id, D.addDays(TODAY, -i))); return out; };

test('portal dates: Monday is 0, the bitmask follows it, and day maths crosses months', () => {
  assert.equal(D.weekday('2026-12-21'), 0);
  assert.equal(D.weekday('2026-12-27'), 6);
  assert.equal(D.weekday(TODAY), 2);
  assert.equal(D.dayBit(0), 1);
  assert.equal(D.dayBit(6), 64);
  assert.equal(D.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(D.addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(D.diffDays('2027-01-02', '2026-12-30'), 3);
  assert.equal(D.monday(TODAY), '2026-12-21');
  assert.equal(D.daysText(127), 'every day');
  assert.equal(D.daysText(31), 'weekdays');
  assert.equal(D.daysText(2 | 8 | 32), 'Tue, Thu, Sat');
  assert.equal(D.toMin('22:30:00'), 1350);
  assert.equal(D.toTime(1440), '00:00');
});

test('portal dueOn: the days bitmask, the start and end dates and the active flag decide what is due', () => {
  const tueThuSat = A(1, { days: 2 | 8 | 32 });
  assert.equal(D.dueOn([tueThuSat], '2026-12-22').length, 1, 'Tuesday');
  assert.equal(D.dueOn([tueThuSat], TODAY).length, 0, 'Wednesday');
  assert.equal(D.dueOn([tueThuSat], '2026-12-26').length, 1, 'Saturday');
  assert.equal(D.dueOn([A(2, { days: 64 })], '2026-12-27').length, 1, 'Sunday is 64');
  assert.equal(D.dueOn([A(2, { days: 64 })], '2026-12-21').length, 0, 'Monday is not 64');
  assert.equal(D.dueOn([A(3, { starts_on: '2026-12-24' })], TODAY).length, 0, 'not started yet');
  assert.equal(D.dueOn([A(3, { starts_on: TODAY })], TODAY).length, 1, 'starts today');
  assert.equal(D.dueOn([A(4, { ends_on: '2026-12-22' })], TODAY).length, 0, 'ended');
  assert.equal(D.dueOn([A(5, { active: false })], TODAY).length, 0, 'archived');
});

test('portal streak: counts full days, and today not yet done does not break it', () => {
  const a = A(1);
  assert.equal(D.streak([a], run(a, 5, 1), TODAY), 5, 'yesterday back five days, today open');
  assert.equal(D.streak([a], run(a, 5, 0), TODAY), 6, 'today done adds one');
  assert.equal(D.streak([a], [], TODAY), 0);
  assert.equal(D.streak([a], [log(1, TODAY, false, 3)], TODAY), 0, 'a log that is not done is not a day');
});

test('portal streak: a rest day (nothing due) never breaks it', () => {
  const weekdaysOnly = A(1, { days: 31 });
  // Mon 21, Tue 22 done; Sat 19 and Sun 20 have nothing due; Mon 14 to Fri 18 done.
  const logs = ['2026-12-22', '2026-12-21', '2026-12-18', '2026-12-17', '2026-12-16', '2026-12-15', '2026-12-14'].map((d) => log(1, d));
  assert.equal(D.streak([weekdaysOnly], logs, TODAY), 7);
});

test('portal streak: one missed day is forgiven, a second miss inside 7 counted days breaks it', () => {
  const a = A(1, { starts_on: D.addDays(TODAY, -30) });
  // One miss four days ago, everything else done for 12 days: the miss is forgiven and not counted.
  assert.equal(D.streak([a], run(a, 12, 1, [4]), TODAY), 11);
  // Misses 4 and 7 days ago: only 2 counted days sit between them, so the count stops at the second miss.
  assert.equal(D.streak([a], run(a, 12, 1, [4, 7]), TODAY), 5);
  // Misses 2 and 10 days ago: 7 counted days between them, so the second is forgiven too.
  assert.equal(D.streak([a], run(a, 14, 1, [2, 10]), TODAY), 12);
  // Misses 2 and 9 days ago: only 6 counted days between them, so it breaks.
  assert.equal(D.streak([a], run(a, 14, 1, [2, 9]), TODAY), 7);
});

test('portal streak: a day counts only when everything due that day is done', () => {
  const a = A(1), b = A(2, { title: 'Water', target_unit: 'glasses', target_value: 8 });
  const logs = [...run(a, 3, 1), ...run(b, 3, 2)]; // b missed yesterday
  assert.equal(D.streak([a, b], logs, TODAY), 2, 'yesterday is the one forgiven miss, the two days before count');
});

test('portal weekPct: Monday to today only, rounded', () => {
  const a = A(1);
  assert.equal(D.weekPct([a], [log(1, '2026-12-21'), log(1, '2026-12-22')], TODAY), 67);
  assert.equal(D.weekPct([a], [log(1, '2026-12-21'), log(1, '2026-12-22'), log(1, TODAY)], TODAY), 100);
  assert.equal(D.weekPct([a], [log(1, '2026-12-20')], TODAY), 0, 'last Sunday is last week');
  assert.equal(D.weekPct([], [], TODAY), 0);
});

test('portal XP: 10 per check-off, 25 per upload, 250 a level, never from undone logs', () => {
  const logs = [log(1, '2026-12-21'), log(1, '2026-12-22'), log(1, TODAY, false)];
  assert.equal(D.xp(logs, []), 20);
  assert.equal(D.xp(logs, [{ id: 1 }, { id: 2 }]), 70);
  assert.deepEqual(D.level(0), { level: 1, into: 0, per: 250 });
  assert.deepEqual(D.level(249), { level: 1, into: 249, per: 250 });
  assert.deepEqual(D.level(250), { level: 2, into: 0, per: 250 });
  assert.deepEqual(D.level(620), { level: 3, into: 120, per: 250 });
  assert.equal(D.xp(D.indexLogs(logs), []), 20, 'takes an index as well as rows');
});

test('portal records: "new best" only when today beats every earlier day', () => {
  const a = A(1);
  const past = [log(1, D.addDays(TODAY, -3), true, 10), log(1, D.addDays(TODAY, -2), true, 12), log(1, D.addDays(TODAY, -1), true, 10)];
  assert.deepEqual(D.records([a], past, TODAY).reps, { assignment_id: 1, title: '10 push-ups', value: 12, is_new: false });
  assert.equal(D.records([a], [...past, log(1, TODAY, true, 12)], TODAY).reps.is_new, false, 'a tie is not a new best');
  const beat = D.records([a], [...past, log(1, TODAY, true, 15)], TODAY).reps;
  assert.equal(beat.value, 15);
  assert.equal(beat.is_new, true);
  assert.equal(D.records([a], [...past, log(1, TODAY, false, 40)], TODAY).reps.value, 12, 'a value that is not checked off is not a record');
  assert.equal(D.records([], [], TODAY).reps, null);
});

test('portal records: longest run of full days, and totals for rounds and mobility minutes', () => {
  const a = A(1), box = A(2, { kind: 'workout', title: 'Shadowbox, 3 rounds', target_value: 3, target_unit: 'rounds', days: 2 | 8 | 32 });
  const hips = A(3, { kind: 'mobility', title: 'Hip opener flow', target_value: 8, target_unit: 'minutes', days: 1 | 4 });
  const r = D.records([a], run(a, 9, 1, [4]), TODAY);
  assert.equal(r.best_run, 5, 'five days before the miss beats three after it');
  const logs = [log(2, '2026-12-22', true, 3), log(2, '2026-12-19', true, 2), log(3, '2026-12-21', true, 8), log(3, TODAY, true, 6)];
  const t = D.records([a, box, hips], logs, TODAY);
  assert.equal(t.rounds, 5);
  assert.equal(t.mobility_minutes, 14);
});

test('portal badges, trends, recap and calendars come from the same rows', () => {
  const a = A(1, { starts_on: D.addDays(TODAY, -40) });
  const logs = run(a, 20, 0);
  const b = Object.fromEntries(D.badges([a], logs, [], TODAY).map((x) => [x.id, x]));
  assert.equal(b.week.on, true);
  assert.equal(b.clip.on, false);
  assert.equal(b.reps100.name, '100 push-ups');
  assert.equal(b.reps100.on, true, '21 days of 10 this month');
  assert.equal(b.checks150.on, false);
  assert.equal(D.badges([a], logs, [{ id: 1 }], TODAY).find((x) => x.id === 'clip').on, true);
  const [t] = D.trends([a], run(a, 20, 0, [1, 2]), TODAY);
  assert.equal(t.kind, 'habit');
  assert.equal(t.now, 71);
  assert.equal(t.delta, 71 - 100);
  assert.deepEqual(D.weekRecap([a], logs, TODAY), { due: 3, done: 3, reps: 30, rounds: 0, best_date: '2026-12-21', best_n: 1 });
  assert.equal(D.currentWeek(D.addDays(TODAY, -38), TODAY), 6);
  assert.equal(D.currentWeek(D.addDays(TODAY, -400), TODAY), 12);
  assert.equal(D.weekStats([a], logs, D.addDays(TODAY, -14), 1, TODAY), 1);
  assert.equal(D.weekBars([a], logs, TODAY).filter((x) => x.future).length, 4);
  assert.deepEqual(D.lastSeven([a], run(a, 6, 1, [3]), TODAY).map((x) => x.state), ['on', 'on', 'on', 'miss', 'on', 'on', '']);
  const h = D.heat([a], logs, TODAY);
  assert.equal(h.length, 28);
  assert.equal(h[27].p, -1, 'next Sunday is still to come');
  const m = D.monthDays([a], logs, TODAY);
  assert.equal(m.length % 7, 0);
  assert.equal(m.filter((x) => x.today).length, 1);
  assert.equal(D.monthTotal(a, logs, TODAY), 210);
  assert.equal(D.spark(a, logs, TODAY).length, 14);
});

test('portal: derive.js is pure (no DOM, no clock, no adapter), and nothing in the portal reaches the event tracker', () => {
  const dir = join(ROOT, 'assets/studio/portal');
  const derive = readFileSync(join(dir, 'derive.js'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.ok(!/\b(document|window|navigator|localStorage|fetch)\b/.test(derive), 'derive.js touches the browser');
  assert.ok(!/Date\.now\(\)|new Date\(\)/.test(derive), 'derive.js reads the clock');
  assert.ok(!/^\s*import /m.test(derive), 'derive.js imports something');
  const files = [...readdirSync(dir), ...readdirSync(join(dir, 'views')).map((f) => 'views/' + f)].filter((f) => f.endsWith('.js'));
  for (const f of files) {
    const src = readFileSync(join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    assert.ok(!/track\.js|studio_events|event-intake/.test(src), f + ' reaches the event tracker');
    assert.ok(!/navigator\.vibrate/.test(src), f + ' vibrates directly instead of using haptics.js');
  }
});
