// Coach portal: the demo adapter. Every function in docs/coach-portal-data-contract.md, answered from memory with
// a made-up client ("Ana"), her homework, 44 days of check-offs, her week, two uploads, a short message thread
// and two more made-up clients for the coach's roster. Rows are shaped exactly like the tables (snake_case,
// 'YYYY-MM-DD' dates, the days bitmask), so a screen cannot tell this adapter from the live one.
// Nothing here leaves the page, and a reload starts over. Each call waits 80 to 200 ms, like a network would.
//
// Demo-only extras live under `demo` and are not part of the contract:
//   demo.setRole('client' | 'coach')   the Preview ribbon's Client / Coach switch
//   demo.failNext(code, message)       the next write throws that PortalError (for testing undo on failure)
// and one address switch, read once when the adapter is made: ?demo=1&state=<name>
//   empty        Ana on her first day: no homework, no check-offs, no blocks, no uploads, no messages
//   ended        Ana's coaching has ended (profile status 'ended'): every screen is read only
//   paused       the same frame, status 'paused'
//   coach-empty  the coach has no clients yet (switch to Coach in the ribbon)
//   slow         every read takes about 1.5 seconds, so the loading skeleton can be seen
//   load-fail    the first load fails once, so "Try again" can be seen
//   upload-fail  the first upload stops at about 62% with a lost-connection error; the retry goes through
import { PortalError } from './errors.js';
import { iso, addDays, weekday, toTime, dueOn, weekPct } from './derive.js';

const MAX_BYTES = 104857600; // 100 MB, the same limit as the live bucket
const ANA = 'demo-ana', MARCO = 'demo-marco', LENA = 'demo-lena', COACH = 'demo-coach';
const PROFILE_COLS = ['display_name', 'avatar', 'tz', 'sleep_at', 'wake_at', 'remind_at'];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const lag = () => wait(80 + Math.random() * 120);
const copy = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
const today = () => iso(new Date());
const stamp = (d = new Date()) => d.toISOString();
const ago = (days, h = 12) => { const d = new Date(); d.setDate(d.getDate() - days); d.setHours(h, 0, 0, 0); return stamp(d); };

function seed() {
  const t = today();
  let id = 0; const next = () => ++id;
  const start = addDays(t, -44);
  const hw = (client_id, kind, title, detail, target_value, target_unit, days, needs_upload = false) => ({
    id: next(), client_id, kind, title, detail, target_value, target_unit, days, starts_on: start, ends_on: null, time_hint: null,
    needs_upload, active: true, created_at: ago(44),
  });
  const assignments = [
    hw(ANA, 'habit', '10 push-ups', 'Knees soft, chest to a fist off the floor. Break it into 5 and 5 if you need to.', 10, 'reps', 127),
    hw(ANA, 'workout', 'Shadowbox, 3 rounds', 'Jab, cross, hook. Hands back to your chin every time.', 3, 'rounds', 2 | 8 | 32, true),
    hw(ANA, 'mobility', 'Hip opener flow', 'The 90-90 switch and a deep squat hold.', 8, 'minutes', 1 | 2 | 4 | 16),
    hw(ANA, 'nutrition', 'Palm of protein at breakfast', 'Eggs, Greek yogurt or tofu. A photo now and then helps me help you.', null, null, 127),
    hw(ANA, 'nutrition', 'Water', 'A glass when you wake up counts.', 8, 'glasses', 127),
    hw(MARCO, 'workout', 'Shadowbox, 3 rounds', 'Teep, then hands. Reset your stance after every kick.', 3, 'rounds', 2 | 8 | 32, true),
    hw(MARCO, 'habit', 'Jump rope', 'Easy pace. Stop before your calves burn.', 5, 'minutes', 31),
    hw(LENA, 'mobility', 'Footwork on the reformer', 'Light spring. Heels heavy, ribs quiet.', 10, 'minutes', 1 | 4 | 16),
    hw(LENA, 'habit', 'Walk', 'Outside if you can.', 20, 'minutes', 127),
  ];
  // A believable recent history: mostly done, a couple of misses. The same rule the prototype used.
  const logs = [];
  const rate = { [ANA]: 2, [MARCO]: 1, [LENA]: 5 };
  for (let i = 1; i <= 44; i++) {
    const d = addDays(t, -i);
    for (const a of assignments) {
      if (!(a.days & (1 << weekday(d)))) continue;
      const n = (i * 7 + a.id * 13) % 10;
      if ((a.client_id === ANA && i <= 6) || (a.client_id === MARCO && i <= 2) || (a.client_id === LENA && i === 1 && a.id % 2) || n > rate[a.client_id]) logs.push({ id: next(), assignment_id: a.id, client_id: a.client_id, on_date: d, done: true, value: a.target_value, note: null, logged_at: ago(i, 19) });
    }
  }
  logs.push({ id: next(), assignment_id: 5, client_id: ANA, on_date: t, done: false, value: 3, note: null, logged_at: stamp() });

  const blk = (kind, wd, s, e, note = null) => ({ id: next(), client_id: ANA, kind, weekday: wd, on_date: null, start_time: toTime(s), end_time: toTime(e), note, created_at: ago(30) });
  const blocks = [
    ...[0, 1, 2, 3, 4].map((w) => blk('busy', w, 540, 1020, 'Work')),
    blk('free', 1, 1080, 1140), blk('free', 3, 1080, 1140), blk('travel', 5, 600, 840, 'Beach day'), blk('rest', 6, 420, 1320),
  ];

  const sub = (client_id, assignment_id, kind, note, days, feedback, seen) => {
    const sid = next(), video = kind === 'video';
    return { id: sid, client_id, assignment_id, kind, storage_path: `${client_id}/seed-${sid}.${video ? 'mp4' : 'jpg'}`, bytes: video ? 18400000 : 2100000, mime: video ? 'video/mp4' : 'image/jpeg',
      note, feedback, feedback_at: feedback ? ago(days - 1) : null, feedback_seen_at: seen ? ago(days - 1, 20) : null, created_at: ago(days) };
  };
  const submissions = [
    sub(ANA, 2, 'video', 'Round 3 felt slow.', 2, 'Hands came back to your chin every time. Next: turn the back foot on the cross so the power comes from the floor.', false),
    sub(ANA, 4, 'photo', 'Eggs and toast', 4, 'Good size. Add some fruit and that is a full plate.', true),
    sub(MARCO, 6, 'video', 'Does my guard look better?', 0, null, false),
  ];

  const hoursAgo = (h) => stamp(new Date(Date.now() - h * 36e5));
  const msg = (from_coach, body, h) => ({ id: next(), client_id: ANA, from_coach, kind: 'text', body, created_at: hoursAgo(h), read_at: hoursAgo(h - 0.5) });
  const messages = [
    msg(true, 'How did the hip flow feel after Tuesday?', 26),
    msg(false, 'Tight on the left side, better by the end.', 25),
    msg(true, 'Good. Keep the 90-90 slow on that side this week.', 24),
  ];

  // The next Thursday at 6 PM that is still ahead.
  const ns = new Date(); ns.setHours(18, 0, 0, 0);
  while ((ns.getDay() + 6) % 7 !== 3 || ns < new Date()) { ns.setDate(ns.getDate() + 1); ns.setHours(18, 0, 0, 0); }
  const sessions = [{ id: next(), client_id: ANA, starts_at: stamp(ns), minutes: 60, kind: 'Kickboxing', place: 'North OC', status: 'booked', note: null, created_at: ago(7) }];

  const person = (user_id, display_name, avatar, sinceDays, sleep_at, wake_at) => ({ user_id, display_name, avatar, tz: 'America/Los_Angeles', sleep_at, wake_at, remind_at: '07:00', status: 'active', started_on: addDays(t, -sinceDays) });
  const profiles = {
    [ANA]: person(ANA, 'Ana', 'otter', 38, '22:30', '06:15'),
    [MARCO]: person(MARCO, 'Marco', 'tiger', 61, '23:00', '06:30'),
    [LENA]: person(LENA, 'Lena', 'owl', 17, '22:00', '06:00'),
  };
  return { next, assignments, logs, blocks, submissions, messages, sessions, profiles, checkins: {}, invites: [], files: new Map(), order: [ANA, MARCO, LENA] };
}

const stateFromAddress = () => { try { return new URLSearchParams(location.search).get('state') || ''; } catch { return ''; } };

export function createDemoData(state = stateFromAddress()) {
  const S = seed();
  // The preview opens already signed in as the made-up client, so a visitor sees the platform, not a sign-in box
  // (Jay, 2026-12-26). ?state=signed-out starts at the sign-in step instead, for testing it.
  let session = state === 'signed-out' ? null : { email: 'ana@example.com' }, role = 'client', fail = null;
  let loadFails = state === 'load-fail' ? 1 : 0, uploadFails = state === 'upload-fail' ? 1 : 0;
  if (state === 'empty') {
    for (const k of ['assignments', 'logs', 'blocks', 'submissions', 'messages', 'sessions']) S[k] = S[k].filter((r) => r.client_id !== ANA);
    S.profiles[ANA].started_on = today();
  }
  if (state === 'ended' || state === 'paused') S.profiles[ANA].status = state;
  if (state === 'coach-empty') S.order = [];
  const authSubs = new Set(), msgSubs = new Set();

  const me = () => (role === 'coach' ? COACH : ANA);
  const shape = () => (session ? { user: { id: me(), email: session.email }, role } : null);
  const emitAuth = () => { const s = shape(); authSubs.forEach((cb) => { try { cb(s); } catch { /* a listener's own error */ } }); };

  // Every call: wait like a network, be signed in, and (for writes) be online.
  async function begin(write) {
    await lag();
    if (state === 'slow' && !write) await wait(1400);
    if (!session) throw new PortalError('auth', 'Please sign in again.');
    if (write) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new PortalError('offline', 'You are offline. That did not save. Try again when you are back online.');
      if (fail) { const f = fail; fail = null; throw new PortalError(f.code, f.message); }
    }
  }
  // Which client a call is about: a client is always themselves; the coach names one.
  function who(clientId) {
    if (role === 'coach') {
      const id = clientId || ANA;
      if (!S.profiles[id]) throw new PortalError('invalid', 'That client is not on your list.');
      return id;
    }
    if (clientId && clientId !== ANA) throw new PortalError('forbidden', 'You can only see your own coaching.');
    return ANA;
  }
  const coachOnly = () => { if (role !== 'coach') throw new PortalError('forbidden', 'Only the coach can do that.'); };
  const need = (ok, message) => { if (!ok) throw new PortalError('invalid', message); };
  const mine = (list, clientId) => list.filter((r) => r.client_id === clientId);

  return {
    /* ---------- Auth ---------- */
    async getSession() { await lag(); return shape(); },
    async sendCode(email) {
      await lag();
      need(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(email || '').trim()), 'That does not look like an email address.');
    },
    async verifyCode(email, code) {
      await lag();
      need(/^\d{6}$/.test(String(code || '')), 'The code is 6 digits.');
      session = { email: String(email || '').trim().toLowerCase() };
      emitAuth();
      return shape();
    },
    async signOut() { await lag(); session = null; role = 'client'; emitAuth(); },
    onAuthChange(cb) { authSubs.add(cb); return () => authSubs.delete(cb); },

    /* ---------- Client data ---------- */
    async getProfile(clientId) { await begin(); return copy(S.profiles[who(clientId)]); },
    async updateProfile(patch, clientId) {
      await begin(true);
      const p = S.profiles[who(clientId)];
      for (const k of PROFILE_COLS) if (patch && k in patch) p[k] = patch[k] === '' ? null : patch[k];
      need(p.display_name && String(p.display_name).length <= 60, 'A name is 1 to 60 letters.');
      return copy(p);
    },
    async listAssignments(clientId) {
      await begin();
      if (loadFails > 0) { loadFails--; throw new PortalError('unknown', 'That did not load. Please try again.'); }
      return copy(mine(S.assignments, who(clientId)).filter((a) => a.active));
    },
    async listLogs({ from, to } = {}, clientId) {
      await begin();
      return copy(mine(S.logs, who(clientId)).filter((l) => (!from || l.on_date >= from) && (!to || l.on_date <= to)));
    },
    async setLog(assignment_id, on_date, entry = {}, clientId) {
      await begin(true);
      const id = who(clientId), t = today();
      const a = S.assignments.find((x) => x.id === Number(assignment_id) && x.client_id === id);
      need(a, 'That homework is not yours.');
      if (role !== 'coach') need(on_date >= addDays(t, -14) && on_date <= addDays(t, 1), 'You can log the last two weeks, up to tomorrow.');
      let row = S.logs.find((l) => l.assignment_id === a.id && l.on_date === on_date);
      if (!row) { row = { id: S.next(), assignment_id: a.id, client_id: id, on_date, done: true, value: null, note: null, logged_at: stamp() }; S.logs.push(row); }
      if ('done' in entry) row.done = !!entry.done;
      if ('value' in entry) row.value = entry.value == null ? null : Number(entry.value);
      if ('note' in entry) row.note = entry.note || null;
      row.logged_at = stamp();
      return copy(row);
    },
    async listBlocks(clientId) { await begin(); return copy(mine(S.blocks, who(clientId))); },
    async addBlock(block = {}, clientId) {
      await begin(true);
      need(['busy', 'sleep', 'travel', 'rest', 'free'].includes(block.kind), 'Pick a kind of block.');
      need((block.weekday == null) !== (block.on_date == null), 'A block is on a weekday or on one date.');
      need(block.start_time && block.end_time && block.start_time !== block.end_time, 'A block needs a start and an end.');
      const row = { id: S.next(), client_id: who(clientId), kind: block.kind, weekday: block.weekday ?? null, on_date: block.on_date ?? null, start_time: block.start_time, end_time: block.end_time, note: block.note || null, created_at: stamp() };
      S.blocks.push(row);
      return copy(row);
    },
    async removeBlock(id) {
      await begin(true);
      const i = S.blocks.findIndex((b) => b.id === Number(id) && (role === 'coach' || b.client_id === ANA));
      if (i >= 0) S.blocks.splice(i, 1);
    },
    async getCheckin(on_date, clientId) { await begin(); return copy(S.checkins[who(clientId) + '|' + on_date] || null); },
    async setCheckin(on_date, entry = {}, clientId) {
      await begin(true);
      const key = who(clientId) + '|' + on_date, row = S.checkins[key] || (S.checkins[key] = { feel: null, sore: {} });
      if ('feel' in entry) { need(entry.feel == null || ['drained', 'sore', 'okay', 'good', 'great'].includes(entry.feel), 'Pick one of the five.'); row.feel = entry.feel ?? null; }
      if ('sore' in entry) row.sore = copy(entry.sore || {});
      return copy(row);
    },
    async listSessions(clientId) { await begin(); return copy(mine(S.sessions, who(clientId)).sort((a, b) => a.starts_at.localeCompare(b.starts_at))); },
    async listMessages(clientId) { await begin(); return copy(mine(S.messages, who(clientId)).sort((a, b) => a.created_at.localeCompare(b.created_at))); },
    async sendMessage({ body, kind = 'text' } = {}, clientId) {
      await begin(true);
      const text = String(body || '').trim();
      need(text.length >= 1 && text.length <= 2000, 'A message is 1 to 2,000 letters.');
      need(kind === 'text' || kind === 'highfive', 'That kind of message does not exist.');
      const row = { id: S.next(), client_id: who(clientId), from_coach: role === 'coach', kind, body: text, created_at: stamp(), read_at: null };
      S.messages.push(row);
      msgSubs.forEach((s) => { if (s.client === row.client_id) { try { s.cb(copy(row)); } catch { /* a listener's own error */ } } });
      return copy(row);
    },
    async markRead(clientId) {
      await begin(true);
      const id = who(clientId), now = stamp();
      // You mark the other side's messages as read.
      for (const m of S.messages) if (m.client_id === id && m.from_coach !== (role === 'coach') && !m.read_at) m.read_at = now;
    },
    onMessage(cb, clientId) {
      const sub = { cb, client: role === 'coach' ? clientId || ANA : ANA };
      msgSubs.add(sub);
      return () => msgSubs.delete(sub);
    },
    async listSubmissions(clientId) { await begin(); return copy(mine(S.submissions, who(clientId)).sort((a, b) => b.created_at.localeCompare(a.created_at))); },
    async uploadSubmission(file, { assignment_id = null, kind, note = null, onProgress } = {}) {
      await begin(true);
      if (role === 'coach') throw new PortalError('forbidden', 'Uploads come from the client.');
      if (!file || !/^(image|video)\//.test(file.type || '')) throw new PortalError('invalid', 'That file is not a photo or video.');
      if (file.size > MAX_BYTES) throw new PortalError('too_large', `That is ${(file.size / 1048576).toFixed(0)} MB. Trim it under 100 MB, or send the best 20 seconds.`);
      let p = 0;
      while (p < 1) {
        await wait(120); p = Math.min(1, p + 0.04 + Math.random() * 0.09); try { onProgress?.(p); } catch { /* the screen's own error */ }
        if (uploadFails > 0 && p >= 0.6) { uploadFails--; throw new PortalError('offline', `The connection dropped at ${Math.round(Math.min(p, 0.62) * 100)}%. Nothing was lost.`); }
      }
      const video = file.type.startsWith('video'), ext = (file.name || '').split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') || (video ? 'mp4' : 'jpg');
      const row = { id: S.next(), client_id: ANA, assignment_id: assignment_id ? Number(assignment_id) : null, kind: kind || (video ? 'video' : 'photo'),
        storage_path: `${ANA}/${(globalThis.crypto?.randomUUID?.() || 'file-' + Date.now())}.${ext}`, bytes: file.size, mime: file.type, note: note || null,
        feedback: null, feedback_at: null, feedback_seen_at: null, created_at: stamp() };
      try { S.files.set(row.storage_path, URL.createObjectURL(file)); } catch { /* no preview, the row still counts */ }
      S.submissions.push(row);
      return copy(row);
    },
    async removeSubmission(id) {
      await begin(true);
      const i = S.submissions.findIndex((s) => s.id === Number(id) && (role === 'coach' || s.client_id === ANA));
      if (i < 0) return;
      const [row] = S.submissions.splice(i, 1), url = S.files.get(row.storage_path);
      if (url) { try { URL.revokeObjectURL(url); } catch { /* already gone */ } S.files.delete(row.storage_path); }
    },
    // The seeded uploads have no file behind them, so they answer null and the screen shows an icon.
    async signedUrl(storage_path) { await begin(); return S.files.get(storage_path) || null; },
    async ackFeedback(submission_id) {
      await begin(true);
      const s = S.submissions.find((x) => x.id === Number(submission_id) && x.client_id === ANA);
      if (s && s.feedback && !s.feedback_seen_at) s.feedback_seen_at = stamp();
    },

    /* ---------- Coach only ---------- */
    async listClients() {
      await begin(); coachOnly();
      const t = today();
      return S.order.map((id) => {
        const p = S.profiles[id];
        return { user_id: id, display_name: p.display_name, avatar: p.avatar, status: p.status, started_on: p.started_on,
          week_pct: weekPct(mine(S.assignments, id).filter((a) => a.active), mine(S.logs, id), t),
          unread: S.messages.filter((m) => m.client_id === id && !m.from_coach && !m.read_at).length };
      });
    },
    async invite({ email, display_name } = {}) {
      await begin(true); coachOnly();
      const e = String(email || '').trim().toLowerCase();
      need(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e), 'That does not look like an email address.');
      const row = { email: e, role: 'client', display_name: display_name || null, invited_at: stamp(), accepted_at: null };
      S.invites.push(row);
      return copy(row);
    },
    async setClientStatus(clientId, status) {
      await begin(true); coachOnly();
      need(['active', 'paused', 'ended'].includes(status), 'A client is active, paused or ended.');
      S.profiles[who(clientId)].status = status;
    },
    async saveAssignment(row = {}) {
      await begin(true); coachOnly();
      need(String(row.title || '').trim().length >= 1 && String(row.title).length <= 80, 'Homework needs a name, up to 80 letters.');
      need((row.target_value == null) === (row.target_unit == null), 'A target needs both a number and a unit.');
      need(row.days == null || (row.days >= 1 && row.days <= 127), 'Pick at least one day.');
      if (row.id) {
        const a = S.assignments.find((x) => x.id === Number(row.id));
        need(a, 'That homework no longer exists.');
        for (const k of ['kind', 'title', 'detail', 'target_value', 'target_unit', 'days', 'starts_on', 'ends_on', 'time_hint', 'needs_upload', 'active']) if (k in row) a[k] = row[k];
        return copy(a);
      }
      const a = { id: S.next(), client_id: who(row.client_id), kind: row.kind || 'habit', title: String(row.title).trim(), detail: row.detail || null,
        target_value: row.target_value ?? null, target_unit: row.target_unit ?? null, days: row.days ?? 127, starts_on: row.starts_on || today(), ends_on: row.ends_on || null,
        time_hint: row.time_hint || null, needs_upload: !!row.needs_upload, active: row.active !== false, created_at: stamp() };
      S.assignments.push(a);
      return copy(a);
    },
    async archiveAssignment(id) {
      await begin(true); coachOnly();
      const a = S.assignments.find((x) => x.id === Number(id));
      if (a) a.active = false;
    },
    async saveSession(row = {}) {
      await begin(true); coachOnly();
      need(row.starts_at, 'A session needs a time.');
      if (row.id) { const s = S.sessions.find((x) => x.id === Number(row.id)); need(s, 'That session no longer exists.'); Object.assign(s, row, { id: s.id, client_id: s.client_id }); return copy(s); }
      const s = { id: S.next(), client_id: who(row.client_id), starts_at: row.starts_at, minutes: row.minutes || 60, kind: row.kind || 'Training', place: row.place || null, status: row.status || 'booked', note: row.note || null, created_at: stamp() };
      S.sessions.push(s);
      return copy(s);
    },
    async setFeedback(submission_id, text) {
      await begin(true); coachOnly();
      const s = S.submissions.find((x) => x.id === Number(submission_id)), body = String(text || '').trim();
      need(s, 'That upload no longer exists.');
      need(body.length >= 1 && body.length <= 2000, 'Feedback is 1 to 2,000 letters.');
      Object.assign(s, { feedback: body, feedback_at: stamp(), feedback_seen_at: null });
      return copy(s);
    },

    /* ---------- Demo only (not in the contract) ---------- */
    demo: {
      setRole(next) { role = next === 'coach' ? 'coach' : 'client'; if (session) emitAuth(); return shape(); },
      failNext(code = 'unknown', message = 'That did not save. Please try again.') { fail = { code, message }; },
      dueToday(clientId = ANA) { return dueOn(mine(S.assignments, clientId).filter((a) => a.active), today()).length; },
    },
  };
}
