# Space Revival — alpha prototype

Clickable web prototype for **Space Revival**, a BUS 200 (KFUPM, Term 261) entrepreneurship project by Team T4, Section 11.
The prototype feeds the pitch deck ("Solution & Idea" and "How It Works" slides) and the live demo at the BUS 200 Expo.

**Read before any feature work:** `PLAN.md` (what to build next, in order) and `docs/handoff/HANDOFF.md` (the brief from Baraa, the source of truth for scope).

## The business in one paragraph

A two-sided marketplace that finds idle properties in the Eastern Province (warehouses, empty shops, rooftops, farms/istirahas, heritage houses), makes them safe and event-ready, and rents them **by the hour or day** to brands, agencies, planners, creators, companies and private hosts. Owners list for free and pay commission only. Positioning: **we find, fix and fill idle spaces, with permit know-how built in.** Launch cities: Al Khobar, Dammam, Dhahran. Currency: SAR.

## Deadlines

| Date | What |
|---|---|
| 30 Nov 2026 | Pitch deck due: screenshots (1920×1080) and a short demo must exist before this. Agree the exact handover with Baraa. |
| 5 Dec 2026 | BUS 200 Expo: live demo on a laptop or phone. It may need to run **offline**. |

Time is short. Prefer the smallest change that makes a journey step demo well over anything clever.

## Alpha priorities

- **Happy path first.** Build the demo journey end to end before anything else.
- **Edge cases: only those a live demo could hit** (a refresh mid-journey, the back button, a tap below the minimum hours, an empty brief). Skip the rest.
- **Unit tests only for pricing, matching and price suggestion** (`lib/pricing.ts`, `lib/match.ts`, `lib/priceSuggestion.ts`). No tests for other code.
- The honesty rules below still hold everywhere: Example labels, "Concept preview, not a photo", the permit disclaimer, the PDPL consent line.

## Commands

```bash
npm install          # first time
npm run dev          # dev server with hot reload (http://localhost:5173)
npm run build        # typecheck + production build into dist/
npm run preview      # serve dist/ on http://localhost:4173 (also the offline expo demo)
npm test             # vitest unit tests (pricing, matching, price suggestion)
npm run screenshots  # 1920×1080 PNGs into screenshots/ (needs `npm run preview` running; first time: npx playwright install chromium)
npm run rehearse     # offline rehearsal: both journeys with external requests blocked (needs `npm run preview` running)
```

Before calling any task done: `npm run build` and `npm test` both pass, and you have looked at the screen (screenshot or browser).

## Stack and structure

Vite + React 19 + TypeScript (strict) + Tailwind CSS v4 + React Router (HashRouter, so the static build works anywhere, including offline and on GitHub Pages). No backend, no real accounts, no real payments.

```
src/
  config/business.ts   # ALL business numbers (commission, margin, VAT, cities, types). Single source.
  data/                # sample spaces + add-ons (fictional examples) and types
  lib/                 # pure logic: pricing.ts (done), match.ts, priceSuggestion.ts, ... with *.test.ts
  components/          # Layout, SpaceImage, SpaceGallery, ExampleBadge, StubPage, ...
  pages/renter/        # Describe → Matches → SpacePage → Book → Confirmation
  pages/owner/         # ListSpace → PriceSuggestion → Availability → Earnings
  pages/Assistant.tsx  # WhatsApp assistant mock
  pages/lab/           # hidden #/lab route: design options awaiting the user's pick (see Design ownership)
  state/               # JourneyContext: useJourney() over lib/journey.ts
  styles/tokens.css    # brand tokens from the handoff. Do not edit values.
  styles/index.css     # Tailwind theme mapped to tokens + brand component utilities
public/logos/          # official logo SVGs
docs/handoff/          # brief, canvases, brand sheets, proposal, Deliverable 2 (reference only)
```

Pages that still render `StubPage` are not built yet; each stub lists what its screen must show. Replace the stub, keep the route.

## Rules that must hold on every screen

**Honesty / guardrails (from the handoff, non-negotiable):**
- Every sample space, owner, price and review carries the `<ExampleBadge />` or sits under the global example banner. Never present sample data as real listings or real owners.
- Event previews are labelled **"Concept preview, not a photo"**.
- AI never gives final permit advice. It may list likely steps; always add that the Space Revival team confirms permits.
- A PDPL consent line (Saudi Personal Data Protection Law) appears before a booking is confirmed and before an owner submits a listing.
- The README's "Real vs mocked" table stays accurate. If you add or fake a feature, update it in the same change.

**Business rules:** read numbers from `src/config/business.ts`, never hard-code them. Commission (12%) and fees are TEST values until the financial brief sets them. Prices in SAR, formatted with `formatSAR`. Booking by the hour (respect `minHours`) or by the day. Add-ons: furniture, lighting, AV, cleaning, security, priced with margin via `lib/pricing.ts`.

**Brand (see `docs/handoff/brand/*.png`):**
- Colours only through Tailwind token classes (`bg-sand`, `text-ink`, `border-line`, `bg-coral`, `text-muted`, `bg-green-tint` ...) or `var(--sr-*)`. No new raw hex values.
- **Coral is the accent: at most one `btn-primary` per screen.** Secondary actions use `btn-secondary` or `btn-ghost`.
- Poppins (600/700) for headings via `h1–h3`/`font-display`; Inter for body. Labels use the `label` utility (caps, 0.06em tracking).
- Cards: `card` (white, 16px radius, 1px line border), optional `card-stripe-<colour>`; the highlight/offer card is `card-dark`.
- Mostly Sand and White, Ink for text. Light theme first; dark theme (`data-theme="dark"` on `<html>`) is optional.
- Logo: `./logos/logo-light.svg` on light, `logo-dark.svg` on dark, `icon-white.svg` only on Coral. Min 48 px tall.

**Voice:** clear, local, trustworthy, resourceful. Plain sentences. Name real places (Khobar, Dammam, Dhahran) and real SAR prices. Tagline: *Find. Fix. Fill.*

## Design ownership

**Design decisions belong to the user, not to Claude.**

- **Fixed:** brand colours, fonts and logo (`src/styles/tokens.css` and the Brand rules above). **Open, for the user to choose:** layout, spacing, components, hierarchy, flow and motion.
- **For any new screen or visual change**, first run `/design-options`: build 2–3 clearly different options on the hidden `#/lab` route using real sample data, show them, and **wait for the user's pick** before building the real screen.
- `docs/DESIGN.md` records the user's decisions. Follow it on every screen. Update it **only after the user decides something**, never with Claude's own preferences.
- Never invent visual style. If DESIGN.md doesn't cover a choice, ask or offer options.
- **Honesty labels stay visible in every option and every direction:** the Example badge, "Concept preview, not a photo", the permit disclaimer and the PDPL consent line.

**Using the unslop plugin** (`unslop@heydamir`, enabled for this project in `.claude/settings.json`):
- **It proposes, the user chooses.** Show its audit and its visual direction(s) as options on `#/lab`, then wait for the user's pick before changing any real screen. Record the pick in `docs/DESIGN.md`.
- Its own "set the direction and stop" step is where the lab options go; never skip that wait, even if unslop would allow it.
- Where unslop's rules clash with the fixed brand, the brand wins: keep the token colours (Coral accent, Sand, Ink…), Poppins and Inter, and the official logo files. Its spacing, layout, component, hierarchy and motion fixes are fair game, as options.
- Never let it remove or hide an honesty label, even when it calls a badge or a caption clutter.

## Coding conventions

- TypeScript strict; no `any`. Keep logic in `src/lib/` as pure functions; components stay thin. Tests only where "Alpha priorities" says.
- Shared journey state (event brief, chosen space, booking draft) lives in one small React context; persisting to `sessionStorage` is fine. No state libraries.
- Asset paths are relative (`./logos/...`) because `vite.config.ts` uses `base: './'`.
- Accessible by default: real `<button>`/`<label>`, alt text on images, visible focus.
- Layouts must look right at **1920×1080** (deck screenshots) and on a phone (~390 px wide) for the expo.
- Git: conventional commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`), one feature per commit. Never commit `.env` files or API keys. Ask before pushing.

## Delegation

The main session runs on Opus (`.claude/settings.json`) and plans, reviews and commits. Subagents in `.claude/agents/` do the legwork:

| Agent | Model | Use for |
|---|---|---|
| `scout` | Haiku | Read-only research: find files, read the handoff or docs, search the web. Returns ≤15 lines with paths. |
| `builder` | Sonnet | Implement one clearly specified task from an approved plan (a screen, or a lib function plus its test). Runs build and tests; never commits. |
| `checker` | Haiku | Run `npm run build`, `npm test` and, if asked, screenshots. Returns ≤10 lines: pass/fail and exact errors. |

Workflow: plan the task → for a new screen or visual change, `/design-options` and wait for the user's pick → delegate research to `scout` → delegate implementation to `builder` → have `checker` verify → review `builder`'s diff yourself against this file and `docs/handoff/HANDOFF.md` → fix anything wrong → commit. Do small edits of a few lines yourself instead of delegating.

## Out of scope for the alpha

Real auth, payments, back office, databases, real owner data, Riyadh/Jeddah. If a task seems to need one of these, fake it in the UI and note it in the README instead.
