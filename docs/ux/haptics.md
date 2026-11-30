# Haptics on the web and the same five kinds in a native app

The site already buzzes on phones through one helper, `assets/studio/haptics.js`, with five kinds (tick, tap, select,
done, warn). This doc pins down what actually works in browsers today (much less on iPhone than the code comments
claim), the exact native call each kind becomes in a Capacitor shell, and which taps on nathanjsong.com get which kind.

Researched and audited 2026-11-30. Browser claims name versions. Anything not read in a primary source today is marked
**unverified**.

## What is true today (read this before the rules)

| Platform | What works | Source |
|---|---|---|
| Chrome for Android, Samsung Internet, Opera Android, Android WebView | `navigator.vibrate(ms or [on, off, on...])`. Chrome 32+. Since Chrome 60 (Opera 47, WebView 60) it needs a user gesture, else it returns `false`. Not in cross-origin iframes since Chrome 55. Durations only, no strength. | MDN browser-compat-data `api.Navigator.vibrate` |
| Firefox for Android | `navigator.vibrate` exists and returns `true`, but nothing vibrates (79+, disabled over abuse). | same |
| Firefox desktop | Removed in 129. | same |
| Safari macOS and iOS, all iOS browsers | No Vibration API at all (`version_added: false`). | same |
| Safari iOS, `<input type="checkbox" switch>` | The switch control shipped in Safari 17.4. Toggling it plays a system haptic on iPhone. The haptic on a *click* (as opposed to a drag) landed in WebKit 276727@main on 2024-03-27, after 17.4 shipped, so the first release with tap haptics is Safari 18 (**inferred** from the commit date; the release note was not readable today). Since WebKit 288403@main (2025-01-03) it needs user activation. Since WebKit 313638@main (2026-05-20, landed on the safari-7624 branch) a script `label.click()` no longer counts: "untrusted click events on label elements" stopped becoming trusted clicks on the switch. So a **hidden switch clicked from script, which is what `haptics.js`, `fitness.js` history and `assets/funnels/haptics.js` all do, gives no haptic on a Safari built after that fix.** Which public Safari 26.x first carries it: **unverified**. | WebKit commits de5133f289, a81bf20129, dfb3971bb0, fc1ef83eae (messages read via the GitHub API) |
| The one iOS web route left | A real finger on a real switch or on a `<label>` tied to one. A transparent label laid over a control, wired to a hidden switch, still forwards the finger's trusted tap (the approach `ios-haptics` 3.x takes). It gives one fixed light tick per tap, before your handler runs, so it cannot say done or warn and cannot depend on the outcome. That it still ticks on current iOS 26 is the package author's claim, **unverified on a device here**. | npm `ios-haptics` 3.3.0 README and source |
| Capacitor `@capacitor/haptics` (9.0.0 on npm today) | `impact({ style: LIGHT / MEDIUM / HEAVY })`, `notification({ type: SUCCESS / WARNING / ERROR })`, `vibrate({ duration })`, `selectionStart()`, `selectionChanged()`, `selectionEnd()`. Defaults: impact HEAVY, notification SUCCESS, vibrate 300 ms. `selectionChanged()` does nothing unless `selectionStart()` ran first, on iOS, Android and web. | plugin README and source (`web.ts`, `Haptics.java`, `Haptics.swift`) |
| Capacitor on iOS | Maps straight onto UIKit: `UIImpactFeedbackGenerator(style:)`, `UINotificationFeedbackGenerator`, `UISelectionFeedbackGenerator` (prepared in `selectionStart`). | `ios/Sources/HapticsPlugin/Haptics.swift` |
| Capacitor on Android | Does **not** use Android's system haptics. It plays fixed `Vibrator` waveforms: LIGHT 50 ms at amplitude 110, MEDIUM 43 ms at 180, HEAVY 60 ms at 255, selection 100 ms at 100, SUCCESS 35 on, 65 off, 21 on, ERROR 27 off, 45 on, 50 on at 250. WARNING lists amplitude 255 for every segment, so it plays as one unbroken ~210 ms full-strength buzz. Needs the `VIBRATE` permission (the plugin adds it). | `HapticsImpactType.java`, `HapticsNotificationType.java`, `HapticsSelectionType.java`, manifest |
| Android system haptics | `View.performHapticFeedback(HapticFeedbackConstants.X)`. These follow the user's touch feedback setting and the device's tuned effects. Useful constants: `CLOCK_TICK`, `VIRTUAL_KEY`, `KEYBOARD_TAP`, `CONTEXT_CLICK`, `LONG_PRESS`, `CONFIRM` and `REJECT` (API 30), `TOGGLE_ON`, `TOGGLE_OFF`, `SEGMENT_TICK`, `SEGMENT_FREQUENT_TICK`, `GESTURE_THRESHOLD_ACTIVATE`, `DRAG_START` (API 34). `ViewCompat.performHapticFeedback` in androidx.core falls back for older phones (below 34: SEGMENT_TICK and TOGGLE_ON become CONTEXT_CLICK, SEGMENT_FREQUENT_TICK and TOGGLE_OFF become CLOCK_TICK; below 30: CONFIRM becomes VIRTUAL_KEY, REJECT becomes LONG_PRESS). Since Android 13 only privileged apps may ignore the user's setting. | AOSP `HapticFeedbackConstants.java`, androidx `HapticFeedbackConstantsCompat.java`, `ViewCompat.java` |

The W3C Vibration spec: `false` without sticky activation or when the page is hidden, a running pattern stops when
visibility changes, at most 10 entries of at most 10000 ms each (editor's draft), and a new call replaces a running one.

What the platform guides say (Apple HIG "Playing haptics"; Android "Haptics design principles"):

- Apple: use system patterns "according to their documented meanings" (notification = the outcome of a task, impact =
  "a view snaps into place", selection = "values of a UI element are changing"); keep "a clear, causal relationship
  between each haptic and the action that causes it"; complement visual and audio feedback; "Avoid overusing haptics";
  prefer short haptics for discrete events; "Make haptics optional. Let people turn off or mute haptics".
- Android: "Given the choice of buzzy haptics or no haptics for touch feedback, choose no haptics"; avoid legacy
  one-shot vibrations (`createOneShot`, `Vibrator.vibrate(long)`); "A good keyclick haptic feedback signal should last
  between 10 to 20 milliseconds"; frequent events "very subtle", important ones (submitting a form) stronger; use
  `HapticFeedbackConstants` where one fits, "particularly valuable as an accessibility consideration".

## Rules

1. **Every haptic goes through `haptic(kind)` from `assets/studio/haptics.js`.** Why: one place to tune, and one
   hook (`window.njsNativeHaptic`) for the app. Check: `grep -rn "navigator.vibrate\|fmHaptic\|buzz(" assets partials`
   returns only `haptics.js` (and, until it is merged, `assets/funnels/haptics.js`).
2. **A haptic answers a finger, never a clock.** Fire it inside the handler of a real `click`, `pointerdown`,
   `pointerup`, `change` or `input` event, or during a drag the finger is making. Never from `requestAnimationFrame`,
   a timer, an auto-play loop, `IntersectionObserver` or page load. Why: Apple asks for "a clear, causal relationship"
   between a haptic and its action; Chrome and WebKit also refuse it without activation. Check: the audit script
   reports zero calls in the idle and scroll-only phases.
3. **One tap, one haptic.** Why: two buzzes for one press reads as an error. `haptic()` drops a second call inside
   60 ms, but handlers that fire 100 to 400 ms apart (a click handler, then a redraw that calls again) still double up.
   Check: the audit lists no "multi" rows on Android.
4. **Use the lightest kind that fits; decoration gets none.** Hover, scroll, page open, an animation ending, a
   carousel drifting, a map pan: none. Why: frequent haptics stop meaning anything and drain the user's attention.
   Check: count kinds per page; `tick` and `tap` should outnumber `select`, and `done` should be rare.
5. **`done` only when something the visitor asked for actually finished** (form sent, link copied, page downloaded,
   a set of reps completed). Never for "you opened a panel". Why: success feedback maps to a system notification
   haptic in the app; overuse makes the real success feel like noise.
6. **`warn` only for a refusal or a failure the visitor must fix** (missing field, send failed, limit hit). Not for a
   destructive action they chose on purpose (removing a section), and not for a missed beat in a practice game. Why:
   warning feedback is the firmest pattern the app has; it should mean "look here".
7. **The haptic fires after the state changed, with the visible change in the same frame.** Why: feel and sight must
   agree; a haptic for a refused action that still shows success confuses. Check: in code, `haptic()` sits next to
   the DOM update, after any validation.
8. **Honour the visitor.** `haptic()` already returns early without `(pointer: coarse)` and with
   `prefers-reduced-motion: reduce`. Keep both. Why: reduced motion is the closest signal the web has to the iOS
   "System Haptics" switch, and mice do not vibrate.
9. **Never promise iPhone haptics in copy or comments.** Why: from the WebKit 313638@main fix on, the script path is
   dead; even before it, it was one fixed tick. Check: comments in `haptics.js`, `MARY-MEMORY.md` and session docs say
   "Android browsers buzz; iPhone Safari only ticks on a real switch; the app gets full haptics".
10. **Real on/off switches use a real switch.** For a true binary setting (`role="switch"` buttons on the agent pages
    and the memorial funnel), prefer `<label><input type="checkbox" switch> ...</label>`. Why: Safari 18 and later
    plays the system haptic on a real tap for free, it is the right semantics, and it maps to `UISwitch` and
    `TOGGLE_ON`/`TOGGLE_OFF` later. Check: the control is focusable, `:checked` drives the look, 44px tall.
11. **Ticks follow detents, not pixels.** A slider or ruler ticks once per stop it lands on, never per `input` event
    with an unchanged value. Why: Android `SEGMENT_FREQUENT_TICK` and iOS selection feedback are built for this.
    Check: `agentpage.js` pattern, which compares the last value, is the model.
12. **Keep each kind's Android web pattern short and inside the spec limits.** `tick` and `tap` single pulses,
    `select`, `done`, `warn` three entries or fewer, total under 150 ms. Why: long patterns feel like a phone call and
    are cut off by the next tap anyway. Check: `PATTERN` in `haptics.js`.
13. **Single pulses are 10 to 20 ms.** Android's guidance puts a good key click there; 6 ms may not be felt on a weak
    motor (**unverified** per device). Check: `PATTERN.tick` and `PATTERN.tap` in that range, and on a real phone
    the five kinds are told apart.
14. **No haptic without a visible or audible twin.** Why: most visitors (every iPhone in a browser, every desktop)
    feel nothing, so the haptic can only ever reinforce. Check: each `haptic()` call sits beside a state change a
    screen reader also announces.
15. **In the app, never call `Haptics.vibrate()` and never use `ImpactStyle.Heavy`.** Why: `vibrate` is a raw
    300 ms buzz (on iOS it plays the alert vibration), and Heavy is a "large object" collision this site never has.
16. **Haptics can be switched off.** Apple: "Make haptics optional." On the web, reduced motion is the switch today;
    in the app, add a Vibration setting that `njsNativeHaptic` reads. Check: one place turns every haptic off.

## Patterns

### 1. The helper with the iOS path made honest

The current `haptics.js` is close. Three changes make it truthful and app ready, without breaking any caller:

```js
// assets/studio/haptics.js (proposed shape; same exports)
const PATTERN = { tick: 10, tap: 14, select: [12, 40, 16], done: [16, 50, 24], warn: [30, 60, 30] };
const GAP = 60;
let last = 0;

const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function haptic(kind = 'tap') {
  if (!PATTERN[kind]) kind = 'tap';
  if (typeof window.njsNativeHaptic === 'function') {   // the app decides for itself (system settings apply)
    try { window.njsNativeHaptic(kind); } catch (e) {}
    return;
  }
  if (!coarse() || calm()) return;
  const now = performance.now();
  if (now - last < GAP) return;
  last = now;
  try { if (navigator.vibrate) navigator.vibrate(PATTERN[kind]); } catch (e) {}
  // iPhone Safari: nothing to call. A script-driven switch click stopped producing a haptic in WebKit 313638@main.
  // For a real tap tick on iOS, mark the control with data-haptic-ios (pattern 2).
}
```

The native branch sits above the `coarse`/`calm` gate because in the shell the OS haptic setting is the real switch,
and an iPad with a keyboard reports `pointer: fine` while the visitor still taps the screen.

Delete the hidden-switch code with the comment fix: it still ticks only on Safari builds from before the WebKit fix,
toggles a hidden control on every tap, and keeps alive a promise that no longer holds. Add pattern 2 where an
iPhone tick really matters.

### 2. The only iOS web tick that survives: a label over the control

```js
// Opt-in, per control: <button data-haptic-ios>...</button>. Adds one transparent label wired to a hidden switch.
export function armIosTick(el) {
  if (!/iPhone|iPad/.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform))) return;
  if (el.querySelector(':scope > .hx-ios')) return;
  const l = document.createElement('label');
  l.className = 'hx-ios'; l.setAttribute('aria-hidden', 'true');
  const i = document.createElement('input');
  i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1;
  i.addEventListener('click', (e) => e.stopPropagation()); // the forwarded click must not run the button twice
  l.append(i); el.append(l);
}
```

```css
[data-haptic-ios] { position: relative; }
.hx-ios { position: absolute; inset: 0; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.hx-ios input { position: absolute; width: 1px; height: 1px; margin: 0; visibility: hidden; }
```

Limits: one light tick on every tap of that control, whatever the outcome; a `<label>` inside a `<button>` is not
valid HTML (it works in browsers but fails a validator); a label over a link changes what long press shows. Use it
on two or three controls at most (the hit-the-bag pad, the breath pad, the ruler stops), never site wide.

### 3. A real switch for a real setting

```html
<label class="sw">
  <input type="checkbox" switch data-haptic="tap" checked>
  <span>Agent is on</span>
</label>
```

```css
.sw { display: inline-flex; align-items: center; gap: .6rem; min-height: 44px; cursor: pointer; }
.sw input { inline-size: 3rem; block-size: 1.75rem; accent-color: var(--signal); }
.sw input:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
```

Browsers without `switch` show a checkbox, which is still correct. `data-haptic="tap"` covers Android; iOS ticks by
itself on the real tap.

### 4. Detents on a range input

```js
let lastStop = null;
range.addEventListener('input', () => {
  if (range.value === lastStop) return;
  const crossed = lastStop !== null && (Number(lastStop) <= 5) !== (Number(range.value) <= 5);
  lastStop = range.value;
  haptic(crossed ? 'select' : 'tick');   // a tick per stop, a firmer one where the scale changes kind
});
```

### 5. Haptic after the outcome and never before

```js
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!valid()) { showError(); haptic('warn'); return; }
  const ok = await send();
  if (ok) { showDone(); haptic('done'); } else { showRetry(); haptic('warn'); }
});
```

The `done` fires after an `await`. Chrome allows it (sticky activation lasts for the page). In the app it always works.

### 6. Audit script

`/tmp/claude-0/-home-claude/bde70b8b-1c5f-5aca-b29d-c856cd7fe914/scratchpad/fan20/ux-haptics/audit.cjs` (Playwright, touch, 390 px): an init script wraps
`Navigator.prototype.vibrate` (Android pass) or deletes it and logs clicks on any element holding `input[switch]`
(iPhone pass); then 3.5 s idle, six scroll steps, and taps on up to 40 controls in `main`, 400 ms apart. Fail on any
call while idle or scrolling, and on more than one call per tap.

## What to fix on nathanjsong.com

Found by reading every call site at 19:00 to 19:30 UTC on 2026-11-30 and by the audit above on the local server
(390 px, touch emulation, Chromium, Android-like and iPhone-like passes). Haptic wiring does not depend on width, so
the 320 px pass was skipped. Other agents were converting files to `haptic()` while this ran, so re-run the audit
after their wave lands.

1. **iPhone gets nothing, and the code says otherwise.** `haptics.js` comments ("Safari 17.4 and later answers a
   switch flip"), `assets/funnels/haptics.js` ("iOS 18+"), `docs/MARY-MEMORY.md` (2026-11-24 entry, "Safari 17.4") and
   `docs/session-2026-11-24-near-me-home-gyms.md` all promise an iPhone tick from a script click. WebKit 313638@main
   ended that. Fix: rule 9 wording, pattern 1, optional pattern 2.
2. **The Breath Lab plays haptics from its animation loop.** `assets/studio/breathlab.js`, the frame step:
   `if (st.t >= dur) { ...; haptic('tick'); if (st.phase === 0) endRep(); }`. It ticks on every breath phase change,
   including in Watch mode when nobody is touching the screen (breaks rule 2). And because `endRep()` runs in the same
   frame, its score haptic (`select` for on the breath, `tap` for good, `warn` for off) lands inside the 60 ms gap and
   is always dropped. Fix: tick on phase change only while `st.hold` or `st.moved` is true and Watch is off; play the
   score haptic instead of the tick on the rep boundary; change the miss from `warn` to none (rule 6).
3. **Two haptic systems.** `assets/funnels/haptics.js` defines `window.fmHaptic` with its own kinds (`tap`, `pick`,
   `done`, `warn`), its own patterns (`tap` 8 ms, `done` `[14,40,22,40,30]`) and no 60 ms gap. The builder also calls
   `hap('tick')`, a kind `fmHaptic` does not know (falls back to 8 ms). Fix: load `/assets/studio/haptics.js` as a
   module on the three funnel pages, alias `window.fmHaptic = (k) => window.njsHaptic(k === 'pick' ? 'select' : k)`,
   and delete the funnel helper.
4. **The funnel helper double-buzzes.** It listens to every button click in `.fm-root` at capture time and the page
   scripts call `fmHaptic` again. Audit, Android pass: `/funnels/memorial/behind/` five tabs (Funnel map, Meta ads, CRM
   pipelines, Automations, Reporting) each fired `8 | 8`; "Pick what I'd start with" fired `8 | [14,40,22,40,30]`;
   `/funnels/memorial/` "Why this chart?" fired `select | 8`. iPhone pass: 34 of 40 taps on `/behind/` and 22 of 33 on
   `/funnels/memorial/` produced two or more switch clicks. Fix: drop the capture listener, use `data-haptic` on the
   buttons that need one, and let explicit calls handle outcomes.
5. **Near-me map: some taps buzz two or three times.** Android pass on `/fitness/guides/near-me/`: "Drop a pin"
   `10 | 10 | 10`, "Filters" `select | tap`, the Everything tile `6 | select`, the Running and HIIT tile and the Club
   Studio Corona home button `select | select`. The calls land more than 60 ms apart (a click handler, then a redraw
   or a second listener). Fix: find the second caller per control and remove it (rule 3).
6. **The map buzzes on drag.** `fitness.js`: `st.map.on('dragstart', () => { ... haptic('tick'); deck(false); })`.
   Folding the deck is a side effect of panning, not a choice. Fix: none (rule 4).
7. **Same component, different feel.** The region chips under the 12-pack ("Brea North OC", "Rancho Santa Margarita
   South OC", "Corona Inland Empire"), the pack-stage place picks (`.pk-pick`), the level ladder (`.nf-lv`), the focus
   picker (`.nf-fbtn`) and the hit-the-bag pad on `/fitness/` were silent in both passes, while the near-me home-gym
   buttons and tiles use `select`. On `/`, the made-up-business tiles (`.ml-tile`) tap but the plan tabs (All work,
   Basic, Premium, Partner) and the layout toggles (Compact, Full) are silent. Fix: apply the usage table below.
8. **The remove action warns.** `assets/funnels/builder/app.js` `remove(i)` calls `hap('warn')`, though the visitor
   chose to remove and an undo toast follows. Fix: `tap` (rule 6).
9. **6 ms ticks.** `PATTERN.tick` is 6 ms and the ruler stops all used it in the audit, under Android's 10 to 20 ms
   key-click range. Fix: 10 ms, then feel it on a real phone (rule 13).
10. **Two app-shell docs wire the native side wrong.** `docs/ux/app-shell-plan.md` step 3 maps `select` to
    `Haptics.selectionChanged()` alone and `tick` to a light impact; `docs/ux/app-shell.md` maps `tick` to
    `Haptics.selectionChanged()` alone. Without `selectionStart()` that call does nothing on iOS or Android. Fix: use
    the one mapping in App translation and point both docs at it.
11. **No way to turn haptics off except reduced motion.** Apple asks for haptics to be optional. Fine for the web
    today; the app needs a setting (rule 16).

## Usage table

Which kind each UI event on this site gets. "None" is a rule, not a gap.

| UI event | Kind | Examples on the site |
|---|---|---|
| Ruler, slider or stepper lands on a new stop | `tick` | near-me distance ruler, agent page range inputs, funnel `fm-rng` |
| Next or previous item in a set the visitor steps through | `tick` | place card step arrows, carousel dots tapped, Breath Lab phase change while the visitor is holding |
| Sheet dragged past its close point, a details row opened | `tick` | near-me bottom sheet, phone menu `summary` |
| Button that opens, closes or navigates inside the page | `tap` | Filters, expand map, open the chat floater, a menu caret, Show more, close a card |
| Tab or segmented choice that swaps a pane | `tap` | funnel behind tabs, builder Sections/Preview/Edit, plan tabs on `/`, level ladder |
| Day or time chip in the call panel | `tap` | `.cb-day`, `.cb-time` |
| Chip or tile that filters or changes what the list or preview shows | `select` | near-me kind, region, brand tiles; sort change; template pick; palette or font pick; region chips under the 12-pack; focus picker |
| A verdict or result revealed by a choice | `select` | madlib result, a perfect breath rep, fit check answer |
| A real on/off switch flipped | `tap` (Android web); native `TOGGLE_ON`/`TOGGLE_OFF` later | agent on switches, Veteran family, Nathan's commentary |
| Form sent, link copied, file downloaded, all moves done, a set finished | `done` | call request sent, builder Share link and Download, Breath Lab move complete, swing lab ready card |
| Form refused or send failed | `warn` | call panel missing time, name or email; network failure; 429 limit |
| Hover, focus, scroll, page load, section enters view, auto-play loop, animation end, map pan or zoom, link to another page, a practice miss, a destructive action the visitor chose | none | |

## App translation

### The one mapping for Capacitor 9

Put this in the shell, before `main.js` runs. It is the only place native haptics are called.

```js
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

let selecting = false, idle = 0;
const tick = async () => {
  if (!selecting) { selecting = true; await Haptics.selectionStart(); }   // prepares UISelectionFeedbackGenerator
  await Haptics.selectionChanged();
  clearTimeout(idle);
  idle = setTimeout(() => { selecting = false; Haptics.selectionEnd(); }, 800); // release the generator when ticks stop
};

window.njsNativeHaptic = (kind) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; // keep only if Jay wants the site rule in the app
  switch (kind) {
    case 'tick':   return tick();
    case 'tap':    return Haptics.impact({ style: ImpactStyle.Light });
    case 'select': return Haptics.impact({ style: ImpactStyle.Medium });
    case 'done':   return Haptics.notification({ type: NotificationType.Success });
    case 'warn':   return Haptics.notification({ type: NotificationType.Warning });
    default:       return Haptics.impact({ style: ImpactStyle.Light });
  }
};
```

| Kind | Capacitor call | iOS underneath | Android with Capacitor | Android system constant (better, needs a small plugin) |
|---|---|---|---|---|
| `tick` | `selectionStart()` once, then `selectionChanged()` | `UISelectionFeedbackGenerator.selectionChanged()` | 100 ms at amplitude 100 (heavy for a tick) | `SEGMENT_FREQUENT_TICK` (34+), falls back to `CLOCK_TICK` |
| `tap` | `impact({ style: LIGHT })` | `UIImpactFeedbackGenerator(.light)` | 50 ms at 110 | `VIRTUAL_KEY` (or `KEYBOARD_TAP`) |
| `select` | `impact({ style: MEDIUM })` | `UIImpactFeedbackGenerator(.medium)` | 43 ms at 180 | `SEGMENT_TICK` (34+), falls back to `CONTEXT_CLICK` |
| `done` | `notification({ type: SUCCESS })` | `UINotificationFeedbackGenerator .success` | 35 on, 65 off, 21 on | `CONFIRM` (30+), falls back to `VIRTUAL_KEY` |
| `warn` | `notification({ type: WARNING })` | `UINotificationFeedbackGenerator .warning` | one ~210 ms full buzz (plugin bug) | `REJECT` (30+), falls back to `LONG_PRESS` |
| switch on, off | `impact({ style: LIGHT })` | the native `UISwitch` plays its own | 50 ms at 110 | `TOGGLE_ON`, `TOGGLE_OFF` (34+) |

Not used, on purpose: `ImpactStyle.Heavy`, `NotificationType.Error` (the site has no hard failure that `warn` does
not cover; add an `error` kind only if a real one appears), `Haptics.vibrate()`.

### Android: prefer system haptics

Capacitor's Android side ignores the phone's touch feedback setting and plays its own waveforms (and its WARNING is
one long buzz). A twenty-line local plugin gives the tuned system effects instead:

```java
// android/app/src/main/java/com/nathanjsong/app/NjsHapticPlugin.java
@CapacitorPlugin(name = "NjsHaptic")
public class NjsHapticPlugin extends Plugin {
  @PluginMethod public void play(PluginCall call) {
    final int c;
    switch (call.getString("kind", "tap")) {
      case "tick":   c = HapticFeedbackConstantsCompat.SEGMENT_FREQUENT_TICK; break;
      case "select": c = HapticFeedbackConstantsCompat.SEGMENT_TICK; break;
      case "done":   c = HapticFeedbackConstantsCompat.CONFIRM; break;
      case "warn":   c = HapticFeedbackConstantsCompat.REJECT; break;
      case "on":     c = HapticFeedbackConstantsCompat.TOGGLE_ON; break;
      case "off":    c = HapticFeedbackConstantsCompat.TOGGLE_OFF; break;
      default:       c = HapticFeedbackConstantsCompat.VIRTUAL_KEY;
    }
    getActivity().runOnUiThread(() -> { ViewCompat.performHapticFeedback(getBridge().getWebView(), c); call.resolve(); });
  }
}
```

Then in the shell: `Capacitor.getPlatform() === 'android' ? NjsHaptic.play({ kind }) : <the iOS switch above>`.
`ViewCompat.performHapticFeedback` applies the API fallbacks listed in the first table. Register the plugin in
`MainActivity` (Capacitor's custom plugin steps; not re-read today, **unverified** for Capacitor 9).

### Other native notes

- Calls are fire and forget: never `await` one before updating the screen. If `tap` feels late on a device, a
  custom plugin can `prepare()` the impact generator on `pointerdown` (Capacitor prepares only the selection one).
- Without `njsNativeHaptic`, an Android web view still has `navigator.vibrate`; an iOS WKWebView has no web path.
- A native rewrite keeps the same five kinds: Compose `HapticFeedbackType.SegmentFrequentTick`, `VirtualKey`,
  `SegmentTick`, `Confirm`, `Reject` (read in androidx source); SwiftUI `.sensoryFeedback` equivalents are
  **unverified** today.

## Sources

All read 2026-11-30.

- Apple HIG, Playing haptics (Markdown version): https://developer.apple.com/design/human-interface-guidelines/playing-haptics.md
- Android Developers, Haptics design principles: https://developer.android.com/develop/ui/views/haptics/haptics-principles
- WebKit blog, An HTML switch control (Safari 17.4; `appearance: none`; no haptics mentioned): https://webkit.org/blog/15054/an-html-switch-control/
- MDN browser-compat-data, `api/Navigator.json`, `vibrate` entry: https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Navigator.json
- W3C Vibration API editor's draft source: https://raw.githubusercontent.com/w3c/vibration/gh-pages/index.html
- WebKit commit de5133f289, "Add <input type=checkbox switch> iOS haptic feedback" (2023-12-08), and a81bf20129, "Allow for <input type=checkbox switch> haptic feedback on click" (2024-03-27, 276727@main), messages via GitHub API search: https://github.com/WebKit/WebKit/commit/a81bf20129
- WebKit commit dfb3971bb0, "Haptic feedback for <input type=checkbox switch> should require user activation" (2025-01-03, 288403@main, bug 285120): https://github.com/WebKit/WebKit/commit/dfb3971bb0
- WebKit commit fc1ef83eae, "Haptic feedback for <input type=checkbox switch> can be triggered with a programmatic click on an associated label" (2026-05-20, 313638@main, bug 309082): https://github.com/WebKit/WebKit/commit/fc1ef83eae
- Capacitor Haptics README: https://raw.githubusercontent.com/ionic-team/capacitor-haptics/main/README.md
- Capacitor Haptics web fallback: https://raw.githubusercontent.com/ionic-team/capacitor-haptics/main/src/web.ts
- Capacitor Haptics iOS: https://raw.githubusercontent.com/ionic-team/capacitor-haptics/main/ios/Sources/HapticsPlugin/Haptics.swift
- Capacitor Haptics Android: https://raw.githubusercontent.com/ionic-team/capacitor-haptics/main/android/src/main/java/com/capacitorjs/plugins/haptics/Haptics.java and the `arguments/HapticsImpactType.java`, `HapticsNotificationType.java`, `HapticsSelectionType.java` files beside it, plus `android/src/main/AndroidManifest.xml`
- npm registry, `@capacitor/haptics` latest (9.0.0): https://registry.npmjs.org/@capacitor/haptics/latest
- AOSP `HapticFeedbackConstants.java`: https://raw.githubusercontent.com/aosp-mirror/platform_frameworks_base/main/core/java/android/view/HapticFeedbackConstants.java
- androidx `HapticFeedbackConstantsCompat.java` (API fallbacks): https://raw.githubusercontent.com/androidx/androidx/androidx-main/core/core/src/main/java/androidx/core/view/HapticFeedbackConstantsCompat.java
- androidx `ViewCompat.java` (`performHapticFeedback`): https://raw.githubusercontent.com/androidx/androidx/androidx-main/core/core/src/main/java/androidx/core/view/ViewCompat.java
- androidx Compose `HapticFeedbackType.kt`: https://raw.githubusercontent.com/androidx/androidx/androidx-main/compose/ui/ui/src/commonMain/kotlin/androidx/compose/ui/hapticfeedback/HapticFeedbackType.kt
- npm `ios-haptics` 3.3.0 README and `dist/index.js`: https://registry.npmjs.org/ios-haptics
