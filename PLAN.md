# Build plan

Work top to bottom. Each milestone ends in a demo-able state; commit after each task.
Tick a box (`- [x]`) when the task is merged and `npm run build && npm test` pass.
Priority comes from the handoff: renter journey = **Must**, owner journey = **Should**, WhatsApp assistant = **Supporting**.

## M0 · Setup (done)

- [x] Vite + React + TS + Tailwind v4, brand tokens, fonts bundled locally (works offline)
- [x] Logos, global example banner, layout, home page
- [x] Routes and clickable stubs for every journey step
- [x] `config/business.ts`, 8 example spaces, add-ons, `lib/pricing.ts` with tests
- [x] Screenshot script (1920×1080)

## M1 · Shared journey state

- [x] `src/lib/journey.ts` (pure reducer + sessionStorage load/save, tested) and `src/state/JourneyContext.tsx` (`useJourney()`): event brief, booking draft (space, unit, quantity, date, add-ons), confirmed booking. Matches are **not stored**: work them out from the brief with `lib/match.ts`, so editing the brief can't leave stale results. Same for prices (`confirmedBreakdown`). "Reset demo" link in the footer.

## M2 · Renter journey (Must) — the core of the demo

- [x] **Describe the event** (`/find`): step by step (event, guests, where and when, budget) or one sentence instead, per `docs/DESIGN.md`. One coral button: *Find my spaces*. (Example briefs and an hours question were not in the picked design.)
- [x] **`lib/match.ts` + tests — venue matching (AI feature, Lead).** Alpha = transparent rule-based scorer, honestly described:
  - parse free text: guest count, city (English and Arabic: الخبر، الدمام، الظهران), event keywords (launch, shoot, workshop, exhibition, pop-up, graduation, offsite …), budget, hours
  - score each space: event-type fit (`bestFor`), capacity fit (guests ≤ capacity and not lost in a huge space), city, budget fit (estimated cost via `priceBooking`), indoor/AC bonus for hot months
  - return top 3–5 with a score and a one-line **"why it fits"** built from `highlights` and the matched criteria ("Fits 80 guests with room to move · roller door for load-in · within budget at SAR 3,200/day")
- [x] **Matches** (`/matches`, full-screen photo slider per `docs/DESIGN.md` direction E; earlier version was a ranked list): ranked cards with photo, why-it-fits, price from, capacity, city, Vetted / Permit-ready / Example badges, a small "Smart match" tag. Show the brief at the top with an *Edit* link.
- [x] **Space page** (`/space/:id`, option A layout in direction E style; previews are labelled placeholders until M3 images are added): photo gallery, capacity, size, hourly + daily price, amenities, badges, sample rating labelled as example, **event preview** (see M3) labelled *Concept preview, not a photo*, "Likely permit steps" list with the disclaimer that the team confirms permits. One coral button: *Book this space*.
- [x] **Book** (`/book/:id`, direction E style): date, hourly vs full day (respect `minHours`; nudge with `dayRateIsCheaper`), add-on toggles, live breakdown (space, each add-on, subtotal, VAT 15%, total), PDPL consent checkbox required to confirm.
- [x] **Confirmation** (`/confirmation`, direction E style): booking reference (fake), summary + breakdown, next steps (permit check, setup visit, day-of), coordinator contact (`SAMPLE_COORDINATOR`), named coordinator when guests ≥ `COORDINATOR_GUEST_THRESHOLD`.

## M3 · Photos and event previews (Lead feature)

- [x] Space photos (4 headline spaces, AI-generated example images, 4 angles each; the other 6 sample spaces keep labelled placeholders): put 2–4 images per space in `public/spaces/<id>/` and list them in `data/spaces.ts`. Use free-licence stock (Unsplash / Pexels) or the team's own photos; record each source in `public/spaces/CREDITS.md`. The `SpacePhoto` placeholder covers any gaps.
- [x] Event previews (done with prepared AI concept images, same angle as the empty photo, event chips for the villa): for 3–4 headline spaces, a "raw → set up for your event" view. Best demo option: before/after concept images made ahead of time with an image generator and saved in `public/previews/<id>-<event>.jpg`; fallback: an illustrated overlay (SVG) on the raw photo. Always labelled *Concept preview, not a photo*. Mocked: say so in the README.

## M4 · Owner journey (Should)

- [x] **List a space** (`/owner/list`, direction E style): type, city + district, size, photo upload (local preview only), available-for event types, "Free photos and listing. Commission only." PDPL consent.
- [x] **`lib/priceSuggestion.ts` + tests — price suggestions (AI feature, Lead):** base = median SAR/m²/hour of similar sample spaces (same type, then same city), × season factor (cooler months Oct–Apr busier, summer quieter), × demand factor (weekend/evening), rounded to friendly numbers; day rate ≈ 7× hourly. Return the reasons as bullet text.
- [x] **Suggested price** (`/owner/price`, direction E style): recommended hourly and daily rate with the reasons and a "similar spaces" comparison; accept or adjust.
- [x] **Availability** (`/owner/availability`, direction E style): month calendar, click to open/block dates, a few sample bookings pre-filled.
- [x] **Earnings** (`/owner/earnings`, direction E style): sample bookings table: gross, commission (`COMMISSION_RATE`, marked test value), payout; month total; a note on offsetting the vacancy fee (up to 5% of rental value).

## M5 · WhatsApp assistant (Supporting)

- [x] `/assistant` (direction E page, built directly): WhatsApp-style chat mock, scripted replies in English and Arabic (RTL bubbles), quick-reply chips ("Spaces in Khobar this weekend?", "هل المكان مرخص؟"), hands large bookings to a human coordinator, refuses to give final permit advice.

## M6 · Polish for the deck and the expo

- [x] Phone layout check (390 px) for every screen; nav collapses on mobile (every route checked empty and with demo data: no sideways scroll, no console errors, one coral button at most)
- [x] Empty/edge states: no matches, below minimum hours, unknown space id (also: no brief, no booking, no owner listing, unknown route → Home)
- [ ] Optional: dark theme toggle (tokens already support it)
- [ ] Optional (open question): Arabic UI toggle with `dir="rtl"`

## M7 · Ship

- [x] README: run steps, "Real vs mocked" table accurate, sample-data disclaimer
- [ ] Deploy (GitHub Pages, Netlify or Vercel) and add the live link to the README (workflow added: `.github/workflows/deploy.yml`; waiting on Pages being turned on in the repo settings)
- [x] `npm run screenshots` → 1920×1080 (9 shots incl. the gallery set up and owner earnings; PNGs not committed): matching results, space page with preview, booking summary, owner price suggestion (+ home)
- [x] Offline rehearsal: `npm run rehearse` passes (both journeys + assistant, no external requests, fonts bundled). Still do one run on the expo laptop with Wi-Fi off. `npm run build && npm run preview` with Wi-Fi off; both journeys work end to end
- [ ] Push to GitHub, add Baraa as collaborator if private, send the repo + live link + screenshots

## Open questions (ask the team, don't guess)

- Arabic and English from day one, or English first?
- Final commission and fee values (from the financial brief) → update `config/business.ts` only
- Does the expo demo need to run offline? (The build already works offline; just rehearse it.)
