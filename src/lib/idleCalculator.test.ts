import { describe, expect, it } from 'vitest'
import { COMMISSION_RATE, RENTER_SERVICE_FEE_RATE } from '../config/business'
import {
  IDLE_BENCHMARKS,
  IDLE_HOURS_DEFAULT,
  IDLE_HOURS_MAX,
  IDLE_HOURS_MIN,
  calculateIdleRoi,
  isIdleSpaceType,
} from './idleCalculator'

describe('calculateIdleRoi', () => {
  it('computes default 4 hrs/week (16 hrs/month) benchmarks for all four space types', () => {
    const cafe = calculateIdleRoi({ spaceType: 'cafe', hoursPerWeek: IDLE_HOURS_DEFAULT })
    expect(cafe.monthlyHours).toBe(16)
    expect(cafe.hourlyRate).toBe(220)
    expect(cafe.monthlyGross).toBe(3520)
    expect(cafe.commission).toBe(352)
    expect(cafe.netMonthlyPayout).toBe(3168)
    expect(cafe.rentCoveredPct).toBe(37)
    expect(cafe.rentCoverageCapped).toBe(false)

    const office = calculateIdleRoi({ spaceType: 'office', hoursPerWeek: IDLE_HOURS_DEFAULT })
    expect(office.hourlyRate).toBe(320)
    expect(office.monthlyGross).toBe(5120)
    expect(office.commission).toBe(512)
    expect(office.netMonthlyPayout).toBe(4608)
    expect(office.rentCoveredPct).toBe(42)

    const warehouse = calculateIdleRoi({ spaceType: 'warehouse', hoursPerWeek: IDLE_HOURS_DEFAULT })
    expect(warehouse.hourlyRate).toBe(420)
    expect(warehouse.monthlyGross).toBe(6720)
    expect(warehouse.commission).toBe(672)
    expect(warehouse.netMonthlyPayout).toBe(6048)
    expect(warehouse.rentCoveredPct).toBe(34)

    const rooftop = calculateIdleRoi({ spaceType: 'rooftop', hoursPerWeek: IDLE_HOURS_DEFAULT })
    expect(rooftop.hourlyRate).toBe(320)
    expect(rooftop.monthlyGross).toBe(5120)
    expect(rooftop.commission).toBe(512)
    expect(rooftop.netMonthlyPayout).toBe(4608)
    expect(rooftop.typicalMonthlyRent).toBeNull()
    expect(rooftop.rentCoveredPct).toBeNull()
    expect(rooftop.rentCoverageLabel).toBe('Pure incremental income')
  })

  it('uses locked COMMISSION_RATE and RENTER_SERVICE_FEE_RATE from business.ts', () => {
    const result = calculateIdleRoi({ spaceType: 'cafe', hoursPerWeek: 10, hourlyRate: 200 })
    expect(result.commissionRate).toBe(COMMISSION_RATE)
    expect(result.renterServiceFeeRate).toBe(RENTER_SERVICE_FEE_RATE)
    expect(result.monthlyGross).toBe(8000)
    expect(result.commission).toBe(Math.round(8000 * COMMISSION_RATE * 100) / 100)
    expect(result.renterServiceFee).toBe(Math.round(8000 * RENTER_SERVICE_FEE_RATE * 100) / 100)
    expect(result.netMonthlyPayout).toBe(result.monthlyGross - result.commission)
  })

  it('clamps hoursPerWeek and hourlyRate to valid benchmark bounds', () => {
    const low = calculateIdleRoi({ spaceType: 'cafe', hoursPerWeek: 0, hourlyRate: 50 })
    expect(low.hoursPerWeek).toBe(IDLE_HOURS_MIN)
    expect(low.hourlyRate).toBe(180)

    const high = calculateIdleRoi({ spaceType: 'warehouse', hoursPerWeek: 48, hourlyRate: 999 })
    expect(high.hoursPerWeek).toBe(IDLE_HOURS_MAX)
    expect(high.hourlyRate).toBe(500)
  })

  it('caps typical Khobar monthly rent coverage cleanly at 100%', () => {
    const maxCafe = calculateIdleRoi({ spaceType: 'cafe', hoursPerWeek: 24, hourlyRate: 280 })
    expect(maxCafe.monthlyGross).toBe(26880)
    expect(maxCafe.netMonthlyPayout).toBe(24192)
    expect(maxCafe.rentCoveredPct).toBe(100)
    expect(maxCafe.rentCoverageCapped).toBe(true)
    expect(maxCafe.rentCoverageLabel).toBe('100% of typical Khobar monthly rent')
  })

  it('validates space type ids and keeps benchmark copy free of exclamation marks', () => {
    expect(isIdleSpaceType('cafe')).toBe(true)
    expect(isIdleSpaceType('office')).toBe(true)
    expect(isIdleSpaceType('warehouse')).toBe(true)
    expect(isIdleSpaceType('rooftop')).toBe(true)
    expect(isIdleSpaceType('farm')).toBe(false)
    expect(isIdleSpaceType(null)).toBe(false)

    for (const b of IDLE_BENCHMARKS) {
      expect(b.label).not.toContain('!')
      expect(b.shortLabel).not.toContain('!')
      expect(b.exampleContext).not.toContain('!')
    }
  })
})
