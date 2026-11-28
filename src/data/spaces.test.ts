import { describe, expect, it } from 'vitest'
import { CITIES, EVENT_TYPES, SPACE_TYPES } from '../config/business'
import { ADDONS } from './addons'
import { SPACES, getSpace } from './spaces'

/** Guards the sample data so a quick edit before the demo can't break a screen. */
describe('sample spaces', () => {
  it('have unique ids that getSpace finds', () => {
    const ids = SPACES.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(getSpace(id)?.id).toBe(id)
    expect(getSpace('does-not-exist')).toBeUndefined()
  })

  it('cover every launch city and every space type', () => {
    for (const c of CITIES) expect(SPACES.some((s) => s.city === c)).toBe(true)
    for (const t of SPACE_TYPES) expect(SPACES.some((s) => s.type === t)).toBe(true)
  })

  it.each(SPACES)('$id has sane numbers and text', (s) => {
    expect(s.capacity).toBeGreaterThan(0)
    expect(s.sizeSqm).toBeGreaterThan(0)
    expect(Number.isInteger(s.minHours) && s.minHours >= 1).toBe(true)
    expect(s.pricePerHour).toBeGreaterThan(0)
    // A day must cost more than the minimum booking, and less than 12 hours at the hourly rate.
    expect(s.pricePerDay).toBeGreaterThan(s.pricePerHour * s.minHours)
    expect(s.pricePerDay).toBeLessThan(s.pricePerHour * 12)
    expect(s.bestFor.length).toBeGreaterThan(0)
    for (const e of s.bestFor) expect(EVENT_TYPES).toContain(e)
    expect(s.highlights.length).toBeGreaterThan(0)
    expect(s.sampleRating).toBeGreaterThanOrEqual(1)
    expect(s.sampleRating).toBeLessThanOrEqual(5)
    for (const p of s.photos) expect(p.startsWith('./spaces/')).toBe(true)
  })
})

describe('sample add-ons', () => {
  it('have unique ids and positive vendor costs', () => {
    expect(new Set(ADDONS.map((a) => a.id)).size).toBe(ADDONS.length)
    for (const a of ADDONS) expect(a.vendorCost).toBeGreaterThan(0)
  })
})
