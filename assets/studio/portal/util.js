// Coach portal: small helpers every screen shares. Nothing here holds data.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Minutes after midnight as "6 PM" or "6:15 PM".
export const fmtT = (m) => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = m % 60, ap = h < 12 ? 'AM' : 'PM', hh = h % 12 || 12; return mm ? `${hh}:${String(mm).padStart(2, '0')} ${ap}` : `${hh} ${ap}`; };
export const mmss = (v) => { v = Math.ceil(v); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; };
export const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
// The name of the homework an upload belongs to.
export const subTitle = (sub, assignments) => (assignments || []).find((a) => a.id === sub.assignment_id)?.title || 'Something else';
export const isVideo = (sub) => sub.kind === 'video' || /^video\//.test(sub.mime || '');
// Units the focus screen can run: a clock for these, a tap counter for those.
export const TIMED = ['rounds', 'minutes', 'seconds'];
export const COUNTED = ['reps', 'sets'];
