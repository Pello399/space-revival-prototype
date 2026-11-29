/**
 * Business rules from the handoff (docs/handoff/HANDOFF.md, "Business rules to reflect").
 *
 * Every value marked TEST is a placeholder until the team's Financial Brief sets it.
 * Change it HERE only; never hard-code these numbers in components.
 */

export const CURRENCY = 'SAR' as const

/** TEST value: booking commission taken from the owner's payout. Range in the canvas: 10–15%. */
export const COMMISSION_RATE = 0.12

/** TEST value: margin Space Revival adds on vendor add-ons (furniture, lighting, AV, cleaning, security). */
export const ADDON_MARGIN = 0.25

/** Saudi VAT, applied to the renter's total. */
export const VAT_RATE = 0.15

/** TEST value: optional one-off owner onboarding / activation fee. Listing and photos stay free. */
export const OWNER_ACTIVATION_FEE = 0

/** TEST value: hours an hourly add-on (e.g. security) is charged for on each full-day booking. */
export const ADDON_HOURS_PER_DAY = 10

/** Booking unit is decided: by the hour or by the day. */
export type BookingUnit = 'hour' | 'day'

/**
 * TEST value: largest guest count we call a "small" event when showing likely permit timing
 * (Deliverable 2: small indoor events ~2–3 weeks, larger events 4–6+ weeks). Team to confirm.
 */
export const SMALL_EVENT_MAX_GUESTS = 100

/** Bookings this many guests or larger get a named event coordinator (BMC: "Event coordinator for larger bookings"). */
export const COORDINATOR_GUEST_THRESHOLD = 80

export const CITIES = ['Al Khobar', 'Dammam', 'Dhahran'] as const
export type City = (typeof CITIES)[number]

export const SPACE_TYPES = ['warehouse', 'shop', 'rooftop', 'farm', 'heritage'] as const
export type SpaceType = (typeof SPACE_TYPES)[number]

export const SPACE_TYPE_LABEL: Record<SpaceType, string> = {
  warehouse: 'Warehouse',
  shop: 'Empty shop',
  rooftop: 'Rooftop',
  farm: 'Farm / istiraha',
  heritage: 'Heritage house',
}

/** First uses (decided): shoots, workshops, exhibitions, pop-ups. Plus private and corporate segments. */
export const EVENT_TYPES = [
  'shoot',
  'workshop',
  'exhibition',
  'pop-up',
  'product-launch',
  'brand-activation',
  'private-gathering',
  'corporate-offsite',
] as const
export type EventType = (typeof EVENT_TYPES)[number]

export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  shoot: 'Photo / video shoot',
  workshop: 'Workshop',
  exhibition: 'Exhibition',
  'pop-up': 'Pop-up shop',
  'product-launch': 'Product launch',
  'brand-activation': 'Brand activation',
  'private-gathering': 'Private gathering',
  'corporate-offsite': 'Corporate offsite',
}

/** Coordinator shown on confirmation. Fictional sample contact; the number is a placeholder. */
export const SAMPLE_COORDINATOR = {
  name: 'Space Revival events team',
  whatsapp: '+966 5X XXX XXXX',
  hours: 'Sun–Thu, 9:00–21:00',
}
