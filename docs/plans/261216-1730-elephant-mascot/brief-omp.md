Use ck:cook to implement this task (invoke the `cook` skill; if unavailable follow its workflow: plan, implement, compile, test, no mocks).

Project: D:/AShiroru/ProgramCode/Project/Personal/QuizElephant (branch `dev`, already checked out; do NOT switch branch, do NOT commit or push).
Static HTML/CSS/JS quiz app, ES modules, no build, served on GitHub Pages under a subpath (relative URLs only). No AGENTS.md: follow docs/system-architecture.md, keep files under ~200 lines, kebab-case names, comments where logic is non-obvious, try/catch around loading. UI text Vietnamese, no em/en dashes in UI copy.

TASK A: 3D elephant mascot renderer, dock, UI wiring.
Read first: docs/plans/261216-1730-elephant-mascot/plan.md (section "Shared contract" and "Task A") and story-and-design.md in the same folder. They are the spec.

Files you OWN (only edit these):
- js/mascot/elephant-mascot-renderer.js (new)
- js/mascot/elephant-mascot-dock.js (new)
- css/elephant-mascot.css (new)
- index.html
- js/main.js
- js/quiz-controller.js
- js/views/home-view.js

Do NOT edit js/mascot/elephant-mascot-reactions.js, tests/, docs/: another worker (Task B) writes `js/mascot/elephant-mascot-reactions.js` in parallel following the contract in plan.md. Import `createMascotReactions` and `CLIP` from it exactly as the contract says. If it does not exist yet when you test, wait/retry later; do not create it.

Files to read: js/main.js, js/quiz-controller.js, js/quiz-session-state.js (gradeSession, questionStatus), js/answer-checker.js, js/views/home-view.js, js/views/dom-helpers.js, css/app-styles.css, css/theme-tokens.css, index.html.
Asset: assets/quiz-elephant-mascot.glb (meshopt + webp textures, already optimized; do not modify). Animation names start with `ElephantALL_`.

Requirements (summary, plan.md is authoritative):
- index.html: import map pinning three.js (jsdelivr, exact version e.g. three@0.170.0, plus "three/addons/"), link css/elephant-mascot.css.
- Renderer: WebGLRenderer alpha+antialias, pixelRatio <= 2, camera auto-framed on model bounding box, lights, GLTFLoader.setMeshoptDecoder(MeshoptDecoder), AnimationMixer, crossfade ~0.25s, play(reaction) = steps once in order (LoopOnce, clampWhenFinished, chain on mixer 'finished') then loop `reaction.loop`. Stop render loop when document hidden, mascot hidden, or canvas offscreen (IntersectionObserver).
- Dock: exports showMascot(place: 'hero'|'corner'|'none') and mascotEvent(event). Lazy load via dynamic import after first paint. Any failure (no WebGL, CDN blocked, glb error) => hide mascot silently, console.warn once, app keeps working. prefers-reduced-motion: reduce => still Idle frame, ignore events. Corner ~140px bottom-right fixed, must not cover answer options on mobile (add bottom padding if needed). Hide/show toggle button (aria-label Vietnamese), persisted in localStorage key `quizElephant.mascot.hidden`. Hero ~220px tall above subject cards on home (home-view adds an empty `#mascot-hero` slot). Hover/tap mascot => mascotEvent({type:'poke'}).
- Wiring: home render => showMascot('hero') + {type:'home'}; entering a session => showMascot('corner') + {type:'start'}; practice answer actually committed (single pick and multi-answer check) => {type:'answered', correct} using existing helpers; exam option toggle => {type:'examAnswered'}; exam submit => {type:'submitted', ratio: correct/total} from gradeSession.
- Home footer credit (Vietnamese): model "Elephant - Stylized 3D Model" by AnimalMesh 3D (link https://sketchfab.com/AnimalMesh), source https://sketchfab.com/3d-models/elephant-stylized-3d-model-11202fb1403b475b9dd4843f1b2e0e97, license CC BY-NC 4.0 (link https://creativecommons.org/licenses/by-nc/4.0/).

Acceptance:
- `node --check` passes on every JS file you changed/created.
- `node --test tests/*.test.mjs` passes (existing 22 tests + B's tests when present).
- `python -m http.server 8000` then http://localhost:8000: no console errors; mascot visible on home (hero) and bottom-right during quiz; toggle hides and survives reload; quiz fully usable if three.js fails to load.
- No changes outside owned files.

End your final message with:
Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
Summary: 1-2 lines.
