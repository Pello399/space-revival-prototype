import type { EventBrief } from '../lib/journey'

/**
 * The scripted demo brief for the deck and the expo: "Product launch, 80 guests, Al Khobar,
 * up to SAR 4,000". The matcher really runs on it; match.test.ts checks it always returns
 * DEMO_SPACE_IDS. Fictional example, like all sample data.
 */
export const DEMO_BRIEF: EventBrief = {
  eventType: 'product-launch',
  guests: 80,
  city: 'Al Khobar',
  /** A Thursday, after the expo, so Book can pre-fill a plausible date. */
  date: '2026-12-10',
  budgetSAR: 4000,
  hours: null,
  freeText: 'Product launch for 80 guests in Khobar, budget 4,000 SAR',
}
export const DEMO_EVENT_LABEL = 'Product launch'
/** Prepared images: public/spaces/<id>/empty.jpg and public/previews/<id>-launch.jpg (see components/SpaceImage.tsx). */

export const DEMO_SPACE_IDS = ['rakah-warehouse', 'corniche-rooftop', 'dammam-industrial-loft'] as const
