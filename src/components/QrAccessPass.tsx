import ExampleBadge from './ExampleBadge'
import { paymentMethodLabel } from '../lib/checkout'
import type { ConfirmedBooking } from '../lib/journey'
import type { Space } from '../data/types'

/**
 * 100% offline local inline SVG QR access pass (no external QR APIs or CDN images).
 * Generates a deterministic 25x25 QR-style matrix with standard 7x7 finder patterns,
 * quiet zone, and timing patterns seeded from the booking reference and venue details.
 */

const MATRIX_SIZE = 25
const QUIET_ZONE = 2

function hashSeed(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function isFinderZone(row: number, col: number): boolean {
  const topLeft = row <= 7 && col <= 7
  const topRight = row <= 7 && col >= MATRIX_SIZE - 8
  const bottomLeft = row >= MATRIX_SIZE - 8 && col <= 7
  return topLeft || topRight || bottomLeft
}

function finderBit(row: number, col: number, originRow: number, originCol: number): boolean {
  const dr = row - originRow
  const dc = col - originCol
  if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return false
  if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true
  if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true
  return false
}

function buildQrMatrix(payload: string): boolean[][] {
  const grid: boolean[][] = Array.from({ length: MATRIX_SIZE }, () => Array<boolean>(MATRIX_SIZE).fill(false))
  let state = hashSeed(payload) || 1

  const nextBit = () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return ((state >>> 0) & 1) === 1
  }

  for (let r = 0; r < MATRIX_SIZE; r += 1) {
    for (let c = 0; c < MATRIX_SIZE; c += 1) {
      if (isFinderZone(r, c)) {
        grid[r][c] =
          finderBit(r, c, 0, 0) ||
          finderBit(r, c, 0, MATRIX_SIZE - 7) ||
          finderBit(r, c, MATRIX_SIZE - 7, 0)
        continue
      }
      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0
        continue
      }
      if (r === MATRIX_SIZE - 8 && c === 8) {
        grid[r][c] = true
        continue
      }
      if (r >= MATRIX_SIZE - 9 && r <= MATRIX_SIZE - 5 && c >= MATRIX_SIZE - 9 && c <= MATRIX_SIZE - 5) {
        const dr = Math.abs(r - (MATRIX_SIZE - 7))
        const dc = Math.abs(c - (MATRIX_SIZE - 7))
        grid[r][c] = Math.max(dr, dc) === 2 || (dr === 0 && dc === 0)
        continue
      }
      grid[r][c] = nextBit()
    }
  }
  return grid
}

function formatTimeWindow(booking: ConfirmedBooking): string {
  if (booking.unit === 'day') {
    const label = booking.quantity === 1 ? 'Full day' : `${booking.quantity} days (daytime & evening)`
    return `10:00 – 22:00 · ${label}`
  }
  const startHour = 14
  const endHour = Math.min(23, startHour + booking.quantity)
  return `${String(startHour).padStart(2, '0')}:00 – ${String(endHour).padStart(2, '0')}:00 (${booking.quantity} hours)`
}

export default function QrAccessPass({ booking, space }: { booking: ConfirmedBooking; space: Space }) {
  const payload = `${booking.reference}|${booking.spaceId}|${booking.date ?? 'tbd'}|${booking.guests ?? space.capacity}`
  const matrix = buildQrMatrix(payload)
  const viewSize = MATRIX_SIZE + QUIET_ZONE * 2
  const dateLabel = booking.date
    ? new Date(`${booking.date}T00:00:00`).toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Date to confirm'
  const timeWindow = formatTimeWindow(booking)
  const guestLabel = `${booking.guests ?? space.capacity} guests`

  return (
    <section className="card card-stripe space-y-5 p-6 md:p-8" aria-label="Venue QR access pass">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <p className="e-eyebrow text-slate">Venue access pass</p>
          <ExampleBadge label="Demo access pass" />
        </div>
        <span className="badge-vetted tabular-nums">{booking.reference}</span>
      </div>

      <div className="grid items-center gap-6 sm:grid-cols-[176px_minmax(0,1fr)]">
        <div className="mx-auto w-44 rounded-card border border-line bg-white p-3 shadow-1 sm:mx-0">
          <svg
            viewBox={`0 0 ${viewSize} ${viewSize}`}
            className="block h-auto w-full"
            role="img"
            aria-label={`Demo QR access pass for ${booking.reference} at ${space.name}`}
          >
            <rect width={viewSize} height={viewSize} fill="var(--sr-white)" />
            {matrix.map((row, r) =>
              row.map((on, c) =>
                on ? (
                  <rect
                    key={`${r}-${c}`}
                    x={c + QUIET_ZONE}
                    y={r + QUIET_ZONE}
                    width={1}
                    height={1}
                    fill="var(--sr-ink)"
                  />
                ) : null,
              ),
            )}
          </svg>
          <p className="mt-2 text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-slate tabular-nums">
            {booking.reference} · Demo
          </p>
        </div>

        <div className="min-w-0 space-y-4">
          <div>
            <h2 className="font-display text-[24px] font-bold text-ink">{space.name}</h2>
            <p className="mt-1 text-[15px] text-slate">
              {space.district}, {space.city}
            </p>
          </div>

          <dl className="grid gap-3 rounded-chip border border-line bg-cloud p-4 text-[14px] sm:grid-cols-2">
            <div>
              <dt className="e-eyebrow text-[11px] text-slate">Date & window</dt>
              <dd className="mt-1 font-medium text-ink">
                {dateLabel}
                <span className="block text-[13px] text-slate">{timeWindow}</span>
              </dd>
            </div>
            <div>
              <dt className="e-eyebrow text-[11px] text-slate">Guests</dt>
              <dd className="mt-1 font-medium text-ink tabular-nums">{guestLabel}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="e-eyebrow text-[11px] text-slate">Payment & waiver</dt>
              <dd className="mt-1 font-medium text-ink">
                Paid via {paymentMethodLabel(booking.paymentMethod)} (demo) · Waiver signed via OTP (demo)
              </dd>
            </div>
          </dl>

          <p className="text-[13px] text-slate">
            Exact street address and entry code are shared 24 hours before check-in. No overnight stays.
          </p>
        </div>
      </div>
    </section>
  )
}
