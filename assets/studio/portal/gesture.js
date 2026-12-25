// Coach portal: the small decisions behind every gesture and the offline queue, as pure functions (no DOM, no clock)
// so they can be tested. The screens own the pointer events; these only answer "what does this movement mean".

export const HOLD_MS = 350;   // press and hold this long on the week grid before a drag paints
export const QUICK_MS = 450;  // press and hold a check circle this long for the quick log
export const SLOP = 10;       // travel under this is still a press, not a drag
export const ARM = 0.35;      // a homework card swiped this share of its width is armed
export const SWIPE = 48;      // sideways travel that changes the day on the week screen

// Has the finger left the spot it pressed? Past this a hold is called off: it is a scroll or a swipe.
export const moved = (dx, dy) => Math.hypot(dx, dy) > SLOP;

// A sideways swipe on the one-day week: +1 is the next day (finger went left), -1 the day before, 0 is not a swipe.
export const swipeDay = (dx, dy) => (Math.abs(dx) >= SWIPE && Math.abs(dx) > Math.abs(dy) * 1.5 ? (dx < 0 ? 1 : -1) : 0);
export const clampDay = (day, step) => Math.max(0, Math.min(6, day + step));

// Minutes snapped to the half hour and kept inside the grid.
export const snap30 = (min, lo, hi) => Math.max(lo, Math.min(hi, Math.round(min / 30) * 30));
// The block a paint makes: from where the press started to where the finger is, at least 30 minutes; a press
// with no drag is one hour.
export function paintSpan(a, b, hi) {
  const end = Math.max(a + 30, Math.min(hi, b));
  return end - a < 31 ? [a, Math.min(hi, a + 60)] : [a, end];
}
// A block from the sheet: both times set, and the end after the start (midnight as an end is allowed).
export function spanError(start, end) {
  if (!start || !end) return 'Pick a start and an end.';
  const s = toMin(start), e = toMin(end);
  if (e === s) return 'The end comes after the start.';
  if (e < s && e !== 0) return 'The end comes after the start.';
  return '';
}
const toMin = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };

// A homework card dragged right by dx: how far the card sits, how much of the way to armed, and whether letting
// go now completes it. Leftward travel never moves the card.
export function cardSwipe(dx, width) {
  const x = Math.max(0, dx - SLOP), line = Math.max(1, width * ARM);
  return { x: Math.min(x, width), p: Math.min(1, x / line), armed: x >= line };
}

// The offline queue of check-offs: one entry per homework per day, the newest wins, order of first arrival kept.
export const queueKey = (e) => `${e.assignment_id}|${e.on_date}`;
export function queuePut(queue, entry) {
  const k = queueKey(entry), out = (queue || []).filter((e) => queueKey(e) !== k);
  const at = (queue || []).findIndex((e) => queueKey(e) === k);
  if (at >= 0) out.splice(at, 0, entry); else out.push(entry);
  return out;
}
export const queueHas = (queue, assignment_id, on_date) => (queue || []).some((e) => queueKey(e) === `${assignment_id}|${on_date}`);

// Where the toast sits: at the bottom unless it would land on the control that was just pressed, then at the top.
// Boxes are { top, bottom, left, right } in the viewport.
export function toastSide(toast, pressed) {
  if (!toast || !pressed) return 'bottom';
  const hit = !(toast.right < pressed.left || toast.left > pressed.right || toast.bottom < pressed.top - 8 || toast.top > pressed.bottom + 8);
  return hit ? 'top' : 'bottom';
}
