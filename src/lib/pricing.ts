import { ADDON_HOURS_PER_DAY, ADDON_MARGIN, COMMISSION_RATE, VAT_RATE, type BookingUnit } from '../config/business'
import { ADDONS } from '../data/addons'
import type { AddOn, Space } from '../data/types'

export interface BookingInput {
  space: Space
  unit: BookingUnit
  /** Whole hours when unit = 'hour', whole days when unit = 'day'. */
  quantity: number
  addOnIds: AddOn['id'][]
}

export interface PriceLine {
  /** 'space' for the venue line, otherwise the add-on id. */
  id: 'space' | AddOn['id']
  label: string
  amount: number
}

export interface PriceBreakdown {
  spaceLine: PriceLine
  addOnLines: PriceLine[]
  subtotal: number
  vat: number
  total: number
  /** Owner side: what the owner receives for the space after commission. */
  ownerPayout: number
  commission: number
  /** Space Revival's take: commission + add-on margin (shown on owner/finance views, not to renters). */
  platformRevenue: number
}

/** Why a booking can't be priced yet. The UI shows `message`; nothing throws during normal input. */
export type BookingProblem =
  | { kind: 'invalid-quantity'; message: string }
  | { kind: 'below-minimum'; minHours: number; message: string }

const round = (n: number) => Math.round(n * 100) / 100

/** Hours an hourly add-on is charged for on this booking. */
export function addOnHours(unit: BookingUnit, quantity: number): number {
  return unit === 'hour' ? quantity : quantity * ADDON_HOURS_PER_DAY
}

/** What Space Revival pays the vendor for this add-on on this booking. */
export function addOnVendorCost(addOn: AddOn, unit: BookingUnit, quantity: number): number {
  return addOn.unit === 'booking' ? addOn.vendorCost : addOn.vendorCost * addOnHours(unit, quantity)
}

/** What the renter pays for this add-on: vendor cost plus Space Revival's margin. */
export function addOnPrice(addOn: AddOn, unit: BookingUnit, quantity: number): number {
  return round(addOnVendorCost(addOn, unit, quantity) * (1 + ADDON_MARGIN))
}

/** Returns null when the booking is valid. Call this from the UI before `priceBooking`. */
export function validateBooking(space: Space, unit: BookingUnit, quantity: number): BookingProblem | null {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return { kind: 'invalid-quantity', message: `Choose at least 1 ${unit}.` }
  }
  if (unit === 'hour' && quantity < space.minHours) {
    return {
      kind: 'below-minimum',
      minHours: space.minHours,
      message: `${space.name} has a ${space.minHours}-hour minimum.`,
    }
  }
  return null
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** Prices a valid booking. Throws only on programmer error (call `validateBooking` first). */
export function priceBooking({ space, unit, quantity, addOnIds }: BookingInput): PriceBreakdown {
  const problem = validateBooking(space, unit, quantity)
  if (problem) throw new Error(problem.message)

  const rate = unit === 'hour' ? space.pricePerHour : space.pricePerDay
  const spaceAmount = round(rate * quantity)
  const spaceLine: PriceLine = { id: 'space', label: `${space.name} · ${plural(quantity, unit)}`, amount: spaceAmount }

  const chosen = ADDONS.filter((a) => addOnIds.includes(a.id))
  const addOnLines: PriceLine[] = chosen.map((a) => ({
    id: a.id,
    label: a.unit === 'hour' ? `${a.name} · ${addOnHours(unit, quantity)} h` : a.name,
    amount: addOnPrice(a, unit, quantity),
  }))
  const addOnTotal = addOnLines.reduce((sum, l) => sum + l.amount, 0)
  const addOnVendorTotal = chosen.reduce((sum, a) => sum + addOnVendorCost(a, unit, quantity), 0)

  const subtotal = round(spaceAmount + addOnTotal)
  const vat = round(subtotal * VAT_RATE)
  const commission = round(spaceAmount * COMMISSION_RATE)

  return {
    spaceLine,
    addOnLines,
    subtotal,
    vat,
    total: round(subtotal + vat),
    ownerPayout: round(spaceAmount - commission),
    commission,
    // Margin = what the renter pays for add-ons minus what vendors get, so the books balance to the halala.
    platformRevenue: round(commission + addOnTotal - addOnVendorTotal),
  }
}

/** True when booking the whole day costs less than the hours asked for. Used to nudge renters. */
export function dayRateIsCheaper(space: Space, hours: number): boolean {
  return space.pricePerDay < space.pricePerHour * hours
}

/** "SAR 3,200" for whole riyals, "SAR 1,234.50" otherwise (never "1,234.5"). */
export const formatSAR = (n: number) => {
  const digits = Number.isInteger(round(n)) ? 0 : 2
  return `SAR ${round(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
}
