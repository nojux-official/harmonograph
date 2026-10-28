## Plan: Two-Frequency Harmonograph (Vector Scope for Harmony)

A single-page Vue 3 app that draws the two-tone "harmonoscope" figure from the video: two sine hands summing into one shape on a scope, where exact whole-number ratios stand still, near-misses turn slowly, and damping spirals the figure into its center. Zero new dependencies — native Canvas 2D for drawing, optional native WebAudio for sound, Bulma for the UI.

---

### 1. How the harmonograph works in the video

The video's device is a vector scope repurposed as a "harmonoscope":

- **Scope principle.** The scope draws channel L across (X) and channel R up (Y). One pure tone sent to both channels, delayed a quarter cycle on one channel, draws a **circle** — L is a cosine, R is a sine. It is the unit circle played as sound: one revolution per vibration.
- **Two tones = one figure.** A second tone is added to the same channels. The scope draws the **sum**, so the second "hand" rides on the tip of the first. The figure that results is the relation between the two tones, not either tone alone.
- **Beats drive the motion.** If the second tone is raised by Δf hertz, the two hands re-align Δf times per second. That re-alignment rate is the **beat**, and the beat is exactly the difference of the two frequencies. When the tone is in tune with itself (Δf = 0) the hands never drift — the figure **stands still** and its loudness is constant.
- **Exact ratios lock the figure.** At f2 = (P/Q)·f1, Q crests of tone A happen for every P of tone E, the hands return together every bar, and the figure **closes and stands perfectly still** — a classical Lissajous/harmonograph figure. E.g. the perfect fifth (3:2).
- **Near-misses turn slowly.** The piano's fifth is tuned low so 12 equal steps fill the octave; its E misses the exact ratio, so the same figure **turns slowly** — one full turn per beat period (the "winding time", the reciprocal of the beat). The closer to the exact ratio, the slower the turn; on the peak it stops.
- **Sweeping the second tone** across the octave, each exact ratio shows up as a moment where the spin stops — the resonance points. Beneath the sweep, every line is the beat of one relation, falling to zero at its exact ratio.
- **The coherence field** (the deeper theory of the video): score a pair by summing the reciprocal of each beat (1/(beat + ε)) over simple ratios P/Q up to a cutoff K — a consonance landscape that peaks at every rational ratio, with peak strength 1/√(P·Q) (Tenney height) once the tones are symmetrized. Near-misses score a little less, not nothing.
- **Classical harmonograph twist.** A traditional harmonograph adds **exponential damping** to each arm (a pendulum losing energy), so the figure is drawn as a spiral that contracts toward the center — the still figure becomes a dense, symmetric pattern instead of one closed loop. This is what we render: the video's two-tone scope figure, with optional damping for the classic look.

The math we implement (two "hands" summed, per the video's L=cosine / R=sine construction):

- X(t) = A1·e^(−d1·t)·sin(f1·t + p1) + A2·e^(−d2·t)·sin(f2·t + p2)
- Y(t) = A1·e^(−d1·t)·cos(f1·t + p1) + A2·e^(−d2·t)·cos(f2·t + p2)

where f1, f2 are angular frequencies (2π·hertz), A the amplitudes, p the phase offsets (a quarter-cycle phase difference is the video's circle construction), and d the damping. Rational f2/f1 → closed figure; damping → the closed figure traced many times while shrinking.

---

### 2. Current codebase state (product-reviewer boilerplate)

The project root `D:\projects\harmonograph` is the user's own boilerplate (a copy of `stuff/product-reviewer`) that has been **partially stripped**:

- `src/views/` — only `404.vue` remains. All auth/products/user/categories views were deleted.
- `src/router/index.ts` — **still imports the deleted views** (`@/views/auth/Login.vue`, `@/views/products/Products.vue`, etc.) → the project does not currently pass `type-check` or `build`.
- `src/components/` — shared pieces survive: `Navigation.vue`, `Pagination.vue`, `SearchBar.vue`, `Table.vue`, `Tabs.vue`, `generic/Modal.vue`, `notification/NotificationList.vue`, plus a `composables/` folder of **product-reviewer domain composables** (useProducts, useReviews, useUser, …) that are dead code here.
- `src/stores/notification.ts` — Pinia notification store (pattern to follow for a harmonograph store).
- `src/App.vue` — layout: `Navigation` + `RouterView :key="route.path"` + fixed bottom-right `NotificationList`. Keep this as the app shell.
- `src/assets/style.css` — `@import "bulma"` (+ a vue3-carousel import).
- `src/main.ts` — registers Pinia, router, FontAwesome, vue-star-rating globally.
- `src/__tests__/App.spec.ts` — stale assertion (`toContain('You did it!')`) that will not pass.
- Deps already present (no additions needed): vue 3, pinia, vue-router, bulma, typescript, vitest, vite.

**Scope decision:** clean out the dead boilerplate (router, Navigation links, composables folder, stale test) in step 1, then build the harmonograph on the surviving shell (`App.vue`, notification store, Pinia pattern, Bulma).

---

### 3. Target project structure

Only new files are marked with `+`. Everything else is either kept as-is or cleaned up.

```
D:\projects\harmonograph
├── index.html
├── package.json            (unchanged — no new dependencies)
├── vite.config.ts          (unchanged)
├── vitest.config.ts        (unchanged)
├── src\
│   ├── main.ts             (unchanged)
│   ├── App.vue             (unchanged shell: Navigation + RouterView + NotificationList)
│   ├── assets\style.css    (bulma import; optionally drop vue3-carousel import)
│   ├── router\index.ts     (REWRITE: "/" -> Harmonograph, 404 fallback)
│   ├── interfaces\
│   │   ├── notification.ts (kept)
│   │   └── + harmonograph.ts          (HarmonographParams type)
│   ├── stores\
│   │   ├── notification.ts (kept)
│   │   └── + harmonograph.ts          (Pinia store: params + presets + actions)
│   ├── services\
│   │   └── + harmonograph.ts          (pure math: sample figure points, presets)
│   ├── components\
│   │   ├── Navigation.vue  (EDIT: link "/" -> "Harmonograph", drop /auth links)
│   │   ├── + HarmonographCanvas.vue   (canvas 2D renderer)
│   │   ├── + HarmonographControls.vue (Bulma sliders/buttons panel)
│   │   └── (delete composables\ folder — dead product-reviewer code)
│   ├── views\
│   │   ├── 404.vue         (kept)
│   │   └── + Harmonograph.vue         (main page: canvas + controls + presets)
│   └── __tests__\
│       ├── + harmonograph.service.spec.ts (math unit tests)
│       └── (REWRITE App.spec.ts — assert app shell mounts)
└── plan.md
```

---

### 4. Implementation steps

**Phase A — De-bruteforce the boilerplate (blocking; do first)**

1. **Rewrite `src/router/index.ts`** — replace all deleted-view imports with two routes: `/` → `views/Harmonograph.vue`, and the existing `/:pathMatch(.*)*` → `views/404.vue`. (Depends on step 5 for the view to exist, but write the router first and create the view as an empty shell so `type-check` passes at the end of this phase.)
2. **Edit `src/components/Navigation.vue`** — point the nav link to `/` with label "Harmonograph"; remove the Sign up / Log in buttons (no auth in this app). Keep the Bulma navbar structure and mobile burger as-is.
3. **Delete `src/components/composables/`** — the whole folder (useProducts, useReviews, useUser, useCategories, etc.) is product-reviewer dead code and references interfaces that no longer exist.
4. **Fix `src/__tests__/App.spec.ts`** — replace the stale `toContain('You did it!')` assertion with a mount test for the new shell (assert the Navigation bar and RouterView render).
5. **Create the view shell + param type** — `src/views/Harmonograph.vue` as a minimal Bulma page ("Harmonograph" heading), and `src/interfaces/harmonograph.ts` declaring the `HarmonographParams` shape (see step 7).
   - Verify: `npm run type-check` and `npm run build` pass — this un-breaks the project before adding features.

**Phase B — The math engine (no UI dependency; parallel-able with Phase C once types exist)**

6. **Create `src/services/harmonograph.ts`** — pure, framework-free functions:
   - `sampleHarmonograph(params: HarmonographParams): Float32Array` — iterate t from 0 to `tMax` in small steps, apply the two-damped-sine formula above (X with sin, Y with cos per the video's construction), return interleaved x,y pairs. Return an empty array for degenerate input (zero amplitudes).
   - `normalizePoints(points, width, height)` — center at (0,0), scale by the max amplitude sum so the figure always fits the canvas (no per-frame recompute of the scale: derive scale from params analytically: A1 + A2).
   - `closeEnough(p1, p2)` helper if needed for tests.
   - Keep it dependency-free and side-effect-free so it is trivially unit-testable.
7. **Define the params shape** in `src/interfaces/harmonograph.ts`: `freq1` (Hz), `freq2` (Hz), `amp1`, `amp2` (0–1), `phase1`, `phase2` (radians), `damp1`, `damp2` (per-second), `tMax` (seconds to draw), `stepsPerSecond` (sampling density). Defaults = the video's setup: freq1 = 220 Hz (A below middle C), freq2 = 330 Hz (exact fifth), phase2 − phase1 = π/2 (quarter cycle → the circle construction), damp1 = damp2 = 0 (still figure).
   - Parallel with step 6.

**Phase C — UI on the existing shell**

8. **Create `src/stores/harmonograph.ts`** — Pinia store following the `notification.ts` pattern (setup-store style): state = current `HarmonographParams`; getters: derived `ratioLabel` (simplest P/Q approximation of freq2/freq1 for display), `isLocked` (ratio within epsilon of a simple fraction); actions: `setParam(key, value)`, `applyPreset(name)`, `reset()`. Presets live in the service layer (step 9), the store just swaps params.
9. **Add presets to `src/services/harmonograph.ts`** — named entries mapping to full param sets, per the video's examples:
   - "Octave (2:1)" — 220 / 440
   - "Fifth (3:2)" — 220 / 330 (the video's still figure)
   - "Fourth (4:3)" — 220 / 293.33
   - "Major third (5:4)" — 220 / 275
   - "Piano fifth (off-ratio)" — 220 / 220·2^(7/12) ≈ 329.63 — the video's slowly-turning fifth
   - "Damped fifth" — 220 / 330 with damp1 = damp2 = 0.15, longer tMax — the classic spiraling harmonograph
10. **Create `src/components/HarmonographCanvas.vue`** — props: `params` (from store); render to a `<canvas>` via Canvas 2D:
    - size the canvas to its container with `ResizeObserver` (or on mount + window resize) and set `width/height` to container px × `devicePixelRatio` for crisp lines;
    - on params change: recompute points via the service, clear, translate to center, scale to fit, and stroke the whole polyline in one pass (single `beginPath`/`lineTo` loop — cheap, no per-point fill);
    - optional "trace" animation mode: if `damping > 0` or user toggles "animate", replay the figure over time with `requestAnimationFrame` (draw a growing prefix of the point array) — this is the video's "watch it turn" experience; stop the rAF loop on unmount and on params change (cancel any pending frame);
    - draw a faint crosshair (scope axes) behind the figure.
11. **Create `src/components/HarmonographControls.vue`** — Bulma panel (`box` / `field` / `control` + `slider`-style `<input type="range">`):
    - frequency ratio control: a slider for `freq2` from 110–880 Hz with the `freq1` (220 Hz) fixed, plus the ratio readout (e.g. "≈ 3 : 2" via the store getter);
    - phase-2 slider (0–2π), amplitude-2 slider (0–1), damping-2 slider (0–1);
    - preset buttons (from step 9) as Bulma `button is-small` group;
    - an "Animate / Trace" toggle button;
    - a "Randomize" button (random simple ratio near a low-integer pair + small jitter, to recreate the video's sweep effect);
    - all controls write through the store action `setParam`.
12. **Wire `src/views/Harmonograph.vue`** — Bulma layout: full-width `section`, inside a `columns` grid: left column (canvas in a `box` with a dark background so the figure reads like a scope), right column (controls). Header `title` + a one-paragraph `subtitle` explaining what the figure is (the video's "relation between two tones" pitch). On preset apply, fire a notification through the existing `useNotificationStore().createNewItem` (reuse the boilerplate notification system, proving the shell still works).
    - Depends on steps 8, 10, 11.

**Phase D — Sound (optional but on-theme; the video ties figure to sound)**

13. **Add a "Play sound" toggle** in `HarmonographControls.vue` using **native WebAudio** (no library): two `OscillatorNode` (sine) at `freq1`/`freq2` through one `GainNode` → `AudioContext` started on user gesture; stop + disconnect on toggle-off and component unmount. If the params change while playing, update oscillator `frequency`/`gain` live so you hear the beat while the figure turns — exactly the video's core demo.
    - Parallel with steps 10–12; no other step depends on it.

**Phase E — Tests and verification**

14. **Write `src/__tests__/harmonograph.service.spec.ts`** — vitest unit tests for the service (no DOM needed):
    - exact 2:1 with zero damping and equal phase produces a closed curve (first and last sampled points coincide within tolerance after one full cycle of the LCM);
    - 3:2 fifth figure has the expected symmetry (sample count proportional to tMax, all points within the A1+A2 bound);
    - damping monotonically shrinks the outer envelope (max radius of points in a later window < earlier window);
    - degenerate params (amp = 0) return empty/noise-free output;
    - presets: each preset's `freq2 / freq1` equals its documented ratio within 1e-6.
15. **Manual verification** — run `npm run dev` and confirm:
    - "Fifth (3:2)" preset draws a closed Lissajous figure that stands still (no visible rotation in trace mode over a few seconds);
    - "Piano fifth" preset draws the same shape but visibly turns in trace mode (the video's 1.34 s turn);
    - "Damped fifth" draws a spiraling, symmetric classic harmonograph;
    - resizing the window re-renders the figure crisply (DPR-aware);
    - with sound on, you hear the beat rate matching the visible turn rate;
    - navigating to an unknown URL still shows the 404 page (router intact).

---

### 5. Relevant files

- `src/router/index.ts` — **rewrite**: only `/` (Harmonograph) and the 404 catch-all.
- `src/components/Navigation.vue` — **edit**: single link to `/`, drop auth buttons.
- `src/components/composables/` — **delete folder** (dead boilerplate).
- `src/__tests__/App.spec.ts` — **rewrite** assertion.
- `src/interfaces/harmonograph.ts` — **new**: `HarmonographParams`.
- `src/services/harmonograph.ts` — **new**: `sampleHarmonograph`, `normalizePoints`, `presets`, ratio labeling.
- `src/stores/harmonograph.ts` — **new**: Pinia store (params, `setParam`, `applyPreset`, getters `ratioLabel`/`isLocked`).
- `src/components/HarmonographCanvas.vue` — **new**: Canvas 2D renderer + rAF trace.
- `src/components/HarmonographControls.vue` — **new**: Bulma sliders/buttons + optional WebAudio toggle.
- `src/views/Harmonograph.vue` — **new**: main page composing canvas + controls.
- `src/__tests__/harmonograph.service.spec.ts` — **new**: math unit tests.
- `src/App.vue`, `src/main.ts`, `src/stores/notification.ts`, `src/components/notification/NotificationList.vue`, `src/views/404.vue` — **kept as-is** (the boilerplate shell).

### 6. Verification

1. `npm run type-check` — must pass (currently **fails** because of the deleted-view imports; fixed in Phase A).
2. `npm run build` — must pass.
3. `npm run test:unit` — new math tests + fixed App spec pass.
4. `npm run dev` — the five manual checks in step 15 above.

### 7. Decisions / scope

- **No new npm dependencies.** Drawing = native Canvas 2D; sound = native WebAudio; UI = Bulma (already a dep). Nothing from the existing dep set (vue3-carousel, axios, lodash, tailwind, star-rating) is needed for this app; they remain installed but unused (removing them is out of scope — ask if you want a dep cleanup pass).
- **Two frequencies only**, per the request. The coherence-field / multi-tone generalization from the video is *not* implemented; the ratio readout and presets are the nod to it.
- **Damping** is optional (slider, default 0) so the video's still-figure case is the default experience; the classic spiraling harmonograph is one preset away.
- **Animation** is a trace-replay (rAF over a precomputed point array), not per-frame re-simulation — keeps the math deterministic and testable.
- **Boilerplate cleanup is in scope** because the project does not currently compile; it is done minimally (router, navigation, dead composables, one test) and nothing else is touched.
- Excluded: auth, multi-page routing beyond the home page, persistence of params (localStorage), export/download of the figure as PNG, mobile-specific layout beyond Bulma's responsive defaults.

### 8. Open questions (recommendations given)

1. **Default view on load** — Recommendation: the exact "Fifth (3:2)" still figure (the video's hero image). Alternative: the damped spiral (prettier, more "harmonograph-like") — easy to swap by changing the store's initial preset.
2. **Keep the notification system?** — Recommendation: yes, keep it (it's the boilerplate shell you asked to use, and a preset-applied toast is a natural fit). Alternative: delete `App.vue`'s notification block for a cleaner canvas.
3. **Audio on by default?** — Recommendation: no (autoplay is blocked by browsers anyway; it's a toggle).
