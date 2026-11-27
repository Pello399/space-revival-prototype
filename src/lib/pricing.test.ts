import { describe, expect, it } from 'vitest'
import { ADDON_MARGIN, COMMISSION_RATE, VAT_RATE } from '../config/business'
import { getSpace } from '../data/spaces'
import { dayRateIsCheaper, priceBooking } from './pricing'

const warehouse = getSpace('rakah-warehouse')!

describe('priceBooking', () => {
  it('prices an hourly booking with no add-ons', () => {
    const p = priceBooking({ space: warehouse, unit: 'hour', quantity: 4, addOnIds: [] })
    expect(p.spaceLine.amount).toBe(450 * 4)
    expect(p.subtotal).toBe(1800)
    expect(p.vat).toBeCloseTo(1800 * VAT_RATE)
    expect(p.total).toBeCloseTo(1800 * (1 + VAT_RATE))
  })

  it('takes commission from the owner payout, on the space only', () => {
    const p = priceBooking({ space: warehouse, unit: 'day', quantity: 1, addOnIds: ['furniture'] })
    expect(p.commission).toBeCloseTo(3200 * COMMISSION_RATE)
    expect(p.ownerPayout).toBeCloseTo(3200 * (1 - COMMISSION_RATE))
  })

  it('adds margin to add-ons and scales hourly add-ons by hours', () => {
    const p = priceBooking({ space: warehouse, unit: 'hour', quantity: 5, addOnIds: ['security', 'cleaning'] })
    const security = p.addOnLines.find((l) => l.label === 'Security')!
    const cleaning = p.addOnLines.find((l) => l.label === 'Cleaning')!
    expect(security.amount).toBeCloseTo(64 * (1 + ADDON_MARGIN) * 5)
    expect(cleaning.amount).toBeCloseTo(240 * (1 + ADDON_MARGIN))
    expect(p.platformRevenue).toBeCloseTo(p.commission + (64 * 5 + 240) * ADDON_MARGIN)
  })

  it('enforces the minimum hours', () => {
    expect(() => priceBooking({ space: warehouse, unit: 'hour', quantity: 1, addOnIds: [] })).toThrow(/minimum/)
  })
})

describe('dayRateIsCheaper', () => {
  it('flags when the day rate beats the hourly total', () => {
    expect(dayRateIsCheaper(warehouse, 8)).toBe(true) // 3,600 > 3,200
    expect(dayRateIsCheaper(warehouse, 4)).toBe(false)
  })
})
