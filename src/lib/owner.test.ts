import { describe, expect, it } from 'vitest'
import { COMMISSION_RATE } from '../config/business'
import { EXAMPLE_LISTING } from '../data/owner'
import { bookedDays, listingSpace, ownerEarnings } from './owner'

/** Owner earnings are money on screen, so the totals are checked by hand here. */
describe('ownerEarnings', () => {
  const space = listingSpace(EXAMPLE_LISTING, { hourly: 400, daily: 2800 })

  it('prices each sample booking at the owner rates and takes the commission off', () => {
    const e = ownerEarnings(space, [
      { date: '2026-12-03', event: 'shoot', renter: 'x', unit: 'hour', quantity: 4 }, // 1,600
      { date: '2026-12-10', event: 'workshop', renter: 'x', unit: 'day', quantity: 2 }, // 5,600
    ])
    expect(e.gross).toBe(7200)
    expect(e.commission).toBe(7200 * COMMISSION_RATE)
    expect(e.payout).toBe(7200 - 7200 * COMMISSION_RATE)
    expect(e.rows.map((r) => r.gross)).toEqual([1600, 5600])
  })

  it('names the listing and marks every day of a multi-day booking as booked', () => {
    expect(space.name).toBe('Al Rakah warehouse')
    expect(listingSpace({ ...EXAMPLE_LISTING, name: '' }, { hourly: 1, daily: 7 }).name).toBe('Your warehouse')
    const days = bookedDays([{ date: '2026-12-31', event: 'pop-up', renter: 'x', unit: 'day', quantity: 2 }])
    expect([...days.keys()]).toEqual(['2026-12-31', '2027-01-01'])
  })
})
