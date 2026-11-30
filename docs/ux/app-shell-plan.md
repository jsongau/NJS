# App shell plan: what shipped, what is left

Written 2026-11-30 by the foundation build agent. The research behind it lives in `docs/ux/app-shell.md`
(written by the research agent; this file only records what was built).

## What shipped

1. **Web app manifest** at `/manifest.webmanifest`: name NJS Studio, short name NJS, `id`, `start_url` and
   `scope` all `/`, `display: standalone`, theme and background `#FBF5F6` (the studio `--bg`). Icons: 192 and
   512 (`purpose: any`) and a 512 maskable. No service worker, so nothing is cached and there is no offline mode.
2. **Icons** in `assets/studio/app/`, drawn from the N mark in the favicon (`partials/studio/head.html`) on a
   full-bleed `#121416` square:
   - `icon.svg` (mark at 0.86 scale) gives `icon-192.png`, `icon-512.png` and `apple-touch-icon.png` (180).
   - `icon-maskable.svg` (mark at 0.68 scale, inside the 80 percent safe circle) gives `icon-maskable-512.png`.
   - To regenerate: render each SVG with Playwright at the target size and screenshot it (the script used is not
     in the repo; any headless Chromium screenshot of the SVG at 192, 512 or 180 px square works). Change the
     SVGs, never the PNGs by hand.
3. **Head tags** in `partials/studio/head.html` (every generated page): `link rel=manifest`,
   `link rel=apple-touch-icon`, `mobile-web-app-capable`, `apple-mobile-web-app-capable` (kept for older iOS;
   Chrome only warns when it appears without `mobile-web-app-capable`), `apple-mobile-web-app-title` NJS,
   `apple-mobile-web-app-status-bar-style` default. `viewport-fit=cover` is unchanged.
4. **Per-page theme colour** through `{{theme_color}}`, filled by `themeColor()` in `tools/build-pages.mjs`:
   agent pages read their own `--j1` from `assets/studio/agent-themes.css` (lead `#F1F8F4`, offer `#F4F8FF` and
   so on, so a new agent block needs nothing extra), fitness pages `#FAF6F2`, every other page `#FBF5F6`.
   The hand-edited pages (`/resume`, demos, `/funnels/gym-free-week`) are not touched.
5. **Haptics everywhere**: `main.js` imports `mountHapticAttr` from `haptics.js`, so `window.njsHaptic` exists on
   every generated page. Any element with `data-haptic="tick|tap|select|done|warn"` buzzes on click (an empty or
   unknown value means tap). One delegated listener on `document`; only the nearest `[data-haptic]` fires; a
   disabled or `aria-disabled="true"` control stays quiet.
   - `haptic()` now drops a second call inside 60 ms, so a component that calls `haptic()` itself and also carries
     `data-haptic` still buzzes once (the first call wins, usually the component's own). Pick one, not both.
   - The hidden iOS switch used for the Safari tick now stops its synthetic click from bubbling, so it can no
     longer trip a page's own outside-click handlers (the phone menu closes on any outside click).

Checked in Chromium (Playwright, 390 px, touch): the manifest fetches as `application/manifest+json` from the
local server, all four icons load at their stated sizes, CDP `Page.getAppManifest` reports no errors and
`Page.getInstallabilityErrors` reports none, theme colour is right on `/`, `/fitness`, `/agents/lead`,
`/agents/numbers`, and a nested `[data-haptic]` tap with a component call produced exactly one vibration.

## Known gaps

- `tools/build-preview.mjs` needs `'haptics'` in `ORDER` (before `'fitness'`); without it the one-file preview
  and the catalog leak test fail. Not in this agent's files.
- iOS behaviour (Safari 26 opening Home Screen sites as web apps by default, manifest `display` honoured) was not
  re-read today: the WebKit and firt.dev pages hit a fetch limit. Treat as unverified until checked.
- Vercel's content type for `.webmanifest` was not checked on the live site. Browsers do not require a specific
  type, so no `vercel.json` header was added. Check with `curl -I https://nathanjsong.com/manifest.webmanifest`.
- No dark mode exists on the site, so there is one theme colour per page and no `media` variant.

## Capacitor steps left

1. Decide the shell: a remote-URL shell (`server.url` pointing at nathanjsong.com) keeps one codebase but Apple
   review can reject a thin wrapper; a bundled build (copy the static site into `webDir`) needs a build step
   that copies the generated pages and `assets/`.
2. `npm i @capacitor/core @capacitor/cli @capacitor/haptics`, then `npx cap init "NJS Studio" com.nathanjsong.app`
   and `npx cap add ios` and `npx cap add android`. Keep the native projects out of this public repo or in their
   own folder with no secrets.
3. Wire native haptics in one place, before `main.js` runs:
   `window.njsNativeHaptic = (kind) => Haptics.impact({ style: kind === 'tick' ? 'LIGHT' : kind === 'done' ? 'MEDIUM' : 'LIGHT' })`,
   with `Haptics.notification({ type: 'WARNING' })` for warn and impact Medium for select (tick needs `selectionStart()` once before `selectionChanged()`; see haptics.md).
   `haptics.js` already prefers `njsNativeHaptic` over the web fallbacks, and the 60 ms guard still applies.
4. Note that `haptic()` returns early unless `(pointer: coarse)` matches and reduced motion is off. Both hold in a
   phone web view; keep it that way.
5. Safe areas: pages already use `viewport-fit=cover`; audit fixed bars (header, `.ac` floater, bottom sheets)
   for `env(safe-area-inset-*)` padding inside the shell.
6. Icons and splash: feed `assets/studio/app/icon.svg` to `@capacitor/assets` to generate the native sets.
7. Links that leave the site (cal.com, maps) should open in the system browser (`@capacitor/browser`).
8. Store listing copy, privacy labels (the site sends funnel events with no personal data; say exactly that).
