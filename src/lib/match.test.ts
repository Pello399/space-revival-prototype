import { describe, expect, it } from 'vitest'
import { SPACES, getSpace } from '../data/spaces'
import { EMPTY_BRIEF, type EventBrief } from './journey'
import { DEMO_BRIEF, DEMO_BRIEFS, DEMO_SPACE_IDS } from '../data/demo'
import { MAX_MATCHES, MAX_SCORE_GAP, effectiveBrief, matchSpaces, matchStats, matchesSaudiFilters, normalizeDigits, parseBrief } from './match'
import { priceBooking } from './pricing'

const brief = (patch: Partial<EventBrief>): EventBrief => ({ ...EMPTY_BRIEF, ...patch })

describe('parseBrief', () => {
  it('reads the demo brief', () => {
    expect(parseBrief('Product launch for 80 guests in Khobar, Thursday evening, budget 4,000 SAR')).toEqual({
      eventType: 'product-launch',
      guests: 80,
      city: 'Al Khobar',
      budgetSAR: 4000,
      hours: null,
    })
  })

  it('reads hours, other event words and budget written before the number', () => {
    expect(parseBrief('Pop-up for 30 people in Dammam, 5 hours, budget of 2500')).toMatchObject({
      eventType: 'pop-up',
      guests: 30,
      city: 'Dammam',
      budgetSAR: 2500,
      hours: 5,
    })
    expect(parseBrief('fashion photo shoot').eventType).toBe('shoot')
    expect(parseBrief('graduation party').eventType).toBe('graduation')
    expect(parseBrief('student hackathon in Khobar').eventType).toBe('hackathon')
    expect(parseBrief('new-baby reception for 30').eventType).toBe('new-baby')
    expect(parseBrief("friends' get-together").eventType).toBe('friends-gathering')
    expect(parseBrief('cafe quiet hours workshop').eventType).toBe('cafe-quiet-hours')
    expect(parseBrief('Eid gathering in Khobar').eventType).toBe('eid-ramadan')
    expect(parseBrief('company gathering for 60').eventType).toBe('company-gathering')
    expect(parseBrief('family dinner').eventType).toBe('private-gathering')
  })

  it('reads Arabic city names', () => {
    expect(parseBrief('ورشة عمل في الظهران').city).toBe('Dhahran')
    expect(parseBrief('حفلة في الخبر').city).toBe('Al Khobar')
    expect(parseBrief('معرض في الدمام').city).toBe('Dammam')
  })

  it('leaves out what it cannot find', () => {
    expect(parseBrief('something nice')).toEqual({ eventType: null, guests: null, city: null, budgetSAR: null, hours: null })
  })
})

describe('effectiveBrief', () => {
  it('lets chosen fields win over the free text', () => {
    const b = effectiveBrief(brief({ guests: 40, freeText: 'launch for 80 guests in Dammam' }))
    expect(b.guests).toBe(40)
    expect(b.city).toBe('Dammam')
    expect(b.eventType).toBe('product-launch')
    expect(parseBrief('brand activation in Khobar').eventType).toBe('brand-activation')
  })
})

describe('matchSpaces', () => {
  const demo = brief({ eventType: 'brand-activation', guests: 80, city: 'Al Khobar', budgetSAR: 4000, date: '2026-12-03' })

  it('leaves out spaces too small for the guests', () => {
    const matches = matchSpaces(demo)
    expect(matches.length).toBeGreaterThan(0)
    for (const m of matches) expect(m.space.capacity).toBeGreaterThanOrEqual(80)
    expect(matches.map((m) => m.space.id)).not.toContain('aqrabiyah-shopfront') // holds 40
  })

  it('ranks spaces in the chosen city that suit the event first', () => {
    const top2 = matchSpaces(demo).slice(0, 2)
    for (const m of top2) {
      expect(m.space.city).toBe('Al Khobar')
      expect(m.space.bestFor).toContain('brand-activation')
    }
  })

  it('prices the event with lib/pricing at the minimum hours when none are given', () => {
    const m = matchSpaces(demo).find((x) => x.space.id === 'rakah-warehouse')!
    const space = getSpace('rakah-warehouse')!
    expect(m.unit).toBe('hour')
    expect(m.quantity).toBe(space.minHours)
    expect(m.total).toBe(priceBooking({ space, unit: 'hour', quantity: space.minHours, addOnIds: [] }).total)
  })

  it('switches to the day rate when it is cheaper than the hours asked for', () => {
    const m = matchSpaces(brief({ hours: 9 })).find((x) => x.space.id === 'rakah-warehouse')!
    expect(m.unit).toBe('day')
    expect(m.reasons[3]).toContain('a full day')
  })

  it('explains the fit in four short reasons', () => {
    const m = matchSpaces(demo)[0]
    expect(m.reasons).toHaveLength(4)
    expect(m.reasons[0]).toMatch(/^Fits 80 guests/)
    expect(m.reasons[3]).toMatch(/^Within budget: SAR/)
  })

  it('flags spaces over budget and names another city', () => {
    const m = matchSpaces(brief({ guests: 80, city: 'Al Khobar', budgetSAR: 1000 }), [getSpace('dammam-industrial-loft')!])[0]
    expect(m.withinBudget).toBe(false)
    expect(m.reasons).toContain('In Dammam, not Khobar')
    expect(m.reasons[3]).toMatch(/^Over budget by SAR/)
  })

  it('returns exactly the three demo spaces, in order, for the scripted demo brief', () => {
    expect(matchSpaces(DEMO_BRIEF).map((m) => m.space.id)).toEqual([...DEMO_SPACE_IDS])
  })

  it.each(DEMO_BRIEFS)('puts $first first for "$text"', ({ text, first }) => {
    const typed = matchSpaces(brief({ freeText: text }))
    expect(typed[0].space.id).toBe(first)
    // The same brief picked step by step on Describe gives the same top match.
    const p = parseBrief(text)
    expect(matchSpaces(brief({ ...p, freeText: '' }))[0].space.id).toBe(first)
  })

  it('only matches licensed spaces (municipal licence and Civil Defense)', () => {
    const ids = matchSpaces(EMPTY_BRIEF).map((m) => m.space.id)
    for (const id of ['dhahran-palm-istiraha', 'old-dammam-heritage', 'dhahran-rooftop-studio']) expect(ids).not.toContain(id)
    const all = matchSpaces(brief({ guests: 20 }), SPACES).map((m) => m.space.id)
    expect(all).not.toContain('dhahran-rooftop-studio') // waiting on Civil Defense
  })

  it('gives a match score out of the points the brief makes possible', () => {
    const [first, ...rest] = matchSpaces(DEMO_BRIEF)
    expect(first.matchPercent).toBe(100) // 10 of 10: guests, event, city, budget
    for (const m of rest) expect(m.matchPercent).toBeLessThanOrEqual(100)
    expect(matchSpaces(brief({ city: 'Dammam' }))[0].matchPercent).toBe(100)
    expect(matchSpaces(EMPTY_BRIEF)[0].matchPercent).toBeNull()
    const over = matchSpaces(brief({ guests: 80, city: 'Al Khobar', budgetSAR: 500 }))[0]
    expect(over.matchPercent).toBeGreaterThanOrEqual(0)
    expect(over.matchPercent).toBeLessThan(100)
  })

  it('reads the typed demo briefs as the events they name', () => {
    expect(DEMO_BRIEFS.map((d) => parseBrief(d.text).eventType)).toEqual(['product-launch', 'conference', 'birthday-party'])
  })

  it('leaves out weak matches far behind the best one', () => {
    const matches = matchSpaces(demo)
    for (const m of matches) expect(m.score).toBeGreaterThanOrEqual(matches[0].score - MAX_SCORE_GAP)
    expect(matches.map((m) => m.space.id)).not.toContain('dhahran-palm-istiraha')
  })

  it('returns at most five spaces, even for an empty brief', () => {
    expect(matchSpaces(EMPTY_BRIEF)).toHaveLength(MAX_MATCHES)
  })

  it('uses the free text when no fields were chosen', () => {
    const matches = matchSpaces(brief({ freeText: 'Product launch for 80 guests in Khobar, budget 4,000 SAR' }))
    expect(matches[0].space.city).toBe('Al Khobar')
    for (const m of matches) expect(m.space.capacity).toBeGreaterThanOrEqual(80)
  })

  it('matches café quiet hours to the licensed café space', () => {
    const matches = matchSpaces(brief({ eventType: 'cafe-quiet-hours', guests: 25, city: 'Al Khobar' }))
    expect(matches[0].space.id).toBe('olaya-roastery-cafe')
  })
})

describe('Saudi filters', () => {
  it('filters spaces by each of the 5 Saudi requirements', () => {
    const prayer = matchSpaces(brief({ filters: ['prayer-space'] }))
    expect(prayer.length).toBeGreaterThan(0)
    for (const m of prayer) expect(m.space.saudiFeatures.prayerSpace).toBe(true)

    const parking = matchSpaces(brief({ filters: ['parking'] }))
    for (const m of parking) expect(m.space.saudiFeatures.parking).toBe(true)
    expect(parking.map((m) => m.space.id)).not.toContain('aqrabiyah-shopfront')

    const separate = matchSpaces(brief({ filters: ['separate-or-women-only'] }))
    for (const m of separate) expect(m.space.saudiFeatures.separateOrWomenOnly).toBe(true)
    expect(separate.map((m) => m.space.id)).not.toContain('corniche-rooftop')

    const evening = matchSpaces(brief({ filters: ['evening-timing'] }))
    for (const m of evening) expect(m.space.saudiFeatures.eveningTiming).toBe(true)
    expect(evening.map((m) => m.space.id)).not.toContain('olaya-roastery-cafe')

    const noise = matchSpaces(brief({ filters: ['noise-limits-ok'] }))
    for (const m of noise) expect(m.space.saudiFeatures.noiseLimitsOk).toBe(true)
    expect(noise.map((m) => m.space.id)).not.toContain('corniche-rooftop')
  })

  it('requires all selected Saudi filters to match together', () => {
    const combined = matchSpaces(brief({
      filters: ['prayer-space', 'parking', 'separate-or-women-only', 'evening-timing', 'noise-limits-ok'],
    }))
    expect(combined.length).toBeGreaterThan(0)
    for (const m of combined) {
      expect(matchesSaudiFilters(m.space, ['prayer-space', 'parking', 'separate-or-women-only', 'evening-timing', 'noise-limits-ok'])).toBe(true)
    }
    expect(combined.map((m) => m.space.id)).not.toContain('corniche-rooftop')
    expect(combined.map((m) => m.space.id)).not.toContain('olaya-roastery-cafe')
  })
})

describe('ring criteria, Arabic digits, and matchStats', () => {
  it('normalizes Arabic-Indic and Persian digits in briefs', () => {
    expect(normalizeDigits('٨٠ ضيف')).toBe('80 ضيف')
    expect(parseBrief('حفل في الخبر لـ ٨٠ ضيف')).toMatchObject({ guests: 80, city: 'Al Khobar' })
    expect(parseBrief('Birthday for 40 in Dammam')).toMatchObject({ eventType: 'birthday-party', guests: 40, city: 'Dammam' })
  })

  it('builds four structured criteria and accurate matchStats', () => {
    const m = matchSpaces(DEMO_BRIEF)[0]
    expect(m.criteria.map((c) => c.key)).toEqual(['guests', 'event', 'city', 'budget'])
    expect(m.criteria.every((c) => c.met === true)).toBe(true)

    const stats = matchStats(DEMO_BRIEF)
    expect(stats.checked).toBe(SPACES.length)
    expect(stats.licensed).toBeLessThan(SPACES.length)
    expect(stats.ranked).toBe(DEMO_SPACE_IDS.length)
  })
})
