// Coach portal: the coach desk. The roster (who kept up this week), the picked client's week at a glance (blocks,
// four-week heatmap, how they feel, what is sore, whether feedback was read), a high five, the assign form, the
// message thread, and the uploads waiting for a reply from every client.
import { avatar } from '../avatars.js';
import * as D from '../derive.js';
import { $, $$, esc, fmtT, subTitle, isVideo } from '../util.js';
import { KIND, BLOCK, FEELS, feelFace } from './icons.js';
import { drawThread, readThread, bindThread } from './thread.js';
import { openSheet } from '../modal.js';

const UNITS = ['reps', 'rounds', 'sets', 'minutes', 'seconds', 'steps', 'glasses', 'servings', 'miles'];

export function mount(root, ctx) {
  root.innerHTML = `
    <h2 class="pt-h1" style="font-size:26px;margin-bottom:14px">Coach desk</h2>
    <div class="pt-co-grid">
      <div class="pt-card pt-clients" data-clients></div>
      <div class="pt-card pt-co-empty" data-co-empty hidden></div>
      <div style="display:grid;gap:16px" data-co-main>
        <div class="pt-card pt-panel" data-co-week></div>
        <div class="pt-card pt-panel">
          <h3 class="pt-h2">Assign homework</h3>
          <p class="pt-muted" style="margin:0 0 14px;font-size:14px" data-co-to></p>
          <form data-assign style="display:grid;gap:14px">
            <label class="pt-f">Homework <input class="pt-in" required maxlength="80" placeholder="10 push-ups" data-a-title></label>
            <div class="pt-chips" data-a-kind role="group" aria-label="Kind"></div>
            <div class="pt-grid2">
              <label class="pt-f">Target <input class="pt-in num" type="number" inputmode="numeric" min="1" max="99999" value="10" data-a-val></label>
              <label class="pt-f">Unit <select class="pt-in" data-a-unit>${UNITS.map((u) => `<option>${u}</option>`).join('')}</select></label>
            </div>
            <div class="pt-f">Days<div class="pt-days-quick"><button type="button" data-a-all="127">Every day</button><button type="button" data-a-all="31">Weekdays</button></div><div class="pt-days" data-a-days role="group" aria-label="Days"></div></div>
            <label class="pt-f" style="grid-template-columns:auto 1fr;align-items:center;gap:10px;font-weight:500;min-height:44px"><input type="checkbox" data-a-up style="width:22px;height:22px"> Ask for a clip or photo</label>
            <label class="pt-f">One cue <span class="pt-muted" style="font-weight:400">optional</span><textarea class="pt-in" maxlength="2000" placeholder="Knees soft, chest to a fist off the floor." data-a-detail></textarea></label>
            <button class="pt-btn pt-sig" type="submit">Assign</button>
          </form>
        </div>
        <div class="pt-card pt-panel">
          <h3 class="pt-h2" data-co-msg-h>Messages</h3>
          <div class="pt-msgs" data-msgs aria-live="polite" tabindex="0" role="log" aria-label="Messages"></div>
          <form class="pt-msg-form" data-msg-form><input class="pt-in" maxlength="500" enterkeyhint="send" autocomplete="off" placeholder="Reply" aria-label="Reply"><button class="pt-btn" type="submit">Send</button></form>
        </div>
        <div class="pt-card pt-panel">
          <h3 class="pt-h2">To answer</h3>
          <div class="pt-inbox" data-inbox></div>
        </div>
      </div>
    </div>`;
  const q = (s) => $(s, root);
  const S = () => ctx.S;
  const form = { kind: 'habit', days: 127 };

  q('[data-a-kind]').innerHTML = Object.entries(KIND).map(([k, v]) => `<button type="button" class="pt-chip" data-ak="${k}" aria-pressed="${k === form.kind}" style="--k:${v.c}"><span class="pt-kx">${v.ic}</span>${v.name}</button>`).join('');
  q('[data-a-kind]').addEventListener('click', (e) => { const b = e.target.closest('[data-ak]'); if (!b) return; form.kind = b.dataset.ak; ctx.haptic('tap'); $$('[data-ak]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); });
  q('[data-a-days]').innerHTML = D.DAY.map((d, i) => `<button type="button" data-ad="${i}" aria-pressed="true" aria-label="${d}">${d[0]}</button>`).join('');
  q('[data-a-days]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ad]'); if (!b) return;
    const bit = D.dayBit(Number(b.dataset.ad)), next = form.days ^ bit; if (!next) return; // at least one day
    form.days = next; ctx.haptic('tap'); b.setAttribute('aria-pressed', String(!!(next & bit)));
  });
  bindThread(q('[data-msg-form]'), q('[data-msgs]'), ctx);
  root.addEventListener('click', (e) => {
    const all = e.target.closest('[data-a-all]'); if (!all) return;
    form.days = Number(all.dataset.aAll); ctx.haptic('tap'); $$('[data-ad]', root).forEach((x) => x.setAttribute('aria-pressed', String(!!(form.days & D.dayBit(Number(x.dataset.ad))))));
  });

  /* ---------- Nobody yet: say so, and offer the one thing to do ---------- */
  const invited = [];
  function empty() {
    q('[data-co-empty]').innerHTML = `${avatar('fox')}<h3 class="pt-h2">No clients yet.</h3>
      <p class="pt-muted">When you invite someone, they get an email with a sign-in code. Their week shows up here once they are in.</p>
      <button type="button" class="pt-btn pt-sig" data-invite>Invite your first client</button>
      <p class="pt-muted pt-co-steps">Invite, they pick an animal, you assign week one.</p>
      ${invited.map((r) => `<div class="pt-invited"><b>${esc(r.display_name || r.email)}</b><span>Invited ${new Date(r.invited_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}. Not signed in yet.</span></div>`).join('')}`;
  }
  q('[data-co-empty]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-invite]'); if (!b) return;
    const dlg = openSheet(ctx.root, { title: 'Invite a client', opener: () => q('[data-invite]'), body: `
      <form data-inv novalidate>
        <label class="pt-f">Name <input class="pt-in" maxlength="60" autocomplete="off" enterkeyhint="next" data-inv-name></label>
        <label class="pt-f">Email <input class="pt-in" type="email" inputmode="email" autocomplete="off" enterkeyhint="send" data-inv-email></label>
        <p class="pt-sheet-err" role="alert" data-inv-err></p>
        <p class="pt-inv-prev"><b>What they get:</b> an email from you with a link to this page. They type their email, get a 6-digit code, pick an animal and land on Today.</p>
        <div class="pt-sheet-btns"><button type="submit" class="pt-btn pt-sig">Send the invite</button></div>
      </form>` });
    $('[data-inv]', dlg).addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const email = $('[data-inv-email]', dlg), v = email.value.trim(), btn = $('button[type="submit"]', dlg);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { $('[data-inv-err]', dlg).textContent = 'Type their email address.'; email.setAttribute('aria-invalid', 'true'); email.focus(); return; }
      btn.disabled = true;
      const r = await ctx.attempt(() => ctx.data.invite({ email: v, display_name: $('[data-inv-name]', dlg).value.trim() || null }), null, { quiet: true });
      btn.disabled = false;
      if (!r.ok) { $('[data-inv-err]', dlg).textContent = r.error?.name === 'PortalError' && r.error.message ? r.error.message : 'That did not send. Try again.'; return; }
      invited.push(r.value || { email: v, invited_at: new Date().toISOString() });
      dlg.close(); ctx.haptic('done'); empty(); ctx.toast(`Invite sent to ${v}.`);
    });
  });

  /* ---------- Roster ---------- */
  function roster() {
    q('[data-clients]').innerHTML = `<div class="pt-kick" style="padding:6px 10px 2px">${ctx.clients.length} client${ctx.clients.length === 1 ? '' : 's'}</div>` + ctx.clients.map((c) => {
      const cached = ctx.cache[c.user_id], on = c.user_id === ctx.clientId, t = ctx.today;
      // The picked client's numbers come from their rows on screen, so they move the moment something changes.
      const pct = cached?.ready ? D.weekPct(cached.assignments, cached.logs, t) : Number(c.week_pct || 0);
      const line = c.unread ? `${c.unread} new message${c.unread > 1 ? 's' : ''}` : cached?.ready ? `${D.streak(cached.assignments, cached.logs, t)}-day streak` : c.status !== 'active' ? c.status : c.started_on ? `Since ${D.parseDate(c.started_on).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : '';
      return `<button type="button" class="pt-cl" data-cl="${esc(c.user_id)}" aria-pressed="${on}">${avatar(cached?.profile?.avatar || c.avatar)}<span><b>${esc(cached?.profile?.display_name || c.display_name)}</b><small>${esc(line)}</small></span><span style="text-align:right"><b class="num" style="font-size:14px">${pct}%</b><span class="pt-cbar"><i style="width:${pct}%"></i></span></span></button>`;
    }).join('');
  }
  q('[data-clients]').addEventListener('click', (e) => { const b = e.target.closest('[data-cl]'); if (!b || b.dataset.cl === ctx.clientId) return; ctx.haptic('select'); ctx.selectClient(b.dataset.cl); });

  /* ---------- The picked client ---------- */
  function heatmap() {
    const cells = D.heat(S().assignments, S().logs, ctx.today).map((c) => {
      const col = c.p === -1 ? 'transparent' : c.p === -2 ? 'var(--surface-2)' : c.p === 1 ? '#12957F' : c.p >= .6 ? '#7FCBB6' : c.p > 0 ? '#FFC2AF' : '#F3E3DC';
      return `<i style="background:${col};${c.p === -1 ? 'border:1px dashed var(--line)' : ''}" title="${D.parseDate(c.date).toDateString()}"></i>`;
    }).join('');
    return `<div class="pt-heat" role="img" aria-label="Last four weeks">${cells}</div><div class="pt-heat-k"><i style="background:#F3E3DC"></i>none<i style="background:#FFC2AF"></i>some<i style="background:#7FCBB6"></i>most<i style="background:#12957F"></i>all</div>`;
  }
  const mins = (b) => { const s = D.toMin(b.start_time); let e = D.toMin(b.end_time); if (e <= s) e += 1440; return [s, e]; };
  const dayOf = (b) => (b.weekday != null ? D.DAY[b.weekday] : D.parseDate(b.on_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
  function week() {
    const s = S(), p = s.profile, t = ctx.today, name = esc(p.display_name);
    const busy = s.blocks.filter((b) => b.kind === 'busy'), free = s.blocks.filter((b) => b.kind === 'free');
    const due = D.dueOn(s.assignments, t), done = due.filter((a) => ctx.logOf(a)?.done).length;
    const feel = s.checkin?.feel, sore = s.checkin?.sore || {}, sk = Object.keys(sore);
    const hi = s.messages.filter((m) => m.kind === 'highfive'), last = hi[hi.length - 1], waiting = !!last && last.from_coach;
    q('[data-co-week]').innerHTML = `<h3 class="pt-h2">${name}'s week</h3><p class="pt-muted" style="margin:0;font-size:14px">What ${name} has blocked out, so homework fits around it.</p>
      <ul class="pt-sched">
        ${p.sleep_at && p.wake_at ? `<li><i style="background:var(--b-sleep)"></i>Sleeps ${fmtT(D.toMin(p.sleep_at))} to ${fmtT(D.toMin(p.wake_at))}</li>` : ''}
        ${busy.length ? `<li><i style="background:var(--b-busy)"></i>Busy ${[...new Set(busy.map(dayOf))].join(', ')}, mostly ${fmtT(mins(busy[0])[0])} to ${fmtT(mins(busy[0])[1])}</li>` : ''}
        ${free.map((b) => `<li><i style="background:var(--b-free)"></i>Free to train ${dayOf(b)} ${fmtT(mins(b)[0])} to ${fmtT(mins(b)[1])}</li>`).join('')}
        ${s.blocks.filter((b) => b.kind === 'travel' || b.kind === 'rest').map((b) => `<li><i style="background:${BLOCK[b.kind].c}"></i>${BLOCK[b.kind].name} ${dayOf(b)}${b.note ? ' (' + esc(b.note) + ')' : ''}</li>`).join('')}
        ${s.blocks.length || p.sleep_at ? '' : '<li>Nothing blocked out yet.</li>'}
      </ul>
      ${heatmap()}
      <p class="pt-muted" style="margin:12px 0 0;font-size:14px">${feel ? `<span class="pt-co-feel">${feelFace(FEELS.find((f) => f[0] === feel), false)} Feels ${feel} today.</span> ` : ''}${sk.length ? `Sore: ${sk.map((k) => `${k} (${sore[k] === 2 ? 'very' : 'a bit'})`).join(', ')}. ` : ''}Today: ${done} of ${due.length} done.${s.submissions.some((x) => x.feedback && x.feedback_seen_at) ? ` ${name} read your last note.` : ''}${hi.some((m) => !m.from_coach) ? ` ${name} sent a high five back.` : ''}</p>
      <button type="button" class="pt-btn pt-ghost" data-cheer-send style="margin-top:12px" ${waiting ? 'disabled' : ''}>${waiting ? 'High five sent' : 'Send a high five'}</button>`;
    q('[data-co-to]').textContent = `For ${p.display_name}. It shows on their Today on the days you pick.`;
    q('[data-co-msg-h]').textContent = `Messages with ${p.display_name}`;
    const inp = $('input', q('[data-msg-form]')); inp.placeholder = `Reply to ${p.display_name}`; inp.setAttribute('aria-label', inp.placeholder);
  }
  q('[data-co-week]').addEventListener('click', (e) => {
    if (!e.target.closest('[data-cheer-send]')) return;
    const cache = S(), id = ctx.clientId, name = cache.profile.display_name;
    const tmp = { id: 'tmp-' + Date.now(), from_coach: true, kind: 'highfive', body: 'High five', created_at: new Date().toISOString(), read_at: null };
    cache.messages.push(tmp); ctx.haptic('tap'); week(); drawThread(q('[data-msgs]'), ctx);
    ctx.toast(`High five sent. It shows on ${name}'s Today.`);
    ctx.attempt(() => ctx.data.sendMessage({ body: 'High five', kind: 'highfive' }, id), () => { const i = cache.messages.indexOf(tmp); if (i >= 0) cache.messages.splice(i, 1); })
      .then((r) => { if (r.ok && r.value) { const i = cache.messages.indexOf(tmp); if (i >= 0) cache.messages[i] = r.value; } });
  });

  /* ---------- Assign ---------- */
  q('[data-assign]').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = q('[data-a-title]').value.trim(); if (!title) { q('[data-a-title]').focus(); return; }
    const cache = S(), id = ctx.clientId, name = cache.profile.display_name, tv = Number(q('[data-a-val]').value) || null;
    const row = { client_id: id, kind: form.kind, title, detail: q('[data-a-detail]').value.trim() || null, target_value: tv, target_unit: tv ? q('[data-a-unit]').value : null,
      days: form.days, starts_on: ctx.today, needs_upload: q('[data-a-up]').checked, active: true };
    const tmp = { id: 'tmp-' + Date.now(), ends_on: null, time_hint: null, ...row };
    const kept = { title, detail: q('[data-a-detail]').value, val: q('[data-a-val]').value, unit: q('[data-a-unit]').value, up: q('[data-a-up]').checked, days: form.days };
    cache.assignments.push(tmp);
    e.target.reset(); form.days = 127; $$('[data-ad]', root).forEach((x) => x.setAttribute('aria-pressed', 'true'));
    ctx.haptic('done'); week(); roster();
    const drop = () => { const i = cache.assignments.findIndex((x) => x === tmp || x.id === tmp.id); if (i >= 0) cache.assignments.splice(i, 1); };
    const saved = ctx.attempt(() => ctx.data.saveAssignment(row), () => {
      // It did not save: take it off the list and put the words back in the form.
      drop(); q('[data-a-title]').value = kept.title; q('[data-a-detail]').value = kept.detail; q('[data-a-val]').value = kept.val; q('[data-a-unit]').value = kept.unit; q('[data-a-up]').checked = kept.up;
      form.days = kept.days; $$('[data-ad]', root).forEach((x) => x.setAttribute('aria-pressed', String(!!(kept.days & D.dayBit(Number(x.dataset.ad))))));
    }).then((r) => { if (r.ok && r.value) { const i = cache.assignments.indexOf(tmp); if (i >= 0) cache.assignments[i] = r.value; tmp.id = r.value.id; return r.value; } return null; });
    ctx.toast(`Assigned to ${name}, ${D.daysText(row.days)}.`, () => saved.then((a) => {
      if (!a) return;
      const i = cache.assignments.findIndex((x) => x.id === a.id), [gone] = i >= 0 ? cache.assignments.splice(i, 1) : [null];
      if (ctx.view === 'coach') { week(); roster(); }
      ctx.attempt(() => ctx.data.archiveAssignment(a.id), () => { if (gone) cache.assignments.splice(i, 0, gone); });
    }));
  });

  /* ---------- Waiting for you: every client's uploads with no reply yet ---------- */
  async function loadInbox() {
    const lists = await Promise.all(ctx.clients.map(async (c) => {
      const [subs, hw] = await Promise.all([ctx.data.listSubmissions(c.user_id), ctx.cache[c.user_id]?.ready ? ctx.cache[c.user_id].assignments : ctx.data.listAssignments(c.user_id)]);
      return subs.filter((s) => !s.feedback).map((sub) => ({ sub, client: c, title: subTitle(sub, hw) }));
    }));
    ctx.inbox = lists.flat().sort((a, b) => b.sub.created_at.localeCompare(a.sub.created_at));
  }
  function inbox() {
    const box = q('[data-inbox]');
    if (!ctx.inbox) { box.innerHTML = '<p class="pt-muted" style="margin:0">Looking for new uploads.</p>'; return; }
    box.innerHTML = ctx.inbox.length ? ctx.inbox.map(({ sub, client, title }) => `<div class="pt-inbox-i">${avatar(client.avatar)}<div><b style="color:var(--ink)">${esc(client.display_name)}</b> <span class="pt-muted" style="font-size:13px">\u00b7 ${esc(title)} ${isVideo(sub) ? 'video' : 'photo'}</span>${sub.note ? `<p style="margin:2px 0 8px;font-size:14px">\u201c${esc(sub.note)}\u201d</p>` : ''}<div data-media="${esc(sub.storage_path)}"></div>
      <textarea class="pt-in" maxlength="2000" placeholder="What to keep, and one thing to change." aria-label="Reply to ${esc(client.display_name)} about ${esc(title)}" data-fb="${sub.id}" style="margin-top:8px">${esc(ctx.ui.drafts['fb' + sub.id] || '')}</textarea><button type="button" class="pt-btn" data-fb-send="${sub.id}" style="margin-top:8px">Reply</button></div></div>`).join('') : '<p class="pt-muted" style="margin:0">All caught up.</p>';
    for (const el of box.querySelectorAll('[data-media]')) {
      const path = el.dataset.media, item = ctx.inbox.find((x) => x.sub.storage_path === path);
      let p = ctx.ui.urls.get(path); if (!p) { p = ctx.data.signedUrl(path).catch(() => null); ctx.ui.urls.set(path, p); }
      // Controls, muted, and never autoplay: the coach presses play.
      p.then((url) => { if (!url || !el.isConnected) return; el.innerHTML = isVideo(item.sub) ? `<video src="${esc(url)}" controls playsinline muted preload="metadata" style="width:100%;max-height:200px;border-radius:12px;background:#000"></video>` : `<img src="${esc(url)}" alt="" style="max-width:100%;max-height:200px;border-radius:12px">`; });
    }
  }
  // A half-written reply survives a redraw and a trip to another screen.
  q('[data-inbox]').addEventListener('input', (e) => { const t = e.target.closest('[data-fb]'); if (t) ctx.ui.drafts['fb' + t.dataset.fb] = t.value; });
  q('[data-inbox]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-fb-send]'); if (!b) return;
    const area = q(`[data-fb="${b.dataset.fbSend}"]`), txt = area.value.trim(); if (!txt) { area.focus(); return; }
    const i = ctx.inbox.findIndex((x) => String(x.sub.id) === b.dataset.fbSend); if (i < 0) return;
    const [item] = ctx.inbox.splice(i, 1), mine = ctx.cache[item.client.user_id]?.submissions?.find((x) => x.id === item.sub.id);
    const was = mine ? { feedback: mine.feedback, feedback_at: mine.feedback_at, feedback_seen_at: mine.feedback_seen_at } : null;
    if (mine) Object.assign(mine, { feedback: txt, feedback_at: new Date().toISOString(), feedback_seen_at: null });
    delete ctx.ui.drafts['fb' + item.sub.id];
    ctx.haptic('done'); inbox();
    ctx.toast(`Sent. It shows at the top of ${item.client.display_name}'s Today.`);
    ctx.attempt(() => ctx.data.setFeedback(item.sub.id, txt), () => { ctx.inbox.splice(i, 0, item); if (mine) Object.assign(mine, was); ctx.ui.drafts['fb' + item.sub.id] = txt; });
  });

  function draw() {
    const none = !ctx.clients.length;
    q('[data-clients]').hidden = none; q('[data-co-empty]').hidden = !none;
    if (none) { q('[data-co-main]').hidden = true; empty(); return; }
    roster();
    const has = !!ctx.clientId && S().ready;
    q('[data-co-main]').hidden = !has;
    if (!has) return;
    week(); drawThread(q('[data-msgs]'), ctx); readThread(ctx); roster(); inbox();
    if (!ctx.inbox) loadInbox().then(() => { if (ctx.view === 'coach') inbox(); }, () => { ctx.inbox = []; if (ctx.view === 'coach') inbox(); });
  }
  return { draw, roster };
}
