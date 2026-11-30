# Speed on mid-range phones

Most visitors to nathanjsong.com arrive on a phone, and a mid-range phone has roughly a quarter of a laptop's CPU. Measured at 390px with 4x CPU throttling, the site's real bottleneck is not the network: it is main-thread work from always-on SVG animation, a mega nav that builds about 2,000 hidden nodes on every page, and one 473 KB bundle of JavaScript that every page loads whether it uses it or not.

Measured 2026-11-30 on the local build (http://localhost:8765), Chromium 153.0.8010.12 through Playwright, 390x844, DPR 3, touch, cache off, `Emulation.setCPUThrottlingRate { rate: 4 }`. Scripts: `/tmp/claude-0/-home-claude/bde70b8b-1c5f-5aca-b29d-c856cd7fe914/scratchpad/fan20/ux-performance/` (`measure.js`, `trace.js`, `idle.js`, `inp.js`, `cov.js`, `sections.js`).

Two caveats on every timing below:
- The test machine had 2 cores and a load average between 12 and 35 (other agents were building at the same time). Times swing by up to 60% between runs, so each timing is shown as two runs. Byte counts, node counts, SVG counts and animation counts are exact and did not change between runs.
- The sandbox could not reach fonts.googleapis.com (proxy refused), so every page rendered in the fallback font. Font download time and any shift from the font swap are **not measured** here.

## Rules

1. **Hit the Core Web Vitals "good" line on a throttled phone, not on a laptop.** Good is LCP at or under 2500 ms, INP at or under 200 ms, CLS at or under 0.1; poor is LCP over 4000 ms, INP over 500 ms, CLS over 0.25 (from Google's `web-vitals` 6.2.3 source: `LCPThresholds = [2500, 4000]`, `INPThresholds = [200, 500]`, `CLSThresholds = [0.1, 0.25]`). Field data is judged at the 75th percentile of visits (unverified this session; web.dev could not be fetched). Check: `measure.js` at 4x CPU; LCP under 2500 ms with zero network latency leaves room for the real network.
2. **Nothing animates forever off screen or unwatched.** Every looping scene pauses when it leaves the viewport and rests after a few loops, until the visitor scrolls, taps or hovers again. Why: the home page burns 1.2 s of main thread in every 3 s at idle on 16 animations that are all off screen, and `/agents/lead` burns about 2.0 s in every 3 s on its portrait. That is battery drain and it sits in front of every tap as input delay. Check: `idle.js` reports 0 ms of style, layout and paint in 3 idle seconds at the top of the page after one full scroll.
3. **Transform and opacity are only cheap on HTML elements and on the root `<svg>`.** Animating `transform` on a `<g>` or `<path>` inside an inline SVG is redrawn on the main thread every frame (measured: the Lead portrait's 30 transform and opacity animations cost style, prepaint and paint every frame, while the fitness page's 32 HTML transform animations cost nothing measurable). Never animate `box-shadow`, `filter`, `clip-path`, `stroke-dashoffset` or a custom property in a loop. Check: `idle.js` on the page; a looping animation that shows paint time fails.
4. **Build hidden UI on first open, not at boot.** A menu panel, drawer, sheet or dialog that is closed on arrival is an empty shell until the visitor opens it (or until idle time after load). Why: the header is 1,975 to 2,478 nodes and 128 to 184 SVGs on every page, about 1,900 to 2,450 of them inside `[hidden]`, all built by `mountMegaNav` at boot. Check: `document.querySelectorAll('[hidden] *').length` under 300 right after load.
5. **A page loads only the JavaScript it mounts.** `main.js` imports a module with a dynamic `import()` only when that module's root element is on the page. Why: every page loads 31 modules, 473 KB raw and 139 KB brotli, and uses 25% to 36% of it; `swinglab.js` and `combolab.js` (74 KB) run at 1% on every page. Check: Playwright JS coverage over 60% used, and no lab module requested on Studio pages.
6. **Keep the DOM under about 1,500 nodes at first paint and avoid huge single sections.** Long lists render the first screenful, and the rest get `content-visibility: auto` per row or load on demand. Why: `/fitness/guides/near-me` has 10,199 nodes, 7,420 of them and 675 SVGs in one section, and opening the phone menu there took 656 to 1,016 ms (poor INP). Check: `document.getElementsByTagName('*').length` and the largest section count in `sections.js`.
7. **Repeated icons are a sprite, not copies.** One `<symbol>` per icon in a hidden `<svg>`, and `<svg><use href="#i-pin"/></svg>` at every use. Why: near-me ships 873 SVG elements and its HTML is 525 KB raw. Check: count of `svg path` nodes per unique icon is 1.
8. **One render-blocking stylesheet per page type, and most of it used.** Why: CSS coverage after load is 9% to 21% on `/crew`, `/agents/lead`, `/fitness` and near-me; fitness pages block on 428 KB raw (69 KB brotli) and parsing it alone is 104 to 186 ms at 4x. Check: Playwright CSS coverage above 40%, `ParseAuthorStyleSheet` under 60 ms at 4x in `trace.js`.
9. **Text that is the LCP element must not wait on JavaScript or a third-party origin.** On every page here except `/agents/lead` the LCP element is the lede paragraph, so LCP is CSS plus font plus layout. Check: LCP element and time from `measure.js`; nothing between FCP and LCP except a font swap.
10. **Self-host the fonts, subset them, preload only the one used above the fold, and match the fallback metrics.** Why: Google Fonts adds two extra origins before the first glyph; the Latin subset of Geist's variable font is 30.6 KB and Geist Mono's is 32.0 KB (measured by subsetting the `geist` 1.9.2 npm files, which are OFL licensed). `size-adjust` in `@font-face` is in Chrome 92, Safari 17 and iOS Safari 17, Firefox 92 (MDN BCD 8.1.11). Check: no request to fonts.googleapis.com or fonts.gstatic.com; CLS still at or under 0.1 with the real font loading.
11. **No boot work waits on a fetch it does not need.** `boot()` awaits the 50 KB catalog JSON before mounting the fitness labs, booker, nav and every other view, including ones that never read the catalog. Check: views that do not take `store` mount before the `await`.
12. **No forced layout during boot or in a scroll handler.** Read sizes with `IntersectionObserver`, `ResizeObserver` or `matchMedia`, not `getBoundingClientRect()` or `innerWidth` in a loop. Why: the CPU profile pins 276 ms at 4x on `device()` in `track.js` (it reads `innerWidth` while the first layout is still dirty) and 252 ms on `check()` in `summary.js`. Check: no function except `(program)` over 50 ms self time in `profile.js`.
13. **Every tap paints its response within 200 ms at 4x.** Do the visible change first, defer tracking and other side work with `requestAnimationFrame` then `setTimeout(0)` (or `scheduler.yield()` where it exists: Chrome 129, Firefox 142, not Safari, per BCD 8.1.11). Check: `inp.js` event duration under 200 ms for the menu button and one widget per page.
14. **Toggling a class on `<body>` restyles the whole page.** Put open and closed state on the component's own root. When scroll lock is needed, prefer a modal `<dialog>` (top layer) and keep the long page cheap to relayout (rule 6). Check: `inp.js` presentation delay (duration minus delay minus handlers) under 100 ms.
15. **Images that are LCP candidates load eagerly with a size; everything else lazy.** The Lead portrait is the LCP element on `/agents/lead` and has `loading="lazy"`. Check: the LCP `<img>` has no `loading="lazy"`, has `width` and `height`, and may take `fetchpriority="high"` (Chrome 101, Safari 17.2, Firefox 132 per BCD).
16. **Cache static assets.** Fingerprinted files get `Cache-Control: public, max-age=31536000, immutable`; files that keep their name get a short `max-age` plus `stale-while-revalidate`. What Vercel sends by default for these files is unverified (the live site and Vercel docs could not be reached from the sandbox); check with `curl -sI https://nathanjsong.com/assets/studio/main.js` from Jay's Mac.
17. **Measure every change twice, in the lab and in the field.** Lab: the scripts in this doc at 4x. Field: `web-vitals` (self-hosted) reporting LCP, INP and CLS. A field beacon would be a new event, which needs the event name in `track.js`, the edge function and a new migration, and a plan Jay approves first (handbook rule 2). No personal data.

## Patterns

### Lab measurement with Playwright, CDP throttling and PerformanceObserver

`Emulation.setCPUThrottlingRate` takes one parameter, `rate`, "a slowdown factor (1 is no throttle, 2 is 2x slowdown, etc)" (devtools-protocol 0.0.1666840). `Network.emulateNetworkConditions` still works but is marked deprecated in favour of `emulateNetworkConditionsByRule`. Chromium 153 in this sandbox supports these entry types: `largest-contentful-paint`, `layout-shift`, `event`, `longtask`, `long-animation-frame`, `paint`, `navigation`, `resource`.

```js
// node, NODE_PATH=/opt/npm-tools/node_modules
const { chromium } = require('playwright');
const OBSERVE = `
window.__perf = { lcp: 0, cls: 0, lt: [] };
new PerformanceObserver((l) => { for (const e of l.getEntries()) __perf.lcp = e.startTime; })
  .observe({ type: 'largest-contentful-paint', buffered: true });
new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) __perf.cls += e.value; })
  .observe({ type: 'layout-shift', buffered: true });
new PerformanceObserver((l) => { for (const e of l.getEntries()) __perf.lt.push(Math.round(e.duration)); })
  .observe({ type: 'longtask', buffered: true });`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await page.addInitScript(OBSERVE);
await page.goto('http://localhost:8765/fitness', { waitUntil: 'load' });
await page.waitForTimeout(3000);              // read LCP before any tap: input ends LCP
console.log(await page.evaluate(() => ({ ...__perf, dom: document.getElementsByTagName('*').length })));
```

Run each page at least three times and take the median. The CLS sum above is a plain total; field CLS uses session windows, so use the `web-vitals` library for real reporting.

For INP in the lab, observe `event` entries with `durationThreshold: 16` and tap with `locator.tap()`; `duration` minus `processingStart - startTime` (input delay) minus `processingEnd - processingStart` (handlers) is the presentation delay. `long-animation-frame` entries (Chrome 123 and later, not Safari or Firefox per BCD) name the script that blocked a frame.

### Pause an SVG scene off screen and rest it after a few loops

Goldsmith scenes already play while the root has class `go`. Give that class to one small helper instead of letting CSS loop forever.

```js
// assets/studio/scene.js
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export function governScene(root, { loops = 3, loopMs = 4000 } = {}) {
  if (calm.matches) return;
  let rest = 0;
  const play = () => { root.classList.add('go'); clearTimeout(rest); rest = setTimeout(() => root.classList.remove('go'), loops * loopMs); };
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) play(); else { clearTimeout(rest); root.classList.remove('go'); } });
  io.observe(root);
  root.addEventListener('pointerenter', play);
  root.addEventListener('focusin', play);
  document.addEventListener('visibilitychange', () => { if (document.hidden) root.classList.remove('go'); });
}
```

```css
/* Loops only run while the scene is live. */
.agp:not(.go) * { animation-play-state: paused; }
```

### Pulse without repainting

The "live" dots on the home page animate `box-shadow` and keep running off screen. Move the ring to a pseudo-element and animate transform and opacity.

```css
.bt-live { position: relative; }
.bt-live::after {
  content: ""; position: absolute; inset: 0; border-radius: 50%;
  box-shadow: 0 0 0 4px currentColor;           /* drawn once */
  animation: live-ring 1.6s ease-out infinite;
  pointer-events: none;
}
@keyframes live-ring { from { transform: scale(.6); opacity: .6; } to { transform: scale(1.8); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .bt-live::after { animation: none; } }
```

### Fill the mega nav panels on first open

```js
// meganav.js: replace the boot-time innerHTML fill.
const filled = new WeakSet();
function ensure(li) {
  if (filled.has(li)) return;
  const panel = $('.mn-panel', li);
  if (panel && fill[li.dataset.nav]) panel.innerHTML = '<div class="wrap">' + fill[li.dataset.nav]() + '</div>';
  filled.add(li);
}
// call ensure(li) inside set(li) before un-hiding, on caret click, and on pointerenter (hover intent).
// Warm the panels when the main thread is free, so the first open is instant on desktop:
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1500));
if (matchMedia('(hover: hover) and (pointer: fine)').matches) idle(() => items.forEach(ensure));
```

Do the same for the phone drawer: build each `<details>` body on its first `toggle` event. The panels' links stay crawlable through the plain links already in the header and footer; check that before shipping (unverified whether any panel link exists nowhere else).

### Load modules by root

```js
// main.js: keep store, util, track, meganav static; everything page-specific loads on demand.
const LAZY = [
  ['#sl-stage', () => import('./swinglab.js').then((m) => m.mountSwingLab())],
  ['#cl-stage', () => import('./combolab.js').then((m) => m.mountComboLab())],
  ['section[data-bl]', () => import('./breathlab.js').then((m) => m.mountBreathLab())],
  ['[data-booker]', () => import('./booker.js').then((m) => m.mountBooker())],
  ['body[data-mode="fitness"]', () => import('./fitness.js').then((m) => m.mountFitness())],
];
for (const [sel, load] of LAZY) if (document.querySelector(sel)) load().catch(console.error);
```

Two follow-ups make this real: `mountFitness()` also runs `mountPace()` and `mountPackStage()` on non-fitness pages, so check which roots those need; and `meganav.js` statically imports `breathrigs.js`, `delivered.js`, `picks.js` and `places.js`, so its panel builders must import those lazily too. `tools/build-preview.mjs` inlines modules by `ORDER`: confirm it still handles dynamic `import()` before switching. For the static part, `<link rel="modulepreload" href="/assets/studio/store.js">` (Chrome 66, Safari 17, Firefox 115 per BCD) flattens the six-level import chain (`main > endings > callbook > meganav > picks > crewart`).

### content-visibility for long lists

```css
/* One card in the near-me list. 'auto' remembers the real height once it has rendered. */
.nf-nr-row { content-visibility: auto; contain-intrinsic-size: auto 132px; }
```

Support (MDN BCD 8.1.11): `content-visibility` Chrome 85, Firefox 125, Safari 18; the `auto` value is listed for Safari 26; `contain-intrinsic-size: auto` Chrome 117, Safari 17, Firefox 117. Where unsupported it is ignored, so it is safe as an enhancement. Measured here: a blanket rule on every `main > section` did **not** help (layout work on `/` and near-me was within noise), because the cost sits in the header and in one giant section. Apply it per row of a long list, never to a section holding the anchor of a jump link without testing that the link still lands on its heading (Mary's rule). Skipped content stays in the accessibility tree and find-in-page.

### Icon sprite

```html
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z"/></symbol>
</svg>
<!-- each use -->
<svg class="nf-ic" width="20" height="20" aria-hidden="true"><use href="#i-pin"/></svg>
```

Generate the `<symbol>` block once in `tools/build-pages.mjs` from the same `KIND_SYM` and `GICON` data, and emit `<use>` per row.

### Self-hosted Geist

```html
<link rel="preload" href="/assets/fonts/geist-latin.woff2" as="font" type="font/woff2" crossorigin>
```

```css
@font-face { font-family: "Geist"; src: url("/assets/fonts/geist-latin.woff2") format("woff2");
  font-weight: 100 900; font-display: swap; unicode-range: U+0020-007E, U+00A0-00FF, U+2013-2014, U+2018-201D, U+2022, U+2026; }
@font-face { font-family: "Geist Mono"; src: url("/assets/fonts/geist-mono-latin.woff2") format("woff2");
  font-weight: 100 900; font-display: swap; unicode-range: U+0020-007E, U+00A0-00FF; }
/* Fallback tuned to Geist's metrics, so the swap does not move text. Compute the numbers; do not guess them. */
@font-face { font-family: "Geist Fallback"; src: local("Arial"); size-adjust: 100%; }
:root { --sans: "Geist", "Geist Fallback", system-ui, sans-serif; }
```

Subset with fontTools (`pyftsubset Geist-Variable.woff2 --unicodes=... --layout-features='*' --flavor=woff2`) from the `geist` npm package, keep its OFL licence file beside the fonts, and compute `size-adjust` from the two fonts' average character widths with a script before shipping. Do not preload Geist Mono: it is used for small numbers, not for the LCP text. `ascent-override` has no Safari support (BCD lists Safari "preview", iOS false), so rely on `size-adjust` for cross-browser matching.

### Cache headers in vercel.json (only after checking what is sent now)

```json
{ "source": "/assets/(.*)", "headers": [ { "key": "Cache-Control", "value": "public, max-age=3600, stale-while-revalidate=86400" } ] }
```

Use `immutable` and a year only for files whose name changes when their content does (fonts, vendored Leaflet). Studio modules keep their names, so a long cache without fingerprinting would ship stale code after a push.

## What to fix on nathanjsong.com

### Measured at 390px, 4x CPU (two runs where timing; exact counts otherwise)

| Page | LCP ms | LCP element | CLS | Long tasks: count, total, longest (ms) | JS raw / br | CSS raw / br | HTML raw / br | DOM nodes load / after scroll | SVG elements | Idle main thread per 3 s | Menu tap (INP probe) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `/` | 2496 / 4016 | `p.lede` | 0.001 to 0.004 | 5, 2749 to 3907, 1957 to 2003 | 473 KB / 139 KB (31 files) | 189 / 31 KB | 38 / 9 KB | 5,844 / 8,076 | 395 | 1,226 ms | 296 to 304 ms |
| `/crew` | 912 / 1068 | `p` (hero) | 0 to 0.007 | 5, 472 to 519, 238 | 473 / 139 KB | 189 / 31 KB | 21 / 5 KB | 2,299 / 4,552 | 134 | 0 | 96 to 104 ms |
| `/agents/lead` | 1800 / 1896 | `img.agp-img` (lead.svg) | 0 to 0.008 | 5 to 6, 951 to 1459, 494 to 613 | 487 / 143 KB (33 files) | 252 / 44 KB | 56 / 12 KB | 3,207 / 3,207 | 133 | 1,977 ms | 152 to 240 ms |
| `/fitness` | 1116 / 1184 | `p.nf-lede` | 0 | 2 to 4, 574 to 722, 256 to 280 | 473 / 139 KB | 428 / 69 KB | 104 / 17 KB | 4,040 / 4,040 | 229 | 0 | 160 to 600 ms |
| `/fitness/guides/near-me` | 1576 / 1840 | `p.nf-lede` | 0 | 3, 716 to 928, 490 to 608 | 473 / 139 KB | 428 / 69 KB | 525 / 34 KB | 10,199 / 10,199 | 873 | 0 | 656 to 1,016 ms |

Brotli sizes are computed from the files with Node's zlib (the local server sends them uncompressed). JS coverage after load: 36% used on `/`, 25% on `/crew`, 28% on `/agents/lead`, 31% on `/fitness`, 32% on near-me. CSS coverage: 44%, 9%, 21%, 10%, 12%. CLS is good everywhere (but see the font caveat). Where the main thread goes on load (trace, `/`): style recalculation 1,170 ms and layout 1,151 ms at 4x, against about 60 ms of the site's own JavaScript; the first layout alone is 596 ms. On `/agents/lead` one layout takes 1,778 ms and layerize 667 ms.

### Fixes, ranked by impact

1. **Stop the endless main-thread animation (INP, battery; `/agents/lead`, `/`).** The Lead portrait shows twice in the hero (the image swapped for inline SVG) and runs about 30 looping SVG-child animations (`lead-shim`, `lead-sway`, `lead-ring`, `lead-blink`, `lead-gaze` and more): 584 ms style, 427 ms prepaint and 915 ms paint in every 3 idle seconds at 4x. Every agent page that inlines its portrait is likely the same (only Lead measured). On `/` the `live` pulses (`.bt-live`, `#wall`) animate `box-shadow`, `plspin` and `plping` loop in the plans grid, and all 16 running animations are off screen yet cost 1,226 ms per 3 s. Fix with the scene governor and the pseudo-element pulse above. Expected: idle cost near 0 and input delay down on every tap.
2. **Build the mega nav lazily (every page).** 1,975 nodes and 128 SVGs (Business) or 2,478 nodes and 184 SVGs (Fitness) in the header, almost all hidden, plus the phone drawer rebuilt from the same panels. On `/crew` that is 86% of the page's nodes at load. Fix with fill-on-open. Expected: 35% to 85% fewer nodes at load depending on the page, cheaper first layout, cheaper menu open.
3. **Split the JavaScript (every page).** Load the labs, booker, breath lab and fitness modules by root, and make `meganav.js` import its panel data lazily. Expected: Studio pages drop most of `fitness.js` (76 KB), `combolab.js` (40 KB), `swinglab.js` (34 KB), `booker.js` (30 KB), `breathrigs.js` (23 KB), the bulk of the 473 KB raw.
4. **Shrink the near-me list (`/fitness/guides/near-me`).** One section holds 7,420 nodes and 675 SVGs; the page HTML is 525 KB raw. The phone menu tap there measured 656 to 1,016 ms, mostly presentation delay from relaying out the whole page when `body.menu-open` sets `overflow: hidden`. Fix: icon sprite with `<use>`, `content-visibility: auto` per row, and consider rendering the first 20 rows with a "Show all" (a real button, no layout shift above it).
5. **Do not block LCP on the home page's CPU work (`/`).** LCP was 2.5 to 4.0 s with zero network latency, so the real-world figure is worse. The lede paints only after a 2-second long task made of the first style and layout of 5,844 nodes and 395 SVGs (the marquee alone is 1,027 nodes and 124 SVGs, the configurator 1,021 nodes). Fixes 2 and 3 cut that; also render the marquee logos as a sprite and give below-the-fold widgets `content-visibility: auto` per card.
6. **Split the CSS (fitness pages most).** `fitness.css` (243 KB raw) plus `studio.css` (181 KB raw) block every fitness page; 10% to 12% of it is used. First step: move map-only rules (`.nf-nr-*`) and lab-only rules (`.bl-*`, swing and combo labs) into their own files linked only on those pages.
7. **Make the Lead portrait load eagerly (`/agents/lead`).** It is the LCP element and carries `loading="lazy"`. Remove `loading="lazy"` from the first copy and add `fetchpriority="high"`.
8. **Self-host Geist and Geist Mono (every page).** Latin subsets total about 63 KB, one origin, one preload, metric-matched fallback. Then re-measure CLS with the font actually loading, which this sandbox could not do.
9. **Do not await the catalog for views that do not need it (every page).** Mount the fitness, labs, booker and phone menu code before `await Promise.all([loadJson(...)])`, or inline the 50 KB catalog only on pages that read it.
10. **Remove forced layouts at boot.** `device()` in `track.js` reads `innerWidth` during the first layout (276 ms at 4x on `/agents/lead`), and `check()` in `summary.js` calls `getBoundingClientRect()` on load and on every scroll (252 ms on `/`). Use `matchMedia('(max-width: 699px)')` and an `IntersectionObserver` on `#build` and `#final`.
11. **Set cache headers for `/assets/` (repeat visits).** Pending a check of what Vercel sends now.

## App translation

A native app shell that wraps these pages in a web view inherits every cost above, with less forgiveness: a web view is often given lower priority than a foreground browser tab, and the app is judged against native scrolling.

- **Ship assets in the bundle.** Fonts, modules and SVGs load from the app package, so the network part of LCP disappears and CPU becomes the whole story. Rules 2 to 6 matter more, not less.
- **Code splitting maps to screens.** Each route (Studio home, Crew, an agent page, Fitness, the map) becomes a screen that imports only its own modules. The `LAZY` table above is the start of that route table.
- **Hidden UI maps to native containers.** The mega nav becomes a native tab bar or drawer; build each panel's content when its tab is first opened, the same rule as fill-on-open.
- **Lists map to virtualised lists.** The near-me list is the case a native list view (recycled cells) exists for. On the web, `content-visibility: auto` per row is the closest match; in a native shell, render rows from data, not from 525 KB of HTML.
- **Animation budget.** Native apps pause animation when a view is off screen or the app is backgrounded; the scene governor (IntersectionObserver plus `visibilitychange`) gives the web pages the same behaviour, and reduced motion maps to the OS setting.
- **Haptics stay cheap.** `haptic()` in `assets/studio/haptics.js` should fire in the same frame as the visual response, before any tracking or data work, so the tap feels immediate in both the browser and a shell.
- **Measure in the shell too.** The same PerformanceObserver code runs inside a web view; the CDP throttling scripts apply to Android web views through remote debugging (unverified for any specific shell).

## Sources

Read 2026-11-30 (all as package files fetched through npm, because WebFetch hit its hourly limit and the sandbox proxy refused web.dev and nathanjsong.com):

- `web-vitals` 6.2.3 (Google Chrome team), `src/onLCP.ts`, `src/onINP.ts`, `src/onCLS.ts`, `src/onFCP.ts`, `src/onTTFB.ts` and `README.md`: thresholds, attribution fields (`timeToFirstByte`, `resourceLoadDelay`, `resourceLoadDuration`, `elementRenderDelay`, `inputDelay`, `processingDuration`, `presentationDelay`, `longAnimationFrameEntries`), reporting on `visibilitychange` to hidden, advice to self-host. https://www.npmjs.com/package/web-vitals
- `@mdn/browser-compat-data` 8.1.11, `data.json`: support versions quoted for content-visibility, contain-intrinsic-size, size-adjust, ascent-override, font-display, modulepreload, preload, preconnect, fetchpriority, LargestContentfulPaint, LayoutShift, PerformanceEventTiming, PerformanceLongAnimationFrameTiming, PerformanceLongTaskTiming, Scheduler.yield, checkVisibility. https://www.npmjs.com/package/@mdn/browser-compat-data
- `devtools-protocol` 0.0.1666840, `json/browser_protocol.json`: `Emulation.setCPUThrottlingRate` and `Network.emulateNetworkConditions` descriptions. https://www.npmjs.com/package/devtools-protocol
- `geist` 1.9.2 (Vercel), `dist/fonts/geist-sans/Geist-Variable.woff2` (69,488 bytes, weight axis 100 to 900), `dist/fonts/geist-mono/GeistMono-Variable.woff2` (71,212 bytes), `LICENSE.txt` (SIL Open Font License 1.1). Latin subset sizes measured with fontTools 4.67.0. https://www.npmjs.com/package/geist
- Chromium 153.0.8010.12 (Playwright), observed `PerformanceObserver.supportedEntryTypes`.

Could not read (listed so the next session can check them, not cited above): https://web.dev/articles/vitals, https://web.dev/articles/inp, https://web.dev/articles/optimize-lcp, https://web.dev/articles/cls, https://web.dev/articles/content-visibility, https://web.dev/blog/css-content-visibility-baseline, https://web.dev/articles/defining-core-web-vitals-thresholds, https://vercel.com/docs/headers/cache-control-headers, https://bugs.webkit.org/show_bug.cgi?id=277573 (title only seen in search: a Safari 18 regression with details and summary under `content-visibility: auto`; unverified).
