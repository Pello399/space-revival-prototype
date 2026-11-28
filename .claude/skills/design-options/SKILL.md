---
description: Build 2–3 distinct design options for a screen or visual change on the hidden #/lab route, show them, and wait for the user's pick. Use before building any new screen or making any visual change.
argument-hint: <screen(s) or change, e.g. "Describe and Matches">
disable-model-invocation: true
---

Design decisions belong to the user. Offer options; never pick one yourself.

1. **Read first:** `docs/DESIGN.md` (decisions already made: follow them, don't re-offer them), `CLAUDE.md` (brand rules and honesty rules), the stub page and the matching part of `docs/handoff/HANDOFF.md` for each screen in `$ARGUMENTS`.
2. **Plan 2–3 options per screen that differ in layout, components or flow**, not just spacing or colour shades. Write each down as a name and one sentence first (e.g. "A · Conversation first: one big text box, fields tucked below").
3. **Build them in `src/pages/lab/`**, reachable at `#/lab/<screen>/<a|b|c>`, plus an index at `#/lab` linking to each. The lab is never linked from the nav or footer.
   - Use the real sample data from `src/data/` and real numbers from `config/business.ts` and `lib/` (no lorem ipsum, no invented prices).
   - Keep every brand and honesty rule: tokens only, one `btn-primary` per option, Example badges, guardrail labels.
   - Options can fake interaction (buttons that do nothing, a fixed example brief). Say so on the option.
   - Lab code is throwaway: no tests, no shared components extracted for it, no changes to real screens.
4. **Check** `npm run build` passes, then capture each option at 1920×1080 and 390 px (Playwright via `scripts/` with `CHROME_PATH` if Chromium isn't installed) into `screenshots/lab/` (not committed) and look at every one.
5. **Show the user:** the screenshots, and for each option its name, the one-sentence idea and the main trade-off. Do not recommend one unless asked. Ask which option they pick per screen (mixing parts of options is fine).
6. **Stop and wait.** Do not build the real screen until the user has picked.
7. **After the pick:** add an entry to `docs/DESIGN.md` in the user's words (format at the bottom of that file), then build the real screen from it. Delete the lab files for that screen once the real screen is merged.
