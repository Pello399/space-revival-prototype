# Masa7a · Alpha prototype

**Idle space, revived.** A clickable alpha prototype of Masa7a (مساحة, "space"; formerly Space Revival), the marketplace that turns idle properties in Dammam, Al Khobar and Dhahran into event venues you book by the hour or the day.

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

Tests: `npm test`. With `npm run preview` running, in a second terminal:

- `npm run screenshots`: the 1920×1080 deck screenshots into `screenshots/`
- `npm run rehearse`: offline rehearsal. Walks both journeys and the assistant with every request to another host blocked; prints `REHEARSAL PASSED` when the demo works without internet

First time: `npx playwright install chromium`, or set `CHROME_PATH` to an installed Chrome.

## What it shows

| Journey | Screens | Priority |
|---|---|---|
| Renter | Describe the event (launch events + "Coming later" + Saudi filters) → matched spaces with "why it fits" & filter chips → space page with badges, Saudi readiness & event preview → book (6 steps) → confirmation | Must |
| Owner | List space → verify (Nafath/CR, Sak/Ejar, Balady & Civil Defense, visit, house rules) → AI suggested price → availability → earnings → payouts & OTP agreement → live with REGA ad licence | Should |
| Support | WhatsApp assistant mock (Arabic and English) | Supporting |

## Real vs mocked

Keep this table accurate as features land.

| Feature | Status in the alpha |
|---|---|
| Price breakdown (space, add-ons with margin, service fee, VAT on fee, deposit hold, commission, owner payout) | **Real** calculation in `src/lib/pricing.ts`, unit-tested. Locked Financial Brief rates in `src/config/business.ts`: 10% owner commission, 5% renter service fee on venue subtotal, 20% add-on margin, 15% VAT on Masa7a's service fee, and a refundable deposit hold (SAR 500 Personal / SAR 2,000 Professional; hold, not a charge). |
| Venue matching ("describe your event") | **Real** rule-based scorer in `src/lib/match.ts`, unit-tested, not an LLM. Reads a one-sentence brief (English; city names also in Arabic) or structured steps (grouped launch events + greyed-out "Coming later" categories), applies 5 interactive Saudi filters (prayer space, parking, separate/women-only areas, evening timing, residential noise limits), only matches licensed spaces (municipal licence + Civil Defense), leaves out spaces too small for the guests, ranks by event type, city, budget and capacity, drops weak matches far behind the best one, and explains each match. Shows a match score with the AI tag: points scored out of the points the brief makes possible. Only searches the sample spaces. Semi-scripted for the demo: the sample data and tie-breaks are set so these briefs (`src/data/demo.ts`) give a known result, and tests check it. "Product launch, 80 guests, Al Khobar, up to SAR 4,000" returns The Rakah Warehouse, Corniche View Rooftop and King Fahd Road Office Floor, in that order. "Business conference, 60 guests, Al Khobar, weekday" puts the office floor first. "Birthday party, 40 guests, Al Khobar, weekend" puts the beach villa first. Weekday and weekend are not read. |
| Space photos | **Mocked:** AI-generated example images, not photos of a real place, for 4 spaces (The Rakah Warehouse, Corniche View Rooftop, King Fahd Road Office Floor, Beachfront Villa). Four angles each: `public/spaces/<id>/empty-<n>.jpg` (1 outside, 2 main area, 3 secondary, 4 smaller room or detail). The other 7 sample spaces show a labelled placeholder. |
| Event previews | **Mocked:** AI-generated concept images prepared ahead of time, not generated live: `public/previews/<id>-<event>-<n>.jpg`, the same angle as `empty-<n>` set up for an event. Every preview image carries a visible "AI preview" watermark and the label "AI · Set-up preview, not a photo". Warehouse and rooftop: product launch. Office floor: conference. Beach villa: birthday party, milka / engagement, team retreat (event chips on the space page; pool-party preview removed as pool days are held for later). A space without a preview of your event shows its first preview and says which event it is. |
| "Look around" 360° view (space page) | **Mocked:** an example equirectangular image per space (`public/tours/<id>.jpg`), shown in Pannellum 2.5.7 (MIT, bundled locally, works offline) and always tagged "Example 360° view, not this space". Until a file exists the page shows a labelled placeholder. |
| Likely permit steps | Rule-based checklist in `src/lib/permits.ts` from the Deliverable 2 permit notes (GEA, Ministry of Interior, municipality, typical timing). Always shown with "not final advice, the team confirms permits". The small-event cut-off (100 guests) is a TEST value. |
| Owner price suggestions (`/owner/price`) | **Real** rule-based estimate in `src/lib/priceSuggestion.ts`, unit-tested, not an LLM: median SAR per m² per hour of similar example spaces (same type and city, widening to type, city, all) × the size × a season factor (busy October–April +10%, quiet summer −15%), rounded; Thursday–Saturday evenings +15%; day rate ≈ 7 hours. Every factor is a TEST value in `src/config/business.ts`, and the screen shows the reasons and the spaces compared. The owner can accept or adjust. |
| Owner onboarding (`/owner/list` → `/owner/verify` → `/owner/payouts` → `/owner/live`) | **Mocked:** full 7-step flow (`ListSpace`, `VerifyOwner`, `PriceSuggestion`, `Availability`, `Earnings`, `PayoutsAgreement`, `ListingLive`) with `"Fill example details (demo)"` helpers. PDPL consent, Nafath sign-in (`Khalid Al-Dossary`), Wathq CR lookup, Sak/Ejar + Balady + Civil Defense document uploads, site-visit date picker, house rules (incl. "No overnight stays"), IBAN/VAT payout setup (SAMA split-payout note), OTP agreement signing (`4821`), placeholder REGA ad licence (`7200 4821`), and interactive first booking request all run locally in this tab's `sessionStorage`; nothing is uploaded or sent. |
| Owner availability and earnings | **Mocked:** 5 example bookings (`src/data/owner.ts`) on a December 2026 calendar; the owner can close or reopen any other date. Earnings price those bookings at the owner's rates with `src/lib/pricing.ts`: booking value, commission (10%), payout. No real bookings or payments. |
| WhatsApp assistant (`/assistant` & Confirmation) | **Mocked:** a scripted chat in brand colours, not connected to WhatsApp. It stands in for the AI assistant: it carries the AI tag and says it is AI in its first message, adding that replies in this demo are scripted. Keyword rules in `src/lib/assistant.ts` (guardrails unit-tested) answer in Arabic (right-to-left) or English: example spaces for a city (using the matcher), prices, likely permit steps always with "not final advice, the team confirms permits". Events of 80+ guests, or asking for a person, hand the chat to the sample coordinator. Anything else gets a polite "I'm a scripted demo" reply. Also greets the renter on `/confirmation` with the AI tag, AI disclosure, and next steps. |
| Accounts, payments, permit filing, back office | Not built (out of scope for the alpha) |
| Spaces, owners, reviews | Fictional sample data in `src/data/`: 11 example spaces (incl. `Al Olaya Quiet-Hours Café`). All prices are TEST values, including King Fahd Road Office Floor (SAR 300/hour, SAR 2,000/day), Beachfront Villa, Half Moon Bay (SAR 700/hour, 4-hour minimum, SAR 4,500/day), and Al Olaya Quiet-Hours Café (SAR 160/hour, SAR 1,100/day). |
| Journey progress (event brief, booking draft, confirmed booking) | **Real** state in `src/lib/journey.ts`, unit-tested. Kept only in this browser tab's `sessionStorage`, so a refresh keeps it and a new tab starts clean. Nothing is sent anywhere. "Reset demo" in the footer clears it. Matches and prices are worked out from it, never stored. |
| Booking (`/book/:id`) | **Real** 6-step Personal vs. Professional track split (`src/lib/bookingTrack.ts` & `src/lib/checkout.ts`, unit-tested): auto-switches Personal to Professional when an event is public, ticketed, or over 150 guests; enforces lead times (24 hours ahead for private events, ~30 working days `GEA_PERMIT_WORKING_DAYS` for public/ticketed events); live pricing from `src/lib/pricing.ts` (minimum hours, full-day nudge, add-ons, 5% service fee, 15% VAT on fee, refundable deposit hold). Dedicated PDPL consent step before sign-in linking to `/privacy`, required house rules checklist (including "No overnight stays"), and clause-card waiver. **Mocked:** Nafath 2-digit sign-in simulation (`Sara Al-Qahtani` / `Ahmed Al-Harbi`), Wathq CR & VAT lookup (`Bright Lane Marketing Co.`, any 10-digit demo CR), Professional document upload checklist (stays in browser only), Pay step (`"Demo payment — no real charge"` with mada, Apple Pay, Credit/Debit card, and Professional Bank transfer / invoice + ZATCA quote preview), and OTP waiver signing (demo code `4821` + Professional signatory confirmation). No real payment is taken and nothing is sent. |
| Space licences and REGA (legal check) | **Mocked:** each sample space has licence flags (`licences` in `src/data/spaces.ts`): listings show "Municipal licence ✓" and "Civil Defense ✓" chips, and only spaces with both can be matched or booked (the farm, the heritage house and the Doha rooftop studio are not yet). REGA ad licence numbers on listings and the FAL licence in the footer are placeholders. |
| AI tag | The Lime Pulse "AI" pill (`ai-tag`, `components/AiTag.tsx`) on every AI feature: matching (Describe, Matches, Space page), set-up previews, owner price suggestion, Confirmation assistant card, and `/assistant`. |
| Privacy notice (`/privacy`) | **Mocked:** a short placeholder PDPL notice, linked from the footer and the consent lines. Not legal text. |
| Confirmation (`/confirmation`) | **Mocked:** a random `MS7-1234`-style reference; 100% offline local inline SVG QR access pass (`src/components/QrAccessPass.tsx`, labelled `Demo access pass`); AI assistant greeting card (carries AI tag and AI disclosure); sample coordinator contact with a placeholder number; and interactive `"After your event (demo)"` section to attach example check-out photos (simulating refundable deposit hold release) and submit a demo-only venue review. No booking is made and nothing is stored remotely. |

## Project structure

```
src/config/business.ts   business rules and test values (commission, margin, VAT, cities, types)
src/data/                sample spaces and add-ons
src/lib/                 pricing, journey state and other pure logic, with tests
src/state/               JourneyContext: connects lib/journey.ts to React and sessionStorage
src/pages/               renter/, owner/, Home, Assistant
src/styles/tokens.css    Masa7a brand tokens, copied unchanged from the handoff
docs/handoff/masa7a/     the current handoff: README, brand kit, canvases, journeys, legal and event research
docs/handoff/archive/    the old Space Revival handoff (superseded)
CLAUDE.md, PLAN.md       context and build plan for Claude Code
```

## Brand

Fresh Signal, from `docs/handoff/masa7a/02_Brand/` (brandbook v1.1): Mint Signal, Electric Violet and Lime Pulse gradients on Cloud (#F5F7FC), White and Deep Ink (#0B1240); Lexend for headings and Inter for body, both bundled locally so the demo works offline; the masa7a logo "The Opening". Main buttons use the Electric Violet gradient with white text; white text only on violet, Deep Ink on mint and lime. Light theme ships first.

## Working on this with Claude Code

Open a terminal in this folder and run `claude`. It reads `CLAUDE.md` automatically. Project skills:

| Command | What it does |
|---|---|
| `/next-step` | Takes the next unchecked task in `PLAN.md`, builds and verifies it |
| `/brand-check` | Reviews screens against the brand and the handoff guardrails |
| `/screenshots` | Builds and captures the 1920×1080 deck screenshots |
| `/demo-check` | Rehearses both journeys on desktop, phone and offline |
