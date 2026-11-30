---
description: Review screens against the Masa7a (Fresh Signal) brand and the handoff guardrails. Use after building or restyling a screen, or when asked "is this on brand".
argument-hint: [route or file, optional]
---

Check $ARGUMENTS (or every route if empty) against the brand and guardrails. Read `CLAUDE.md` (Brand, AI and Legal rules) and `docs/handoff/masa7a/README.md` first; the full brand book is `docs/handoff/masa7a/02_Brand/masa7a-brandbook.pdf`.

Report a short table (screen · issue · fix) for:
- Colours: any raw hex outside `styles/`, wrong token use, any coral, more than one violet-gradient `btn-primary` on a screen, white text on mint or lime
- Type: Lexend for headings and numbers, Inter for body; sentence case (all caps only for labels); label style for caps labels
- Shape: pills for buttons and chips, 16 px cards, 12 px inputs, violet focus ring
- Logo: masa7a lockup (white version on dark), about 160 px wide in the header; app icon as favicon; never redrawn or recoloured
- Voice: say the number, plain and local, SAR prices, no exclamation marks, no "guaranteed"
- Guardrails: Example badge on sample data, "AI preview" label on previews, AI tag on AI features, no final permit advice, no vacancy-fee promises, PDPL consent before booking/listing
Then fix the clear-cut issues and list anything that needs a team decision.
