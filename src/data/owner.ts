import type { BookingUnit, EventType } from '../config/business'
import type { OwnerListing } from '../lib/journey'

/**
 * EXAMPLE owner data — fictional, for the alpha prototype only. The UI labels all of it as
 * examples. Used by "Fill in an example" on /owner/list and when no listing exists yet.
 */
export const EXAMPLE_LISTING: Omit<OwnerListing, 'pricePerHour' | 'pricePerDay' | 'blockedDates'> = {
  name: 'Al Rakah warehouse',
  type: 'warehouse',
  city: 'Al Khobar',
  district: 'Al Rakah',
  sizeSqm: 420,
  capacity: 150,
  availableFor: ['product-launch', 'exhibition', 'pop-up', 'shoot'],
  photoCount: 0,
}

/** First month the availability calendar shows (the weeks around the expo). */
export const OWNER_CALENDAR_START = '2026-12'

export interface SampleOwnerBooking {
  /** First day, 'YYYY-MM-DD'. A multi-day booking covers the days after it too. */
  date: string
  event: EventType
  /** Kind of renter, never a real name. */
  renter: string
  unit: BookingUnit
  quantity: number
}

/** Example bookings shown on the owner's calendar and earnings. Fictional. */
export const SAMPLE_OWNER_BOOKINGS: SampleOwnerBooking[] = [
  { date: '2026-12-03', event: 'product-launch', renter: 'Marketing agency', unit: 'hour', quantity: 4 },
  { date: '2026-12-05', event: 'shoot', renter: 'Content creator', unit: 'hour', quantity: 3 },
  { date: '2026-12-10', event: 'workshop', renter: 'Training company', unit: 'day', quantity: 1 },
  { date: '2026-12-17', event: 'pop-up', renter: 'Fashion brand', unit: 'day', quantity: 2 },
  { date: '2026-12-26', event: 'corporate-offsite', renter: 'Engineering firm', unit: 'hour', quantity: 6 },
]
