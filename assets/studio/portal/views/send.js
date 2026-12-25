// Coach portal: Send. The message thread with Nathan, the upload box (a size and type check before anything is
// sent, progress while it goes, a retry that says what went wrong) and the list of what was sent, with feedback.
// No video ever plays by itself. A coach sees the same screen for the client they picked, without the upload box.
import { $, esc, subTitle, isVideo } from '../util.js';
import { IC, CAM } from './icons.js';
import { drawThread, readThread, bindThread } from './thread.js';

const MAX = 100 * 1048576;

export function mount(root, ctx) {
  root.innerHTML = `
    <h2 class="pt-h1" style="font-size:26px;margin-bottom:4px" data-up-h>Talk to Nathan</h2>
    <p class="pt-muted" style="margin:0 0 16px" data-up-lede>Send me a clip, a meal photo or a question. I read everything.</p>
    <div class="pt-card pt-panel" style="margin-bottom:16px">
      <h3 class="pt-h2">Messages</h3>
      <div class="pt-msgs" data-msgs aria-live="polite" tabindex="0" role="log" aria-label="Messages"></div>
      <form class="pt-msg-form" data-msg-form><input class="pt-in" maxlength="500" enterkeyhint="send" autocomplete="off" placeholder="Message Nathan" aria-label="Message Nathan"><button class="pt-btn" type="submit">Send</button></form>
    </div>
    <div data-up-box>
      <label class="pt-drop" data-drop>
        <input type="file" accept="image/*,video/*" class="sr" data-file>
        <span data-drop-inner style="display:grid;justify-items:center;gap:10px"></span>
      </label>
      <div class="pt-up-status" data-up-status></div>
      <div class="pt-up-form">
        <label class="pt-f">What is this for?
          <select class="pt-in" data-up-for></select>
        </label>
        <label class="pt-f">Note for Nathan <span class="pt-muted" style="font-weight:400">optional</span>
          <textarea class="pt-in" maxlength="500" placeholder="Round 3 felt slow. Am I dropping my right hand?" data-up-note></textarea>
        </label>
        <div class="pt-bar" aria-hidden="true"><i data-up-bar></i></div>
        <button class="pt-btn pt-sig" type="button" data-up-send disabled>Send</button>
        <p class="pt-up-why" data-up-why hidden>Needs a connection. I'll keep your clip here.</p>
      </div>
    </div>
    <div class="pt-sec-h"><h3 class="pt-h2">Sent</h3></div>
    <div class="pt-subs" data-subs></div>`;
  const q = (s) => $(s, root);
  const S = () => ctx.S;
  let file = null, preview = null, sending = false;

  bindThread(q('[data-msg-form]'), q('[data-msgs]'), ctx);

  const idle = () => { q('[data-drop-inner]').innerHTML = `${CAM}<b style="color:var(--ink)">Add a clip or photo</b><span class="pt-muted" style="font-size:13px">Up to 100 MB. On a phone this opens the camera.</span>`; };
  // What happened is said right under the box that caused it. A failure is an alert and comes with its two ways on:
  // Try again (the file and the note are still here) or Remove.
  const status = (msg, err, retry) => {
    const st = q('[data-up-status]');
    st.setAttribute('role', err ? 'alert' : 'status'); st.classList.toggle('pt-err', !!err); q('[data-drop]').classList.toggle('pt-bad', !!err && !!retry);
    st.innerHTML = msg ? `<span>${esc(msg)}</span>${retry ? '<span class="pt-up-acts"><button type="button" data-up-retry>Try again</button><button type="button" data-up-drop>Remove</button></span>' : ''}` : '';
  };
  const offline = () => navigator.onLine === false;
  const canSend = () => { const off = offline(); q('[data-up-send]').disabled = !file || sending || off; q('[data-up-why]').hidden = !(off && file); };
  function clearFile() { file = null; if (preview) { URL.revokeObjectURL(preview); preview = null; } q('[data-up-bar]').style.width = '0'; idle(); status(''); canSend(); }

  function draw() {
    const s = S(), coach = ctx.readOnly, who = s.profile.display_name;
    q('[data-up-h]').textContent = coach ? `${who}'s uploads` : 'Talk to Nathan';
    q('[data-up-lede]').textContent = coach ? `What ${who} has sent, and what you said back.` : ctx.frozen ? 'Everything you sent me, and what I said back.' : 'Send me a clip, a meal photo or a question. I read everything.';
    q('[data-up-box]').hidden = coach || ctx.frozen; q('[data-msg-form]').hidden = ctx.frozen;
    const inp = $('input', q('[data-msg-form]')); inp.placeholder = coach ? `Reply to ${who}` : 'Message Nathan'; inp.setAttribute('aria-label', inp.placeholder);
    drawThread(q('[data-msgs]'), ctx); readThread(ctx);
    const sel = q('[data-up-for]'), want = ctx.ui.upFor ?? sel.value;
    sel.innerHTML = '<option value="">Just sharing</option>' + s.assignments.map((a) => `<option value="${a.id}" ${String(want) === String(a.id) ? 'selected' : ''}>${esc(a.title)}</option>`).join('');
    ctx.ui.upFor = null;
    if (!file && !sending) idle();
    canSend();
    if (ctx.ui.askFocus) { ctx.ui.askFocus = false; inp.focus(); }
    q('[data-subs]').innerHTML = s.submissions.length ? s.submissions.map((x) => `<article class="pt-card pt-sub" data-sub="${x.id}"><div class="pt-thumb" data-thumb="${esc(x.storage_path)}">${isVideo(x) ? IC.play : IC.send}</div>
      <div><h4 class="pt-h3">${esc(subTitle(x, s.assignments))}</h4><p class="pt-muted">${new Date(x.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}${x.note ? ' \u00b7 ' + esc(x.note) : ''}</p>
      <p style="margin-top:6px">${x.feedback ? `<span class="pt-pill pt-ok">${coach ? 'You replied' : 'Nathan replied'}</span>` : `<span class="pt-pill">${coach ? 'To answer' : 'Sent, not answered yet'}</span>`}</p>${x.feedback ? `<div class="pt-fb">${esc(x.feedback)}</div>` : ''}
      ${!coach && !ctx.frozen && !x.feedback && !String(x.id).startsWith('tmp-') ? `<button type="button" class="pt-sub-x" data-sub-x="${x.id}">Remove</button>` : ''}</div></article>`).join('')
      : `<p class="pt-muted" style="margin:0">${coach ? 'Nothing sent yet.' : 'Nothing sent yet. Your first clip or photo shows up here, with what I say back.'}</p>`;
    thumbs();
  }
  // Thumbnails come from links that expire, asked for once per file. A video shows its first frame and never plays here.
  function thumbs() {
    s_each: for (const box of root.querySelectorAll('[data-thumb]')) {
      const path = box.dataset.thumb, sub = S().submissions.find((x) => x.storage_path === path); if (!sub) continue s_each;
      let p = ctx.ui.urls.get(path);
      if (!p) { p = ctx.data.signedUrl(path).catch(() => null); ctx.ui.urls.set(path, p); }
      p.then((url) => { if (!url || !box.isConnected) return; box.innerHTML = isVideo(sub) ? `<video src="${esc(url)}" muted playsinline preload="metadata" style="width:100%;height:100%;object-fit:cover"></video>` : `<img src="${esc(url)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover">`; });
    }
  }

  const drop = q('[data-drop]');
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('pt-over'); }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('pt-over'); }));
  drop.addEventListener('drop', (e) => pick(e.dataTransfer.files[0]));
  q('[data-file]').addEventListener('change', (e) => { pick(e.target.files[0]); e.target.value = ''; });
  function pick(f) {
    if (sending) return;
    q('[data-up-bar]').style.width = '0';
    if (!f) return;
    if (!/^(image|video)\//.test(f.type)) { status('I can take photos and videos. That file is something else.', true); ctx.haptic('warn'); return; }
    if (f.size > MAX) { status(`That clip is ${(f.size / 1048576).toFixed(0)} MB. The limit is 100. Trim it to the best 20 seconds and send that.`, true); ctx.haptic('warn'); return; }
    if (preview) URL.revokeObjectURL(preview);
    file = f; preview = URL.createObjectURL(f);
    q('[data-drop-inner]').innerHTML = f.type.startsWith('video') ? `<video src="${preview}" controls playsinline muted preload="metadata"></video>` : `<img src="${preview}" alt="Your photo">`;
    status(`${f.name} \u00b7 ${(f.size / 1048576).toFixed(1)} MB. Ready.`);
    canSend();
  }
  q('[data-up-status]').addEventListener('click', (e) => {
    if (e.target.closest('[data-up-retry]')) { ctx.haptic('tap'); send(); }
    else if (e.target.closest('[data-up-drop]')) { ctx.haptic('tap'); clearFile(); q('[data-drop]').focus?.(); }
  });
  q('[data-up-send]').addEventListener('click', () => send());
  async function send() {
    if (!file || sending) return;
    if (offline()) { canSend(); return; }
    sending = true;
    const btn = q('[data-up-send]'), bar = q('[data-up-bar]'), f = file, cache = S();
    const assignment_id = q('[data-up-for]').value ? Number(q('[data-up-for]').value) : null, note = q('[data-up-note]').value.trim();
    btn.disabled = true; status('Sending\u2026 0%');
    try {
      const row = await ctx.data.uploadSubmission(f, { assignment_id, kind: f.type.startsWith('video') ? 'video' : 'photo', note: note || null,
        onProgress: (p) => { const pc = Math.round(Math.max(0, Math.min(1, p)) * 100); bar.style.width = pc + '%'; status(`Sending\u2026 ${pc}%`); } });
      cache.submissions.unshift(row);
      file = null; if (preview) { URL.revokeObjectURL(preview); preview = null; }
      q('[data-up-note]').value = ''; bar.style.width = '0'; ctx.haptic('done');
      sending = false; if (ctx.view === 'send') draw();
      status('Sent. I usually reply within a day.'); canSend();
    } catch (e) {
      // Nothing is lost: the file and the note stay, and Try again sends them.
      sending = false; bar.style.width = '0'; ctx.haptic('warn');
      status(e?.name === 'PortalError' && e.message ? e.message : "That didn't go through on my end. Try again in a minute.", true, true);
      canSend(); q('[data-up-retry]')?.focus();
    }
  }
  q('[data-subs]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sub-x]'); if (!b) return;
    const cache = S(), i = cache.submissions.findIndex((x) => String(x.id) === b.dataset.subX); if (i < 0) return;
    const [row] = cache.submissions.splice(i, 1); draw(); ctx.toast('Removed');
    ctx.attempt(() => ctx.data.removeSubmission(row.id), () => { cache.submissions.splice(i, 0, row); });
  });

  return { draw, net: canSend };
}
