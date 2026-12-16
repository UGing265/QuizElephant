---
title: QuizElephant 3D elephant mascot
status: pending
branch: dev
mode: fast
created: 2026-12-16
---

# Plan: 3D elephant mascot ("An elephant never forgets")

Story, animation table, decisions: [story-and-design.md](story-and-design.md) (source of truth for behavior).
Model ready: `assets/quiz-elephant-mascot.glb` (1.31MB, meshopt + webp, metal-rough). Do not re-export it.

Repo: static HTML/CSS/JS, ES modules, no build, GitHub Pages subpath (relative URLs only). No AGENTS.md; follow `docs/system-architecture.md`, files under ~200 lines, kebab-case names.
Checks: `node --check <file>` for every changed JS; `node --test tests/*.test.mjs` (Node 24). Serve: `python -m http.server 8000`.

## Shared contract (both workers code against this; do not change without orchestrator)

`js/mascot/elephant-mascot-reactions.js` (pure, no DOM, no three.js):

```js
export const CLIP = {
  idle: 'ElephantALL_Idle1', idle2: 'ElephantALL_idle2', idle3: 'ElephantALL_Idle3',
  walk: 'ElephantALL_walk', run: 'ElephantALL_Run', cheer: 'ElephantALL_Firing',
  passout: 'ElephantALL_Passout', downIn: 'ElephantALL_DownIn', downOut: 'ElephantALL_DownOut',
};
// Reaction = { steps: string[], loop: string }  -> play each step once in order, then loop `loop`.
// steps may be [] (just switch loop). Durations come from the clips themselves.
export function createMascotReactions(): {
  react(event): Reaction | null,   // null = do nothing
};
// event:
//   { type: 'home' }                          -> { steps: [], loop: idle }
//   { type: 'poke' }                          -> { steps: [idle3], loop: idle }
//   { type: 'start' }                         -> { steps: [walk], loop: idle }; resets streak
//   { type: 'answered', correct: boolean }    -> practice only.
//        correct: streak++; streak % 5 === 0 ? { steps:[run], loop:idle } : { steps:[walk], loop:idle }
//        wrong:   streak = 0; { steps:[downIn, downOut], loop: idle }
//   { type: 'examAnswered' }                  -> { steps: [walk], loop: idle } (never reveals right/wrong)
//   { type: 'submitted', ratio: 0..1 }        -> >=0.8 cheer; >=0.5 idle3; else [passout, downOut]; loop idle
//   unknown type / bad data                   -> null
```

`js/mascot/elephant-mascot-dock.js` (worker A) exports:

```js
export function showMascot(place)  // place: 'hero' (mount into #mascot-hero slot) | 'corner' (fixed bottom-right) | 'none'
export function mascotEvent(event) // forwards to reactions.react(), plays result; no-op until loaded / when hidden
```

## Tasks

### A. omp sonnet: renderer, dock, wiring, UI
Owns: `js/mascot/elephant-mascot-renderer.js`, `js/mascot/elephant-mascot-dock.js`, `css/elephant-mascot.css`, `index.html`, `js/main.js`, `js/quiz-controller.js`, `js/views/home-view.js`.
- `index.html`: import map for three.js from a pinned CDN version (e.g. jsdelivr `three@0.17x`, `three/addons/`), link `css/elephant-mascot.css`.
- Renderer: WebGLRenderer (alpha, antialias), pixelRatio ≤ 2, camera framing the model, hemisphere + directional light, GLTFLoader + `MeshoptDecoder`, AnimationMixer with crossfade (~0.25s), `play(reaction)` running steps once (LoopOnce, clampWhenFinished) then looping `loop`. Pause render loop when tab hidden, mascot hidden or offscreen. Dispose nothing fancy (single instance).
- Dock: lazy load (dynamic `import()` after first paint, e.g. `requestIdleCallback`/`setTimeout`); any failure (no WebGL, network) -> hide silently, app unaffected. `prefers-reduced-motion: reduce` -> render one Idle frame, ignore events. Corner: ~140px box bottom-right, does not cover option buttons on mobile (add bottom padding to `.screen` if needed); hide/show toggle button, state in localStorage `quizElephant.mascot.hidden`. Hero: larger (~220px tall) above subject cards. Hover/tap on mascot -> `mascotEvent({type:'poke'})`.
- Wiring: home render -> `showMascot('hero')` + `{type:'home'}`; enter session -> `showMascot('corner')` + `{type:'start'}`; practice commit (single pick and multi `check`) -> `{type:'answered', correct}` using the existing answer checker (only when the commit actually happened); exam option toggle -> `{type:'examAnswered'}`; submit -> `{type:'submitted', ratio: correct/total}` from `gradeSession`; result screen keeps corner.
- Credit line in home footer: "Mô hình voi: “Elephant - Stylized 3D Model” của AnimalMesh 3D (Sketchfab), giấy phép CC BY-NC 4.0" with links (source URL in `assets` glb `asset.extras.source`: https://sketchfab.com/3d-models/elephant-stylized-3d-model-11202fb1403b475b9dd4843f1b2e0e97).
Acceptance: all JS `node --check` OK; tests pass; site loads with no console errors on `python -m http.server`; mascot appears on home and in corner during quiz; hide toggle persists; reduced-motion shows still elephant; app fully usable if three.js CDN blocked.

### B. command-code flash: reactions logic, tests, docs
Owns: `js/mascot/elephant-mascot-reactions.js`, `tests/elephant-mascot-reactions.test.mjs`, `docs/system-architecture.md`.
- Implement contract above exactly. Streak counter per instance.
- Tests (node:test): every event type; streak run at 5 and 10, reset on wrong; submitted thresholds 0.8 / 0.5 boundaries; unknown event -> null; exam never returns downIn/run.
- Docs: short section "Mascot voi 3D" in `docs/system-architecture.md`: files, event table (link story-and-design.md), lazy load / reduced-motion / credit.
Acceptance: `node --test tests/*.test.mjs` all pass; `node --check` OK; file < 200 lines.

## Order
A and B in parallel (disjoint files). A imports B's module; until B lands A may stub nothing: contract is fixed. Orchestrator verifies after both DONE. No commits by workers.

## Risks
- `Firing` / `Attack` look unknown: change only `CLIP.cheer` mapping.
- CDN version drift: pin exact version.
- Mobile overlap with option buttons: corner box small + padding.
