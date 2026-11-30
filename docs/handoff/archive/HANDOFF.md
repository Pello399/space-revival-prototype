# Space Revival prototype handoff

BUS 200 · Section 11 · Team T4
From Baraa, 17 November 2026

## Start here

1. Read this README from top to bottom.
2. Look at the canvases in `04_BMC_VPC/light`. They define what the prototype has to show.
3. Build with the brand files: `05_Brand/tokens` for colours and fonts, `05_Brand/logos` for the logo.

## The ask

Build a clickable alpha prototype of Space Revival and send Baraa the GitHub repo. The pitch deck needs a "Solution & Idea" slide that shows an MVP or alpha prototype, and a "How It Works" slide that walks through the user journey. Your prototype feeds both.

| Date | Milestone | What it means for you |
|---|---|---|
| 25 Nov | BMC and VPC presented in class | Already done. They define what the prototype has to show. |
| 30 Nov | Pitch deck, financial brief and expo poster due | Screenshots and a short demo must be ready before this. Agree the exact handover date with Baraa. |
| 5 Dec | BUS 200 Expo | A live demo on a laptop or phone at the poster helps a lot. |

## The business in one minute

Space Revival is a marketplace that finds idle and underused properties in the Eastern Province (warehouses, empty shops, rooftops, farms, heritage houses), makes them safe and event-ready, and rents them by the hour or day to brands, creators, planners and private hosts.

It is more than a listings site. The team vets each space (ownership, permits, safety, access), helps set it up (layout, temporary setup, photos, pricing), and coordinates the booking, vendors and cleanup. The positioning line: we find, fix and fill idle spaces, with permit know-how built in.

Why now: the Saudi event-management market is forecast to grow from USD 2.59B (2025) to 3.92B (2031). Venues in Riyadh and Jeddah already run at 68% and 61% use. A 2025 law change also lets the government charge a fee of up to 5% of rental value on long-vacant buildings, so owners have a new reason to put empty space to work. Launch is in Dammam, Al Khobar and Dhahran.

## Who it is for

It is a two-sided marketplace, and the prototype should show both sides.

### Renters (demand)

- Brands, marketing agencies and small event planners (primary)
- Creators and photographers
- Companies booking offsites and workshops
- Private hosts: graduations, gatherings

Their pains: venues all look the same, busy and pricey halls, permits take 2–6+ weeks, slow quote-based booking, and many vendors to coordinate.

### Space owners (supply)

- Owners of vacant warehouses, shops, rooftops, farms (istirahas) and heritage houses
- Property managers and brokers

Their pains: the space sits empty for months, they may face the vacancy fee, they worry about damage and liability, and they have no time or know-how to run events.

## What the prototype should show

A clickable web prototype with sample data is enough. No real payments, accounts or back office are needed. Pick the stack you're fastest in, as long as it opens in a browser for the demo.

### Renter journey (Must)

1. **Describe the event:** type, guests, city, date, budget, or a free-text description.
2. **Matched spaces:** three to five best spaces, each with a short "why it fits".
3. **Space page:** photos, capacity, size, hourly and daily price, "Vetted" and "Permit-ready" badges.
4. **Book:** date and hours, add-ons (furniture, lighting, AV, cleaning, security), price breakdown.
5. **Confirmation:** booking summary, next steps, coordinator contact.

### Owner journey (Should)

1. **List a space:** type, location, size, photos, what it's available for.
2. **Suggested price:** recommended hourly and daily rates.
3. **Availability:** the owner opens or blocks dates.
4. **Earnings:** bookings and income, with the commission shown.

### Sample data

Use five to ten example spaces across Al Khobar, Dammam and Dhahran, covering the five space types. Label them clearly as examples in the UI and README. Don't present them as real listings or real owners.

## AI features (decided)

These four AI features are part of the business model. The first three lead the demo; the WhatsApp assistant can be a simple chat mock. Faked or scripted AI responses are fine for an alpha. Say in the README which parts are real and which are mocked.

| Feature | Problem it solves | Priority |
|---|---|---|
| **Venue matching:** describe the event, get the best spaces | Venues look the same; booking is slow | Lead |
| **Event previews:** show a raw space set up for that event | Hard to imagine an unusual space as a venue | Lead |
| **Price suggestions for owners:** based on season, demand and similar spaces | Owners don't know what to charge; events bunch in cooler months | Lead |
| **WhatsApp assistant:** Arabic and English; hands larger bookings to a human | Fast answers, 24/7 | Supporting |

Guardrails to show in the UI:

- Label previews "Concept preview, not a photo".
- AI never gives final permit advice. It can list likely steps, but the team confirms them.
- Renter and owner data falls under Saudi Arabia's Personal Data Protection Law (PDPL), so add a simple consent line on sign-up or booking.

## Business rules to reflect

| Rule | Value | Status |
|---|---|---|
| Booking unit | By the hour or by the day | Decided |
| Commission | 10–15% per booking (below the 15–19% global platforms take) | Test value to be set in the financial brief |
| Owner fees | Free photos and listing; commission only. Optional onboarding or activation fee and venue-management fee | Test value |
| Add-ons | Furniture, lighting, AV, cleaning, security, sold with a margin | Decided |
| Premium listings | Owners can pay to be featured | Decided, low priority |
| Cities | Al Khobar, Dammam, Dhahran; Riyadh and Jeddah later | Decided |
| First uses | Shoots, workshops, exhibitions, pop-ups | Decided |
| Language | Arabic and English | Confirm |
| Currency | SAR | Decided |

## Brand

The full identity is in `05_Brand/Space_Revival_Brand_Identity.pdf` and the three brand sheets next to it. The essentials are below. Ship the light theme first; the dark theme is defined and optional.

### Logo

A doorway (the space) with a rising sun (its revival) and a small spark, next to the "SPACE / REVIVAL" wordmark. SVG and PNG files are in `05_Brand/logos/`:

- `logo-light`: for light backgrounds
- `logo-light-with-tagline`: the same, with the tagline
- `logo-dark`: for dark backgrounds
- `icon-white`: place it on Coral

The SVG wordmark is live text in Poppins Bold. Load Poppins in the app, or convert the text to outlines.

### Colour: light theme

| Name | Hex | Use |
|---|---|---|
| Ink | #1B2A41 | text, dark cards |
| Coral | #E4573D | accent, buttons |
| Sand | #F5F1EA | page background |
| White | #FFFFFF | cards |
| Muted | #5B6676 | secondary text |
| Line | #E2DACB | borders |
| Teal | #1F8A7E | |
| Plum | #6A55A3 | |
| Amber | #C9811C | |
| Green | #1E8A5A | success, gains |

### Colour: dark theme

| Name | Hex | Use |
|---|---|---|
| Night | #0F1724 | background |
| Slate | #1A2536 | cards |
| Paper | #F2EDE4 | text |
| Deep | #26374F | highlight cards |
| Mist | #A3ADBD | secondary text |
| Edge | #2C3A50 | borders |
| Glow Coral | #FF6A4D | accent |
| Glow Teal | #2FB3A3 | |
| Glow Plum | #9C88E0 | |
| Glow Green | #3BB37A | |

### Type

- Poppins Bold (700) for display, SemiBold (600) for headings.
- Inter Regular (400) for body at 17 px with 23.5 px line height; SemiBold (600) for labels in caps with 0.06 em tracking.

Both are free on Google Fonts. Use Coral for at most one main action per screen, so it stays the accent.

### Tokens

Use `05_Brand/tokens/tokens.css`. It defines every colour above as a CSS variable (`--sr-ink`, `--sr-coral`, `--sr-sand` and so on), plus the fonts and card radius. Light is the default. Set `data-theme="dark"` on `<html>` to switch to dark. `05_Brand/tokens/tokens.json` has the same values for JavaScript or design tools.

```html
<link rel="stylesheet" href="tokens.css">
<style>
  body   { background: var(--sr-sand); color: var(--sr-ink); font-family: var(--sr-font-body); }
  h1, h2 { font-family: var(--sr-font-display); }
  .card  { background: var(--sr-white); border: 1px solid var(--sr-line); border-radius: var(--sr-radius-card); }
  .btn   { background: var(--sr-coral); color: #fff; }
</style>
```

### Voice

Line: Find. Fix. Fill. Tone: clear, local, trustworthy, resourceful. Write plainly and name real places (Khobar, Dammam, Dhahran) and real prices in SAR.

## What's in this folder

| Path | What it is |
|---|---|
| `README.md` | This file. |
| `Space_Revival_Prototype_Handoff.pdf` | The same handoff as a PDF. |
| `01_Course_Brief/BUS200_Entrepreneurship_Project_Brief.docx` | The course requirements. The pitch deck slide list is in it. |
| `02_Proposal/Space_Revival_Proposal.pdf` | Deliverable 1: the idea, market evidence and target market. |
| `03_Progress_Report/` | Deliverable 2. |
| `03_Progress_Report/Space_Revival_Deliverable2_Explanation.html` | Market outlook, competitor benchmark (Peerspace, Gathern, NOX, Ithra…), validation plan, go-to-market. |
| `03_Progress_Report/Space_Revival_Deliverable2_Progress_Report.pptx` | The progress report slides. |
| `03_Progress_Report/Space_Revival_Deliverable2_Presentation_Script.pdf` | The script for presenting the progress report. |
| `03_Progress_Report/Space_Revival_Deliverable2_Questions_and_Answers.pdf` | Likely questions and answers on the progress report. |
| `04_BMC_VPC/light/` | Business Model Canvas and both Value Proposition Canvases, light theme: `Space_Revival_BMC_VPC_Light.pdf` (all three) and one PNG each (`Space_Revival_BMC_Light.png`, `Space_Revival_VPC_Renters_Light.png`, `Space_Revival_VPC_Owners_Light.png`). |
| `04_BMC_VPC/dark/` | The same canvases in the dark theme: `Space_Revival_BMC_VPC_Dark.pdf` and three PNGs. |
| `05_Brand/Space_Revival_Brand_Identity.pdf` | The brand identity: logo, colours, type, components, voice, dark theme. |
| `05_Brand/Brand_Sheet_1_Logo_and_Colour.png` | Brand sheet 1: logo and colour. |
| `05_Brand/Brand_Sheet_2_Type_Components_Voice.png` | Brand sheet 2: type, components and voice. |
| `05_Brand/Brand_Sheet_3_Dark_Theme.png` | Brand sheet 3: the dark theme. |
| `05_Brand/logos/` | Logo files, SVG and PNG: `logo-light`, `logo-light-with-tagline`, `logo-dark`, `icon-white`. |
| `05_Brand/tokens/tokens.css` | Drop-in CSS colour and font tokens, light and dark. |
| `05_Brand/tokens/tokens.json` | The same tokens as JSON. |
| `05_Brand/source_files/` | `.vectorcraft` sources for the brand identity and canvases, made in the VectorCraft vector editor. Not needed to build the app. |

Competitors worth looking at for flow ideas: Peerspace (hourly bookings of unique spaces) and Gathern (a Saudi booking platform for stays).

## What to send back

- The GitHub repo link, with Baraa added as a collaborator if it's private.
- A README with how to run it, and which parts are real and which are mocked.
- A live link if you host it (Vercel, Netlify or GitHub Pages are fine).
- Three to five screenshots at 1920×1080 for the deck: matching results, a space page with a preview, the booking summary, and the owner's price suggestion.

## Open questions

- Arabic and English from day one, or English first?
- Commission and fee values, which come from the financial brief.
- Does the demo need to run offline at the expo?

---

Prepared from the team's Deliverables 1–3 and the Space Revival brand identity. Market figures come from the sources cited in those deliverables.
