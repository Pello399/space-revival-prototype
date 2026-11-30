import { OWNER_MIN_HOURS, SPACE_TYPE_LABEL } from '../config/business'
import { SAMPLE_OWNER_BOOKINGS, type SampleOwnerBooking } from '../data/owner'
import { SPACES } from '../data/spaces'
import type { Space } from '../data/types'
import type { OwnerListing } from './journey'
import { priceBooking } from './pricing'

/** Owner-side helpers: the listed space as a priceable Space, booked days and earnings. */

/** The owner's listing as a Space, so lib/pricing.ts can price bookings at the owner's rates. */
export function listingSpace(listing: Pick<OwnerListing, 'name' | 'type' | 'city' | 'district' | 'sizeSqm' | 'capacity'>, rates: { hourly: number; daily: number }): Space {
  return {
    ...SPACES[0],
    id: 'owner-listing',
    name: listing.name || `Your ${SPACE_TYPE_LABEL[listing.type].toLowerCase()}`,
    type: listing.type,
    city: listing.city,
    district: listing.district,
    sizeSqm: listing.sizeSqm,
    capacity: listing.capacity ?? 0,
    pricePerHour: rates.hourly,
    pricePerDay: rates.daily,
    minHours: OWNER_MIN_HOURS,
    photos: [],
    featured: false,
  }
}

const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Every day a booking takes: one for an hourly booking, `quantity` for a multi-day one. */
export const bookingDays = (b: SampleOwnerBooking): string[] =>
  Array.from({ length: b.unit === 'day' ? b.quantity : 1 }, (_, k) => addDays(b.date, k))

/** Booked days of the sample bookings, by date. */
export function bookedDays(bookings: SampleOwnerBooking[] = SAMPLE_OWNER_BOOKINGS): Map<string, SampleOwnerBooking> {
  return new Map(bookings.flatMap((b) => bookingDays(b).map((d) => [d, b] as const)))
}

export interface EarningsRow {
  booking: SampleOwnerBooking
  gross: number
  commission: number
  payout: number
}

/** What each sample booking earns at the owner's rates: space price, commission, payout (no add-ons, no VAT). */
export function ownerEarnings(space: Space, bookings: SampleOwnerBooking[] = SAMPLE_OWNER_BOOKINGS) {
  const rows: EarningsRow[] = bookings.map((booking) => {
    const p = priceBooking({ space, unit: booking.unit, quantity: Math.max(booking.quantity, booking.unit === 'hour' ? space.minHours : 1), addOnIds: [] })
    return { booking, gross: p.spaceLine.amount, commission: p.commission, payout: p.ownerPayout }
  })
  const sum = (k: 'gross' | 'commission' | 'payout') => Math.round(rows.reduce((t, r) => t + r[k], 0) * 100) / 100
  return { rows, gross: sum('gross'), commission: sum('commission'), payout: sum('payout') }
}
