// Tests for the live coach-portal adapter, against a hand-written fake Supabase client that records every call.
// Made-up people only. Nothing here touches the network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSupabaseData, toPortalError, weekPct, ymd, tusUpload } from '../../assets/studio/portal/data-supabase.js';

const COACH = '00000000-0000-0000-0000-00000000c0ac';
const ANA = '00000000-0000-0000-0000-0000000000a1';
const BEN = '00000000-0000-0000-0000-0000000000b1';
const OFFLINE = { message: 'TypeError: Failed to fetch', details: '', hint: '', code: '' }; // what postgrest-js returns
const RLS = { code: '42501', message: 'new row violates row-level security policy for table "assignment_logs"' };

// ---- the fake ----------------------------------------------------------------------------------------------------
// fake.calls holds one entry per awaited request: { kind: 'db', table, op, payload, steps } | { kind: 'rpc', fn, args }
// | { kind: 'auth', fn, args } | { kind: 'storage', fn, args }. Replies are queued with fake.reply(key, result) where
// key is 'table.op', 'rpc.fn', 'auth.fn' or 'storage.fn'; a result may be a function of the call. No reply queued =
// an empty success.
function makeFake({ user = null, role = 'none' } = {}) {
  const calls = [], queues = new Map(), sticky = new Map();
  const answer = (key, call, fallback) => {
    const q = queues.get(key);
    let r = q && q.length ? q.shift() : sticky.has(key) ? sticky.get(key) : fallback;
    if (typeof r === 'function') r = r(call);
    return r;
  };
  const builder = table => {
    const call = { kind: 'db', table, op: 'select', payload: undefined, steps: [] };
    const b = {};
    for (const m of ['select', 'eq', 'neq', 'gte', 'lte', 'gt', 'lt', 'is', 'in', 'order', 'limit', 'single', 'maybeSingle']) {
      b[m] = (...args) => { call.steps.push([m, ...args]); return b; };
    }
    for (const m of ['insert', 'update', 'upsert', 'delete']) {
      b[m] = (payload, opts) => { call.op = m; call.payload = payload; call.opts = opts; return b; };
    }
    b.then = (ok, bad) => {
      calls.push(call);
      const one = call.steps.some(s => s[0] === 'single' || s[0] === 'maybeSingle');
      return Promise.resolve(answer(`${table}.${call.op}`, call, { data: one ? null : [], error: null })).then(ok, bad);
    };
    return b;
  };
  const session = () => (fake.user ? { access_token: 'token-1', user: fake.user } : null);
  const authListeners = [];
  const channels = [];
  const fake = {
    user, calls, channels, supabaseUrl: 'https://example.supabase.co', supabaseKey: 'pk-test',
    reply(key, result) { if (!queues.has(key)) queues.set(key, []); queues.get(key).push(result); return fake; },
    always(key, result) { sticky.set(key, result); return fake; },
    of(kind, name) { return calls.filter(c => c.kind === kind && (name == null || c.table === name || c.fn === name)); },
    emitAuth(event, sess) { for (const cb of authListeners) cb(event, sess); },
    from: builder,
    rpc(fn, args) {
      const call = { kind: 'rpc', fn, args };
      return { then: (ok, bad) => { calls.push(call); return Promise.resolve(answer(`rpc.${fn}`, call, { data: null, error: null })).then(ok, bad); } };
    },
    auth: {
      async getSession() { return { data: { session: session() }, error: null }; },
      async signInWithOtp(args) { const call = { kind: 'auth', fn: 'signInWithOtp', args }; calls.push(call); return answer('auth.signInWithOtp', call, { data: {}, error: null }); },
      async verifyOtp(args) {
        const call = { kind: 'auth', fn: 'verifyOtp', args }; calls.push(call);
        return answer('auth.verifyOtp', call, { data: { user: fake.user, session: session() }, error: null });
      },
      async signOut(args) { calls.push({ kind: 'auth', fn: 'signOut', args }); fake.user = null; return { error: null }; },
      onAuthStateChange(cb) {
        authListeners.push(cb);
        return { data: { subscription: { unsubscribe() { authListeners.splice(authListeners.indexOf(cb), 1); } } } };
      },
    },
    storage: {
      from(bucket) {
        const run = (fn, args, fallback) => { const call = { kind: 'storage', fn, bucket, args }; calls.push(call); return Promise.resolve(answer(`storage.${fn}`, call, fallback)); };
        return {
          upload: (path, file, opts) => run('upload', [path, file, opts], { data: { path }, error: null }),
          remove: paths => run('remove', [paths], { data: [], error: null }),
          createSignedUrl: (path, secs) => run('createSignedUrl', [path, secs], { data: { signedUrl: `https://signed.test/${path}?t=${calls.length}` }, error: null }),
        };
      },
    },
    channel(name) {
      const ch = { name, handlers: [], removed: false, statusCb: null };
      ch.on = (type, filter, cb) => { ch.handlers.push({ type, filter, cb }); return ch; };
      ch.subscribe = cb => { ch.statusCb = cb; return ch; };
      channels.push(ch);
      return ch;
    },
    removeChannel(ch) { ch.removed = true; },
  };
  // Role answers, the way row level security would give them.
  fake.always('rpc.is_coach', { data: role === 'coach', error: null });
  fake.always('coach_clients.select', c => (c.steps.some(s => s[0] === 'maybeSingle')
    ? { data: role === 'client' ? { user_id: fake.user.id, status: 'active', started_on: '2026-11-02', ended_on: null } : null, error: null }
    : { data: [], error: null }));
  return fake;
}
const as = (id, role, email = 'someone@example.test') => makeFake({ user: { id, email }, role });
const slept = [];
const make = (fake, extra = {}) => createSupabaseData({ client: fake, sleep: async ms => { slept.push(ms); }, ...extra });
const rejectsWith = (p, code) => assert.rejects(p, err => {
  assert.equal(err.name, 'PortalError');
  assert.equal(err.code, code, `expected ${code}, got ${err.code}: ${err.message}`);
  assert.ok(err.message.length > 10 && /[.!?]$/.test(err.message), 'a sentence for a person');
  assert.ok(!/select |insert |update |row-level|violates|relation|constraint|42501|PGRST|jwt/i.test(err.message), `leaks internals: ${err.message}`);
  return true;
});
const file = (size, type, name = 'clip') => ({ size, type, name, slice: () => ({}) });
const tick = () => new Promise(r => setTimeout(r, 5));

// ---- set-up ------------------------------------------------------------------------------------------------------
test('an empty publishable key throws unknown, so the app can fall back to the demo', () => {
  assert.throws(() => createSupabaseData({ key: '' }), err => err.name === 'PortalError' && err.code === 'unknown' && /key/.test(err.message));
});

test('every function in the contract exists', () => {
  const api = make(as(ANA, 'client'));
  const names = ['getSession', 'sendCode', 'verifyCode', 'signOut', 'onAuthChange', 'getProfile', 'updateProfile', 'listAssignments',
    'listLogs', 'setLog', 'listBlocks', 'addBlock', 'removeBlock', 'getCheckin', 'setCheckin', 'listSessions', 'listMessages',
    'sendMessage', 'markRead', 'onMessage', 'listSubmissions', 'uploadSubmission', 'removeSubmission', 'signedUrl', 'ackFeedback',
    'listClients', 'invite', 'setClientStatus', 'saveAssignment', 'archiveAssignment', 'saveSession', 'setFeedback'];
  for (const n of names) assert.equal(typeof api[n], 'function', n);
});

test('ymd uses the local date parts, not UTC', () => {
  assert.equal(ymd(new Date(2026, 11, 22, 23, 59)), '2026-12-22');
  assert.equal(ymd(new Date(2027, 0, 3, 0, 1)), '2027-01-03');
});

// ---- auth --------------------------------------------------------------------------------------------------------
test('role: coach (is_coach answers true, no second read)', async () => {
  const fake = as(COACH, 'coach', 'coach@example.test');
  assert.deepEqual(await make(fake).getSession(), { user: { id: COACH, email: 'coach@example.test' }, role: 'coach' });
  assert.equal(fake.of('rpc', 'is_coach').length, 1);
  assert.equal(fake.of('db', 'coach_clients').length, 0);
});

test('role: client (not staff, has a coach_clients row), and it is looked up once', async () => {
  const fake = as(ANA, 'client', 'ana@example.test');
  const api = make(fake);
  assert.deepEqual(await api.getSession(), { user: { id: ANA, email: 'ana@example.test' }, role: 'client' });
  const read = fake.of('db', 'coach_clients')[0];
  assert.deepEqual(read.steps, [['select', 'user_id'], ['eq', 'user_id', ANA], ['maybeSingle']]);
  await api.getSession();
  assert.equal(fake.of('rpc', 'is_coach').length, 1, 'cached');
});

test('role: signed in but never invited is none; signed out is null', async () => {
  assert.equal((await make(as('00000000-0000-0000-0000-0000000000e1', 'none')).getSession()).role, 'none');
  assert.equal(await make(makeFake()).getSession(), null);
});

test('sendCode asks for an email code and lets first-timers in', async () => {
  const fake = makeFake();
  await make(fake).sendCode('  Ana@Example.test ');
  assert.deepEqual(fake.of('auth', 'signInWithOtp')[0].args, { email: 'ana@example.test', options: { shouldCreateUser: true } });
});

test('sendCode maps the sign-up hook refusal to forbidden, with the hook message', async () => {
  const fake = makeFake();
  const hook = 'This sign-in is for invited coaching clients. Ask Nathan for an invite.';
  fake.reply('auth.signInWithOtp', { data: {}, error: { name: 'AuthApiError', status: 403, message: hook } });
  await assert.rejects(make(fake).sendCode('x@example.test'), err => err.code === 'forbidden' && err.message === hook);
  assert.equal(fake.of('auth', 'signInWithOtp').length, 1, 'not retried');
});

test('verifyCode uses type email, returns the session, and a wrong code is invalid', async () => {
  const fake = as(ANA, 'client', 'ana@example.test');
  const s = await make(fake).verifyCode('ana@example.test', ' 123 456 ');
  assert.deepEqual(fake.of('auth', 'verifyOtp')[0].args, { email: 'ana@example.test', token: '123456', type: 'email' });
  assert.equal(s.role, 'client');
  const bad = as(ANA, 'client');
  bad.reply('auth.verifyOtp', { data: {}, error: { name: 'AuthApiError', status: 403, code: 'otp_expired', message: 'Token has expired or is invalid' } });
  await rejectsWith(make(bad).verifyCode('ana@example.test', '000000'), 'invalid');
});

test('onAuthChange drops repeat SIGNED_IN events and token refreshes', async () => {
  const fake = as(ANA, 'client', 'ana@example.test');
  const seen = [];
  const off = make(fake).onAuthChange((s, event) => seen.push([event, s && s.role]));
  assert.equal(typeof off, 'function');
  await tick();
  const sess = { user: fake.user };
  fake.emitAuth('INITIAL_SESSION', sess);
  fake.emitAuth('SIGNED_IN', sess);       // tab regains focus
  fake.emitAuth('TOKEN_REFRESHED', sess);
  fake.emitAuth('SIGNED_IN', sess);
  await tick(); await tick();
  assert.deepEqual(seen, [['INITIAL_SESSION', 'client']]);
  fake.emitAuth('SIGNED_OUT', null);
  await tick();
  assert.deepEqual(seen[1], ['SIGNED_OUT', null]);
  off();
  fake.emitAuth('SIGNED_IN', sess);
  await tick();
  assert.equal(seen.length, 2, 'silent after unsubscribe');
});

// ---- reads -------------------------------------------------------------------------------------------------------
test('reads select explicit columns, filter by the right client and order as the contract says', async () => {
  const coach = as(COACH, 'coach');
  const api = make(coach);
  await api.listAssignments(ANA); await api.listLogs({ from: '2026-12-01', to: '2026-12-22' }, ANA);
  await api.listSessions(ANA); await api.listMessages(ANA); await api.listSubmissions(ANA); await api.listBlocks(ANA);
  const step = (table, name) => coach.of('db', table)[0].steps.filter(s => s[0] === name);
  for (const t of ['assignments', 'assignment_logs', 'sessions', 'messages', 'submissions', 'client_blocks']) {
    const sel = step(t, 'select')[0][1];
    assert.ok(sel && sel !== '*' && !sel.includes('*'), `${t} selects named columns`);
    assert.deepEqual(step(t, 'eq').find(s => s[1] === 'client_id'), ['eq', 'client_id', ANA], `${t} filtered by client`);
  }
  assert.deepEqual(step('assignments', 'eq')[1], ['eq', 'active', true]);
  assert.deepEqual(step('assignment_logs', 'gte')[0], ['gte', 'on_date', '2026-12-01']);
  assert.deepEqual(step('assignment_logs', 'lte')[0], ['lte', 'on_date', '2026-12-22']);
  assert.deepEqual(step('sessions', 'order')[0], ['order', 'starts_at', { ascending: true }]);
  assert.deepEqual(step('submissions', 'order')[0], ['order', 'created_at', { ascending: false }]);
  assert.match(step('submissions', 'select')[0][1], /feedback, feedback_at, feedback_seen_at/);
  await rejectsWith(api.listAssignments(), 'invalid'); // the coach has to name a client

  const ana = as(ANA, 'client');
  await make(ana).listAssignments();
  assert.deepEqual(ana.of('db', 'assignments')[0].steps.find(s => s[0] === 'eq'), ['eq', 'client_id', ANA]);
});

test('listMessages returns oldest first', async () => {
  const fake = as(ANA, 'client');
  fake.reply('messages.select', { data: [{ id: 3, created_at: 'c' }, { id: 2, created_at: 'b' }, { id: 1, created_at: 'a' }], error: null });
  assert.deepEqual((await make(fake).listMessages()).map(m => m.id), [1, 2, 3]);
});

test('getProfile merges the profile with the coach record and trims times to HH:MM', async () => {
  const fake = as(ANA, 'client');
  fake.reply('client_profiles.select', { data: { user_id: ANA, display_name: 'Ana', avatar: 'otter', tz: 'America/Los_Angeles', sleep_at: '22:30:00', wake_at: '06:15:00', remind_at: null }, error: null });
  assert.deepEqual(await make(fake).getProfile(), {
    user_id: ANA, display_name: 'Ana', avatar: 'otter', tz: 'America/Los_Angeles', sleep_at: '22:30', wake_at: '06:15', remind_at: null,
    status: 'active', started_on: '2026-11-02',
  });
});

test('updateProfile sends only the columns a client may change', async () => {
  const fake = as(ANA, 'client');
  fake.reply('client_profiles.update', { data: { user_id: ANA, display_name: 'Ana R' }, error: null });
  await make(fake).updateProfile({ display_name: 'Ana R', avatar: 'barn-owl', user_id: BEN, status: 'active', updated_at: 'x', started_on: '2020-01-01' });
  const call = fake.of('db', 'client_profiles')[0];
  assert.deepEqual(call.payload, { display_name: 'Ana R', avatar: 'barn-owl' });
  assert.deepEqual(call.steps.find(s => s[0] === 'eq'), ['eq', 'user_id', ANA]);
});

// ---- setLog and setCheckin ---------------------------------------------------------------------------------------
test('setLog: updates only done, value, note; inserts when no row matched; never uses upsert', async () => {
  const fake = as(ANA, 'client');
  fake.reply('assignment_logs.insert', { data: { id: 9, assignment_id: 4, on_date: '2026-12-22', done: true, value: 12, note: null }, error: null });
  const row = await make(fake).setLog(4, '2026-12-22', { done: true, value: 12, note: null, client_id: BEN, logged_at: 'x', id: 1, on_date: '2020-01-01' });
  assert.equal(row.id, 9);
  const [update, insert] = fake.of('db', 'assignment_logs');
  assert.equal(update.op, 'update');
  assert.deepEqual(update.payload, { done: true, value: 12, note: null });
  assert.deepEqual(update.steps.filter(s => s[0] === 'eq'), [['eq', 'assignment_id', 4], ['eq', 'on_date', '2026-12-22']]);
  assert.equal(insert.op, 'insert');
  assert.deepEqual(insert.payload, { assignment_id: 4, on_date: '2026-12-22', done: true, value: 12, note: null });
  assert.equal(fake.calls.filter(c => c.op === 'upsert').length, 0);
  for (const c of fake.of('db', 'assignment_logs')) {
    for (const k of ['client_id', 'logged_at', 'id']) assert.ok(!(k in c.payload), `${c.op} must not send ${k}`);
  }
});

test('setLog: an existing row is one update and no insert; a lost insert race updates again', async () => {
  const fake = as(ANA, 'client');
  fake.reply('assignment_logs.update', { data: { id: 9, done: false }, error: null });
  await make(fake).setLog(4, '2026-12-22', { done: false });
  assert.deepEqual(fake.of('db', 'assignment_logs').map(c => c.op), ['update']);
  assert.deepEqual(fake.of('db', 'assignment_logs')[0].payload, { done: false });

  const race = as(ANA, 'client');
  race.reply('assignment_logs.insert', { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } });
  race.reply('assignment_logs.update', { data: null, error: null }).reply('assignment_logs.update', { data: { id: 9, done: true }, error: null });
  assert.equal((await make(race).setLog(4, '2026-12-22', {})).id, 9);
  assert.deepEqual(race.of('db', 'assignment_logs').map(c => c.op), ['update', 'insert', 'update']);
});

test('setLog: the coach names the client on insert', async () => {
  const fake = as(COACH, 'coach');
  fake.reply('assignment_logs.insert', { data: { id: 1 }, error: null });
  await make(fake).setLog(4, '2026-12-22', { done: true }, ANA);
  assert.deepEqual(fake.of('db', 'assignment_logs')[1].payload, { assignment_id: 4, on_date: '2026-12-22', client_id: ANA, done: true });
});

test('setCheckin: update of feel and sore keyed on (client_id, on_date), then insert', async () => {
  const fake = as(ANA, 'client');
  fake.reply('daily_checkins.insert', { data: { feel: 'good', sore: { quads: 2, shoulders: 1 } }, error: null });
  const out = await make(fake).setCheckin('2026-12-22', { feel: 'good', sore: { quads: 2, shoulders: 1 }, client_id: BEN });
  assert.deepEqual(out, { feel: 'good', sore: { quads: 2, shoulders: 1 } });
  const [update, insert] = fake.of('db', 'daily_checkins');
  assert.deepEqual(update.payload, { feel: 'good', sore: { quads: 2, shoulders: 1 } });
  assert.deepEqual(update.steps.filter(s => s[0] === 'eq'), [['eq', 'client_id', ANA], ['eq', 'on_date', '2026-12-22']]);
  assert.deepEqual(insert.payload, { on_date: '2026-12-22', feel: 'good', sore: { quads: 2, shoulders: 1 } });
});

test('getCheckin returns { feel, sore } or null', async () => {
  const fake = as(ANA, 'client');
  assert.equal(await make(fake).getCheckin('2026-12-22'), null);
  fake.reply('daily_checkins.select', { data: { feel: 'great', sore: {} }, error: null });
  assert.deepEqual(await make(fake).getCheckin('2026-12-22'), { feel: 'great', sore: {} });
});

// ---- messages ----------------------------------------------------------------------------------------------------
test('sendMessage: a client row never carries from_coach or client_id, whatever the screen passes', async () => {
  const fake = as(ANA, 'client');
  fake.reply('messages.insert', { data: { id: 5, from_coach: false, kind: 'text', body: 'Hi' }, error: null });
  await make(fake).sendMessage({ body: '  Hi ', from_coach: true, client_id: BEN, read_at: 'x' });
  assert.deepEqual(fake.of('db', 'messages')[0].payload, { kind: 'text', body: 'Hi' });
  // Even passing a client id cannot make a client a coach.
  fake.reply('messages.insert', { data: { id: 6 }, error: null });
  await make(fake).sendMessage({ body: 'High five', kind: 'highfive', from_coach: true }, BEN);
  assert.deepEqual(fake.of('db', 'messages')[1].payload, { kind: 'highfive', body: 'High five' });
});

test('sendMessage: the coach row is from_coach true and names the client', async () => {
  const fake = as(COACH, 'coach');
  fake.reply('messages.insert', { data: { id: 7 }, error: null });
  await make(fake).sendMessage({ body: 'How did the hip flow feel?', from_coach: false }, ANA);
  assert.deepEqual(fake.of('db', 'messages')[0].payload, { client_id: ANA, from_coach: true, kind: 'text', body: 'How did the hip flow feel?' });
  await rejectsWith(make(fake).sendMessage({ body: 'To nobody' }), 'invalid');
  await rejectsWith(make(fake).sendMessage({ body: '   ' }, ANA), 'invalid');
});

test('markRead passes the client id only for the coach', async () => {
  const coach = as(COACH, 'coach');
  coach.reply('rpc.messages_mark_read', { data: 2, error: null });
  assert.equal(await make(coach).markRead(ANA), 2);
  assert.deepEqual(coach.of('rpc', 'messages_mark_read')[0].args, { p_client: ANA });
  await rejectsWith(make(coach).markRead(), 'invalid');

  const ana = as(ANA, 'client');
  await make(ana).markRead();
  await make(ana).markRead(BEN);
  for (const c of ana.of('rpc', 'messages_mark_read')) assert.equal(c.args, undefined);
});

test('onMessage: Realtime filtered by client, a row is delivered once, and unsubscribe removes the channel', async () => {
  const fake = as(ANA, 'client');
  const got = [];
  const off = make(fake).onMessage((m, ev) => got.push([ev, m.id, m.read_at]));
  assert.equal(typeof off, 'function');
  await tick();
  const ch = fake.channels[0];
  const binds = ch.handlers.filter(h => h.type === 'postgres_changes');
  assert.deepEqual(binds.map(h => h.filter), ['INSERT', 'UPDATE'].map(event => ({ event, schema: 'public', table: 'messages', filter: `client_id=eq.${ANA}` })), 'never DELETE');
  const pg = binds[0];
  ch.statusCb('SUBSCRIBED');
  const row = { id: 11, client_id: ANA, from_coach: true, kind: 'text', body: 'Nice work', created_at: '2026-12-22T18:00:00+00:00', read_at: null, extra: 'dropped' };
  pg.cb({ eventType: 'INSERT', new: row });
  pg.cb({ eventType: 'INSERT', new: row });
  binds[1].cb({ eventType: 'UPDATE', new: { ...row, read_at: '2026-12-22T18:05:00+00:00' } });
  assert.deepEqual(got, [['INSERT', 11, null], ['UPDATE', 11, '2026-12-22T18:05:00+00:00']]);
  off();
  assert.equal(ch.removed, true);
  assert.equal(fake.of('db', 'messages').length, 0, 'no polling while Realtime is healthy');
});

test('onMessage: falls back to polling when the channel errors, and stops on unsubscribe', async () => {
  const fake = as(ANA, 'client');
  const got = [];
  const old = { id: 1, from_coach: true, body: 'old', created_at: '2026-12-01T00:00:00+00:00', read_at: null };
  fake.always('messages.select', { data: [old], error: null });
  const off = make(fake, { pollMs: 15, now: () => new Date('2026-12-22T12:00:00Z') }).onMessage((m, ev) => got.push([ev, m.id]));
  await tick();
  fake.channels[0].statusCb('CHANNEL_ERROR');
  await tick();
  assert.deepEqual(got, [], 'the first poll is the baseline');
  fake.always('messages.select', { data: [{ id: 2, from_coach: true, body: 'new', created_at: '2026-12-22T12:00:05+00:00', read_at: null }, old], error: null });
  await new Promise(r => setTimeout(r, 50));
  assert.deepEqual(got, [['INSERT', 2]]);
  off();
  const n = fake.of('db', 'messages').length;
  await new Promise(r => setTimeout(r, 50));
  assert.equal(fake.of('db', 'messages').length, n, 'no polls after unsubscribe');
});

test('onMessage: a system error (table not published) also starts the poll', async () => {
  const fake = as(ANA, 'client');
  const off = make(fake, { pollMs: 1000 }).onMessage(() => {});
  await tick();
  const ch = fake.channels[0];
  ch.statusCb('SUBSCRIBED');
  ch.handlers.find(h => h.type === 'system').cb({ status: 'error', extension: 'postgres_changes', message: 'Unable to subscribe to changes' });
  await tick();
  assert.equal(fake.of('db', 'messages').length, 1);
  off();
});

// ---- uploads -----------------------------------------------------------------------------------------------------
test('uploadSubmission rejects a 120 MB file and a PDF before any storage call', async () => {
  const fake = as(ANA, 'client');
  const api = make(fake);
  await rejectsWith(api.uploadSubmission(file(120 * 1024 * 1024, 'video/mp4')), 'too_large');
  await rejectsWith(api.uploadSubmission(file(2000, 'application/pdf', 'plan.pdf')), 'invalid');
  await rejectsWith(api.uploadSubmission(file(2000, '', 'notes.txt')), 'invalid');
  assert.equal(fake.calls.length, 0, 'nothing was sent anywhere');
});

test('uploadSubmission: path is <uid>/<uuid>.<ext>, then the row; progress runs 0 to 1', async () => {
  const fake = as(ANA, 'client');
  fake.reply('submissions.insert', c => ({ data: { id: 3, ...c.payload }, error: null }));
  const seen = [];
  const row = await make(fake).uploadSubmission(file(2000000, 'video/quicktime', 'squat.MOV'), { assignment_id: 4, note: ' Squat check ', onProgress: v => seen.push(v) });
  const up = fake.of('storage', 'upload')[0];
  assert.equal(up.bucket, 'coach-uploads');
  assert.match(up.args[0], new RegExp(`^${ANA}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.mov$`));
  assert.equal(up.args[2].contentType, 'video/quicktime');
  assert.equal(up.args[2].upsert, false);
  const ins = fake.of('db', 'submissions')[0];
  assert.deepEqual(ins.payload, { kind: 'video', storage_path: up.args[0], bytes: 2000000, mime: 'video/quicktime', note: 'Squat check', assignment_id: 4 });
  assert.ok(fake.calls.indexOf(up) < fake.calls.indexOf(ins), 'file first, record second');
  assert.equal(row.id, 3);
  assert.equal(seen[0], 0); assert.equal(seen.at(-1), 1);
  assert.deepEqual(seen, [...seen].sort((a, b) => a - b), 'never goes backwards');
});

test('uploadSubmission removes the file when the row insert fails', async () => {
  const fake = as(ANA, 'client');
  fake.reply('submissions.insert', { data: null, error: RLS, status: 403 });
  await rejectsWith(make(fake).uploadSubmission(file(5000, 'image/jpeg', 'lunch.jpg'), { kind: 'food' }), 'forbidden');
  const path = fake.of('storage', 'upload')[0].args[0];
  assert.deepEqual(fake.of('storage', 'remove')[0].args, [[path]]);
});

test('uploadSubmission: a failed upload writes no row; the coach cannot upload', async () => {
  const fake = as(ANA, 'client');
  fake.reply('storage.upload', { data: null, error: { name: 'StorageApiError', status: 400, statusCode: '413', message: 'The object exceeded the maximum allowed size' } });
  await rejectsWith(make(fake).uploadSubmission(file(5000, 'image/png')), 'too_large');
  assert.equal(fake.of('db', 'submissions').length, 0);
  const coach = as(COACH, 'coach');
  await rejectsWith(make(coach).uploadSubmission(file(5000, 'image/png')), 'forbidden');
  assert.equal(coach.of('storage').length, 0);
});

test('uploadSubmission: over 6 MB goes to the resumable endpoint on the storage host, with the user token', async () => {
  const fake = as(ANA, 'client');
  fake.reply('submissions.insert', c => ({ data: { id: 4, ...c.payload }, error: null }));
  const reqs = [];
  class FakeXHR {
    constructor() { this.h = {}; this.upload = {}; }
    open(method, url) { this.method = method; this.url = url; }
    setRequestHeader(k, v) { this.h[k] = v; }
    getResponseHeader(k) { return this.method === 'POST' ? { Location: 'https://example.storage.supabase.co/storage/v1/upload/resumable/u1' }[k] ?? null : { 'Upload-Offset': String(Number(this.h['Upload-Offset']) + this.len) }[k] ?? null; }
    send(body) { reqs.push(this); this.len = body ? body.len : 0; queueMicrotask(() => { this.status = this.method === 'POST' ? 201 : 204; this.onload(); }); }
  }
  const size = 7 * 1024 * 1024, seen = [];
  const row = await make(fake, { XHR: FakeXHR }).uploadSubmission({ size, type: 'video/mp4', name: 'a.mp4', slice: (a, b) => ({ len: b - a }) }, { onProgress: v => seen.push(v) });
  assert.equal(fake.of('storage', 'upload').length, 0);
  assert.equal(reqs[0].url, 'https://example.storage.supabase.co/storage/v1/upload/resumable');
  assert.equal(reqs[0].h.Authorization, 'Bearer token-1');
  assert.equal(reqs[0].h.apikey, 'pk-test');
  assert.ok(!('x-upsert' in reqs[0].h));
  assert.deepEqual(reqs.map(r => r.method), ['POST', 'PATCH', 'PATCH']);
  assert.equal(row.bytes, size);
  assert.equal(seen.at(-1), 1);
});

test('tusUpload speaks TUS 1.0.0: create, then 6 MB parts, resuming from the server offset after a drop', async () => {
  const MB = 1024 * 1024, size = 14 * MB;
  const reqs = [];
  let dropped = false, stored = 0;
  class FakeXHR {
    constructor() { this.h = {}; this.upload = {}; this.res = {}; }
    open(method, url) { this.method = method; this.url = url; }
    setRequestHeader(k, v) { this.h[k] = v; }
    getResponseHeader(k) { return this.res[k] ?? null; }
    send(body) {
      reqs.push({ method: this.method, url: this.url, h: this.h, body });
      queueMicrotask(() => {
        if (this.method === 'POST') { this.status = 201; this.res = { Location: '/storage/v1/upload/resumable/abc123' }; return this.onload(); }
        if (this.method === 'HEAD') { this.status = 200; this.res = { 'Upload-Offset': String(stored) }; return this.onload(); }
        if (Number(this.h['Upload-Offset']) === 6 * MB && !dropped) { dropped = true; return this.onerror(); }
        this.upload.onprogress({ loaded: body.len });
        stored = Number(this.h['Upload-Offset']) + body.len;
        this.status = 204; this.res = { 'Upload-Offset': String(stored) }; this.onload();
      });
    }
  }
  const seen = [], waits = [];
  await tusUpload({
    XHR: FakeXHR, endpoint: 'https://ref.storage.supabase.co/storage/v1/upload/resumable', apikey: 'pk-test', getToken: async () => 'tok',
    bucket: 'coach-uploads', path: `${ANA}/x.mp4`, type: 'video/mp4', onProgress: v => seen.push(v), sleep: async ms => { waits.push(ms); },
    file: { size, slice: (a, b) => ({ len: b - a, from: a }) },
  });
  const post = reqs[0];
  assert.equal(post.method, 'POST');
  assert.equal(post.h['Tus-Resumable'], '1.0.0');
  assert.equal(post.h['Upload-Length'], String(size));
  assert.equal(post.h.Authorization, 'Bearer tok');
  assert.equal(post.h.apikey, 'pk-test');
  const meta = Object.fromEntries(post.h['Upload-Metadata'].split(',').map(p => { const [k, v] = p.split(' '); return [k, Buffer.from(v, 'base64').toString()]; }));
  assert.deepEqual(meta, { bucketName: 'coach-uploads', objectName: `${ANA}/x.mp4`, contentType: 'video/mp4', cacheControl: '3600' });
  const patches = reqs.filter(r => r.method === 'PATCH');
  assert.equal(patches[0].url, 'https://ref.storage.supabase.co/storage/v1/upload/resumable/abc123');
  assert.equal(patches[0].h['Content-Type'], 'application/offset+octet-stream');
  assert.deepEqual(patches.map(p => [Number(p.h['Upload-Offset']) / MB, p.body.len / MB]), [[0, 6], [6, 6], [6, 6], [12, 2]]);
  assert.equal(reqs.filter(r => r.method === 'HEAD').length, 1, 'asked the server where it got to');
  assert.deepEqual(waits, [0]);
  assert.equal(seen.at(-1), 1);
});

test('signedUrl asks for an hour and caches each path for 50 minutes', async () => {
  const fake = as(ANA, 'client');
  let t = Date.parse('2026-12-22T18:00:00Z');
  const api = make(fake, { now: () => new Date(t) });
  const a = await api.signedUrl(`${ANA}/a.mp4`);
  assert.deepEqual(fake.of('storage', 'createSignedUrl')[0].args, [`${ANA}/a.mp4`, 3600]);
  t += 49 * 60 * 1000;
  assert.equal(await api.signedUrl(`${ANA}/a.mp4`), a);
  await api.signedUrl(`${ANA}/b.mp4`);
  assert.equal(fake.of('storage', 'createSignedUrl').length, 2, 'cached per path');
  t += 2 * 60 * 1000;
  assert.notEqual(await api.signedUrl(`${ANA}/a.mp4`), a);
  assert.equal(fake.of('storage', 'createSignedUrl').length, 3);
});

test('removeSubmission removes the file, then the row', async () => {
  const fake = as(ANA, 'client');
  fake.reply('submissions.select', { data: { id: 3, storage_path: `${ANA}/a.mp4` }, error: null });
  await make(fake).removeSubmission(3);
  const del = fake.of('db', 'submissions').find(c => c.op === 'delete'), rm = fake.of('storage', 'remove')[0];
  assert.deepEqual(del.steps, [['eq', 'id', 3]]);
  assert.deepEqual(rm.args, [[`${ANA}/a.mp4`]]);
  assert.ok(fake.calls.indexOf(rm) < fake.calls.indexOf(del), 'file first: it is the sensitive part');
});

// ---- errors and retries ------------------------------------------------------------------------------------------
test('error mapping: offline, expired session, row level security, check constraint, and the rest', () => {
  const code = (e, ctx, status) => toPortalError(e, ctx, status).code;
  assert.equal(code(OFFLINE), 'offline');
  assert.equal(code(new TypeError('fetch failed')), 'offline');
  assert.equal(code({ name: 'AuthRetryableFetchError', message: 'Load failed', status: 0 }), 'offline');
  assert.equal(code({ name: 'StorageUnknownError', message: 'NetworkError when attempting to fetch resource.' }), 'offline');
  assert.equal(code({ code: 'PGRST303', message: 'JWT expired' }, {}, 401), 'auth');
  assert.equal(code({ code: 'PGRST301', message: 'JWT expired' }, {}, 401), 'auth');
  assert.equal(code({ name: 'AuthSessionMissingError', message: 'Auth session missing!', status: 400 }), 'auth');
  assert.equal(code({ name: 'StorageApiError', status: 400, statusCode: '401', message: 'jwt expired' }), 'auth');
  assert.equal(code(RLS, {}, 403), 'forbidden');
  assert.equal(code({ code: '42501', message: 'permission denied for table submissions' }), 'forbidden');
  assert.equal(code({ code: 'PGRST301', message: 'No suitable key or wrong key type' }), 'forbidden');
  assert.equal(code({ name: 'StorageApiError', status: 400, statusCode: '403', message: 'new row violates row-level security policy' }), 'forbidden');
  assert.equal(code({ code: 'P0001', message: 'coach only' }), 'forbidden');
  assert.equal(code({ code: '23514', message: 'new row for relation "daily_checkins" violates check constraint "daily_checkins_feel_check"' }, {}, 400), 'invalid');
  assert.equal(code({ code: '23503', message: 'insert or update on table violates foreign key constraint' }, {}, 409), 'invalid');
  assert.equal(code({ code: '22P02', message: 'invalid input syntax for type uuid' }, {}, 400), 'invalid');
  assert.equal(code({ code: 'P0001', message: 'assignment does not belong to this client' }), 'invalid');
  assert.equal(code({ name: 'StorageApiError', status: 400, statusCode: '415', message: 'mime type application/pdf is not supported' }), 'invalid');
  assert.equal(code({ name: 'StorageApiError', status: 413, message: 'Payload too large' }), 'too_large');
  assert.equal(code({ code: 'PGRST202', message: 'Could not find the function' }, {}, 404), 'unknown');
  assert.equal(code({ message: 'upstream connect error' }, {}, 503), 'unknown');
  assert.equal(code(undefined), 'unknown');
});

test('error messages are sentences for people and never carry the database wording', async () => {
  const cases = [[OFFLINE, 'offline'], [{ code: 'PGRST303', message: 'JWT expired', status: 401 }, 'auth'], [RLS, 'forbidden'],
    [{ code: '23514', message: 'violates check constraint "assignment_logs_value_check"' }, 'invalid'], [{ message: 'boom' }, 'unknown']];
  for (const [error, want] of cases) {
    const fake = as(ANA, 'client');
    fake.always('assignment_logs.update', { data: null, error });
    await rejectsWith(make(fake).setLog(4, '2026-12-22', { done: true }), want);
  }
});

test('retry: an idempotent write is tried three times when offline, with a pause between', async () => {
  const fake = as(ANA, 'client');
  slept.length = 0;
  fake.reply('assignment_logs.update', { data: null, error: OFFLINE }).reply('assignment_logs.update', { data: null, error: OFFLINE })
    .reply('assignment_logs.update', { data: { id: 9, done: true }, error: null });
  assert.equal((await make(fake).setLog(4, '2026-12-22', { done: true })).id, 9);
  assert.equal(fake.of('db', 'assignment_logs').length, 3);
  assert.deepEqual(slept, [400, 1200]);

  const dead = as(ANA, 'client');
  dead.always('assignment_logs.update', { data: null, error: OFFLINE });
  await rejectsWith(make(dead).setLog(4, '2026-12-22', { done: true }), 'offline');
  assert.equal(dead.of('db', 'assignment_logs').length, 3, 'twice more, then it throws so the screen can undo');
});

test('retry: only offline is retried, and RPCs and deletes retry too', async () => {
  const fake = as(ANA, 'client');
  fake.always('assignment_logs.update', { data: null, error: RLS });
  await rejectsWith(make(fake).setLog(4, '2026-11-01', { done: true }), 'forbidden');
  assert.equal(fake.of('db', 'assignment_logs').length, 1);

  const rpc = as(ANA, 'client');
  rpc.reply('rpc.messages_mark_read', { data: null, error: OFFLINE }).reply('rpc.messages_mark_read', { data: 1, error: null });
  assert.equal(await make(rpc).markRead(), 1);
  const del = as(ANA, 'client');
  del.reply('client_blocks.delete', { data: null, error: OFFLINE });
  await make(del).removeBlock(8);
  assert.equal(del.of('db', 'client_blocks').length, 2);
});

test('retry: a message insert and a block insert are sent once, even when offline', async () => {
  const fake = as(ANA, 'client');
  fake.always('messages.insert', { data: null, error: OFFLINE });
  fake.always('client_blocks.insert', { data: null, error: OFFLINE });
  await rejectsWith(make(fake).sendMessage({ body: 'Tight on the left.' }), 'offline');
  assert.equal(fake.of('db', 'messages').length, 1);
  await rejectsWith(make(fake).addBlock({ kind: 'busy', weekday: 0, start_time: '09:00', end_time: '17:00', note: 'Work', client_id: BEN, id: 5 }), 'offline');
  assert.equal(fake.of('db', 'client_blocks').length, 1);
  assert.deepEqual(fake.of('db', 'client_blocks')[0].payload, { kind: 'busy', weekday: 0, start_time: '09:00', end_time: '17:00', note: 'Work' });
});

// ---- coach -------------------------------------------------------------------------------------------------------
test('weekPct: Monday to today, only days the homework is due, inside its dates', () => {
  const thu = new Date(2026, 11, 24); // Thursday; the week began Monday 2026-12-21
  const daily = { id: 1, days: 127, starts_on: '2026-12-01', ends_on: null };
  const monWedFri = { id: 2, days: 1 | 4 | 16, starts_on: '2026-12-01', ends_on: null };
  const startsWed = { id: 3, days: 127, starts_on: '2026-12-23', ends_on: null };
  const endedTue = { id: 4, days: 127, starts_on: '2026-12-01', ends_on: '2026-12-22' };
  const log = (assignment_id, on_date, done = true) => ({ assignment_id, on_date, done });
  assert.equal(weekPct([daily], [], thu), 0);
  assert.equal(weekPct([], [], thu), 0, 'nothing due is 0, not a divide by zero');
  assert.equal(weekPct([daily], [log(1, '2026-12-21'), log(1, '2026-12-22'), log(1, '2026-12-23'), log(1, '2026-12-24')], thu), 100);
  assert.equal(weekPct([daily], [log(1, '2026-12-21'), log(1, '2026-12-22', false), log(1, '2026-12-20')], thu), 25, 'not-done and last week do not count');
  assert.equal(weekPct([monWedFri], [log(2, '2026-12-21'), log(2, '2026-12-22')], thu), 50, 'due Mon and Wed; a Tuesday log is not due');
  assert.equal(weekPct([startsWed], [log(3, '2026-12-23')], thu), 50, 'due Wed and Thu only');
  assert.equal(weekPct([endedTue], [log(4, '2026-12-21')], thu), 50, 'due Mon and Tue only');
  // 4 + 2 + 2 + 2 = 10 due, 3 done
  assert.equal(weekPct([daily, monWedFri, startsWed, endedTue], [log(1, '2026-12-21'), log(2, '2026-12-21'), log(4, '2026-12-21')], thu), 30);
  assert.equal(weekPct([daily], [log(1, '2026-12-21')], new Date(2026, 11, 27)), 14, 'Sunday: 1 of 7');
});

test('listClients: five queries for any number of clients, with week_pct and unread per client', async () => {
  const fake = as(COACH, 'coach');
  fake.always('coach_clients.select', { data: [
    { user_id: BEN, status: 'paused', started_on: '2026-10-01', ended_on: null },
    { user_id: ANA, status: 'active', started_on: '2026-11-02', ended_on: null }], error: null });
  fake.reply('client_profiles.select', { data: [{ user_id: ANA, display_name: 'Ana', avatar: 'otter', tz: 'America/Los_Angeles' }, { user_id: BEN, display_name: 'Ben', avatar: 'barn-owl', tz: 'America/Los_Angeles' }], error: null });
  fake.reply('assignments.select', { data: [
    { id: 1, client_id: ANA, days: 127, starts_on: '2026-12-01', ends_on: null },
    { id: 2, client_id: BEN, days: 1, starts_on: '2026-12-01', ends_on: null }], error: null });
  fake.reply('assignment_logs.select', { data: [
    { assignment_id: 1, client_id: ANA, on_date: '2026-12-21', done: true },
    { assignment_id: 1, client_id: ANA, on_date: '2026-12-23', done: true },
    { assignment_id: 1, client_id: ANA, on_date: '2026-12-24', done: true }], error: null });
  fake.reply('messages.select', { data: [{ client_id: ANA }, { client_id: ANA }], error: null });
  const before = fake.calls.length;
  const rows = await make(fake, { now: () => new Date(2026, 11, 24, 21, 30) }).listClients();
  assert.deepEqual(rows, [
    { user_id: ANA, display_name: 'Ana', avatar: 'otter', tz: 'America/Los_Angeles', status: 'active', started_on: '2026-11-02', ended_on: null, week_pct: 75, unread: 2 },
    { user_id: BEN, display_name: 'Ben', avatar: 'barn-owl', tz: 'America/Los_Angeles', status: 'paused', started_on: '2026-10-01', ended_on: null, week_pct: 0, unread: 0 },
  ]);
  const db = fake.calls.slice(before).filter(c => c.kind === 'db');
  assert.deepEqual(db.map(c => c.table).sort(), ['assignment_logs', 'assignments', 'client_profiles', 'coach_clients', 'messages']);
  const logs = db.find(c => c.table === 'assignment_logs');
  assert.deepEqual(logs.steps.find(s => s[0] === 'gte'), ['gte', 'on_date', '2026-12-21']);
  assert.deepEqual(logs.steps.find(s => s[0] === 'lte'), ['lte', 'on_date', '2026-12-24'], 'local date, even at 9:30 pm');
  const unread = db.find(c => c.table === 'messages');
  assert.deepEqual(unread.steps.slice(1), [['eq', 'from_coach', false], ['is', 'read_at', null]]);
});

test('coach-only calls refuse a client before anything is sent', async () => {
  const fake = as(ANA, 'client');
  const api = make(fake);
  await api.getSession();
  const before = fake.calls.length;
  await rejectsWith(api.listClients(), 'forbidden');
  await rejectsWith(api.invite({ email: 'cara@example.test' }), 'forbidden');
  await rejectsWith(api.setClientStatus(ANA, 'active'), 'forbidden');
  await rejectsWith(api.saveAssignment({ client_id: ANA, kind: 'habit', title: 'Nap' }), 'forbidden');
  await rejectsWith(api.setFeedback(1, 'Perfect!'), 'forbidden');
  assert.equal(fake.calls.length, before);
});

test('coach writes: invite, status, homework, archive, session, feedback', async () => {
  const fake = as(COACH, 'coach');
  const api = make(fake, { now: () => new Date(2026, 11, 22, 20, 0) });
  fake.reply('coach_invites.insert', { data: { email: 'cara@example.test', role: 'client', display_name: 'Cara' }, error: null });
  await api.invite({ email: ' Cara@Example.test', display_name: 'Cara' });
  assert.deepEqual(fake.of('db', 'coach_invites')[0].payload, { email: 'cara@example.test', display_name: 'Cara' });
  fake.reply('coach_invites.insert', { data: null, error: { code: '23505', message: 'duplicate key' } });
  await assert.rejects(api.invite({ email: 'cara@example.test' }), err => err.code === 'invalid' && /already invited/.test(err.message));

  fake.reply('coach_clients.update', { data: { user_id: BEN, status: 'ended' }, error: null });
  await api.setClientStatus(BEN, 'ended');
  const st = fake.calls.find(c => c.table === 'coach_clients' && c.op === 'update');
  assert.deepEqual(st.payload, { status: 'ended', ended_on: '2026-12-22' });

  fake.reply('assignments.insert', { data: { id: 5, time_hint: '07:00:00' }, error: null });
  const made = await api.saveAssignment({ client_id: ANA, kind: 'habit', title: '10 push-ups', target_value: 10, target_unit: 'reps', days: 127, created_by: 'x', created_at: 'y' });
  assert.equal(made.time_hint, '07:00');
  assert.deepEqual(fake.of('db', 'assignments')[0].payload, { client_id: ANA, kind: 'habit', title: '10 push-ups', target_value: 10, target_unit: 'reps', days: 127, starts_on: '2026-12-22' },
    'starts_on is the local date at 8 pm, not the database default');
  fake.reply('assignments.update', { data: { id: 5 }, error: null });
  await api.saveAssignment({ id: 5, client_id: BEN, title: '12 push-ups', created_by: 'x' });
  assert.deepEqual(fake.of('db', 'assignments')[1].payload, { title: '12 push-ups' }, 'client_id has no UPDATE grant');
  await api.archiveAssignment(5);
  assert.deepEqual(fake.of('db', 'assignments')[2].payload, { active: false });

  fake.reply('sessions.insert', { data: { id: 1 }, error: null });
  await api.saveSession({ client_id: ANA, starts_at: '2026-12-24T18:00:00.000Z', kind: 'Kickboxing', place: 'North OC' });
  assert.deepEqual(fake.of('db', 'sessions')[0].payload, { client_id: ANA, starts_at: '2026-12-24T18:00:00.000Z', kind: 'Kickboxing', place: 'North OC' });

  await api.setFeedback(3, 'Knees track well.');
  assert.deepEqual(fake.of('rpc', 'coach_feedback')[0].args, { p_submission: 3, p_feedback: 'Knees track well.' });
  const ana = as(ANA, 'client');
  await make(ana).ackFeedback(3);
  assert.deepEqual(ana.of('rpc', 'submission_ack')[0].args, { p_submission: 3 });
});
