# Space Revival · Alpha prototype

**Find. Fix. Fill.** A clickable alpha prototype of Space Revival, the marketplace that turns idle properties in Al Khobar, Dammam and Dhahran into bookable event venues.

BUS 200 · KFUPM Term 261 · Section 11 · Team T4

> **Sample data.** Every space, owner, price, rating and review in this prototype is a fictional example made for the demo. None of them are real listings or real owners.

## Run it

Needs Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:5173, hot reload while building
```

Demo / offline build (fonts and assets are bundled, nothing loads from the internet):

```bash
npm run build
npm run preview    # http://localhost:4173
```

Tests: `npm test`. Deck screenshots (1920×1080): run `npm run preview`, then in a second terminal `npm run screenshots` (first time: `npx playwright install chromium`).

## What it shows

| Journey | Screens | Priority |
|---|---|---|
| Renter | Describe the event → matched spaces with "why it fits" → space page with badges and event preview → book with add-ons and price breakdown → confirmation | Must |
| Owner | List a space → suggested price → availability → earnings with commission | Should |
| Support | WhatsApp assistant mock (Arabic and English) | Supporting |

## Real vs mocked

Keep this table accurate as features land.

| Feature | Status in the alpha |
|---|---|
| Price breakdown (space, add-ons with margin, VAT, commission, owner payout) | **Real** calculation in `src/lib/pricing.ts`, unit-tested. Commission (12%) and add-on margin (25%) are test values until the financial brief. |
| Venue matching ("describe your event") | **Real** rule-based scorer in `src/lib/match.ts`, unit-tested, not an LLM. Reads a one-sentence brief (English; city names also in Arabic), leaves out spaces too small for the guests, ranks by event type, city, budget and capacity, drops weak matches far behind the best one, and explains each match. Only searches the sample spaces. The scripted demo brief (`src/data/demo.ts`, "Product launch, 80 guests, Al Khobar, up to SAR 4,000") is tested to always return The Rakah Warehouse, Corniche View Rooftop and Second Industrial Loft. |
| Event previews | **Mocked:** images prepared ahead of time, not generated live: `public/spaces/<id>/empty.jpg` and `public/previews/<id>-launch.jpg`, always labelled "Concept preview, not a photo". Until a file exists the screen shows a labelled placeholder. |
| "Look around" 360° view (space page) | **Mocked:** an example equirectangular image per space (`public/tours/<id>.jpg`), shown in Pannellum 2.5.7 (MIT, bundled locally, works offline) and always tagged "Example 360° view, not this space". Until a file exists the page shows a labelled placeholder. |
| Likely permit steps | Rule-based checklist in `src/lib/permits.ts` from the Deliverable 2 permit notes (GEA, Ministry of Interior, municipality, typical timing). Always shown with "not final advice, the team confirms permits". The small-event cut-off (100 guests) is a TEST value. |
| Owner price suggestions | Planned: rule-based (similar spaces, season, demand) |
| WhatsApp assistant | Planned: scripted chat mock |
| Accounts, payments, permit filing, back office | Not built (out of scope for the alpha) |
| Spaces, owners, reviews | Fictional sample data in `src/data/` |
| Journey progress (event brief, booking draft, confirmed booking) | **Real** state in `src/lib/journey.ts`, unit-tested. Kept only in this browser tab's `sessionStorage`, so a refresh keeps it and a new tab starts clean. Nothing is sent anywhere. "Reset demo" in the footer clears it. Matches and prices are worked out from it, never stored. |
| Booking (`/book/:id`) | **Real** live pricing from `src/lib/pricing.ts` (minimum hours, full-day nudge, add-ons, VAT). The PDPL consent checkbox is required to confirm. **Mocked:** no payment is taken, no account, nothing is sent. |
| Confirmation (`/confirmation`) | Mocked: a random `SR-1234`-style reference; the coordinator contact is a sample with a placeholder number; no booking is made. |

## Project structure

```
src/config/business.ts   business rules and test values (commission, margin, VAT, cities, types)
src/data/                sample spaces and add-ons
src/lib/                 pricing, journey state and other pure logic, with tests
src/state/               JourneyContext: connects lib/journey.ts to React and sessionStorage
src/pages/               renter/, owner/, Home, Assistant
src/styles/tokens.css    brand tokens from the brand identity
docs/handoff/            the prototype brief, canvases, brand sheets and earlier deliverables
CLAUDE.md, PLAN.md       context and build plan for Claude Code
```

## Brand

Colours, type and logo follow `docs/handoff/brand/` (Ink #1B2A41, Coral #E4573D, Sand #F5F1EA; Poppins and Inter). Light theme ships first; the dark theme is defined in the tokens.

## Working on this with Claude Code

Open a terminal in this folder and run `claude`. It reads `CLAUDE.md` automatically. Project skills:

| Command | What it does |
|---|---|
| `/next-step` | Takes the next unchecked task in `PLAN.md`, builds and verifies it |
| `/brand-check` | Reviews screens against the brand and the handoff guardrails |
| `/screenshots` | Builds and captures the 1920×1080 deck screenshots |
| `/demo-check` | Rehearses both journeys on desktop, phone and offline |
