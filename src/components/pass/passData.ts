import { createEvent } from 'ics'
import { ADDON_HOURS_PER_DAY, SAMPLE_COORDINATOR } from '../../config/business'
import type { Space } from '../../data/types'
import type { ConfirmedBooking } from '../../lib/journey'

/** Seconds a live pass code lasts before rotating. */
export const LIVE_CODE_SECONDS = 15

export function passTimes(b: ConfirmedBooking): { start: string; end: string; hours: number } {
  if (b.unit === 'day') {
    const hours = ADDON_HOURS_PER_DAY * b.quantity
    return { start: '10:00', end: '22:00', hours }
  }
  const startHour = 14
  const endHour = Math.min(23, startHour + b.quantity)
  return {
    start: `${String(startHour).padStart(2, '0')}:00`,
    end: `${String(endHour).padStart(2, '0')}:00`,
    hours: b.quantity,
  }
}

export const passDate = (date: string | null) =>
  date
    ? new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase()
    : 'DATE TBC'

export const liveWindow = (now = Date.now()) => Math.floor(now / (LIVE_CODE_SECONDS * 1000))

export function qrPayload(b: ConfirmedBooking, space: Space, window: number): string {
  const { start, end } = passTimes(b)
  return [
    'MASA7A DEMO ACCESS PASS',
    b.reference,
    space.name,
    `${b.date ?? 'date TBC'} ${start}-${end}`,
    `${b.guests ?? space.capacity} guests`,
    `live ${String(window % 100000).padStart(5, '0')}`,
    'NOT VALID FOR ENTRY',
  ].join(' | ')
}

export function buildIcs(b: ConfirmedBooking, space: Space): string | null {
  const { start, hours } = passTimes(b)
  if (!b.date) return null
  const [y, m, d] = b.date.split('-').map(Number)
  const [hh, mm] = start.split(':').map(Number)
  const { error, value } = createEvent({
    productId: 'masa7a/demo',
    uid: `${b.reference}@masa7a.demo`,
    title: `${space.name} · Masa7a booking`,
    description: `Masa7a demo booking ${b.reference}. Exact street address and entry code arrive 24 hours before check-in. Support: ${SAMPLE_COORDINATOR.name}.`,
    location: `${space.district}, ${space.city} (exact address 24 h before)`,
    start: [y, m, d, hh, mm],
    startInputType: 'local',
    startOutputType: 'local',
    duration: { hours },
    status: 'CONFIRMED',
  })
  return error || !value ? null : value
}

/** Downloads an offline `.ics` file in the browser, or falls back to Web Share if available. */
export async function downloadCalendar(b: ConfirmedBooking, space: Space): Promise<boolean> {
  const ics = buildIcs(b, space)
  if (!ics) return false

  try {
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `masa7a-${b.reference}.ics`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    return true
  } catch {
    if (typeof navigator !== 'undefined' && navigator.share) {
      const file = new File([ics], `masa7a-${b.reference}.ics`, { type: 'text/calendar' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${space.name} · Masa7a` })
        return true
      }
    }
    return false
  }
}
