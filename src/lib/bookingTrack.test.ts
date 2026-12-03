import { describe, expect, it } from 'vitest'
import {
  DEFAULT_EXAMPLE_CR,
  INITIAL_PRO_DOCUMENTS,
  PRO_DOCUMENTS,
  allProDocumentsResolved,
  earliestBookingDate,
  earliestPersonalDate,
  lookupExampleCR,
  resolveTrack,
  tooSoonForPersonal,
  type ProDocumentsState,
} from './bookingTrack'
import { earliestPublicEventDate } from './permits'

describe('resolveTrack (Personal → Professional auto-switch)', () => {
  it('keeps Personal when private, non-ticketed, and up to 150 guests', () => {
    for (const guests of [null, 20, 150]) {
      const res = resolveTrack({ chosenTrack: 'personal', isPublic: false, isTicketed: false, guests })
      expect(res.effectiveTrack).toBe('personal')
      expect(res.autoSwitched).toBe(false)
      expect(res.explanation).toBeNull()
    }
  })

  it('auto-switches Personal to Professional when open to the public', () => {
    const res = resolveTrack({ chosenTrack: 'personal', isPublic: true, isTicketed: false, guests: 40 })
    expect(res.effectiveTrack).toBe('professional')
    expect(res.autoSwitched).toBe(true)
    expect(res.explanation).toContain('open to the public')
  })

  it('auto-switches Personal to Professional when ticketed', () => {
    const res = resolveTrack({ chosenTrack: 'personal', isPublic: false, isTicketed: true, guests: 50 })
    expect(res.effectiveTrack).toBe('professional')
    expect(res.autoSwitched).toBe(true)
    expect(res.explanation).toContain('tickets are issued or sold')
  })

  it('auto-switches Personal to Professional when guest count is over 150', () => {
    const res = resolveTrack({ chosenTrack: 'personal', isPublic: false, isTicketed: false, guests: 151 })
    expect(res.effectiveTrack).toBe('professional')
    expect(res.autoSwitched).toBe(true)
    expect(res.explanation).toContain('151')
    expect(res.explanation).toContain('150')
  })

  it('names multiple trigger reasons in plain English without exclamation marks or "Traditional"', () => {
    const res = resolveTrack({ chosenTrack: 'personal', isPublic: true, isTicketed: true, guests: 200 })
    expect(res.autoSwitched).toBe(true)
    expect(res.reasons).toHaveLength(3)
    expect(res.explanation).not.toContain('!')
    expect(res.explanation).not.toMatch(/traditional/i)
    expect(res.explanation).toContain('open to the public')
    expect(res.explanation).toContain('tickets are issued or sold')
    expect(res.explanation).toContain('guest count (200) is over 150')
  })

  it('does not mark autoSwitched when Professional was already selected', () => {
    const res = resolveTrack({ chosenTrack: 'professional', isPublic: true, isTicketed: true, guests: 200 })
    expect(res.effectiveTrack).toBe('professional')
    expect(res.autoSwitched).toBe(false)
    expect(res.explanation).toBeNull()
  })
})

describe('lead-time helpers', () => {
  it('allows Personal bookings from 24 hours (1 calendar day) ahead', () => {
    expect(earliestPersonalDate('2026-12-03')).toBe('2026-12-04')
    expect(tooSoonForPersonal('2026-12-03', '2026-12-03')).toBe(true)
    expect(tooSoonForPersonal('2026-12-04', '2026-12-03')).toBe(false)
  })

  it('uses GEA permit lead time when public or ticketed, and 24 hours otherwise', () => {
    expect(earliestBookingDate('2026-11-30', false)).toBe('2026-12-01')
    expect(earliestBookingDate('2026-11-30', true)).toBe(earliestPublicEventDate('2026-11-30'))
  })
})

describe('lookupExampleCR', () => {
  it('returns the example company for the default sample CR', () => {
    const res = lookupExampleCR(DEFAULT_EXAMPLE_CR)
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.company.name).toBe('Bright Lane Marketing Co.')
      expect(res.company.vatNumber).toMatch(/^3\d{14}$/)
    }
  })

  it('accepts any 10-digit CR with spaces or dashes and rejects invalid input', () => {
    const valid = lookupExampleCR('2050-999-888')
    expect(valid.ok).toBe(true)
    if (valid.ok) expect(valid.company.crNumber).toBe('2050999888')

    const bad = lookupExampleCR('12345')
    expect(bad.ok).toBe(false)
  })
})

describe('allProDocumentsResolved', () => {
  it('requires every checklist document to be attached or marked before deadline', () => {
    expect(allProDocumentsResolved(INITIAL_PRO_DOCUMENTS)).toBe(false)
    const partial: ProDocumentsState = {
      ...INITIAL_PRO_DOCUMENTS,
      insurance: { mode: 'attached', fileName: PRO_DOCUMENTS[0].exampleFile, isExample: true },
    }
    expect(allProDocumentsResolved(partial)).toBe(false)
    const complete: ProDocumentsState = {
      insurance: { mode: 'attached', fileName: PRO_DOCUMENTS[0].exampleFile, isExample: true },
      'operating-plan': { mode: 'deadline' },
      'vendor-list': { mode: 'attached', fileName: 'vendors.pdf', isExample: false },
    }
    expect(allProDocumentsResolved(complete)).toBe(true)
  })
})
