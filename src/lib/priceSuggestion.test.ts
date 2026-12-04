import { describe, expect, it } from 'vitest'
import { COMMISSION_RATE, DAY_RATE_HOURS, MIN_SUGGESTED_HOURLY, SEASON_FACTOR } from '../config/business'
import { SPACES } from '../data/spaces'
import type { Space } from '../data/types'
import { bookedHoursAt, clampToCurve, demandBand, demandCurve, findComparables, median, monthlyPayoutAt, perSqmHour, roundTo, suggestPrice } from './priceSuggestion'

/** A minimal sample space for hand-checkable numbers. */
const space = (id: string, patch: Partial<Space>): Space => ({ ...SPACES[0], id, featured: false, ...patch })
const SAMPLE: Space[] = [
  space('w-khobar', { type: 'warehouse', city: 'Al Khobar', sizeSqm: 400, pricePerHour: 400 }), // 1.00 / m² / h
  space('w-dammam', { type: 'warehouse', city: 'Dammam', sizeSqm: 1000, pricePerHour: 600 }), //   0.60
  space('w-dhahran', { type: 'warehouse', city: 'Dhahran', sizeSqm: 500, pricePerHour: 400 }), //  0.80
  space('r-khobar', { type: 'rooftop', city: 'Al Khobar', sizeSqm: 200, pricePerHour: 300 }), //   1.50
  space('s-khobar', { type: 'shop', city: 'Al Khobar', sizeSqm: 100, pricePerHour: 200 }), //      2.00
]

describe('helpers', () => {
  it('works out the median and friendly rounding', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 3, 2])).toBe(2.5)
    expect(roundTo(377.42, 10)).toBe(380)
    expect(roundTo(2660, 100)).toBe(2700)
    expect(perSqmHour({ pricePerHour: 450, sizeSqm: 300 })).toBe(1.5)
  })
})

describe('findComparables', () => {
  it('widens from type and city, to type, to city, to everything', () => {
    expect(findComparables({ type: 'warehouse', city: 'Al Khobar', sizeSqm: 300 }, SAMPLE).basis).toBe('type')
    expect(findComparables({ type: 'farm', city: 'Al Khobar', sizeSqm: 300 }, SAMPLE)).toMatchObject({ basis: 'city' })
    expect(findComparables({ type: 'farm', city: 'Al Khobar', sizeSqm: 300 }, SAMPLE).comparables.map((s) => s.id)).toEqual(['w-khobar', 'r-khobar', 's-khobar'])
    expect(findComparables({ type: 'farm', city: 'Dammam', sizeSqm: 300 }, SAMPLE).basis).toBe('all')
    const twoInKhobar = [...SAMPLE, space('w-khobar-2', { type: 'warehouse', city: 'Al Khobar', sizeSqm: 300, pricePerHour: 300 })]
    expect(findComparables({ type: 'warehouse', city: 'Al Khobar', sizeSqm: 300 }, twoInKhobar).basis).toBe('type-and-city')
  })
})

describe('suggestPrice', () => {
  const warehouse = { type: 'warehouse', city: 'Al Khobar', sizeSqm: 500 } as const

  it('uses the median rate of similar spaces, times the size and the busy-season factor', () => {
    // median of 1.00, 0.60, 0.80 = 0.80 / m² / h → 400 / h for 500 m² → × 1.1 in November = 440
    const s = suggestPrice(warehouse, 11, SAMPLE)
    expect(s.basePerSqmHour).toBeCloseTo(0.8)
    expect(s.season).toBe('busy')
    expect(s.hourly).toBe(roundTo(400 * SEASON_FACTOR.busy, 10))
    expect(s.hourly).toBe(440)
    expect(s.daily).toBe(roundTo(440 * DAY_RATE_HOURS, 100)) // 3,100
    expect(s.peakHourly).toBe(510) // 440 × 1.15 = 506 → 510
  })

  it('suggests less in the quiet summer months', () => {
    const summer = suggestPrice(warehouse, 7, SAMPLE)
    expect(summer.season).toBe('quiet')
    expect(summer.hourly).toBe(340) // 400 × 0.85
    expect(summer.hourly).toBeLessThan(suggestPrice(warehouse, 1, SAMPLE).hourly)
  })

  it('never suggests less than the floor, and says so', () => {
    const tiny = suggestPrice({ type: 'warehouse', city: 'Dammam', sizeSqm: 20 }, 11, SAMPLE)
    expect(tiny.hourly).toBe(MIN_SUGGESTED_HOURLY)
    expect(tiny.reasons.at(-1)).toMatch(/^Floor:/)
  })

  it('explains the price: similar spaces, season, demand and the day rate', () => {
    const r = suggestPrice(warehouse, 11, SAMPLE).reasons
    expect(r).toHaveLength(4)
    expect(r[0]).toMatch(/^Similar spaces: 3 example warehouse spaces in the Eastern Province/)
    expect(r[1]).toMatch(/^Season: November is in the busy season/)
    expect(r[2]).toContain('SAR 510')
    expect(r[3]).toContain('SAR 3,100')
  })

  it('gives day rates that pass the booking rules for the real sample data', () => {
    for (const s of SPACES) {
      const p = suggestPrice({ type: s.type, city: s.city, sizeSqm: s.sizeSqm }, 11)
      expect(p.hourly).toBeGreaterThanOrEqual(MIN_SUGGESTED_HOURLY)
      expect(p.daily).toBeGreaterThan(p.hourly * 2)
      expect(p.daily).toBeLessThan(p.hourly * 12)
    }
  })

  it('rejects a size of zero', () => {
    expect(() => suggestPrice({ ...warehouse, sizeSqm: 0 }, 11, SAMPLE)).toThrow()
  })
})

describe('demandCurve', () => {
  it('peaks example monthly payout at the suggested price and applies the locked 10% commission', () => {
    const suggested = 400
    const curve = demandCurve(suggested, 'busy', COMMISSION_RATE)
    const atSuggested = monthlyPayoutAt(suggested, suggested, 'busy', COMMISSION_RATE)
    const maxPayout = Math.max(...curve.points.map((p) => p.payout))
    expect(atSuggested).toBe(maxPayout)
    expect(atSuggested).toBe(Math.round(suggested * bookedHoursAt(suggested, suggested, 'busy') * (1 - COMMISSION_RATE)))
  })

  it('clamps prices onto the SAR 10 grid and classifies demand bands', () => {
    expect(clampToCurve(10, 400)).toBe(200)
    expect(clampToCurve(999, 400)).toBe(720)
    expect(demandBand(320, 400)).toBe('high')
    expect(demandBand(400, 400)).toBe('steady')
    expect(demandBand(520, 400)).toBe('low')
  })
})
