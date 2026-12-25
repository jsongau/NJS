// Coach portal: the message thread, shared by Send (the client's side) and the coach desk. One thread per client.
// A typed message is never lost: when sending fails it goes back into the box and the toast says why.
import { avatar } from '../avatars.js';
import { $, esc } from '../util.js';

const when = (iso) => new Date(iso).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });

export function drawThread(box, ctx) {
  const coach = ctx.role === 'coach', list = ctx.S.messages || [], them = coach ? ctx.S.profile.avatar : 'fox';
  box.innerHTML = list.length ? list.map((m) => { const mine = m.from_coach === coach;
    return `<div class="pt-msg ${mine ? 'pt-me' : ''} ${m.kind === 'highfive' ? 'pt-msg-hi' : ''}">${mine ? '' : avatar(them)}<p>${esc(m.body)}<small>${when(m.created_at)}</small></p></div>`; }).join('')
    : coach ? `<p class="pt-muted" style="margin:0;font-size:14px">No messages yet. The first one can be yours.</p>`
    // Not a stored message: a line in Nathan's voice so the screen is never blank and the box below is obvious.
    : `<div class="pt-msg-empty">${avatar('fox')}<p>Send me a clip or a question any time. I read everything.</p></div>`;
  box.scrollTop = box.scrollHeight;
}

// The other side's messages are read once the thread has been on screen.
export function readThread(ctx) {
  const coach = ctx.role === 'coach', list = ctx.S.messages || [];
  if (!list.some((m) => m.from_coach !== coach && !m.read_at)) return;
  const now = new Date().toISOString();
  list.forEach((m) => { if (m.from_coach !== coach && !m.read_at) m.read_at = now; });
  ctx.data.markRead(ctx.clientId).catch(() => {});
  if (coach) { const c = ctx.clients.find((x) => x.user_id === ctx.clientId); if (c) c.unread = 0; }
}

export function bindThread(form, box, ctx) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('input', form), body = inp.value.trim(); if (!body) return;
    const cache = ctx.S, id = ctx.clientId;
    const tmp = { id: 'tmp-' + Date.now(), from_coach: ctx.role === 'coach', kind: 'text', body, created_at: new Date().toISOString(), read_at: null };
    cache.messages.push(tmp); inp.value = ''; drawThread(box, ctx); ctx.haptic('tap');
    ctx.attempt(() => ctx.data.sendMessage({ body }, id), () => { const i = cache.messages.indexOf(tmp); if (i >= 0) cache.messages.splice(i, 1); if (!inp.value) inp.value = body; })
      .then((r) => { if (r.ok && r.value) { const i = cache.messages.indexOf(tmp); if (i >= 0) cache.messages[i] = r.value; } });
  });
}
