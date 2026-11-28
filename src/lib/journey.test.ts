import { describe, expect, it } from 'vitest'
import { getSpace } from '../data/spaces'
import {
  EMPTY_BRIEF,
  INITIAL_JOURNEY,
  STORAGE_KEY,
  confirmedBreakdown,
  journeyReducer,
  loadJourney,
  makeReference,
  saveJourney,
  type EventBrief,
  type JourneyAction,
  type JourneyState,
  type StorageLike,
} from './journey'
import { priceBooking } from './pricing'

const brief: EventBrief = {
  ...EMPTY_BRIEF,
  eventType: 'pop-up',
  guests: 80,
  city: 'Al Khobar',
  date: '2026-12-03',
  budgetSAR: 4000,
  freeText: 'Product launch for 80 guests in Khobar',
}

const run = (...actions: JourneyAction[]) => actions.reduce(journeyReducer, INITIAL_JOURNEY)
const confirm: JourneyAction = { type: 'confirm', reference: 'SR-1234', confirmedAt: '2026-11-28T18:00:00.000Z' }

/** In-memory sessionStorage stand-in. */
function memoryStorage(seed: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...seed }
  return {
    data,
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => void (data[k] = v),
    removeItem: (k) => void delete data[k],
  }
}

const throwing: StorageLike = {
  getItem: () => { throw new Error('blocked') },
  setItem: () => { throw new Error('quota') },
  removeItem: () => { throw new Error('blocked') },
}

describe('journeyReducer', () => {
  it('starts empty and stores the brief', () => {
    expect(INITIAL_JOURNEY).toEqual({ brief: null, draft: null, confirmed: null })
    expect(run({ type: 'setBrief', brief }).brief).toEqual(brief)
  })

  it('replaces the brief when it is edited', () => {
    const edited = { ...brief, guests: 40 }
    expect(run({ type: 'setBrief', brief }, { type: 'setBrief', brief: edited }).brief?.guests).toBe(40)
  })

  it('selecting a space starts a draft at its minimum hours and the brief date', () => {
    const s = run({ type: 'setBrief', brief }, { type: 'selectSpace', spaceId: 'rakah-warehouse' })
    expect(s.draft).toEqual({ spaceId: 'rakah-warehouse', unit: 'hour', quantity: 3, date: '2026-12-03', addOnIds: [] })
  })

  it('uses the brief hours when they meet the minimum, and ignores them when they do not', () => {
    const longer = run({ type: 'setBrief', brief: { ...brief, hours: 5 } }, { type: 'selectSpace', spaceId: 'rakah-warehouse' })
    expect(longer.draft?.quantity).toBe(5)
    const shorter = run({ type: 'setBrief', brief: { ...brief, hours: 2 } }, { type: 'selectSpace', spaceId: 'rakah-warehouse' })
    expect(shorter.draft?.quantity).toBe(3)
  })

  it('works without a brief', () => {
    expect(run({ type: 'selectSpace', spaceId: 'dammam-industrial-loft' }).draft).toMatchObject({ quantity: 4, date: null })
  })

  it('ignores an unknown space id', () => {
    const before = run({ type: 'setBrief', brief })
    expect(journeyReducer(before, { type: 'selectSpace', spaceId: 'nope' })).toBe(before)
  })

  it('keeps the draft when the same space is selected again, resets it for another space', () => {
    const s = run(
      { type: 'selectSpace', spaceId: 'rakah-warehouse' },
      { type: 'updateDraft', patch: { addOnIds: ['lighting'], quantity: 6 } },
    )
    expect(journeyReducer(s, { type: 'selectSpace', spaceId: 'rakah-warehouse' })).toBe(s)
    expect(journeyReducer(s, { type: 'selectSpace', spaceId: 'aqrabiyah-shopfront' }).draft).toMatchObject({
      spaceId: 'aqrabiyah-shopfront',
      quantity: 2,
      addOnIds: [],
    })
  })

  it('patches the draft, and does nothing without one', () => {
    const s = run({ type: 'selectSpace', spaceId: 'rakah-warehouse' }, { type: 'updateDraft', patch: { unit: 'day', quantity: 1 } })
    expect(s.draft).toMatchObject({ unit: 'day', quantity: 1 })
    expect(journeyReducer(INITIAL_JOURNEY, { type: 'updateDraft', patch: { quantity: 9 } })).toBe(INITIAL_JOURNEY)
  })

  it('confirms a valid draft: keeps the reference and guests, clears the draft', () => {
    const s = run({ type: 'setBrief', brief }, { type: 'selectSpace', spaceId: 'rakah-warehouse' }, confirm)
    expect(s.draft).toBeNull()
    expect(s.confirmed).toMatchObject({ spaceId: 'rakah-warehouse', reference: 'SR-1234', guests: 80, quantity: 3 })
  })

  it('refuses to confirm an invalid booking or a missing draft', () => {
    const below = run({ type: 'selectSpace', spaceId: 'rakah-warehouse' }, { type: 'updateDraft', patch: { quantity: 2 } })
    expect(journeyReducer(below, confirm)).toBe(below)
    expect(journeyReducer(INITIAL_JOURNEY, confirm)).toBe(INITIAL_JOURNEY)
  })

  it('resets to an empty journey', () => {
    expect(run({ type: 'setBrief', brief }, { type: 'selectSpace', spaceId: 'rakah-warehouse' }, { type: 'reset' })).toEqual(INITIAL_JOURNEY)
  })

  it('never mutates the previous state', () => {
    const s = Object.freeze(run({ type: 'setBrief', brief }, { type: 'selectSpace', spaceId: 'rakah-warehouse' }))
    const snapshot = JSON.stringify(s)
    journeyReducer(s, { type: 'updateDraft', patch: { addOnIds: ['av'] } })
    journeyReducer(s, confirm)
    expect(JSON.stringify(s)).toBe(snapshot)
  })
})

describe('makeReference', () => {
  it('makes a four-digit SR reference', () => {
    expect(makeReference(() => 0)).toBe('SR-1000')
    expect(makeReference(() => 0.9999)).toBe('SR-9999')
    expect(makeReference()).toMatch(/^SR-\d{4}$/)
  })
})

describe('confirmedBreakdown', () => {
  it('works the price out from the confirmed inputs', () => {
    const s = run(
      { type: 'selectSpace', spaceId: 'rakah-warehouse' },
      { type: 'updateDraft', patch: { addOnIds: ['security'] } },
      confirm,
    )
    const expected = priceBooking({ space: getSpace('rakah-warehouse')!, unit: 'hour', quantity: 3, addOnIds: ['security'] })
    expect(confirmedBreakdown(s.confirmed!)).toEqual(expected)
  })
})

describe('loadJourney / saveJourney', () => {
  const full: JourneyState = run(
    { type: 'setBrief', brief },
    { type: 'selectSpace', spaceId: 'aqrabiyah-shopfront' },
    { type: 'updateDraft', patch: { addOnIds: ['furniture', 'cleaning'] } },
  )

  it('round-trips through storage', () => {
    const storage = memoryStorage()
    saveJourney(storage, full)
    expect(loadJourney(storage)).toEqual(full)
  })

  it('removes the key for an empty journey (Reset demo)', () => {
    const storage = memoryStorage()
    saveJourney(storage, full)
    saveJourney(storage, INITIAL_JOURNEY)
    expect(storage.data[STORAGE_KEY]).toBeUndefined()
  })

  it('starts fresh when nothing is saved, the JSON is corrupt or the shape is wrong', () => {
    expect(loadJourney(memoryStorage())).toEqual(INITIAL_JOURNEY)
    expect(loadJourney(memoryStorage({ [STORAGE_KEY]: '{not json' }))).toEqual(INITIAL_JOURNEY)
    expect(loadJourney(memoryStorage({ [STORAGE_KEY]: '[1,2]' }))).toEqual(INITIAL_JOURNEY)
  })

  it('ignores data saved under an older key', () => {
    expect(loadJourney(memoryStorage({ 'sr-journey-v0': JSON.stringify(full) }))).toEqual(INITIAL_JOURNEY)
  })

  it('drops a draft or confirmation whose space no longer exists', () => {
    const saved = { ...full, draft: { ...full.draft, spaceId: 'gone' }, confirmed: { ...full.draft, spaceId: 'gone', reference: 'SR-1', confirmedAt: 'x' } }
    const loaded = loadJourney(memoryStorage({ [STORAGE_KEY]: JSON.stringify(saved) }))
    expect(loaded.brief).toEqual(brief)
    expect(loaded.draft).toBeNull()
    expect(loaded.confirmed).toBeNull()
  })

  it('repairs bad fields instead of crashing', () => {
    const saved = {
      brief: { ...brief, city: 'Riyadh', guests: -5, date: 'Thursday', freeText: 42 },
      draft: { spaceId: 'rakah-warehouse', unit: 'week', quantity: 1, addOnIds: ['lighting', 'jetpack', 'lighting'] },
    }
    const loaded = loadJourney(memoryStorage({ [STORAGE_KEY]: JSON.stringify(saved) }))
    expect(loaded.brief).toMatchObject({ city: null, guests: null, date: null, freeText: '', eventType: 'pop-up' })
    expect(loaded.draft).toEqual({ spaceId: 'rakah-warehouse', unit: 'hour', quantity: 3, date: null, addOnIds: ['lighting'] })
  })

  it('never throws when storage is blocked or missing', () => {
    expect(loadJourney(throwing)).toEqual(INITIAL_JOURNEY)
    expect(() => saveJourney(throwing, full)).not.toThrow()
    expect(loadJourney(undefined)).toEqual(INITIAL_JOURNEY)
    expect(() => saveJourney(undefined, full)).not.toThrow()
  })
})
