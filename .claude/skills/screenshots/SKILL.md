---
description: Build the app and capture the 1920x1080 deck screenshots, then review them. Use when the user asks for screenshots for the pitch deck or poster.
disable-model-invocation: true
---

Produce the pitch-deck screenshots.

1. `npm run build`, then start `npm run preview` in the background (port 4173).
2. Check `scripts/screenshots.mjs`: the SHOTS list must point at real, built screens with realistic state (a filled brief, a chosen space, add-ons selected). If a screen needs state, drive it with Playwright clicks in the script instead of shooting an empty page.
3. `npm run screenshots` (first time: `npx playwright install chromium`).
4. Open every PNG in `screenshots/` and check: nothing cut off, no placeholder text, Example badges visible, "Concept preview, not a photo" visible on previews, prices in SAR.
5. Stop the preview server and list the files with one line on what each shows.
