/**
 * Business rules from the handoff (docs/handoff/masa7a/README.md; earlier rules from docs/handoff/archive/HANDOFF.md).
 *
 * Every value marked TEST is a placeholder until the team's Financial Brief sets it.
 * Change it HERE only; never hard-code these numbers in components.
 */

export const CURRENCY = 'SAR' as const

/** Locked by Financial Brief: booking commission taken from the owner's payout. */
export const COMMISSION_RATE = 0.1

/** Locked by Financial Brief: service fee Masa7a charges the renter on the venue subtotal. */
export const RENTER_SERVICE_FEE_RATE = 0.05

/** Locked by Financial Brief: margin Masa7a adds on vendor add-ons (furniture, lighting, AV, cleaning, security). */
export const ADDON_MARGIN = 0.2

/** Saudi VAT (15%), applied to Masa7a's service fee. Masa7a invoices only its fee; the SAMA-licensed payment partner handles split payouts. */
export const VAT_RATE = 0.15

export type RenterTrack = 'personal' | 'professional'

/** Refundable security deposit hold (a hold, not a charge; released after clean check-out). */
export const DEPOSIT_HOLD: Record<RenterTrack, number> = {
  personal: 500,
  professional: 2000,
}

export const DEPOSIT_RELEASE_DAYS = 3
export const PERSONAL_MAX_GUESTS = 150
export const PERSONAL_MIN_LEAD_HOURS = 24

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

// --- Owner price suggestions (lib/priceSuggestion.ts). All TEST values until the team sets them.

/** Months (1–12) when events bunch up: the cooler season, October to April. */
export const BUSY_MONTHS = [10, 11, 12, 1, 2, 3, 4]
/** TEST value: suggested price multiplier in the busy and the quiet (summer) season. */
export const SEASON_FACTOR = { busy: 1.1, quiet: 0.85 } as const
/** TEST value: extra suggested for Thursday to Saturday evenings, when demand peaks. */
export const PEAK_UPLIFT = 0.15
/** TEST value: a suggested day rate is about this many hours at the hourly rate. */
export const DAY_RATE_HOURS = 7
/** TEST value: never suggest less than this per hour. */
export const MIN_SUGGESTED_HOURLY = 100
/** TEST value: minimum booking length for a newly listed space. */
export const OWNER_MIN_HOURS = 2

// --- Legal rules (docs/handoff/masa7a/05_Research/masa7a-legal-check.html). Research, not legal advice.

/** Platform licence shown in the footer. PLACEHOLDER until REGA issues the FAL e-platform licence. */
export const REGA_FAL_LICENCE = '1100 0000 00 (placeholder)'

/** Working days a GEA permit for a public event usually takes (legal check: about 30 working days). */
export const GEA_PERMIT_WORKING_DAYS = 30

/** Saudi weekend (0 = Sunday … 6 = Saturday): Friday and Saturday. */
export const WEEKEND_DAYS = [5, 6]

/** TEST values: cancellation and refund terms shown on every booking (journeys demo, clause "Cancellation"). */
export const CANCELLATION_TERMS = [
  'Full refund up to 7 days before',
  '50% back up to 48 hours before',
  'After that, no refund of the space fee',
] as const

/** Bookings this many guests or larger get a named event coordinator (BMC: "Event coordinator for larger bookings"). */
export const COORDINATOR_GUEST_THRESHOLD = 80

export const CITIES = ['Al Khobar', 'Dammam', 'Dhahran'] as const
export type City = (typeof CITIES)[number]

export const SPACE_TYPES = ['warehouse', 'shop', 'rooftop', 'cafe', 'farm', 'heritage', 'office', 'beach-house'] as const
export type SpaceType = (typeof SPACE_TYPES)[number]

export const SPACE_TYPE_LABEL: Record<SpaceType, string> = {
  warehouse: 'Warehouse',
  shop: 'Empty shop',
  rooftop: 'Rooftop',
  cafe: 'Café (quiet hours)',
  farm: 'Farm / istiraha',
  heritage: 'Heritage house',
  office: 'Office (vacant floor)',
  'beach-house': 'Beach house',
}

/**
 * Launch event types ("Start with" in the Event Playbook) plus legacy sample tags kept
 * for existing space/booking data compatibility. Pool days, full weddings, football,
 * and overnight stays are held for later and cannot be selected.
 */
export const EVENT_TYPES = [
  'business-meeting',
  'workshop',
  'hackathon',
  'conference',
  'company-gathering',
  'product-launch',
  'pop-up',
  'brand-activation',
  'birthday-party',
  'new-baby',
  'friends-gathering',
  'eid-ramadan',
  'engagement',
  'cafe-quiet-hours',
  'shoot',
  'exhibition',
  'corporate-offsite',
  'team-retreat',
  'private-gathering',
  'graduation',
  'sunset-dinner',
] as const
export type EventType = (typeof EVENT_TYPES)[number]

export const EVENT_TYPE_LABEL: Record<EventType, string> = {
  'business-meeting': 'Business meeting',
  workshop: 'Workshop',
  hackathon: 'Hackathon',
  conference: 'Conference',
  'company-gathering': 'Company gathering',
  'product-launch': 'Product launch',
  'pop-up': 'Pop-up shop',
  'brand-activation': 'Brand activation',
  'birthday-party': 'Birthday party',
  'new-baby': 'New-baby reception',
  'friends-gathering': "Friends' get-together",
  'eid-ramadan': 'Eid & Ramadan gathering',
  engagement: 'Milka / engagement (50–100)',
  'cafe-quiet-hours': 'Café quiet hours',
  shoot: 'Photo / video shoot',
  exhibition: 'Exhibition',
  'corporate-offsite': 'Corporate offsite',
  'team-retreat': 'Team retreat',
  'private-gathering': 'Private gathering',
  graduation: 'Graduation',
  'sunset-dinner': 'Sunset dinner',
}

export const LAUNCH_EVENT_GROUPS: readonly { label: string; events: readonly EventType[] }[] = [
  {
    label: 'Professional',
    events: [
      'business-meeting',
      'workshop',
      'hackathon',
      'conference',
      'company-gathering',
      'product-launch',
      'pop-up',
      'brand-activation',
    ],
  },
  {
    label: 'Personal (private, up to 150)',
    events: ['birthday-party', 'new-baby', 'friends-gathering', 'eid-ramadan', 'engagement'],
  },
  {
    label: 'Cafés',
    events: ['cafe-quiet-hours'],
  },
] as const

export interface ComingLaterEvent {
  id: 'full-wedding' | 'pool-day' | 'football' | 'overnight'
  label: string
  note: string
}

export const COMING_LATER_EVENTS: readonly ComingLaterEvent[] = [
  {
    id: 'full-wedding',
    label: 'Full wedding',
    note: 'Milka and engagements for 50–100 guests are available now',
  },
  {
    id: 'pool-day',
    label: 'Pool day / pool party',
    note: 'Safety framework in progress',
  },
  {
    id: 'football',
    label: 'Football & sports',
    note: 'Fit-out partner coming later',
  },
  {
    id: 'overnight',
    label: 'Overnight stays',
    note: 'Daytime and evening bookings only at launch',
  },
] as const

export const SAUDI_FILTER_IDS = [
  'prayer-space',
  'parking',
  'separate-or-women-only',
  'evening-timing',
  'noise-limits-ok',
] as const
export type SaudiFilterId = (typeof SAUDI_FILTER_IDS)[number]

export const SAUDI_FILTER_LABEL: Record<SaudiFilterId, string> = {
  'prayer-space': 'Prayer space',
  parking: 'Dedicated parking',
  'separate-or-women-only': 'Separate / women-only areas',
  'evening-timing': 'Evening timing',
  'noise-limits-ok': 'Residential noise-safe',
}

/** Coordinator shown on confirmation. Fictional sample contact; the number is a placeholder. */
export const SAMPLE_COORDINATOR = {
  name: 'Masa7a events team',
  whatsapp: '+966 5X XXX XXXX',
  hours: 'Sun–Thu, 9:00–21:00',
}
