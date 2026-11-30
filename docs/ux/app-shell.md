# App shell: making nathanjsong.com app-ready

Research by agent `ux-app-shell`, 2026-11-30. The site is static HTML, CSS and ES modules on Vercel, and it
deploys many times a day. This file says what an installed web app (Home Screen on iPhone, install on Android),
an Android Trusted Web Activity and a Capacitor wrapper each need from the site, so the pages can go into an app
with as little rework as possible. It also explains why we do **not** add a service worker yet.

What shipped today is recorded in `docs/ux/app-shell-plan.md` (manifest, icons, per-page theme colour, head
tags). This file holds the rules and the research behind them. Where the two disagree, the sources here win.

---

## Rules

1. **One manifest at `/manifest.webmanifest`, linked from every generated page.**
   Why: Chrome's install criteria read `short_name` or `name`, `icons` with a 192px and a 512px icon,
   `start_url`, a `display` of `fullscreen`, `standalone`, `minimal-ui` or `window-controls-overlay`, and
   `prefer_related_applications` absent or false. The page must be HTTPS and the visitor must have tapped the
   page once and spent 30 seconds on it (web.dev install criteria). Safari 26 uses manifest icons when present.
   Check: `curl -s localhost:8765/manifest.webmanifest | node -e "JSON.parse(require('fs').readFileSync(0))"`
   parses; every page in `sitemap.xml` that comes from `partials/studio/head.html` has `link[rel=manifest]`.

2. **Keep `id`, `start_url` and `scope` stable forever.** `id` is `/`. Never change it.
   Why: the manifest `id` is the app's identity. iOS 16.4 and later uses it, with the app name, to tell installs
   apart and to sync Focus settings (WebKit, Web Push for Web Apps). Changing it makes a second, different app.
   Check: `git log -p manifest.webmanifest` shows `"id": "/"` never changed.

3. **Icons: separate `any` and `maskable` entries, never `"any maskable"` in one entry.**
   Why: a maskable icon carries padding so the OS can crop it to a circle or squircle; the same file used as
   `any` looks shrunken. The safe zone is a centred circle with a radius of 40 percent of the width (web.dev,
   maskable icons; MDN icons page cites the W3C 80 percent diameter). Always set `type` and exact `sizes`.
   Check: Chrome DevTools, Application, Manifest, Icons, tick "Show only the minimum safe area for maskable
   icons"; the N mark must stay whole. The SVG sources in `assets/studio/app/` are the source; never hand-edit
   the PNGs (see `edit-source-not-output`).

4. **Every generated page sets `<meta name="theme-color">` to its own top background.**
   Why: Chrome on Android tints its toolbar and the installed app's title bar from it. The value must match the
   colour under the header, or the bar looks like a seam. Today `themeColor()` in `tools/build-pages.mjs` fills
   `{{theme_color}}`: `#FBF5F6` studio, `#FAF6F2` fitness, the agent's `--j1` on agent pages.
   Caveat, verified on caniuse 2026-11-30: Safari on iOS 26.0 to 27.2 does **not** support `theme-color`
   (Safari 15 to 18.7 did). iOS 26 Safari tints its bars from the page instead, by default from the body
   background, and from a fixed-position element's background when one is showing (Ben Frain, iOS 26.1, a
   secondary source; WebKit bug 300965 is reported resolved, not verified). So on iPhone the real rule is:
   **`body` background and the sticky header background must be the same colour as the theme colour.**
   Check: on each page, `getComputedStyle(document.body).backgroundColor` equals the theme-color meta.

5. **Safe areas: every fixed or sticky edge element pads by its own `env(safe-area-inset-*)`, all four sides.**
   Why: `viewport-fit=cover` is already in the viewport meta, which tells iOS (and Chrome on Android from
   Chrome 135, edge to edge) that we draw under the notch, the home indicator and the gesture bar. With that
   promise made, any fixed bar without inset padding sits under system UI. Today `env(safe-area-inset-left)` and
   `-right` appear **zero** times in `assets/studio/*.css`, so in landscape on a notched iPhone the header and
   page gutters (16px under 600px wide, 24px above) sit inside the sensor area.
   Check: `grep -c 'safe-area-inset-left' assets/studio/studio.css` is at least 1; Playwright cannot emulate
   insets, so test once on a real iPhone in landscape, or in Xcode's Simulator.

6. **Bottom bars on Chrome Android: use the `calc()` offset, not padding that tracks the inset.**
   Why: Chrome 135+ on Android gives `safe-area-inset-bottom` a value that changes as its bottom bar slides, and
   adds `safe-area-max-inset-bottom`. Chrome's guide says setting `padding-bottom` to the dynamic inset causes
   layout thrashing, and Chrome stops sliding its bar away when it sees that pattern. It recommends padding by the
   **max** inset and moving `bottom` by the dynamic inset minus the max inset (Chrome edge-to-edge guide,
   2025-02-28). Several bars here pad by the dynamic inset (`.nf-bar`, `.pbar`, booker `.nav`, `.nf-nr-panel`).
   Check: grep `padding[^;]*env(safe-area-inset-bottom` in fixed elements; each should use the pattern below.

7. **Heights: `svh` for anything sized to the screen, `dvh` only for sheets that must track the toolbar, never
   bare `vh` on phones.**
   Why: `100vh` equals the large viewport, so on phones it is taller than what is visible while the toolbar is
   out. `svh` assumes toolbars shown, `lvh` assumes them hidden, `dvh` follows them. Supported since Chrome 108,
   Edge 108, Firefox 101, Safari 15.4. Dynamic values update throttled, not at 60fps, so `dvh` on a large block
   can jump (web.dev viewport units). The on-screen keyboard does not change any of these.
   Check: `grep -n '[0-9]vh' assets/studio/*.css` returns only rules inside desktop media queries.

8. **`overscroll-behavior: contain` on every scrolling panel inside a page (sheets, drawers, chat logs, menus);
   never on `html` or `body`.**
   Why: it stops scroll chaining, so reaching the end of a sheet does not scroll the page behind it (MDN). It
   works in Safari from 16.0 and Chrome from 65 (caniuse). Do not use it to kill pull-to-refresh: on iOS it
   does not disable pull-to-refresh (WebKit bug 275947, still open, confirmed on iOS 18 beta), and in an
   installed app pull-to-refresh is the only reload the visitor has.
   Check: each element with `overflow-y: auto` that is `position: fixed` or inside a dialog has `contain`.

9. **Never disable zoom to fix tap delay.** Keep `width=device-width, initial-scale=1` and no
   `user-scalable=no` or `maximum-scale`.
   Why: `width=device-width` alone removed the 300ms double-tap wait in Chrome 32 (2014) and iOS 9.3 (2016)
   (Chrome blog). Pinch zoom is an accessibility feature. `touch-action: manipulation` is still worth putting
   on fast-tap controls (steppers, pads, game buttons) because it stops double-tap zoom on that element only.
   Check: `grep -rn 'user-scalable\|maximum-scale' partials` returns nothing.

10. **No service worker until there is a written cache plan and a kill switch** (see Patterns, and the risk
    section). Chrome no longer needs one for install from the menu: it dropped that requirement in Chrome 108 on
    Android and 112 on desktop (Chrome blog, updated 2023-12-05), and the current web.dev criteria list none.
    Safari never needed one for Home Screen web apps (WebKit, Safari 26.0).
    Check: `grep -rn 'serviceWorker.register' assets partials` returns nothing until the plan is approved.

11. **Every page reachable inside the app must have a way back to `/`.**
    Why: `scope` is `/`, so `/resume`, `/galaxy`, `/btc` and the other demos open inside the standalone window,
    which has no browser back button or address bar. Those hand-edited pages have zero `href="/"` links today.
    Check: every `index.html` in the sitemap contains a link to `/` (header, footer, or a small "NJS Studio" pill).

12. **Links that leave nathanjsong.com open outside the app on purpose.**
    Why: out-of-scope navigation in a standalone app is handed to the browser in a way each platform decides
    (unverified per platform today). In a Capacitor shell it would otherwise load the third-party site inside
    our web view. Use `target="_blank" rel="noopener"` for cal.com, maps and client sites, and in Capacitor route
    them through `@capacitor/browser`.
    Check: `a[href^="http"]:not([href*="nathanjsong.com"])` all carry `target="_blank"`.

13. **Haptics only through `haptic()` in `assets/studio/haptics.js`.**
    Why: it is the one seam where a native shell swaps in real haptics (`window.njsNativeHaptic`). A direct
    `navigator.vibrate` call anywhere else becomes a silent no-op on iOS and a double buzz in the app.
    Check: `grep -rn 'navigator.vibrate' assets | grep -v haptics.js` returns nothing.

14. **Detect the app with `display-mode`, never with user-agent strings.**
    Why: `matchMedia('(display-mode: standalone)')` is the standard check; `navigator.standalone` is the old
    iOS-only flag (Apple archive, 2016). A Capacitor shell sets its own flag (`window.Capacitor`).
    Check: no `navigator.userAgent` tests for app mode in `assets/studio`.

15. **Status bar on iOS stays `default`.** `black-translucent` puts the page under the status bar, which would
    need `padding-top: env(safe-area-inset-top)` on `.top` and every full-screen sheet. Only switch after that
    padding exists (Apple archive: the style "has no effect unless standalone mode is enabled").
    Check: the meta in `head.html` reads `default` unless `.top` pads the top inset.

---

## Patterns

### Head tags

Already in `partials/studio/head.html`: viewport with `viewport-fit=cover`, `theme-color`, manifest link,
`apple-touch-icon`, `mobile-web-app-capable`, `apple-mobile-web-app-capable`, title `NJS`, status bar `default`.

On iOS and iPadOS 26 every site added to the Home Screen opens as a web app by default and the visitor can turn
"Open as Web App" off (WebKit, Safari 26.0), so `apple-mobile-web-app-capable` is harmless but no longer needed.

### Safe-area tokens in `studio.css`

Define once on `:root` so every component reads the same names:

```css
:root {
  --sa-t: env(safe-area-inset-top, 0px);
  --sa-r: env(safe-area-inset-right, 0px);
  --sa-b: env(safe-area-inset-bottom, 0px);
  --sa-l: env(safe-area-inset-left, 0px);
}
/* Gutters grow to clear the notch in landscape; on a phone held upright left and right are 0. */
.wrap { width: min(1200px, 100% - max(var(--gutter), var(--sa-l)) - max(var(--gutter), var(--sa-r))); }
.top { padding-inline: var(--sa-l) var(--sa-r); }
```

### Fixed bottom bar that plays well with Chrome's sliding bar and the iPhone home indicator

From Chrome's edge-to-edge guide, adapted. The bar is tall enough for the largest inset, and only `bottom`
moves (Chrome has a fast path for this exact `calc(env(...) - env(...))` shape, so no relayout).

```css
.nf-bar {
  --sa-max: env(safe-area-max-inset-bottom, 36px); /* fallback per the Chrome guide */
  position: fixed; left: 0; right: 0;
  padding: 10px max(14px, var(--sa-r)) calc(10px + var(--sa-max)) max(14px, var(--sa-l));
  bottom: calc(env(safe-area-inset-bottom, 0px) - var(--sa-max));
}
```

Safari does not know `safe-area-max-inset-bottom`, so it would take the 36px fallback and float the bar off
the edge on iPhones without a home indicator. Guard the offset so only browsers that know the max inset use it:

```css
.nf-bar { padding-bottom: calc(10px + env(safe-area-inset-bottom, 0px)); }  /* everyone, today's rule */
@supports (padding: env(safe-area-max-inset-bottom)) {
  .nf-bar { padding-bottom: calc(10px + env(safe-area-max-inset-bottom));
            bottom: calc(env(safe-area-inset-bottom) - env(safe-area-max-inset-bottom)); }
}
```

`@supports` may report true for an unknown `env()` name (unverified); test in Safari, and fall back to a class
set from JS by measuring a probe element if it does.

### Floating things (toast, the agent chat floater `.ac`)

```css
.toast { bottom: calc(24px + var(--bar-h) + env(safe-area-inset-bottom, 0px)); }
.ac    { right: calc(20px + env(safe-area-inset-right, 0px));
         bottom: calc(20px + env(safe-area-inset-bottom, 0px)); }
@media (max-width: 640px) {
  .ac { left: calc(12px + var(--sa-l)); right: calc(12px + var(--sa-r));
        bottom: calc(12px + var(--sa-b)); }
}
```

### Screen-sized boxes

```css
.nf-nr-map   { height: min(720px, calc(100svh - 150px)); }   /* was 100vh */
.summary-host{ max-height: 88dvh; }                          /* a sheet: track the toolbar */
.hero-fill   { min-height: 100svh; }                         /* never jumps while scrolling */
```


### Scroll containment for sheets

```css
.sheet { overflow-y: auto; overscroll-behavior: contain; }
```

### App-mode detection (one helper, add to `util.js` if needed)

```js
export const inApp = () =>
  (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) ||
  !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

// Mark the root once so CSS can adapt, for example to show a back pill on demo pages.
if (inApp()) document.documentElement.dataset.app = '1';
```

```css
[data-app] .app-back { display: inline-flex; }  /* hidden on the open web */
```

### Native haptics bridge for a Capacitor build

`haptics.js` already calls `window.njsNativeHaptic(kind)` first. Map the five kinds to Capacitor's API
(methods `impact`, `notification`, `selectionChanged`; `ImpactStyle` Light, Medium, Heavy; `NotificationType`
Success, Warning, Error; Capacitor docs v8):

```js
// shell-only file, loaded before /assets/studio/main.js inside the native app
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
window.njsNativeHaptic = (kind) => {
  if (kind === 'tick')   { Haptics.selectionStart(); return Haptics.selectionChanged(); } // selectionChanged alone does nothing (haptics.md)
  if (kind === 'tap')    return Haptics.impact({ style: ImpactStyle.Light });
  if (kind === 'select') return Haptics.impact({ style: ImpactStyle.Medium });
  if (kind === 'done')   return Haptics.notification({ type: NotificationType.Success });
  if (kind === 'warn')   return Haptics.notification({ type: NotificationType.Warning });
  return Haptics.impact({ style: ImpactStyle.Light });
};
```

This corrects the sketch in `app-shell-plan.md`, which maps `tap` and `tick` both to a light impact and leaves
`done` as an impact; the notification types are the ones the OS uses for success and warning.

### If a service worker is ever approved: the safe shape

Network first for HTML, no precache of pages, a fixed URL, and a kill switch that ships first.

```js
// /sw.js (fixed URL forever; never /sw-v2.js)
const RUNTIME = 'njs-rt-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== RUNTIME) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return; // never touch Supabase or fonts
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).catch(async () => (await caches.match('/offline')) || Response.error()));
  }
  // Everything else: let the browser and Vercel handle it. No asset caching until filenames are hashed.
});
```

Kill switch, kept in the repo next to it, deployed by replacing `sw.js` if anything goes wrong:

```js
// sw.js, emergency version: unregister and reload every open page
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));
```

Plus a header so `sw.js` itself is never held by a cache:

```json
{ "source": "/sw.js", "headers": [{ "key": "Cache-Control", "value": "no-cache" }] }
```

(Chrome 68 and later ignore HTTP caching when checking the service worker script, but scripts it pulls in with
`importScripts()` still obey it, per web.dev. The header costs nothing and covers other engines.)

---

## Risks of a service worker on a site that deploys often

The site deploys to production many times a day from several sessions, and no asset filename carries a hash
(`/assets/studio/studio.css`, `/assets/studio/main.js` and so on). Vercel serves static files with
`cache-control: public, max-age=0, must-revalidate` by default (Vercel docs, updated 2026-09-14), so today every
visit revalidates and every visitor sees the newest deploy. A service worker changes that.

1. **Stale pages after a deploy.** A new worker waits until no tab is controlled by the old one; a refresh does
   not count, because the old worker controls the page through the navigation (web.dev lifecycle). With a cache
   first strategy, a visitor who keeps a tab or the installed app open can see yesterday's site for days.
2. **Mixed versions.** `skipWaiting()` fixes the wait but lets a new worker serve a page that loaded under the old
   one, so some requests go through the old worker and later ones through the new (web.dev). Here that means new
   `main.js` modules importing old ones, or new HTML with old `studio.css`. ES module graphs break hard on this:
   a missing export throws and the whole page goes dead.
3. **Precache drift.** A precache list of 132 sitemap URLs (1,562 HTML files in the repo) and unhashed assets
   must be regenerated on every deploy; a missed entry pins an old file. There is no build step that hashes
   files today, so this would be new tooling.
4. **Versioned worker URLs trap people.** If the old worker serves a cached `index.html` that registers
   `/sw-v2.js`, the visitor never sees the new worker (web.dev warns against exactly this). Keep one URL forever.
5. **Third parties.** A careless fetch handler can cache Supabase `lead-intake` or `event-intake` responses or
   Google Fonts. Always return early for cross-origin requests and non-GET methods.
6. **It is hard to undo.** Removing the `register()` call does not remove an installed worker. Only shipping a
   replacement `sw.js` that unregisters does, which is why the kill switch must exist before the first worker.
7. **What we lose by waiting is small.** Install works without one (Chrome 108 and 112, Safari never needed one).
   Web Push on iOS needs a Home Screen app and the Push API with service workers (WebKit, iOS 16.4), so a worker
   becomes worth it only when Jay wants push notifications or a real offline page.

**Recommendation:** no worker now. If push or offline is wanted, first add content hashes to asset filenames in
`tools/build-pages.mjs` (then those files can take `max-age=31536000, immutable`, per Vercel's table), then ship
the network-first worker above with the kill switch committed alongside.

---

## PWA, Trusted Web Activity or Capacitor

| | Installed web app (PWA) | Trusted Web Activity (Android) | Capacitor (iOS and Android) |
|---|---|---|---|
| What it is | The site itself, added to the Home Screen or installed from Chrome | An Android app that opens the site full screen in the visitor's browser (Chrome 72+), over the Custom Tabs protocol | A native app whose web view runs HTML, CSS and JS, with plugins for native features |
| Who renders | The browser | The browser (same cookies and storage as the visitor's Chrome) | The platform web view (WKWebView on iOS; Apple 2.5.6 requires WebKit for apps that browse the web) |
| Needs from the site | Manifest, icons, HTTPS; nothing else on iOS 26 | Manifest (Bubblewrap reads it), `/.well-known/assetlinks.json` that matches the app's signing key; otherwise it shows a URL bar | The web files bundled in `webDir`; `server.url` (load the live site) is "not intended for use in production" per Capacitor's config docs |
| Updates | Every deploy, instantly | Every deploy, instantly (it is the live site) | Bundled files change only with a store release, unless a live-update service is added (not evaluated here) |
| Stores | None | Google Play | App Store and Google Play |
| Review risk | None | Low on Play (unverified for 2026 policy) | High on the App Store for a site with no app-only value: 4.2 wants "features, content and UI that elevate it beyond a repackaged website"; 4.2.2 says apps "shouldn't primarily be marketing materials, advertisements, web clippings, content aggregators or a collection of links" |
| Native haptics | Android vibration; iOS only the switch trick in `haptics.js` | Same as the browser | Real haptics through `@capacitor/haptics` and `njsNativeHaptic` |

App Store risk is high because the Studio pages market Jay's services, which 4.2.2 names. A Capacitor app makes
sense only with something the site cannot do: a signed-in client portal, fitness booking with push reminders, or
offline labs.

**Least-rework path:** stay a PWA now (done), add a TWA when Jay wants a Play listing (one file on the site),
and choose Capacitor only when there is an app-only feature to justify App Store review.

---

## Step by step for this repo

Wave 0, done today by the foundation build agent (see `app-shell-plan.md`): manifest, icons, head tags,
per-page `theme-color`, `data-haptic` attribute.

Wave 1, CSS safety for standalone mode (one wave, shared CSS, so run Mary's audit after):
1. Add the `--sa-*` tokens to `:root` in `assets/studio/studio.css`; apply left and right insets to `.wrap`
   and `.top`.
2. Add the bottom inset to `.toast` (`studio.css`) and `.ac` (`agent.css`).
3. Replace phone-facing `vh`: `.summary-host` `88vh` to `88dvh` (`studio.css`), `.nf-nr-map` `100vh` to
   `100svh` (`fitness.css`).
4. Move `.nf-bar`, `.pbar`, booker `.nav`, `.fm-mbar`, `.fb-mtabs` to the bottom-bar pattern, guarded as above.
5. `node tools/build-pages.mjs`, `node --test tests/studio/*.test.mjs`, `node tools/audit-mary.mjs http://localhost:8765`.

Wave 2, no dead ends inside the app:
6. Add a small "NJS Studio" home link to `/resume`, `/galaxy`, `/btc`, `/olesmoky`, `/molsoncoors`,
   `/funnels/gym-free-week` and the other hand-edited demos (shown always, or only under `[data-app]`).
7. Give external links `target="_blank" rel="noopener"`; add a test that greps generated pages for it.
8. Add the `inApp()` helper and `data-app` flag in `util.js` and `main.js`.

Wave 3, Android store (only if Jay wants Play):
9. `npm i -g @bubblewrap/cli`, `bubblewrap init --manifest=https://nathanjsong.com/manifest.webmanifest`,
   `bubblewrap build`, outside this public repo.
10. Publish `/.well-known/assetlinks.json` with the fingerprint of the key Play actually signs with (Play App
    Signing may use a different key than the local one, which is the common cause of the URL bar showing).

Wave 4, Capacitor (only with an app-only feature and Jay's OK, rule 2):
11. Add a build step that copies the generated pages and `assets/` into a `www/` folder (the `webDir`).
12. `npx cap init`, `npx cap add ios`, `npx cap add android`, in their own folder or repo, no secrets in this one.
13. Add the shell file with the haptics bridge, `@capacitor/browser` for external links, and status bar setup.
14. Build the app-only feature first, then submit.

Wave 5, service worker (only for push or offline):
15. Hash asset filenames in the build; give hashed files `immutable` caching in `vercel.json`.
16. Commit the kill-switch `sw.js` text in `docs/` first, then ship the network-first worker at `/sw.js` with
    `Cache-Control: no-cache`.

---

## What to fix on nathanjsong.com

Loaded at 390 x 844 and 320 x 844 (Playwright Chromium, mobile, touch) on `/`, `/plans`, `/crew`, `/fitness`,
`/fitness/guides/near-me`, `/fitness/book`, `/funnels/memorial/builder`, `/agents/lead`, `/resume`, `/work`.
No page scrolled sideways at either width. Manifest, apple-touch-icon and per-page theme colour are present on
every generated page (they were missing on the first run this morning and appeared after the foundation agent's
rebuild). Ranked by impact for app use:

1. **Demo pages are dead ends in standalone mode.** `/resume`, `/galaxy`, `/btc`, `/olesmoky`, `/molsoncoors`,
   `/funnels/gym-free-week` have no link to `/`. `/` and `/work` link to `/resume` in the same window. Inside
   the installed app there is no back button, so a visitor who opens one can only close the app.
2. **No left or right safe-area padding anywhere.** `viewport-fit=cover` is set on every generated page, but
   `safe-area-inset-left` and `-right` appear zero times in `assets/studio/*.css`. In landscape on a notched
   iPhone the header (`.top .wrap`, 16px gutter) and content gutters run under the sensor housing. Needs a
   device check to see how bad.
3. **Agent chat floater ignores the home indicator.** `.ac` sits at `bottom: 12px` under 640px wide
   (`assets/studio/agent.css` line 120) with no inset, on all nine agent pages. In the installed iPhone app the
   button sits on the home indicator strip.
4. **Toast ignores the bottom inset.** `.toast` is at `bottom: calc(24px + var(--bar-h))` (`studio.css` 463).
   On pages without a bar it can land in the home indicator area in standalone mode.
5. **Bottom bars pad by the dynamic inset.** `.nf-bar` (`fitness.css` 196), `.pbar` (`studio.css` 481),
   booker `.nav` (`booker.css` 217), `.nf-nr-panel` and others use `padding-bottom: ... env(safe-area-inset-bottom)`.
   Correct on iPhone, but on Chrome Android 135+ it is the pattern Chrome says causes thrashing.
6. **`vh` on phone-facing boxes.** `.summary-host` uses `max-height: 88vh` on phones (`studio.css` 474), so
   the plan summary sheet can run under the toolbar; `.nf-nr-map` uses `100vh` (`fitness.css` 1132; the phone
   rules below it already use `svh`, so this is only the mid-width range).
7. **Hand-edited pages** (`/resume`, `/galaxy`) lack `viewport-fit=cover` and a per-page theme colour match
   (resume has `#0c0f16`). Low impact; they inherit the app through scope.

---

## App translation

- **Header** (`.top`, sticky, 60px on phones) is the app's top bar. In standalone mode on iOS with the status bar
  `default`, it sits below the status bar; no change needed. If the status bar ever goes translucent, `.top`
  needs `padding-top: var(--sa-t)` and its height grows by that much.
- **Bottom bars** (`.nf-bar`, `.pbar`, booker `.nav`) are the app's action bars; keep one per page, 44px targets,
  inset padding as in Patterns. A native tab bar is not needed: the mega nav drawer is the app's menu.
- **Haptics** map one to one: tick to selection changed, tap to light impact, select to medium impact, done to
  success notification, warn to warning notification. Only `haptics.js` knows about the platform.
- **Pull to refresh** stays as the browser gives it. Do not block it; in standalone mode it is the only reload.
- **Links out** become system browser sheets in Capacitor (`@capacitor/browser`), new tabs on the web.

---

## Sources

All read 2026-11-30.

- Chrome for Developers, Revisiting Chrome's installability criteria (updated 2023-12-05):
  https://developer.chrome.com/blog/update-install-criteria
- web.dev, What does it take to be installable (undated): https://web.dev/articles/install-criteria.md.txt
- MDN, Web app manifest `icons`: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/icons
- web.dev, Adaptive icon support with maskable icons (undated): https://web.dev/articles/maskable-icon.md.txt
- WebKit, WebKit Features in Safari 26.0: https://webkit.org/blog/17333/webkit-features-in-safari-26-0/
- WebKit, Web Push for Web Apps on iOS and iPadOS (2023-02-16): https://webkit.org/?p=13878
- Apple Documentation Archive, Configuring Web Applications (updated 2016-12-12):
  https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html
- MDN, `<meta name="theme-color">`: https://developer.mozilla.org/en-us/docs/Web/html/reference/elements/meta/name/theme-color
- caniuse, theme-color meta tag: https://caniuse.com/meta-theme-color
- Ben Frain, iOS 26 Safari theme-color tab tinting with fixed position elements (2025-11-16, secondary):
  https://benfrain.com/ios26-safari-theme-color-tab-tinting-with-fixed-position-elements/
- Chrome for Developers, Chrome on Android edge-to-edge migration guide (2025-02-28):
  https://developer.chrome.com/docs/css-ui/edge-to-edge?hl=en
- web.dev, The large, small, and dynamic viewport units (updated 2022-11-29): https://web.dev/blog/viewport-units
- MDN, overscroll-behavior: https://developer.mozilla.org/en-us/docs/web/css/overscroll-behavior
- caniuse, CSS overscroll-behavior: https://caniuse.com/css-overscroll-behavior
- WebKit Bugzilla 275947, overscroll-behavior does not disable pull to refresh: https://bugs.webkit.org/show_bug.cgi?id=275947
- Chrome for Developers, 300ms tap delay, gone away: https://developer.chrome.com/blog/300ms-tap-delay-gone-away?hl=en
- web.dev, The service worker lifecycle: https://web.dev/articles/service-worker-lifecycle
- Vercel docs, Cache-Control headers (updated 2026-09-14): https://vercel.com/docs/caching/cache-control-headers
- Chrome for Developers, Trusted Web Activity overview (updated 2020-02-04):
  https://developer.chrome.com/docs/android/trusted-web-activity/overview/
- Chrome for Developers, Quick start to Trusted Web Activities (updated 2019-08-28):
  https://developer.chrome.com/docs/android/trusted-web-activity/quick-start
- Capacitor, Configuration (v3 docs, `server.url`): https://capacitorjs.com/docs/v3/config
- Capacitor, Haptics API (v8 docs): https://capacitorjs.com/docs/apis/haptics
- Apple, App Review Guidelines (PDF, no date shown): https://developer.apple.com/support/downloads/terms/app-review-guidelines/App-Review-Guidelines-English-UK.pdf

### Unverified

- Whether Chrome in 2026 still needs a fetch handler for the automatic install prompt (the 2023 blog says the
  prompt did; the current web.dev criteria list none). Check with DevTools, Application, Manifest, Installability.
- Safari's handling of `@supports` with `env(safe-area-max-inset-bottom)`.
- Exact iPhone safe-area inset values in landscape, and whether WebKit bug 300965 (theme tint) shipped in iOS 26.2.
- How each platform opens out-of-scope links from a standalone app in 2026, and edge swipe back in iOS standalone.
- Google Play policy for TWAs in 2026; live-update services for Capacitor.
- The Capacitor `server.url` warning was read in the v3 docs; the current v8 config page was not opened.
