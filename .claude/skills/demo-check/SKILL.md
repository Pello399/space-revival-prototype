---
description: Rehearse the expo demo end to end on a production build, desktop and phone size, including offline. Use before the deck deadline, before the expo, or when asked "is the demo ready".
disable-model-invocation: true
---

Rehearse the live demo.

1. `npm run build && npm test`, then `npm run preview` in the background.
2. With Playwright, walk the renter journey (home → describe with an example brief → matches → space page → book with 2 add-ons → confirmation) and the owner journey (list → price → availability → earnings) at 1920×1080 and at 390×844. Capture a screenshot at each step into `screenshots/demo-check/`.
3. Check: no console errors, no dead links, refresh mid-journey keeps state, every guardrail from CLAUDE.md is visible, all numbers come from `config/business.ts`.
4. Confirm nothing loads from the network at runtime (fonts and images are bundled) so the demo works offline.
5. Write a 60-second demo script (what to click, what to say) into `docs/DEMO_SCRIPT.md`, then report what is broken or weak, most important first.
