Use ck:cook to implement this task (invoke the `cook` skill; if unavailable follow its workflow: plan, implement, compile, test, no mocks).

Project: D:/AShiroru/ProgramCode/Project/Personal/QuizElephant (branch `dev`, already checked out; do NOT switch branch, do NOT commit or push).
Static quiz app, plain ES modules, no build. No AGENTS.md: follow docs/system-architecture.md, files under 200 lines, kebab-case names.

TASK B: mascot reaction logic (pure), tests, docs.
Read first: docs/plans/261216-1730-elephant-mascot/plan.md (section "Shared contract" and "Task B") and story-and-design.md in the same folder.

Files you OWN (only edit these):
- js/mascot/elephant-mascot-reactions.js (new)
- tests/elephant-mascot-reactions.test.mjs (new)
- docs/system-architecture.md (add one section)

Do NOT touch any other file. Another worker edits index.html, js/main.js, js/quiz-controller.js, js/views/, css/, js/mascot/elephant-mascot-renderer.js and js/mascot/elephant-mascot-dock.js in parallel.

Requirements:
- Implement the contract in plan.md EXACTLY: export `CLIP` (same keys and clip names) and `createMascotReactions()` returning `{ react(event) }`. Reaction shape `{ steps: string[], loop: string }` or `null`.
- Pure: no DOM, no three.js, no globals; streak counter lives inside each instance.
- Event rules: home, poke, start (resets streak), answered {correct} (walk; every 5th consecutive correct => run; wrong => [downIn, downOut] and streak = 0), examAnswered (walk only), submitted {ratio} (>= 0.8 cheer; >= 0.5 idle3; else [passout, downOut]); all loop idle. Unknown type or invalid data (e.g. ratio not a finite number) => null.
- Tests with node:test + node:assert/strict, style like tests/conflict-accept-any.test.mjs: each event type; run at 5 and 10 correct in a row; wrong resets streak; start resets streak; submitted boundaries 0.8, 0.79, 0.5, 0.49; unknown/invalid => null; examAnswered never returns run/downIn.
- Docs: add a short section "Mascot voi 3D" (Vietnamese) to docs/system-architecture.md: files (renderer, dock, reactions, css, assets/quiz-elephant-mascot.glb), event -> animation table (link docs/plans/261216-1730-elephant-mascot/story-and-design.md), lazy load, prefers-reduced-motion, hide toggle key `quizElephant.mascot.hidden`, credit CC BY-NC 4.0 AnimalMesh 3D.

Acceptance:
- `node --check js/mascot/elephant-mascot-reactions.js` OK.
- `node --test tests/*.test.mjs` all pass (run from project root; on Windows PowerShell use: node --test (Get-ChildItem tests\*.test.mjs).FullName).
- File < 200 lines. No other files changed.

End your final message with:
Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
Summary: 1-2 lines.
