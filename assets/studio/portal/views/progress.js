// Coach portal: Progress. The 12-week map, this week's recap with a share button, records and trends.
// Every number comes from derive.js, worked out from check-offs and uploads. Nothing here is stored.
import { avatar } from '../avatars.js';
import * as D from '../derive.js';
import { $, esc, cap } from '../util.js';
import { KIND, cup } from './icons.js';

export function mount(root, ctx) {
  root.innerHTML = `<div class="pt-pg-h"><h2 class="pt-h1" data-pg-h>Progress</h2><span class="pt-muted num" data-pg-sub></span></div><div class="pt-pg" data-prog></div>`;
  const S = () => ctx.S;

  function pathMap(cur) {
    const s = S(), X = [45, 128, 212, 295], Y = [58, 150, 242], pts = [];
    for (let i = 0; i < 12; i++) { const r = Math.floor(i / 4), c = i % 4; pts.push([r % 2 ? X[3 - c] : X[c], Y[r]]); }
    const through = (k) => { let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < k; i++) { const [x, y] = pts[i], [px, py] = pts[i - 1]; d += py === y ? `L${x} ${y}` : `C${px + (px > 170 ? 40 : -40)} ${py} ${x + (x > 170 ? 40 : -40)} ${y} ${x} ${y}`; } return d; };
    const PH = ['Foundation', 'Build', 'Sharpen'];
    const nodes = pts.map(([x, y], i) => {
      const w = i + 1;
      if (w < cur) { const p = D.weekStats(s.assignments, s.logs, s.profile.started_on, w, ctx.today), pc = Math.round(p * 100); return `<g><title>Week ${w}: ${pc}% done</title><circle cx="${x}" cy="${y}" r="16" fill="${p >= .8 ? '#12957F' : '#7FCBB6'}" stroke="#fff" stroke-width="3"/><path d="M${x - 6} ${y}l4 4 8-9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><text x="${x}" y="${y + 31}" text-anchor="middle" font-size="9" font-family="Geist Mono, monospace" fill="var(--ink-3)">${pc}%</text></g>`; }
      if (w === cur) return `<g><circle class="pt-pulse" cx="${x}" cy="${y}" r="20" fill="#FF8A6B"/><circle cx="${x}" cy="${y}" r="21" fill="#fff" stroke="#FF8A6B" stroke-width="3"/>${avatar(s.profile.avatar).replace('<svg class="av ', `<svg x="${x - 17}" y="${y - 17}" width="34" height="34" class="av `)}<text x="${x}" y="${y + 35}" text-anchor="middle" font-size="9" font-weight="700" font-family="Geist Mono, monospace" fill="var(--signal-ink)">WEEK ${w}</text></g>`;
      return `<g><circle cx="${x}" cy="${y}" r="16" fill="var(--surface)" stroke="var(--line-hi)" stroke-width="2" stroke-dasharray="3 4"/>${w === 12 ? `<path d="M${x} ${y - 8}l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.8 5.4-.7z" fill="#F0A93B"/>` : `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="600" font-family="Geist Mono, monospace" fill="var(--ink-3)">${w}</text>`}</g>`;
    }).join('');
    return `<svg viewBox="0 0 340 286" role="img" aria-label="Week ${cur} of 12">
      ${PH.map((n, r) => `<text x="170" y="${Y[r] - 34}" text-anchor="middle" font-size="9" letter-spacing="1.2" font-weight="600" font-family="Geist Mono, monospace" fill="${Math.floor((cur - 1) / 4) === r ? 'var(--signal-ink)' : 'var(--ink-3)'}">${n.toUpperCase()} \u00b7 WEEKS ${r * 4 + 1} TO ${r * 4 + 4}</text>`).join('')}
      <path d="${through(12)}" fill="none" stroke="var(--line-hi)" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9"/>
      <path d="${through(cur)}" fill="none" stroke="#12957F" stroke-width="5" stroke-linecap="round"/>
      ${nodes}</svg>`;
  }

  function draw() {
    const s = S(), t = ctx.today, A = s.assignments, L = s.logs, who = s.profile.display_name;
    const cur = D.currentWeek(s.profile.started_on || t, t), R = D.records(A, L, t), W = D.weekRecap(A, L, t), ra = D.repsAssignment(A);
    const thing = ra ? D.noun(ra.title) : 'reps';
    $('[data-pg-h]', root).textContent = ctx.readOnly ? `${who}'s progress` : 'Progress';
    $('[data-pg-sub]', root).textContent = `Week ${cur} of 12`;
    const trends = D.trends(A, L, t).map((tr) => { const v = KIND[tr.kind], dl = tr.delta;
      return `<div class="pt-trend" style="--k:${v.c}"><span class="pt-kx">${v.ic}</span><div><b>${v.name}</b><small>${tr.now}% of it done in the last 7 days</small></div><span class="pt-mini" aria-hidden="true">${tr.weeks.map((x) => `<i style="height:${Math.max(8, x || 0)}%"></i>`).join('')}</span>
        <span class="pt-delta ${dl > 0 ? 'pt-up' : dl < 0 ? 'pt-down' : ''}">${dl ? `<svg viewBox="0 0 10 10" fill="currentColor" aria-hidden="true"><path d="${dl > 0 ? 'M5 1l4 6H1z' : 'M5 9l4-6H1z'}"/></svg>${dl > 0 ? '<span class="sr">up </span>' : '<span class="sr">down </span>'}${Math.abs(dl)}%` : 'same'}</span></div>`; }).join('');
    const recap = `This week: ${W.done} of ${W.due} done, ${W.reps} ${thing}, ${W.rounds} rounds. Week ${cur} of 12 with Nathan.`;
    $('[data-prog]', root).innerHTML = `
      <div class="pt-card pt-pmap"><div class="pt-sec-h" style="margin-top:0"><h3 class="pt-h2">${ctx.readOnly ? 'The 12 weeks' : 'Your 12 weeks'}</h3><span class="pt-muted" style="font-size:13px">${12 - cur} to go</span></div>${pathMap(cur)}</div>
      <div style="display:grid;gap:16px">
        <div class="pt-card pt-recap"><svg class="pt-sun" viewBox="0 0 240 240" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<path d="M120 120L${120 + 120 * Math.cos(i * Math.PI / 9)} ${120 + 120 * Math.sin(i * Math.PI / 9)}" stroke="#FF8A6B" stroke-width="10" stroke-linecap="round" opacity="${i % 2 ? .25 : .6}"/>`).join('')}<circle cx="120" cy="120" r="46" fill="#FF8A6B"/></svg>
          <p class="pt-kick">This week so far</p><h3 class="pt-h2">${W.done === W.due && W.due ? 'A clean week' : W.done / Math.max(1, W.due) >= .7 ? 'A strong week' : 'A week in progress'}</h3>
          <div class="pt-recap-n"><div><b>${W.done}/${W.due}</b><span>homework done</span></div><div><b>${W.reps}</b><span>${esc(thing)}</span></div><div><b>${W.rounds}</b><span>rounds</span></div></div>
          <p>${W.best_n > 0 ? `Best day: ${D.parseDate(W.best_date).toLocaleDateString('en-US', { weekday: 'long' })}, ${W.best_n} thing${W.best_n > 1 ? 's' : ''} done.` : 'The first check-off starts the week.'}</p>
          ${ctx.readOnly ? '' : `<button type="button" class="pt-btn" data-share="${esc(recap)}">Share my week</button>`}</div>
        <div class="pt-recs">
          <div class="pt-card pt-rec">${cup('#FFB34D', '#E8634A', 1)}<b>${R.best_run}<small>days</small></b><span>Longest run of full days</span></div>
          <div class="pt-card pt-rec">${R.reps?.is_new ? '<i class="pt-new">New best</i>' : ''}${cup('#8FD6B4', '#12957F', 2)}<b>${R.reps ? R.reps.value : 0}<small>reps</small></b><span>${ra ? `Best ${esc(thing)} day` : 'Best counted day'}</span></div>
          <div class="pt-card pt-rec">${cup('#FFC2AF', '#B8432C', 3)}<b>${R.rounds}<small>rounds</small></b><span>Rounds so far</span></div>
          <div class="pt-card pt-rec">${cup('#C9B8FF', '#7A5AF8', 4)}<b>${R.mobility_minutes}<small>min</small></b><span>Mobility so far</span></div>
        </div>
      </div>
      <div class="pt-card pt-panel pt-span"><h3 class="pt-h2">Trends</h3><p class="pt-muted" style="margin:0 0 6px;font-size:14px">The last 7 days against the 7 before. Bars are the last four weeks.</p>${trends || '<p class="pt-muted" style="margin:8px 0 0">Trends show up after the first week of homework.</p>'}</div>`;
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-share]'); if (!b) return; const text = b.dataset.share;
    ctx.haptic('tap');
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else (navigator.clipboard?.writeText(text) || Promise.reject()).then(() => ctx.toast('Copied. Paste it anywhere.')).catch(() => ctx.toast('Could not copy on this device.'));
  });
  return { draw };
}
