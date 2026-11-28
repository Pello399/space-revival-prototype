# Design decisions

The user's design decisions for the Space Revival prototype. **Only the user decides what goes in here.**
Claude adds an entry only after the user picks something (usually after `/design-options`), and follows every entry on every screen.

## Fixed by the brand (not open)

Brand colours, fonts and logo, as set in `CLAUDE.md` → "Brand" and `docs/handoff/brand/`. Layout, components and flow are open and decided below.

## Decisions

### 2026-11-28 · Matched spaces (`/matches`)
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
