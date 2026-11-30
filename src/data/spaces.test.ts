import { describe, expect, it } from 'vitest'
import { CITIES, EVENT_TYPES, SPACE_TYPES, type EventType } from '../config/business'
import { emptyPhotoPath, hasPhotos, heroShot, previewEventFor, previewEvents, previewPath } from '../lib/photos'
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
  })
})

/** Every image the data declares exists in public/, so no screen shows a broken image at the demo. */
describe('example images', () => {
  const files = new Set(Object.keys(import.meta.glob('../../public/{spaces,previews}/**/*.jpg')).map((k) => k.replace('../../public/', './')))
  const withPhotos = SPACES.filter(hasPhotos)

  it('cover the four photographed spaces', () => {
    expect(withPhotos.map((s) => s.id).sort()).toEqual(['beach-villa', 'corniche-rooftop', 'khobar-office-floor', 'rakah-warehouse'])
  })

  it.each(withPhotos)('$id: angles 1..n, alt text, and every file exists', (s) => {
    expect(s.photos.map((a) => a.n)).toEqual(s.photos.map((_, k) => k + 1))
    for (const a of s.photos) {
      expect(a.alt.length).toBeGreaterThan(20)
      expect(files).toContain(emptyPhotoPath(s, a.n))
      for (const [e, alt] of Object.entries(a.previews)) {
        expect(alt).toMatch(/^AI set-up preview/)
        expect(files).toContain(previewPath(s, e as EventType, a.n))
      }
    }
    expect(s.photos.some((a) => a.n === (s.heroAngle ?? 1))).toBe(true)
  })

  it('falls back to the first preview the space has', () => {
    const villa = getSpace('beach-villa')!
    expect(previewEvents(villa)).toEqual(['birthday-party', 'pool-party', 'engagement', 'team-retreat'])
    expect(previewEventFor(villa, 'pool-party')).toBe('pool-party')
    expect(previewEventFor(villa, 'conference')).toBe('birthday-party')
    expect(heroShot(villa, 'engagement')).toEqual({ angle: 3, event: 'engagement' })
    expect(heroShot(getSpace('rakah-warehouse')!, 'conference')).toEqual({ angle: 2, event: 'product-launch' })
  })
})

describe('sample add-ons', () => {
  it('have unique ids and positive vendor costs', () => {
    expect(new Set(ADDONS.map((a) => a.id)).size).toBe(ADDONS.length)
    for (const a of ADDONS) expect(a.vendorCost).toBeGreaterThan(0)
  })
})
