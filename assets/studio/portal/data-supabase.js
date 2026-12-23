// Coach portal: the live data adapter. Implements every function in docs/coach-portal-data-contract.md against
// the tables, grants and RPCs in supabase/migrations/20261222160000_coach_portal.sql. Screens never import this
// file directly: data.js picks it or the demo adapter. Nothing here writes to studio_events.
//
// Three things the migration forces, so do not "simplify" them away:
// 1. No PostgREST upsert. `on conflict do update` sets every column in the payload, the key columns included, and
//    nobody holds UPDATE on those (clients may only update done, value, note on a log; feel, sore on a check-in).
//    The real API answers 42501. So a "set" is an update of the allowed columns, then an insert when no row
//    matched, then the update once more if the insert lost a race (23505). It can be repeated safely.
// 2. messages, client_blocks, assignments and sessions have identity ids, so the browser cannot name a row before
//    sending it. Those inserts are never retried: a lost reply must not turn into two messages.
// 3. Updates send only columns with an UPDATE grant. The lists below are those grants, copied from the migration.
import { PortalError } from './data.js';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './portal-config.js';

const VENDOR = '../../vendor/supabase-js-2.121.0.js';
const BUCKET = 'coach-uploads';
const MAX_BYTES = 104857600; // 100 MB, the bucket's limit
const MIME_EXT = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic',
  'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm',
};
const EXT_MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' };
const RETRY_MS = [400, 1200];            // an idempotent write: three tries in all
const TUS_CHUNK = 6 * 1024 * 1024;       // Supabase requires exactly 6 MB parts
const TUS_RETRY_MS = [0, 3000, 5000, 10000, 20000];
const URL_TTL_MS = 50 * 60 * 1000;       // the link itself lasts 60 minutes
const POLL_MS = 20000;

const COLS = {
  profile: 'user_id, display_name, avatar, tz, sleep_at, wake_at, remind_at',
  client: 'user_id, status, started_on, ended_on',
  assignment: 'id, client_id, kind, title, detail, target_value, target_unit, days, starts_on, ends_on, time_hint, needs_upload, active, created_at',
  log: 'id, assignment_id, client_id, on_date, done, value, note, logged_at',
  block: 'id, client_id, kind, weekday, on_date, start_time, end_time, note',
  checkin: 'feel, sore',
  session: 'id, client_id, starts_at, minutes, kind, place, status, note',
  message: 'id, client_id, from_coach, kind, body, created_at, read_at',
  submission: 'id, client_id, assignment_id, kind, storage_path, bytes, mime, note, feedback, feedback_at, feedback_seen_at, created_at',
  invite: 'email, role, display_name, invited_at, accepted_at',
};
// Columns with an UPDATE grant (and, for inserts, the ones a screen may set).
const CAN = {
  profile: ['display_name', 'avatar', 'tz', 'sleep_at', 'wake_at', 'remind_at'],
  log: ['done', 'value', 'note'],
  checkin: ['feel', 'sore'],
  block: ['kind', 'weekday', 'on_date', 'start_time', 'end_time', 'note'],
  assignment: ['kind', 'title', 'detail', 'target_value', 'target_unit', 'days', 'starts_on', 'ends_on', 'time_hint', 'needs_upload', 'active'],
  session: ['starts_at', 'minutes', 'kind', 'place', 'status', 'note'],
};
const TIME_KEYS = ['sleep_at', 'wake_at', 'remind_at', 'start_time', 'end_time', 'time_hint'];

// ---- small pure helpers (exported for the tests) -----------------------------------------------------------------
const two = n => String(n).padStart(2, '0');
/** 'YYYY-MM-DD' from the local date parts. Never toISOString(): that is UTC and is a day off every evening. */
export const ymd = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const fromYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const mondayIndex = d => (d.getDay() + 6) % 7; // Monday = 0, the same bit order as assignments.days
const isYmd = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

const pick = (obj, keys) => {
  const out = {};
  for (const k of keys) if (obj && obj[k] !== undefined) out[k] = obj[k];
  return out;
};
// Postgres sends a time as 'HH:MM:SS'; the contract says 'HH:MM'.
const tidy = row => {
  if (!row || typeof row !== 'object') return row;
  for (const k of TIME_KEYS) if (typeof row[k] === 'string' && row[k].length > 5) row[k] = row[k].slice(0, 5);
  return row;
};
const tidyAll = rows => (rows || []).map(tidy);

/** Week percent, Monday through `today`: done check-offs over check-offs that were due. No homework due = 0. */
export function weekPct(assignments, logs, today) {
  const done = new Set((logs || []).filter(l => l.done).map(l => `${l.assignment_id}|${l.on_date}`));
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - mondayIndex(today));
  let due = 0, hit = 0;
  for (let i = 0; i <= mondayIndex(today); i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), key = ymd(d);
    for (const a of assignments || []) {
      if (a.active === false || !(a.days & (1 << i))) continue;
      if ((a.starts_on && key < a.starts_on) || (a.ends_on && key > a.ends_on)) continue;
      due++;
      if (done.has(`${a.id}|${key}`)) hit++;
    }
  }
  return due ? Math.round((hit / due) * 100) : 0;
}

// ---- errors ------------------------------------------------------------------------------------------------------
const SAY = {
  offline: what => `No connection, so we could not ${what}. Try again when you are back online.`,
  auth: () => 'Your sign-in has expired. Sign in again to keep going.',
  forbidden: () => 'You do not have access to do that.',
  invalid: () => 'That did not look right. Check what you entered and try again.',
  too_large: () => 'That file is over 100 MB. Trim it or send a shorter clip.',
  unknown: what => `Something went wrong and we could not ${what}. Try again in a moment.`,
};
function perr(code, message, cause) {
  const e = new PortalError(code, message, cause);
  e.code = code; e.message = message; // holds whichever constructor shape PortalError has
  if (cause !== undefined && e.cause === undefined) e.cause = cause;
  return e;
}
const NET = /failed to fetch|fetch failed|networkerror|network error|load failed|network request failed|err_network|err_internet|econnre|enotfound|etimedout|socket hang up/i;
const AUTH_CODES = new Set(['PGRST303', 'bad_jwt', 'session_not_found', 'session_expired', 'refresh_token_not_found', 'refresh_token_already_used', 'no_authorization', 'user_not_found']);

/**
 * Turns anything supabase-js returns or throws into a PortalError. `ctx.what` finishes the sentence "could not ...";
 * `ctx.forbidden` and `ctx.invalid` replace the stock sentence; `ctx.door` is 'send' or 'verify' for sign-in calls.
 * The database's own wording never reaches the screen (the one exception is the sign-up hook's message, which
 * was written for people).
 */
export function toPortalError(raw, ctx = {}, httpStatus) {
  if (raw && (raw instanceof PortalError || raw.name === 'PortalError')) return raw;
  const e = raw && typeof raw === 'object' ? raw : { message: String(raw ?? '') };
  const what = ctx.what || 'do that';
  const status = Number(e.status ?? httpStatus ?? 0) || 0;
  const code = String(e.code ?? e.error_code ?? '');
  const sc = String(e.statusCode ?? '');
  const msg = String(e.message ?? e.msg ?? '');
  const text = `${msg} ${e.details ?? ''} ${e.error ?? ''}`;
  const make = (c, m) => perr(c, m || (c === 'forbidden' && ctx.forbidden) || (c === 'invalid' && ctx.invalid) || SAY[c](what), raw);

  // Offline first: a dead connection has no status and no database code.
  const retryable = e.name === 'AuthRetryableFetchError';
  if (NET.test(text) || (retryable && !status) || (!status && !code && /^(TypeError|FetchError|AbortError)\b/.test(msg))
      || (typeof navigator !== 'undefined' && navigator.onLine === false)) return make('offline');
  if (retryable) return make('unknown'); // the auth server answered 5xx

  // Sign-in calls have their own answers.
  if (ctx.door) {
    if (status === 429 || /rate_limit/.test(code)) return make('unknown', 'Too many tries. Wait a minute, then try again.');
    if (ctx.door === 'verify' && (code === 'otp_expired' || status === 403 || status === 400 || status === 422)) {
      return make('invalid', 'That code is wrong or has expired. Use the newest email, or send a new code.');
    }
    if (ctx.door === 'send') {
      if (status === 403 || /invite/i.test(msg)) return make('forbidden', msg || 'This sign-in is for invited coaching clients. Ask Nathan for an invite.');
      if (['signup_disabled', 'otp_disabled', 'email_address_not_authorized', 'user_banned', 'email_provider_disabled'].includes(code)) {
        return make('forbidden', 'This sign-in is for invited coaching clients. Ask Nathan for an invite.');
      }
      if (status === 400 || status === 422) return make('invalid', 'That email address does not look right.');
    }
  }

  if (status === 401 || sc === '401' || AUTH_CODES.has(code) || e.name === 'AuthSessionMissingError'
      || /jwt (is )?expired|invalid jwt|jwt.*invalid|session (is )?(missing|expired)/i.test(msg)) return make('auth');
  if (status === 413 || sc === '413' || /maximum allowed size|payload too large|entity ?too ?large/i.test(text)) return make('too_large');
  if (status === 415 || sc === '415' || /mime type .*not supported|invalid_mime_type/i.test(text)) {
    return make('invalid', 'That file type is not supported. Send a photo (JPEG, PNG, WebP, HEIC) or a video (MP4, MOV, WebM).');
  }
  if (code === 'P0001' && /coach only/i.test(msg)) return make('forbidden');
  if (code === '42501' || code === 'PGRST301' || status === 403 || sc === '403' || /row-level security/i.test(msg)) return make('forbidden');
  if (/^(22|23)/.test(code) || code === 'P0001' || code === 'PGRST102' || code === 'PGRST204' || status === 400 || status === 422) return make('invalid');
  return make('unknown');
}

// ---- resumable upload (TUS 1.0.0) over XMLHttpRequest, so the progress bar is real ---------------------------------
const b64 = s => {
  const bytes = new TextEncoder().encode(String(s));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
};
function xhrSend(XHR, method, url, headers, body, onBytes) {
  return new Promise((resolve, reject) => {
    const x = new XHR();
    x.open(method, url, true);
    for (const [k, v] of Object.entries(headers)) if (v != null && v !== '') x.setRequestHeader(k, v);
    if (onBytes && x.upload) x.upload.onprogress = ev => onBytes(ev.loaded || 0);
    x.onload = () => resolve({ status: x.status, header: name => x.getResponseHeader(name), text: String(x.responseText || '') });
    x.onerror = () => reject(new TypeError('Failed to fetch'));
    x.ontimeout = () => reject(new TypeError('Failed to fetch'));
    x.onabort = () => reject(new TypeError('Failed to fetch'));
    x.send(body == null ? null : body);
  });
}
const tusHttpError = res => ({ status: res.status, message: res.text.slice(0, 300) });

/**
 * Sends `file` to Supabase Storage's resumable endpoint: one POST to create the upload, then 6 MB PATCH parts.
 * A dropped part asks the server where it got to (HEAD) and carries on from there. `getToken` is asked before
 * every request, so a long upload survives the hourly token refresh. Exported for the tests.
 */
export async function tusUpload({ XHR, endpoint, apikey, getToken, bucket, path, file, type, onProgress = () => {}, sleep }) {
  const size = file.size;
  // No x-upsert: every path is new, and there is no storage update policy, on purpose.
  const base = async () => ({ 'Tus-Resumable': '1.0.0', Authorization: `Bearer ${await getToken()}`, apikey });
  const meta = [['bucketName', bucket], ['objectName', path], ['contentType', type], ['cacheControl', '3600']]
    .map(([k, v]) => `${k} ${b64(v)}`).join(',');
  const made = await xhrSend(XHR, 'POST', endpoint, { ...(await base()), 'Upload-Length': String(size), 'Upload-Metadata': meta });
  if (made.status !== 201) throw tusHttpError(made);
  const where = made.header('Location');
  if (!where) throw { status: 0, code: 'tus_no_location', message: 'The upload could not be started.' };
  const url = new URL(where, endpoint).href;

  const serverOffset = async () => {
    const res = await xhrSend(XHR, 'HEAD', url, await base());
    const n = Number(res.header('Upload-Offset'));
    if (res.status >= 400 || !Number.isFinite(n)) throw tusHttpError(res);
    return n;
  };
  let offset = 0, fails = 0;
  while (offset < size) {
    const end = Math.min(offset + TUS_CHUNK, size), from = offset;
    let problem = null;
    try {
      const res = await xhrSend(XHR, 'PATCH', url,
        { ...(await base()), 'Upload-Offset': String(from), 'Content-Type': 'application/offset+octet-stream' },
        file.slice(from, end), sent => onProgress(Math.min(1, (from + Math.min(sent, end - from)) / size)));
      if (res.status === 204 || res.status === 200) {
        const n = Number(res.header('Upload-Offset'));
        offset = Number.isFinite(n) && n > from ? n : end;
        fails = 0;
        onProgress(offset / size);
        continue;
      }
      // 409 = the server is at a different offset; 423 = still busy with the last part; 5xx = try again.
      if (res.status !== 409 && res.status !== 423 && res.status < 500) throw Object.assign(tusHttpError(res), { final: true });
      problem = tusHttpError(res);
    } catch (err) {
      if (err && err.final) throw err;
      problem = err;
    }
    if (fails >= TUS_RETRY_MS.length) throw problem;
    await sleep(TUS_RETRY_MS[fails++]);
    try { offset = await serverOffset(); } catch { /* still unreachable: the next part try decides */ }
  }
}

// ---- the adapter -------------------------------------------------------------------------------------------------
/**
 * @param {object} [opts]
 * @param {object} [opts.client] a supabase-js client. Left out, one is built from portal-config.js.
 * Test seams, all optional: `sleep(ms)`, `now()` (a Date), `pollMs`, `XHR`.
 */
export function createSupabaseData({ client, sleep, now, pollMs, XHR, key = SUPABASE_PUBLISHABLE_KEY } = {}) {
  if (!client && !key) {
    throw perr('unknown', 'The live portal is not switched on yet: the publishable key in portal-config.js is empty.');
  }
  const wait = sleep || (ms => new Promise(r => setTimeout(r, ms)));
  const clock = now || (() => new Date());
  const everyMs = pollMs || POLL_MS;

  let clientP = client ? Promise.resolve(client) : null;
  const getClient = () => clientP || (clientP = import(VENDOR).then(m => m.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    // Email codes only, so there is never a token in the address bar to pick up.
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  })).catch(err => { clientP = null; throw toPortalError(err, { what: 'load the portal' }); }));

  const roles = new Map();   // user id -> 'coach' | 'client' | 'none'
  const urls = new Map();    // storage path -> { url, at } or a promise while it is being signed
  const forget = () => { roles.clear(); urls.clear(); };

  /** Runs one supabase call. `fn(client, attempt)` returns `{ data, error }`. Retries only when told to, and only when offline. */
  async function call(ctx, fn, { retry = false } = {}) {
    const tries = retry ? RETRY_MS.length + 1 : 1;
    for (let i = 0; ; i++) {
      let err;
      try {
        const res = await fn(await getClient(), i);
        if (!res || !res.error) return res ? res.data : null;
        err = toPortalError(res.error, ctx, res.status);
      } catch (thrown) {
        err = toPortalError(thrown, ctx);
      }
      if (err.code !== 'offline' || i >= tries - 1) throw err;
      await wait(RETRY_MS[i]);
    }
  }

  // Two cheap reads that row level security allows: staff? else a client record? else not invited.
  async function roleOf(userId) {
    if (roles.has(userId)) return roles.get(userId);
    const ctx = { what: 'check your account' };
    const coach = await call(ctx, c => c.rpc('is_coach'), { retry: true });
    let role = 'coach';
    if (coach !== true) {
      const row = await call(ctx, c => c.from('coach_clients').select('user_id').eq('user_id', userId).maybeSingle(), { retry: true });
      role = row ? 'client' : 'none';
    }
    roles.set(userId, role);
    return role;
  }
  async function rawSession() {
    const c = await getClient();
    let res;
    try { res = await c.auth.getSession(); } catch (err) { throw toPortalError(err, { what: 'check your sign-in' }); }
    if (res.error) throw toPortalError(res.error, { what: 'check your sign-in' });
    return res.data && res.data.session && res.data.session.user ? res.data.session : null;
  }
  const shape = async user => ({ user: { id: user.id, email: user.email || '' }, role: await roleOf(user.id) });

  /** Who is asking, and whose rows. A client always means themselves; the coach must name the client. */
  async function who(clientId) {
    const s = await rawSession();
    if (!s) throw perr('auth', 'Sign in to keep going.');
    const role = await roleOf(s.user.id);
    return { uid: s.user.id, role, target: clientId || (role === 'coach' ? null : s.user.id) };
  }
  async function whose(clientId) {
    const w = await who(clientId);
    if (!w.target) throw perr('invalid', 'Pick a client first.');
    return w;
  }
  async function coachOnly() {
    const w = await who();
    if (w.role !== 'coach') throw perr('forbidden', 'Only the coach can do that.');
    return w;
  }

  // "Set" without `on conflict` (see the note at the top of this file).
  async function setRow(c, table, keys, insertKeys, fields, cols) {
    const update = () => {
      let q = c.from(table).update(fields);
      for (const [k, v] of Object.entries(keys)) q = q.eq(k, v);
      return q.select(cols).maybeSingle();
    };
    let res = await update();
    if (res.error || res.data) return res;
    res = await c.from(table).insert({ ...insertKeys, ...fields }).select(cols).single();
    if (res.error && res.error.code === '23505') res = await update(); // another tab got there first
    if (!res.error && !res.data) return { data: null, error: { message: 'row vanished between update and insert' } };
    return res;
  }

  const api = {
    // ---- auth ----
    async getSession() {
      const s = await rawSession();
      return s ? shape(s.user) : null;
    },

    async sendCode(email) {
      const to = String(email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) throw perr('invalid', 'That email address does not look right.');
      // shouldCreateUser: an invited person signing in for the first time has no account yet. The
      // before-user-created hook is what turns everyone else away.
      await call({ what: 'send your code', door: 'send' }, c => c.auth.signInWithOtp({ email: to, options: { shouldCreateUser: true } }));
    },

    async verifyCode(email, code) {
      const to = String(email || '').trim().toLowerCase();
      const token = String(code || '').replace(/\D/g, '');
      if (!token) throw perr('invalid', 'Type the code from the email.');
      const data = await call({ what: 'check your code', door: 'verify' }, c => c.auth.verifyOtp({ email: to, token, type: 'email' }));
      const user = data && (data.user || (data.session && data.session.user));
      if (!user) throw perr('invalid', 'That code is wrong or has expired. Use the newest email, or send a new code.');
      forget();
      return shape(user);
    },

    async signOut() {
      // This device only: signing out on a phone should not sign the laptop out too.
      try { await call({ what: 'sign you out' }, c => c.auth.signOut({ scope: 'local' })); } finally { forget(); }
    },

    /**
     * cb(session | null, event). Fires once per real change of who is signed in. supabase-js repeats SIGNED_IN
     * each time a tab regains focus and sends TOKEN_REFRESHED hourly: both are dropped here. Returns the
     * unsubscribe at once (no need to await it). If the role cannot be read (offline), the session arrives
     * with role 'none' and an `error` so the screen can say so instead of "not invited".
     */
    onAuthChange(cb) {
      let off = false, sub = null, last, seq = 0;
      getClient().then(c => {
        if (off) return;
        const res = c.auth.onAuthStateChange((event, session) => {
          const user = session && session.user ? session.user : null;
          const key = user ? user.id : null;
          if (event === 'SIGNED_OUT') forget();
          if (key === last) return;
          last = key;
          const mine = ++seq;
          // Never call supabase from inside this callback: it runs under the auth lock and would deadlock.
          setTimeout(async () => {
            let out = null;
            if (user) {
              try { out = await shape(user); } catch (error) { out = { user: { id: user.id, email: user.email || '' }, role: 'none', error }; }
            }
            if (!off && mine === seq) cb(out, event);
          }, 0);
        });
        sub = res && res.data ? res.data.subscription : null;
        if (off && sub) sub.unsubscribe();
      }).catch(() => {});
      return () => { off = true; if (sub) sub.unsubscribe(); };
    },

    // ---- client data ----
    async getProfile(clientId) {
      const { target } = await whose(clientId);
      const ctx = { what: 'load the profile' };
      const [profile, record] = await Promise.all([
        call(ctx, c => c.from('client_profiles').select(COLS.profile).eq('user_id', target).maybeSingle()),
        call(ctx, c => c.from('coach_clients').select(COLS.client).eq('user_id', target).maybeSingle()),
      ]);
      if (!profile) return null;
      return tidy({ ...profile, status: record ? record.status : null, started_on: record ? record.started_on : null });
    },

    async updateProfile(patch, clientId) {
      const { target } = await whose(clientId);
      const fields = pick(patch, CAN.profile);
      if (!Object.keys(fields).length) throw perr('invalid', 'There was nothing to save.');
      const row = await call({ what: 'save your profile', invalid: 'That name, avatar or time did not look right.' },
        c => c.from('client_profiles').update(fields).eq('user_id', target).select(COLS.profile).maybeSingle(), { retry: true });
      if (!row) throw perr('forbidden', 'You do not have access to change that profile.');
      return tidy(row);
    },

    async listAssignments(clientId) {
      const { target } = await whose(clientId);
      return tidyAll(await call({ what: 'load the homework' },
        c => c.from('assignments').select(COLS.assignment).eq('client_id', target).eq('active', true).order('id', { ascending: true })));
    },

    async listLogs({ from, to } = {}, clientId) {
      const { target } = await whose(clientId);
      return (await call({ what: 'load the check-offs' }, c => {
        let q = c.from('assignment_logs').select(COLS.log).eq('client_id', target);
        if (from) q = q.gte('on_date', from);
        if (to) q = q.lte('on_date', to);
        return q.order('on_date', { ascending: true }).order('assignment_id', { ascending: true });
      })) || [];
    },

    async setLog(assignment_id, on_date, entry = {}, clientId) {
      if (assignment_id == null || !isYmd(on_date)) throw perr('invalid', 'Pick the homework and the day first.');
      const { role, target } = await whose(clientId);
      const fields = pick(entry, CAN.log);
      if (fields.done === undefined) fields.done = true;
      // A client's client_id comes from the column default (auth.uid()); the coach has to name the client.
      const insertKeys = role === 'coach' ? { assignment_id, on_date, client_id: target } : { assignment_id, on_date };
      return call({
        what: 'save your check-off',
        forbidden: 'Check-offs can be changed from 14 days back until tomorrow, and only while coaching is active.',
        invalid: 'That number or note did not look right.',
      }, c => setRow(c, 'assignment_logs', { assignment_id, on_date }, insertKeys, fields, COLS.log), { retry: true });
    },

    async listBlocks(clientId) {
      const { target } = await whose(clientId);
      return tidyAll(await call({ what: 'load the schedule' },
        c => c.from('client_blocks').select(COLS.block).eq('client_id', target).order('id', { ascending: true })));
    },

    async addBlock(block = {}, clientId) {
      const { role, target } = await whose(clientId);
      const row = pick(block, CAN.block);
      if (role === 'coach') row.client_id = target;
      // Not retried: the id comes from the database, so a second try could add the block twice.
      return tidy(await call({ what: 'save that block', invalid: 'A block needs a kind, a weekday or a date, and two different times.' },
        c => c.from('client_blocks').insert(row).select(COLS.block).single()));
    },

    async removeBlock(id) {
      await who();
      await call({ what: 'remove that block' }, c => c.from('client_blocks').delete().eq('id', id), { retry: true });
    },

    async getCheckin(on_date, clientId) {
      const { target } = await whose(clientId);
      const row = await call({ what: 'load the check-in' },
        c => c.from('daily_checkins').select(COLS.checkin).eq('client_id', target).eq('on_date', on_date).maybeSingle());
      return row ? { feel: row.feel, sore: row.sore || {} } : null;
    },

    async setCheckin(on_date, entry = {}, clientId) {
      if (!isYmd(on_date)) throw perr('invalid', 'Pick the day first.');
      const { role, target } = await whose(clientId);
      const fields = pick(entry, CAN.checkin);
      if (!Object.keys(fields).length) throw perr('invalid', 'There was nothing to save.');
      const insertKeys = role === 'coach' ? { client_id: target, on_date } : { on_date };
      const row = await call({
        what: 'save your check-in',
        forbidden: 'A check-in can be set for yesterday, today or tomorrow, and only while coaching is active.',
        invalid: 'That check-in did not look right.',
      }, c => setRow(c, 'daily_checkins', { client_id: target, on_date }, insertKeys, fields, COLS.checkin), { retry: true });
      return { feel: row.feel, sore: row.sore || {} };
    },

    /** Every session, soonest first (past ones included, so a screen can show the last one too). */
    async listSessions(clientId) {
      const { target } = await whose(clientId);
      return (await call({ what: 'load the sessions' },
        c => c.from('sessions').select(COLS.session).eq('client_id', target).order('starts_at', { ascending: true }).limit(500))) || [];
    },

    /** The newest 300 messages, returned oldest first. */
    async listMessages(clientId) {
      const { target } = await whose(clientId);
      const rows = await call({ what: 'load the messages' },
        c => c.from('messages').select(COLS.message).eq('client_id', target)
          .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(300));
      return (rows || []).slice().reverse();
    },

    async sendMessage({ body, kind = 'text' } = {}, clientId) {
      const text = String(body == null ? '' : body).trim();
      if (!text) throw perr('invalid', 'Write a message first.');
      if (text.length > 2000) throw perr('invalid', 'That message is too long. Keep it under 2,000 characters.');
      const { role, target } = await whose(clientId);
      // from_coach is decided here from the role and nowhere else. A client's row leaves it (and client_id)
      // to the column defaults, so there is nothing a screen could pass in to change it.
      const row = role === 'coach' ? { client_id: target, from_coach: true, kind, body: text } : { kind, body: text };
      // Not retried: messages has no key the browser can set, so a retry after a lost reply would send it twice.
      return call({ what: 'send your message', forbidden: 'Messages are open while coaching is active.', invalid: 'That message did not look right.' },
        c => c.from('messages').insert(row).select(COLS.message).single());
    },

    async markRead(clientId) {
      const { role, target } = await whose(clientId);
      const n = await call({ what: 'mark the messages read' },
        c => (role === 'coach' ? c.rpc('messages_mark_read', { p_client: target }) : c.rpc('messages_mark_read')), { retry: true });
      return Number(n) || 0;
    },

    /**
     * cb(message, 'INSERT' | 'UPDATE') for the thread. Realtime when it works; if the channel errors, times out,
     * or the server says the table is not published, a 20 s poll takes over (and stops again if the channel
     * recovers). A row can arrive by both roads around a hand-over, never twice by id and read state.
     * Returns the unsubscribe at once.
     */
    onMessage(cb, clientId) {
      let stopped = false, channel = null, timer = null, c = null, target = null, primed = false, sticky = false;
      const startedAt = clock().toISOString();
      const seen = new Map(); // id -> read_at
      const emit = (row, event) => { try { cb(row, event); } catch { /* a screen error must not kill the feed */ } };
      const take = (row, event) => {
        const had = seen.has(row.id), prev = seen.get(row.id);
        seen.set(row.id, row.read_at || null);
        if (!had) { if (event !== 'BASELINE') emit(row, 'INSERT'); } else if (prev !== (row.read_at || null)) emit(row, 'UPDATE');
      };
      const poll = async () => {
        if (stopped || (typeof document !== 'undefined' && document.hidden)) return;
        try {
          const rows = await api.listMessages(target);
          if (stopped) return;
          // The first pass is the baseline, except for rows that arrived after the screen subscribed.
          for (const r of rows) take(r, primed || seen.has(r.id) || r.created_at > startedAt ? 'INSERT' : 'BASELINE');
          primed = true;
        } catch { /* offline: the next tick tries again */ }
      };
      const startPoll = () => { if (stopped || timer) return; poll(); timer = setInterval(poll, everyMs); };
      const stopPoll = () => { if (timer) { clearInterval(timer); timer = null; } };
      (async () => {
        try {
          c = await getClient();
          target = (await whose(clientId)).target;
        } catch { return; } // signed out: nothing to listen to
        if (stopped) return;
        if (typeof c.channel !== 'function') return startPoll();
        try {
          const onRow = payload => {
            const row = payload && payload.new;
            if (stopped || !row || row.id == null) return;
            take(pick(row, ['id', 'client_id', 'from_coach', 'kind', 'body', 'created_at', 'read_at']), 'INSERT');
          };
          // INSERT and UPDATE only. Delete events skip row level security, so the page never listens for them.
          const bind = event => ({ event, schema: 'public', table: 'messages', filter: `client_id=eq.${target}` });
          channel = c.channel(`portal-messages-${target}`)
            .on('postgres_changes', bind('INSERT'), onRow)
            .on('postgres_changes', bind('UPDATE'), onRow)
            .on('system', {}, payload => {
              // Realtime joins fine and then reports here when the table is not in the publication.
              if (payload && payload.status === 'error') { sticky = true; startPoll(); }
            })
            .subscribe(status => {
              if (stopped) return;
              if (status === 'SUBSCRIBED') { if (!sticky) stopPoll(); } else startPoll(); // CHANNEL_ERROR, TIMED_OUT, CLOSED
            });
        } catch { startPoll(); }
      })();
      return () => {
        stopped = true;
        stopPoll();
        if (channel && c) { try { c.removeChannel(channel); } catch { /* already gone */ } }
      };
    },

    async listSubmissions(clientId) {
      const { target } = await whose(clientId);
      return (await call({ what: 'load the uploads' },
        c => c.from('submissions').select(COLS.submission).eq('client_id', target).order('created_at', { ascending: false }))) || [];
    },

    async uploadSubmission(file, { assignment_id = null, kind, note = null, onProgress } = {}) {
      // Every check that needs no network comes first, so a doomed upload never starts.
      if (!file || typeof file.size !== 'number') throw perr('invalid', 'Choose a photo or a video first.');
      let type = String(file.type || '').toLowerCase();
      if (type === 'image/jpg') type = 'image/jpeg';
      if (!type) type = EXT_MIME[String(file.name || '').split('.').pop().toLowerCase()] || '';
      const ext = MIME_EXT[type];
      if (!ext) throw perr('invalid', 'That file type is not supported. Send a photo (JPEG, PNG, WebP, HEIC) or a video (MP4, MOV, WebM).');
      if (file.size > MAX_BYTES) throw perr('too_large', SAY.too_large());
      if (file.size <= 0) throw perr('invalid', 'That file is empty. Choose another one.');
      const what = kind || (type.startsWith('video/') ? 'video' : 'photo');
      if (!['video', 'photo', 'food', 'other'].includes(what)) throw perr('invalid', 'Choose what this upload is: a video, a photo or a food log.');
      const text = note == null ? null : String(note).trim() || null;
      if (text && text.length > 500) throw perr('invalid', 'That note is too long. Keep it under 500 characters.');

      const { uid, role } = await who();
      if (role !== 'client') throw perr('forbidden', 'Uploads come from a client account.');
      const c = await getClient();
      const path = `${uid}/${crypto.randomUUID()}.${ext}`;
      const ctx = { what: 'send your file', forbidden: 'Uploads are open while coaching is active.' };
      let top = 0;
      const progress = v => { top = Math.max(top, Math.min(1, v || 0)); if (onProgress) { try { onProgress(top); } catch { /* screen's problem */ } } };
      progress(0);

      // Up to 6 MB (every phone photo): one plain request. Over that: resumable, in 6 MB parts, with real progress.
      const Xhr = XHR || globalThis.XMLHttpRequest;
      if (Xhr && file.size > TUS_CHUNK) {
        const base = String(c.supabaseUrl || SUPABASE_URL).replace(/\/+$/, '');
        // Supabase's advice for large files: talk to the storage host directly.
        const host = base.replace(/^(https:\/\/[a-z0-9]+)\.supabase\.co$/i, '$1.storage.supabase.co');
        const getToken = async () => { const s = await rawSession(); if (!s) throw perr('auth', SAY.auth()); return s.access_token; };
        try {
          await tusUpload({
            XHR: Xhr, endpoint: `${host}/storage/v1/upload/resumable`, apikey: c.supabaseKey || SUPABASE_PUBLISHABLE_KEY,
            getToken, bucket: BUCKET, path, file, type, onProgress: v => progress(v * 0.98), sleep: wait,
          });
        } catch (err) { throw toPortalError(err, ctx); }
      } else {
        await call(ctx, cl => cl.storage.from(BUCKET).upload(path, file, { contentType: type, cacheControl: '3600', upsert: false }));
      }

      // The file has landed; now the record. storage_path is unique, so this insert can be retried: if an
      // earlier try did land, the retry answers 23505 and we read the row back instead of failing.
      const row = { kind: what, storage_path: path, bytes: file.size, mime: type, note: text, assignment_id: assignment_id == null ? null : assignment_id };
      try {
        const saved = await call({ what: 'save your upload', forbidden: ctx.forbidden, invalid: 'That upload did not look right.' }, async (cl, attempt) => {
          const res = await cl.from('submissions').insert(row).select(COLS.submission).single();
          if (attempt > 0 && res.error && res.error.code === '23505') {
            return cl.from('submissions').select(COLS.submission).eq('storage_path', path).single();
          }
          return res;
        }, { retry: true });
        progress(1);
        return saved;
      } catch (err) {
        try { await c.storage.from(BUCKET).remove([path]); } catch { /* best effort: an orphan file is invisible */ }
        throw err;
      }
    },

    async removeSubmission(id) {
      await who();
      const ctx = { what: 'remove that upload' };
      const row = await call(ctx, c => c.from('submissions').select('id, storage_path').eq('id', id).maybeSingle());
      if (!row) return;
      // File first, because the file is the sensitive part; then the record. Removing a file that is already
      // gone is not an error, so both steps can be repeated.
      await call(ctx, c => c.storage.from(BUCKET).remove([row.storage_path]), { retry: true });
      urls.delete(row.storage_path);
      await call(ctx, c => c.from('submissions').delete().eq('id', id), { retry: true });
    },

    async signedUrl(storage_path) {
      const hit = urls.get(storage_path);
      if (hit && typeof hit.then === 'function') return hit;
      if (hit && clock().getTime() - hit.at < URL_TTL_MS) return hit.url;
      const p = call({ what: 'open that file' }, c => c.storage.from(BUCKET).createSignedUrl(storage_path, 3600))
        .then(data => {
          if (!data || !data.signedUrl) throw perr('unknown', SAY.unknown('open that file'));
          urls.set(storage_path, { url: data.signedUrl, at: clock().getTime() });
          return data.signedUrl;
        }, err => { urls.delete(storage_path); throw err; });
      urls.set(storage_path, p);
      return p;
    },

    async ackFeedback(submission_id) {
      await who();
      await call({ what: 'save that' }, c => c.rpc('submission_ack', { p_submission: submission_id }), { retry: true });
    },

    // ---- coach only ----
    /** Five queries however many clients there are: records, profiles, homework, this week's check-offs, unread. */
    async listClients() {
      await coachOnly();
      const today = clock();
      const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - mondayIndex(today));
      const ctx = { what: 'load your clients' };
      const [records, profiles, assignments, logs, unread] = await Promise.all([
        call(ctx, c => c.from('coach_clients').select(COLS.client).order('started_on', { ascending: true })),
        call(ctx, c => c.from('client_profiles').select('user_id, display_name, avatar, tz')),
        call(ctx, c => c.from('assignments').select('id, client_id, days, starts_on, ends_on').eq('active', true)),
        call(ctx, c => c.from('assignment_logs').select('assignment_id, client_id, on_date, done').eq('done', true).gte('on_date', ymd(monday)).lte('on_date', ymd(today))),
        call(ctx, c => c.from('messages').select('client_id').eq('from_coach', false).is('read_at', null)),
      ]);
      const group = (rows, key = 'client_id') => {
        const m = new Map();
        for (const r of rows || []) { if (!m.has(r[key])) m.set(r[key], []); m.get(r[key]).push(r); }
        return m;
      };
      const byProfile = new Map((profiles || []).map(p => [p.user_id, p]));
      const hw = group(assignments), done = group(logs), waiting = group(unread);
      return (records || []).map(r => {
        const p = byProfile.get(r.user_id) || {};
        return {
          user_id: r.user_id, display_name: p.display_name || 'New client', avatar: p.avatar || 'otter', tz: p.tz || null,
          status: r.status, started_on: r.started_on, ended_on: r.ended_on || null,
          week_pct: weekPct(hw.get(r.user_id), done.get(r.user_id), today),
          unread: (waiting.get(r.user_id) || []).length,
        };
      }).sort((a, b) => a.display_name.localeCompare(b.display_name));
    },

    async invite({ email, display_name } = {}) {
      await coachOnly();
      const to = String(email || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) throw perr('invalid', 'That email address does not look right.');
      const row = { email: to };
      const name = display_name == null ? '' : String(display_name).trim();
      if (name) row.display_name = name;
      // The email is the key, so this can be retried: a 23505 on a later try means the first one landed.
      return call({ what: 'send that invite', invalid: 'That email or name did not look right.' }, async (c, attempt) => {
        const res = await c.from('coach_invites').insert(row).select(COLS.invite).single();
        if (res.error && res.error.code === '23505') {
          if (attempt > 0) return c.from('coach_invites').select(COLS.invite).eq('email', to).single();
          return { data: null, error: perr('invalid', 'That email is already invited.') };
        }
        return res;
      }, { retry: true });
    },

    async setClientStatus(clientId, status) {
      await coachOnly();
      if (!clientId || !['active', 'paused', 'ended'].includes(status)) throw perr('invalid', 'Pick a client and a status.');
      const fields = { status, ended_on: status === 'ended' ? ymd(clock()) : null };
      const row = await call({ what: 'change that client' },
        c => c.from('coach_clients').update(fields).eq('user_id', clientId).select(COLS.client).maybeSingle(), { retry: true });
      if (!row) throw perr('invalid', 'That client could not be found.');
      return row;
    },

    async saveAssignment(row = {}) {
      await coachOnly();
      const fields = pick(row, CAN.assignment);
      const ctx = { what: 'save that homework', invalid: 'That homework did not look right. A target needs both a number and a unit.' };
      if (row.id == null) {
        if (!row.client_id) throw perr('invalid', 'Pick a client first.');
        // Not retried: a new row has no key the browser can set.
        // starts_on is always sent: the column default is the database's UTC date, which is tomorrow every evening here.
        const fresh = { client_id: row.client_id, ...fields, starts_on: fields.starts_on || ymd(clock()) };
        return tidy(await call(ctx, c => c.from('assignments').insert(fresh).select(COLS.assignment).single()));
      }
      if (!Object.keys(fields).length) throw perr('invalid', 'There was nothing to save.');
      const saved = await call(ctx, c => c.from('assignments').update(fields).eq('id', row.id).select(COLS.assignment).maybeSingle(), { retry: true });
      if (!saved) throw perr('invalid', 'That homework could not be found.');
      return tidy(saved);
    },

    async archiveAssignment(id) {
      await coachOnly();
      await call({ what: 'archive that homework' }, c => c.from('assignments').update({ active: false }).eq('id', id), { retry: true });
    },

    async saveSession(row = {}) {
      await coachOnly();
      const fields = pick(row, CAN.session);
      const ctx = { what: 'save that session', invalid: 'That session did not look right. It needs a start time and 15 to 240 minutes.' };
      if (row.id == null) {
        if (!row.client_id) throw perr('invalid', 'Pick a client first.');
        return call(ctx, c => c.from('sessions').insert({ client_id: row.client_id, ...fields }).select(COLS.session).single()); // not retried
      }
      if (!Object.keys(fields).length) throw perr('invalid', 'There was nothing to save.');
      const saved = await call(ctx, c => c.from('sessions').update(fields).eq('id', row.id).select(COLS.session).maybeSingle(), { retry: true });
      if (!saved) throw perr('invalid', 'That session could not be found.');
      return saved;
    },

    async setFeedback(submission_id, text) {
      await coachOnly();
      const body = String(text == null ? '' : text);
      if (body.length > 2000) throw perr('invalid', 'That feedback is too long. Keep it under 2,000 characters.');
      await call({ what: 'save your feedback', invalid: 'That upload could not be found.' },
        c => c.rpc('coach_feedback', { p_submission: submission_id, p_feedback: body }), { retry: true });
    },
  };
  return api;
}
