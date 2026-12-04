import { describe, expect, it } from 'vitest'
import { COMMISSION_RATE, GEA_PERMIT_WORKING_DAYS, SPACE_TYPES } from '../config/business'
import { getDemandRadar } from './demandRadar'
import { formatSAR } from './pricing'

describe('getDemandRadar', () => {
  it('returns tailored Eastern Province recommendations for café, office, warehouse, and rooftop', () => {
    const cafe = getDemandRadar('cafe', 'Al Khobar')
    const expectedCafeNet = formatSAR(Math.round(16 * 220 * (1 - COMMISSION_RATE)))
    expect(cafe.recommendations[0].summary).toContain('26 renters searched for weekday workshops')
    expect(cafe.recommendations[0].summary).toContain('Tue/Wed 13:00–17:00')
    expect(cafe.recommendations[0].summary).toContain(`+${expectedCafeNet}/month net`)
    expect(cafe.recommendations[0].estimatedMonthlyNetSAR).toBe(3168)

    const office = getDemandRadar('office', 'Al Khobar')
    expect(office.recommendations[0].summary).toContain('KFUPM project weeks')
    expect(office.recommendations[0].summary).toContain('Thu evening slots')

    const warehouse = getDemandRadar('warehouse', 'Al Khobar')
    expect(warehouse.recommendations[0].summary).toContain('3 weeks ahead')
    expect(warehouse.recommendations[0].summary).toContain('Masa7a Setup Package')

    const rooftop = getDemandRadar('rooftop', 'Al Khobar')
    expect(rooftop.recommendations[0].summary).toContain('Oct–Apr')
    expect(rooftop.recommendations[0].summary).toContain('15%')
    expect(rooftop.recommendations[0].summary).toContain('prayer-space')
  })

  it('keeps café recommendations permit-safe with zero DJ or live party suggestions', () => {
    const cafe = getDemandRadar('cafe')
    const allRecText = cafe.recommendations.map((r) => `${r.title} ${r.summary} ${r.previewNote}`).join(' ').toLowerCase()
    expect(allRecText).not.toMatch(/\bdj\b|nightclub|rave|live concert/)
  })

  it('always includes the Saudi GEA compliance guardrail without promising guaranteed permits', () => {
    for (const type of SPACE_TYPES) {
      const radar = getDemandRadar(type)
      expect(radar.recommendations.length).toBeGreaterThan(0)
      expect(radar.guardrail.summary).toContain('GEA Live Show and DJ permits exclude cafés')
      expect(radar.guardrail.summary).toContain(`${GEA_PERMIT_WORKING_DAYS} working days`)
      expect(radar.guardrail.details.join(' ').toLowerCase()).toContain('no overnight stays')
      expect(radar.guardrail.disclaimer.toLowerCase()).not.toContain('permit guaranteed')
      expect(radar.guardrail.disclaimer).toContain('Masa7a team confirms permits')
    }
  })

  it('contains zero exclamation marks across all recommendations and compliance text', () => {
    for (const type of SPACE_TYPES) {
      const radar = getDemandRadar(type)
      const strings = [
        radar.spaceLabel,
        radar.guardrail.badge,
        radar.guardrail.title,
        radar.guardrail.summary,
        radar.guardrail.disclaimer,
        ...radar.guardrail.details,
        ...radar.recommendations.flatMap((r) => [
          r.title,
          r.summary,
          r.windowLabel,
          r.actionLabel,
          r.appliedLabel,
          r.previewNote,
          r.permitSafeTag,
        ]),
      ]
      for (const s of strings) {
        expect(s).not.toContain('!')
      }
    }
  })
})
