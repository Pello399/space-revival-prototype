import { ADDON_MARGIN, COMMISSION_RATE, VAT_RATE, type BookingUnit } from '../config/business'
import { ADDONS } from '../data/addons'
import type { AddOn, Space } from '../data/types'

/** Hours counted for an hourly add-on (e.g. security) on a full-day booking. */
export const HOURS_PER_DAY = 10

export interface BookingInput {
  space: Space
  unit: BookingUnit
  /** Hours when unit = 'hour', days when unit = 'day'. */
  quantity: number
  addOnIds: AddOn['id'][]
}

export interface PriceLine {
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

const round = (n: number) => Math.round(n * 100) / 100

/** What Space Revival pays the vendor for this add-on on this booking. */
export function addOnVendorCost(addOn: AddOn, unit: BookingUnit, quantity: number): number {
  if (addOn.unit === 'booking') return addOn.vendorCost
  const hours = unit === 'hour' ? quantity : quantity * HOURS_PER_DAY
  return addOn.vendorCost * hours
}

/** What the renter pays for this add-on: vendor cost plus Space Revival's margin. */
export function addOnPrice(addOn: AddOn, unit: BookingUnit, quantity: number): number {
  return round(addOnVendorCost(addOn, unit, quantity) * (1 + ADDON_MARGIN))
}

export function priceBooking({ space, unit, quantity, addOnIds }: BookingInput): PriceBreakdown {
  if (quantity <= 0) throw new Error('quantity must be positive')
  if (unit === 'hour' && quantity < space.minHours) {
    throw new Error(`${space.name} has a ${space.minHours}-hour minimum`)
  }

  const rate = unit === 'hour' ? space.pricePerHour : space.pricePerDay
  const spaceAmount = round(rate * quantity)
  const spaceLine: PriceLine = {
    label: `${space.name} · ${quantity} ${unit === 'hour' ? 'hour' : 'day'}${quantity === 1 ? '' : 's'}`,
    amount: spaceAmount,
  }

  const chosen = ADDONS.filter((a) => addOnIds.includes(a.id))
  const addOnLines = chosen.map((a) => ({ label: a.name, amount: addOnPrice(a, unit, quantity) }))
  const addOnTotal = addOnLines.reduce((sum, l) => sum + l.amount, 0)
  const addOnMargin = chosen.reduce((sum, a) => sum + addOnVendorCost(a, unit, quantity) * ADDON_MARGIN, 0)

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
    platformRevenue: round(commission + addOnMargin),
  }
}

/** True when booking the whole day costs less than the hours asked for. Used to nudge renters. */
export function dayRateIsCheaper(space: Space, hours: number): boolean {
  return space.pricePerDay < space.pricePerHour * hours
}

export const formatSAR = (n: number) =>
  `SAR ${n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
