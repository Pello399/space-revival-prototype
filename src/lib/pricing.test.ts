import { describe, expect, it } from 'vitest'
import { ADDON_HOURS_PER_DAY, ADDON_MARGIN, COMMISSION_RATE, VAT_RATE } from '../config/business'
import { getSpace } from '../data/spaces'
import { dayRateIsCheaper, formatSAR, priceBooking, validateBooking } from './pricing'

const warehouse = getSpace('rakah-warehouse')!

describe('priceBooking', () => {
  it('prices an hourly booking with no add-ons', () => {
    const p = priceBooking({ space: warehouse, unit: 'hour', quantity: 4, addOnIds: [] })
    expect(p.spaceLine.amount).toBe(450 * 4)
    expect(p.spaceLine.label).toBe('The Rakah Warehouse · 4 hours')
    expect(p.subtotal).toBe(1800)
    expect(p.vat).toBeCloseTo(1800 * VAT_RATE)
    expect(p.total).toBeCloseTo(1800 * (1 + VAT_RATE))
  })

  it('takes commission from the owner payout, on the space only', () => {
    const p = priceBooking({ space: warehouse, unit: 'day', quantity: 1, addOnIds: ['furniture'] })
    expect(p.spaceLine.label).toBe('The Rakah Warehouse · 1 day')
    expect(p.commission).toBeCloseTo(3200 * COMMISSION_RATE)
    expect(p.ownerPayout).toBeCloseTo(3200 * (1 - COMMISSION_RATE))
  })

  it('adds margin to add-ons and scales hourly add-ons by hours', () => {
    const p = priceBooking({ space: warehouse, unit: 'hour', quantity: 5, addOnIds: ['security', 'cleaning'] })
    const security = p.addOnLines.find((l) => l.id === 'security')!
    const cleaning = p.addOnLines.find((l) => l.id === 'cleaning')!
    expect(security.label).toBe('Security · 5 h')
    expect(security.amount).toBeCloseTo(64 * (1 + ADDON_MARGIN) * 5)
    expect(cleaning.label).toBe('Cleaning')
    expect(cleaning.amount).toBeCloseTo(240 * (1 + ADDON_MARGIN))
    expect(p.platformRevenue).toBeCloseTo(p.commission + (64 * 5 + 240) * ADDON_MARGIN)
  })

  it('charges hourly add-ons for a fixed number of hours per day', () => {
    const p = priceBooking({ space: warehouse, unit: 'day', quantity: 2, addOnIds: ['security'] })
    const hours = 2 * ADDON_HOURS_PER_DAY
    expect(p.addOnLines[0].label).toBe(`Security · ${hours} h`)
    expect(p.addOnLines[0].amount).toBeCloseTo(64 * (1 + ADDON_MARGIN) * hours)
  })

  it('adds up exactly: subtotal = lines, total = subtotal + VAT', () => {
    const p = priceBooking({ space: warehouse, unit: 'hour', quantity: 3, addOnIds: ['furniture', 'lighting', 'av', 'cleaning', 'security'] })
    const lines = p.spaceLine.amount + p.addOnLines.reduce((s, l) => s + l.amount, 0)
    expect(p.subtotal).toBeCloseTo(lines, 2)
    expect(p.total).toBeCloseTo(p.subtotal + p.vat, 2)
  })

  it('throws if called with an invalid booking', () => {
    expect(() => priceBooking({ space: warehouse, unit: 'hour', quantity: 1, addOnIds: [] })).toThrow(/minimum/)
  })
})

describe('validateBooking', () => {
  it('accepts a valid booking', () => {
    expect(validateBooking(warehouse, 'hour', 3)).toBeNull()
    expect(validateBooking(warehouse, 'day', 1)).toBeNull()
  })

  it('reports the minimum hours instead of throwing', () => {
    expect(validateBooking(warehouse, 'hour', 2)).toMatchObject({ kind: 'below-minimum', minHours: 3 })
  })

  it('rejects zero, negative and fractional quantities', () => {
    for (const q of [0, -1, 2.5]) expect(validateBooking(warehouse, 'day', q)?.kind).toBe('invalid-quantity')
  })
})

describe('dayRateIsCheaper', () => {
  it('flags when the day rate beats the hourly total', () => {
    expect(dayRateIsCheaper(warehouse, 8)).toBe(true) // 3,600 > 3,200
    expect(dayRateIsCheaper(warehouse, 4)).toBe(false)
  })
})

describe('formatSAR', () => {
  it('uses thousands separators and drops zero halalas', () => {
    expect(formatSAR(3200)).toBe('SAR 3,200')
    expect(formatSAR(1234.5)).toBe('SAR 1,234.50')
    expect(formatSAR(0.1 + 0.2)).toBe('SAR 0.30')
  })
})
