import { SMALL_EVENT_MAX_GUESTS } from '../config/business'
import type { Space } from '../data/types'

/**
 * Likely permit steps for an event in a space. A plain checklist, never final advice:
 * every list is shown with PERMIT_DISCLAIMER, and the Masa7a team confirms permits.
 *
 * Source: docs/handoff/archive/Deliverable2_Explanation.txt (permits paragraph) and docs/handoff/masa7a/05_Research/masa7a-legal-check.html: public and ticketed
 * events need General Entertainment Authority permits; safety plans go through the Ministry of
 * Interior; venues through the municipality; small indoor events ~2–3 weeks, larger 4–6+ weeks.
 */
export const PERMIT_DISCLAIMER =
  'Likely steps only, not final advice. The Masa7a team confirms the permits for your event.'

export function likelyPermitSteps(space: Space, guests: number | null): string[] {
  const large = (guests ?? 0) > SMALL_EVENT_MAX_GUESTS
  const timing = large
    ? 'Larger events usually take 4–6 weeks or more to clear'
    : space.indoor
      ? 'Small indoor events usually take 2–3 weeks to clear'
      : 'The team confirms timing for open-air events (small indoor events take about 2–3 weeks)'
  return [
    'Event licence from the General Entertainment Authority, if the event is public or ticketed',
    guests ? `Safety plan for ${guests} guests, approved through the Ministry of Interior` : 'Safety plan for your guest count, approved through the Ministry of Interior',
    space.permitReady
      ? 'Venue approval from the municipality (this space already has it)'
      : 'Venue approval from the municipality (the team is still checking this space)',
    timing,
  ]
}
