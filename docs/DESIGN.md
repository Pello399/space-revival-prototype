# Design decisions

The user's design decisions for the Masa7a prototype (formerly Space Revival). **Only the user decides what goes in here.**
Claude adds an entry only after the user picks something (usually after `/design-options`), and follows every entry on every screen.

## Fixed by the brand (not open)

The Masa7a Fresh Signal brand, as set in `CLAUDE.md` → "Brand" and `docs/handoff/masa7a/02_Brand/` (brandbook v1.1, tokens, logo, fonts). Layout, spacing, components, hierarchy, flow and motion are open and decided below.

**Rebrand, 2026-11-30 (the user's request: "Rebrand to Masa7a").** The brand now overrides the style words in the entries below: wherever they say coral, read the Electric Violet gradient (main button) or solid violet (small accents, underlines, progress); Poppins is now Lexend; Sand is Cloud. Headlines that said "all caps" are now sentence case, because the brandbook allows all caps only for labels. Layout, flow and components are unchanged.

## Decisions

### 2026-11-30 · Legal and AI labels
- **Picked:** "Legal and AI labels" first; built straight into the existing screens, since the handoff and brandbook fix how the labels look.
- **AI tag** (`components/AiTag.tsx`): the Lime Pulse "AI" pill before the label it marks: the match score on Matches ("AI 100% match", next to the district) and in "Why it fits" on the Space page; "See it set up"; "Suggested per hour" on the price page; the assistant's eyebrow; a one-line note under the first question on Describe.
- **Set-up previews:** a small "AI preview" watermark in the image's bottom-right corner (dark pill), and the white badge "AI · Set-up preview, not a photo" where the old "Concept preview" tag was.
- **Licences:** "Municipal licence ✓" and "Civil Defense ✓" mint chips replace "Vetted" and "Permit-ready" in the Space page hero; unlicensed spaces show a violet-tint note instead of the *Book* button. REGA ad licence number in small slate text under the booking button; REGA FAL licence and a privacy link in the footer.
- **Book:** an "Open to the public or ticketed?" ink segmented control (No, private · Yes, public) after the date; "Yes" opens a white note with a violet left rule (GEA permit, earliest date). "Daytime and evening only: no overnight stays" under the date; cancellation terms under the price summary; payment-partner line at the bottom of the card.
- **Privacy notice** (`/privacy`): one reading column, eyebrow, big headline, placeholder note, a thin-rule list of sections.

### 2026-11-30 · WhatsApp assistant (`/assistant`)
- **Picked:** "Build directly in E" (no lab options); the user reviews the result.
- **Layout:** left: eyebrow "WhatsApp assistant · scripted demo", big all-caps headline "Ask us on WhatsApp", a short paragraph, the four things it does as thin-rule ✓ lines, and the prototype note. Right: a phone-style chat card (28px radius, ink header with the white icon on a coral circle, sand chat area).
- **Chat:** assistant bubbles white on the left, yours green-tint on the right, Arabic bubbles right-to-left; example spaces as small outlined cards with the Example badge; a centred grey note when the chat passes to the sample coordinator; a typing indicator; quick-question chips above an input with an ink round send button (no coral button on this screen).

### 2026-11-30 · Owner journey (List → Price → Availability → Earnings)
- **Picked:** "Build directly in E" (no lab options); the user reviews the result.
- **All four screens:** a thin numbered step row (01 List · 02 Price · 03 Availability · 04 Earnings, coral underline on the current step), a big all-caps headline, content left and an outline card right (sticky on desktop) holding the one coral button.
- **List your idle space:** chips for space type, city and "available for" events; plain inputs for name, district, size and guests; photo picker with local previews; a "Fill in an example" outline button; the right card says "Free photos and listing. Commission only." with the PDPL consent and *Get my suggested price*.
- **Your suggested price:** the hourly rate huge, day rate and Thu–Sat evening rate beside it, numbered "Why this price" reasons, the "similar example spaces" table below; right card with −/+ price steppers, a payout example and *Use this price*.
- **Open your dates:** month calendar (weeks start Sunday), open = white, closed by the owner = sand with the date struck through, booked example = ink with the event name; month counts and the month's example bookings in the right card; *See my earnings*.
- **Your earnings:** a totals row (bookings, booking value, commission, payout in big type), the bookings table with commission and payout per booking, a right card with "Free photos and listing. Commission only." and the vacancy-fee note (not legal advice).

### 2026-11-30 · Example photos and the Space page gallery
- **Picked:** the user's own brief (photo integration request), built directly in the direction E style.
- **Images:** AI-generated example images per space, four camera angles: 1 outside, 2 main area, 3 secondary area, 4 smaller room or detail. `public/spaces/<id>/empty-<n>.jpg` and `public/previews/<id>-<event>-<n>.jpg` (the preview is the same angle set up for an event). Max 1920 px wide, JPEG ~82. Alt text for every image lives in `src/data/spaces.ts`.
- **Space page gallery** (replaces the "empty vs set up" photo pair): a large 16:9 image of one angle, an *Empty / Set up* toggle (ink segmented control, not coral) that switches that angle between the empty photo and its concept preview, and a row of four angle thumbnails under it. The "Concept preview, not a photo" tag sits on the image whenever a preview shows; the caption names the angle and the event.
- **Event chips:** when a space has previews for more than one event (the beach villa: Birthday party, Pool party, Engagement, Team retreat), chips switch the event and jump to the angle that has it. Only events with an image get a chip. Default: the brief's event, else the first one the space has.
- **Hero angle** (Home, Matches slider and cards, Space page hero): Rakah, Corniche and the office floor use angle 2 (the main area); the villa uses angle 1 (from the beach). Matches leads with the angle that has a preview of the brief's event; if the space has none, it shows its first preview and the button says which event ("See it set up for a product launch").
- **Long names** (over 24 characters) get a smaller headline on Matches and the Space page hero, and desktop Matches shows at most three side cards.

### 2026-11-30 · Direction E: photo slider + Céragrès sections (Home, Matches, Space page)
- **Picked:** direction E, the user's own brief (references: a full-screen travel slider and ceragres.ca), approved in the lab ("Yes, build E"). Replaces lab looks A–D and the Matches "Ranked list" below.
- **Matches (the showpiece):**
  - Full-screen photo slider, one slide per matched space. Background is the space's empty photo with a dark fade on the left; after ~2 s, or on *See it set up*, it crossfades to the event preview with the "Concept preview, not a photo" tag visible.
  - Left: small-caps eyebrow (district · city) + Example tag, huge all-caps headline (space name), 3 "why it fits" lines, price for the event incl. VAT, coral *Book this space* and a thin-outline *See it set up →*.
  - Right: tall portrait cards for the other matches (name and city at the bottom). Next: the next card expands into the background (clip-path, ~600 ms), the cards slide left and the headline changes. Previous: crossfade.
  - Bottom: round previous/next arrows, a thin progress bar, a big slide number ("01 / 03"). Keyboard arrows work.
  - Phone: full-screen photo with the text on top; the other matches become a swipeable row under it.
- **Home:** the same slider, lighter (no cards, no preview), cycling featured example spaces every 5 s, "FIND. FIX. FILL." with *Describe your event* as the coral button. Below the first screen: Céragrès-style sections (big statement, How it works 01–04, example-space photo grid with a thin facts row under each photo).
- **Space page:** keeps the option A layout (photo on top, details left, sticky booking card right) in the Céragrès style: photo hero with the name in caps, a facts row, an "empty vs set up" photo pair, thin-rule lists, an outline booking card.
- **Type and components:** headlines Poppins Bold, all caps, tight tracking (until the team confirms a narrow display font); Inter body; small-caps labels with wide tracking; thin-outline buttons with a boxed arrow; square-cornered photos; generous spacing; muted colours. Coral only for the one main button and small accents.
- **Images:** see "Example photos and the Space page gallery" above; spaces without images show clearly labelled placeholders.
- **Demo:** the scripted brief "Product launch, 80 guests, Al Khobar, up to SAR 4,000" always returns The Rakah Warehouse, Corniche View Rooftop and King Fahd Road Office Floor (was Second Industrial Loft until it has photos); the matcher really runs.
- **Applies to:** Home, Matches, Space page. Describe (option C) keeps its own decision until the user asks to restyle it.
- **Not chosen:** looks A Night, B Bold blocks, C Soft glow, D Spec sheet (unslop).

### 2026-11-28 · Space page (`/space/:id`)
- **Picked:** option A, "Listing with booking card" ("option A")
- **What that means:**
  - Wide photo on top.
  - Below, two columns. Left: type · district, city label; name; Vetted / Permit-ready / Example badges; summary; a "Why it fits your …" card (✓ list, shown when there is a brief); "See it set up for your event" concept preview (labelled "Concept preview, not a photo"); "What's there" amenity chips; "Likely permit steps" numbered list with the team-confirms disclaimer.
  - Right: a sticky card with the hourly price, "or … / day · minimum N hours", "For your event" total incl. VAT, the one coral *Book this space* button, and the sample rating labelled as example data.
  - On a phone everything stacks, with the booking card last.
- **Applies to:** this screen only.
- **Not chosen:** B "Preview first", C "One-screen fact sheet".
- **Note from the user:** likes the features; wants the overall look of the site to be "more cool". The look was then decided as direction E (above); this layout stays.

### 2026-11-28 · Matched spaces (`/matches`) · superseded by direction E (2026-11-30)
- **Picked:** option A, "Ranked list" ("Matches: A.")
- **What that means:**
  - Top: a white "Your brief" bar with the brief as chips and an *Edit* link back to `/find`.
  - Heading "N spaces fit your …", with a one-line "Smart match" caption saying it's ranked from sample spaces.
  - One wide card per space, in rank order: photo on the left; middle has `#rank`, a "Best match" tag on #1, type · city label, name, a ✓ "why it fits" checklist (guests, a highlight, location, budget) and Vetted / Permit-ready / Example badges; right column has "For your event" price incl. VAT, the hourly "from" price, and a *View space* secondary button.
  - The #1 card gets the coral top stripe. On a phone the columns stack (photo, details, price).
- **Applies to:** this screen only.
- **Not chosen:** B "Top pick + alternatives", C "Compare side by side".

### 2026-11-28 · Describe the event (`/find`)
- **Picked:** option C, "Step by step" ("Describe: C.")
- **What that means:**
  - One question per screen, four steps: *Event* (tiles for each event type), *Guests* (chips: about 20 / 50 / 80 / 150 / 200+), *Where and when* (city chips + date), *Budget* (chips "Up to SAR …", for the space incl. VAT).
  - A segmented progress bar and "Step N of 4 · …" label on top.
  - *Back* (ghost) and *Next* (secondary); the last step shows *Find my spaces* as the one coral button.
  - A ghost link "Rather type it in one sentence?" on the right of the button row.
- **Applies to:** this screen only.
- **Not chosen:** A "Conversation first", B "Form with live brief".

<!--
Entry format (newest first):

### YYYY-MM-DD · <screen or component>
- **Picked:** option <letter>, "<option name>"
- **What that means:** layout / components / flow in 2–4 bullets, concrete enough to build from
- **Applies to:** this screen only | all screens with <pattern>
- **Not chosen:** <other options, one line each>, kept for reference only
-->
