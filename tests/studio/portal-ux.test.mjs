// Coach portal: the gesture decisions, the offline queue, the demo adapter's state switches, and the rules from
// Mary's audit that can be read from the source (docs/coach-portal-ux.md, "Applied 2026-12-25").
// Run with: node --test tests/studio/portal-ux.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as G from '../../assets/studio/portal/gesture.js';
import * as D from '../../assets/studio/portal/derive.js';
import { createDemoData } from '../../assets/studio/portal/data-demo.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const CSS = read('assets/studio/portal/portal.css');

test('portal gestures: a press that moves more than 10px is no longer a press', () => {
  assert.equal(G.moved(6, 6), false);
  assert.equal(G.moved(0, 11), true);
  assert.equal(G.moved(-8, 7), true);
  assert.equal(G.HOLD_MS, 350, 'the week grid arms painting after a 350ms hold');
  assert.equal(G.QUICK_MS, 450, 'the quick log opens after a 450ms hold');
});

test('portal gestures: a sideways swipe changes the day, a diagonal or short one does not', () => {
  assert.equal(G.swipeDay(-80, 10), 1, 'finger left is the next day');
  assert.equal(G.swipeDay(80, -10), -1, 'finger right is the day before');
  assert.equal(G.swipeDay(-40, 0), 0, 'too short');
  assert.equal(G.swipeDay(-80, 70), 0, 'mostly vertical: that was a scroll');
  assert.equal(G.clampDay(6, 1), 6, 'Sunday is the last day');
  assert.equal(G.clampDay(0, -1), 0, 'Monday is the first');
  assert.equal(G.clampDay(3, 1), 4);
});

test('portal gestures: painting snaps to half hours, is at least 30 minutes, and a press with no drag is one hour', () => {
  assert.equal(G.snap30(547, 300, 1440), 540);
  assert.equal(G.snap30(100, 300, 1440), 300, 'kept inside the grid');
  assert.equal(G.snap30(2000, 300, 1440), 1440);
  assert.deepEqual(G.paintSpan(540, 570, 1440), [540, 600], 'no drag: one hour');
  assert.deepEqual(G.paintSpan(540, 660, 1440), [540, 660]);
  assert.deepEqual(G.paintSpan(540, 400, 1440), [540, 600], 'dragging up never makes a backwards block');
  assert.deepEqual(G.paintSpan(1410, 1440, 1440), [1410, 1440], 'the last half hour stops at midnight');
});

test('portal block sheet: the end comes after the start, and midnight is a fine end', () => {
  assert.equal(G.spanError('09:00', '10:00'), '');
  assert.equal(G.spanError('22:00', '00:00'), '');
  assert.match(G.spanError('18:00', '18:00'), /after the start/);
  assert.match(G.spanError('18:00', '09:00'), /after the start/);
  assert.match(G.spanError('', '09:00'), /start and an end/);
});

test('portal swipe to complete: follows after the first 10px, arms at 35 percent, never moves left', () => {
  assert.deepEqual(G.cardSwipe(5, 300), { x: 0, p: 0, armed: false });
  assert.equal(G.cardSwipe(-90, 300).x, 0);
  const half = G.cardSwipe(62.5, 300); // 52.5px past the slop, the line is at 105px
  assert.equal(half.armed, false); assert.equal(half.p, 0.5);
  assert.equal(G.cardSwipe(115, 300).armed, true);
  assert.equal(G.cardSwipe(9999, 300).x, 300, 'the card never leaves its frame');
});

test('portal offline queue: one entry per homework per day, the newest wins, first-come order is kept', () => {
  let q = [];
  q = G.queuePut(q, { assignment_id: 1, on_date: '2026-12-25', entry: { done: true } });
  q = G.queuePut(q, { assignment_id: 2, on_date: '2026-12-25', entry: { done: true } });
  q = G.queuePut(q, { assignment_id: 1, on_date: '2026-12-25', entry: { done: false } });
  assert.equal(q.length, 2);
  assert.deepEqual(q.map((e) => e.assignment_id), [1, 2]);
  assert.equal(q[0].entry.done, false);
  assert.equal(G.queueHas(q, 2, '2026-12-25'), true);
  assert.equal(G.queueHas(q, 2, '2026-12-24'), false);
  q = G.queuePut(q, { assignment_id: 1, on_date: '2026-12-24', entry: { done: true } });
  assert.equal(q.length, 3, 'another day is another entry');
});

test('portal toast: it moves to the top only when it would land on the control just pressed', () => {
  const toast = { top: 700, bottom: 756, left: 40, right: 350 };
  assert.equal(G.toastSide(toast, { top: 710, bottom: 754, left: 100, right: 144 }), 'top');
  assert.equal(G.toastSide(toast, { top: 300, bottom: 356, left: 20, right: 76 }), 'bottom');
  assert.equal(G.toastSide(toast, { top: 650, bottom: 694, left: 100, right: 144 }), 'top', 'closer than 8px counts as covered');
  assert.equal(G.toastSide(toast, null), 'bottom');
});

test('portal trends carry real counts, and the badge is worded as done', () => {
  const today = '2026-12-23', a = { id: 1, kind: 'habit', title: '10 push-ups', target_value: 10, target_unit: 'reps', days: 127, starts_on: '2026-01-01', ends_on: null, active: true };
  const logs = [0, 1, 2, 3].map((i) => ({ assignment_id: 1, on_date: D.addDays(today, -i), done: true, value: 10 }));
  const t = D.trends([a], logs, today).find((x) => x.kind === 'habit');
  assert.equal(t.due, 7); assert.equal(t.done, 4); assert.equal(t.now, 57);
  assert.ok(D.badges([a], logs, [], today).some((b) => b.name === '150 done'));
});

test('portal demo states: empty, ended, paused and coach-empty change only what they say', async () => {
  const sign = async (d) => { await d.sendCode('ana@example.com'); await d.verifyCode('ana@example.com', '123456'); };
  const full = createDemoData(''); await sign(full);
  assert.ok((await full.listAssignments()).length >= 5);
  assert.equal((await full.getProfile()).status, 'active');

  const empty = createDemoData('empty'); await sign(empty);
  for (const call of ['listAssignments', 'listBlocks', 'listMessages', 'listSubmissions', 'listSessions']) assert.equal((await empty[call]()).length, 0, call);
  assert.equal((await empty.listLogs({})).length, 0);
  assert.equal((await empty.getProfile()).started_on, D.iso(new Date()));

  const ended = createDemoData('ended'); await sign(ended);
  assert.equal((await ended.getProfile()).status, 'ended');
  assert.ok((await ended.listAssignments()).length >= 5, 'the history is still there');
  const paused = createDemoData('paused'); await sign(paused);
  assert.equal((await paused.getProfile()).status, 'paused');

  const none = createDemoData('coach-empty'); await sign(none); none.demo.setRole('coach');
  assert.deepEqual(await none.listClients(), []);
  const row = await none.invite({ email: 'sam@example.com', display_name: 'Sam' });
  assert.equal(row.email, 'sam@example.com'); assert.equal(row.accepted_at, null);
});

test('portal demo states: load-fail fails the first load once, upload-fail stops the first upload and lets the retry through', async () => {
  const d = createDemoData('load-fail');
  await d.sendCode('ana@example.com'); await d.verifyCode('ana@example.com', '123456');
  assert.ok(await d.getProfile(), 'the gate can still read the profile');
  await assert.rejects(() => d.listAssignments(), (e) => e.name === 'PortalError');
  assert.ok((await d.listAssignments()).length >= 5, 'Try again works');

  const u = createDemoData('upload-fail');
  await u.sendCode('ana@example.com'); await u.verifyCode('ana@example.com', '123456');
  const file = { name: 'a.png', type: 'image/png', size: 100 };
  let seen = 0;
  await assert.rejects(() => u.uploadSubmission(file, { onProgress: (p) => { seen = p; } }), (e) => e.name === 'PortalError' && /connection dropped at \d+%\. Nothing was lost\./.test(e.message));
  assert.ok(seen >= 0.6 && seen < 1, 'it got part of the way');
  const before = (await u.listSubmissions()).length;
  assert.ok(await u.uploadSubmission(file, {}));
  assert.equal((await u.listSubmissions()).length, before + 1);
});

test('portal CSS: the rules from the audit that must not quietly come back', () => {
  assert.match(CSS, /\.pt-root \[hidden\] \{ display: none !important; \}/, 'hidden means hidden');
  assert.doesNotMatch(CSS, /touch-action:\s*none/, 'nothing in the portal takes over scrolling');
  assert.match(CSS, /\.pt-col \{[^}]*touch-action: pan-y/, 'week columns scroll the page');
  assert.match(CSS, /\.pt-root :focus-visible \{ outline: 3px solid var\(--pt-focus\)/, 'the focus ring is iris on light surfaces, not coral');
  assert.match(CSS, /--b-busy: #5C6167; --b-travel: #2F6A9C; --b-rest: #0C6B5B; --b-free: #B8432C;/, 'block fills that carry white text at 4.5 to 1');
  assert.match(CSS, /\.pt-seg button \{ min-height: 44px;/);
  assert.match(CSS, /\.pt-toast button \{ min-height: 44px;/);
  assert.match(CSS, /\.pt-toast \{ visibility: hidden; \}/, 'a hidden toast is out of the tab order');
  // No type under 12px: every px size on a font or font-size declaration.
  const small = [];
  for (const m of CSS.matchAll(/font(?:-size)?:\s*([^;{}]+)/g)) for (const n of m[1].matchAll(/(?<![\w.-])(\d+(?:\.\d+)?)px(?!\/)|(?<![\w.-])(\d+(?:\.\d+)?)px\//g)) { const v = Number(n[1] || n[2]); if (v < 12) small.push(m[0]); }
  assert.deepEqual(small, [], 'text under 12px');
  assert.doesNotMatch(CSS.replace(/\/\*[\s\S]*?\*\//g, ''), /body\[data-mode|:root\s*\{/, 'site tokens are overridden on the portal page only, never for a whole mode or the root');
});

test('portal source: touch never acts on touch down, every layer is a dialog, and a clock never fires a haptic', () => {
  const week = read('assets/studio/portal/views/week.js'), focus = read('assets/studio/portal/views/focus.js'), app = read('assets/studio/portal/app.js'), modal = read('assets/studio/portal/modal.js');
  const down = week.slice(week.indexOf("addEventListener('pointerdown'"), week.indexOf("addEventListener('pointermove'"));
  assert.doesNotMatch(down, /remove\(|blockSheet\(|ctx\.toast/, 'pointerdown on the week grid neither removes nor opens anything');
  assert.match(down, /pointerType === 'mouse'/, 'only a mouse paints straight away');
  assert.match(down, /HOLD_MS/, 'touch waits for the hold');
  assert.match(app, /document\.createElement\('dialog'\);\s*\ngate\.className = 'pt-gate'/, 'the sign-in gate is a dialog');
  assert.match(modal, /history\.pushState/); assert.match(modal, /popstate/); assert.match(modal, /showModal\(\)/);
  assert.match(focus, /if \(byTap\) ctx\.haptic\('select'\)/, 'a round that ends on the clock gets no haptic');
  assert.match(focus, /data-fo-skip\]'\)\.hidden = !F\.timed/, 'the timer button does not exist on the counter');
  assert.match(focus, /function nextSeg\(byTap\) \{\s*\n\s*if \(!F\.timed\) return;/, 'and it cannot act on the counter');
  assert.equal(read('assets/studio/portal/views/today.js').split('box.innerHTML = ').length - 1, 1, 'the widget area is built in one place (frame) and patched everywhere else');
  const dir = join(ROOT, 'assets/studio/portal');
  for (const f of [...readdirSync(dir), ...readdirSync(join(dir, 'views')).map((x) => 'views/' + x)].filter((x) => x.endsWith('.js'))) {
    const src = readFileSync(join(dir, f), 'utf8');
    assert.doesNotMatch(src, /navigator\.vibrate/, f + ' goes through haptic(kind)');
  }
});
