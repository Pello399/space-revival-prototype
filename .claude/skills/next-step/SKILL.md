---
description: Pick the next unchecked task in PLAN.md, plan it, build it, verify it and tick it off. Use when the user says "next step", "continue the plan" or "what's next".
argument-hint: [optional task name to jump to]
disable-model-invocation: true
---

Continue the Masa7a build plan.

1. Read `PLAN.md` and `CLAUDE.md`. If `$ARGUMENTS` names a task, take that one; otherwise take the first unchecked task (`- [ ]`) in the earliest unfinished milestone.
2. Re-read the matching part of `docs/handoff/masa7a/README.md` (and the journeys demo in `04_Journeys/`) for that screen.
3. Before editing, tell me in a few lines: the task, the files you will touch, and how you'll verify it. If the task needs a decision from the team (see "Open questions" in PLAN.md), stop and ask.
4. If the task is a new screen or a visual change and `docs/DESIGN.md` has no decision for it, run `/design-options` first and wait for my pick. Then build it following DESIGN.md. Pure logic goes in `src/lib/`; tests only where CLAUDE.md "Alpha priorities" says. Respect every rule in CLAUDE.md (example labels, one violet-gradient main button, tokens only, numbers from `config/business.ts`, guardrail labels).
5. Verify: `npm run build` and `npm test` pass; then look at the screen (start `npm run preview` and take a screenshot with the screenshots script or Playwright) at 1920×1080 and at 390 px wide. Fix what looks off.
6. If the feature is faked or mocked, update the "Real vs mocked" table in README.md.
7. Tick the box in PLAN.md, then propose a conventional commit message and commit when I agree.
8. Explain briefly what you built and why, so I can present it.
