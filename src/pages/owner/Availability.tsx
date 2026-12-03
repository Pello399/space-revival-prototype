import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ExampleBadge from '../../components/ExampleBadge'
import OwnerSteps from '../../components/OwnerSteps'
import { EVENT_TYPE_LABEL, SPACE_TYPE_LABEL } from '../../config/business'
import { EXAMPLE_LISTING, OWNER_CALENDAR_START, SAMPLE_OWNER_BOOKINGS } from '../../data/owner'
import { bookedDays } from '../../lib/owner'
import { useJourney } from '../../state/JourneyContext'

/**
 * Owner step 3: availability. Direction E style. A month calendar (weeks start on Sunday):
 * click a date to close or reopen it. Example bookings are pre-filled and can't be changed.
 */

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const pad = (n: number) => String(n).padStart(2, '0')
const monthLabel = (y: number, m: number) => new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const dayLabel = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

export default function Availability() {
  const { state, dispatch } = useJourney()
  const navigate = useNavigate()
  const [[year, month], setYm] = useState<[number, number]>(() => {
    const [y, m] = OWNER_CALENDAR_START.split('-').map(Number)
    return [y, m]
  })
  const listing = state.listing
  const booked = bookedDays()

  if (!listing) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-20 md:px-6">
        <p className="e-eyebrow text-slate">Availability</p>
        <h1 className="e-display mt-4 text-[clamp(40px,6vw,72px)]">List your space first</h1>
        <p className="mt-4 text-slate">Then choose which dates renters can book.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/owner/list" className="btn-primary h-12 px-6">List your space</Link>
          <button type="button" onClick={() => dispatch({ type: 'setListing', listing: EXAMPLE_LISTING })} className="e-line-btn text-ink">
            Use the example warehouse<span className="e-arrow" aria-hidden>→</span>
          </button>
        </div>
      </section>
    )
  }

  const blocked = new Set(listing.blockedDates)
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const lead = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const days = Array.from({ length: daysInMonth }, (_, k) => `${year}-${pad(month)}-${pad(k + 1)}`)
  const inMonth = (d: string) => d.startsWith(`${year}-${pad(month)}`)
  const counts = {
    booked: days.filter((d) => booked.has(d)).length,
    closed: days.filter((d) => !booked.has(d) && blocked.has(d)).length,
  }
  const open = daysInMonth - counts.booked - counts.closed
  const shift = (n: number) => setYm(([y, m]) => (m + n < 1 ? [y - 1, 12] : m + n > 12 ? [y + 1, 1] : [y, m + n]))
  const name = listing.name || `Your ${SPACE_TYPE_LABEL[listing.type].toLowerCase()}`
  const monthBookings = SAMPLE_OWNER_BOOKINGS.filter((b) => inMonth(b.date))

  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-12">
      <OwnerSteps step={4} title="Open your dates">
        <p className="e-eyebrow mt-6 text-slate">{name} · {listing.district ? `${listing.district}, ` : ''}{listing.city}</p>
      </OwnerSteps>

      <div className="grid gap-16 py-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:py-16">
        <section aria-label="Calendar">
          <div className="flex items-center justify-between gap-4">
            <h2 className="e-display text-[clamp(28px,3vw,44px)] text-ink" aria-live="polite">{monthLabel(year, month)}</h2>
            <div className="flex gap-2">
              <button type="button" onClick={() => shift(-1)} className="e-line-btn w-12 justify-center px-0! text-ink" aria-label="Previous month">←</button>
              <button type="button" onClick={() => shift(1)} className="e-line-btn w-12 justify-center px-0! text-ink" aria-label="Next month">→</button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-7 gap-1 md:gap-2">
            {WEEKDAYS.map((w) => (
              <p key={w} className="e-eyebrow pb-2 text-center text-[11px] text-slate md:text-[12px]">{w}</p>
            ))}
            {Array.from({ length: lead }, (_, k) => <div key={`lead-${k}`} aria-hidden />)}
            {days.map((d) => {
              const n = Number(d.slice(8))
              const b = booked.get(d)
              if (b) {
                return (
                  <div key={d} className="flex aspect-square flex-col justify-between bg-ink p-1.5 text-on-accent md:aspect-[4/3] md:p-3" aria-label={`${dayLabel(d)}: booked, example ${EVENT_TYPE_LABEL[b.event].toLowerCase()}`}>
                    <span className="text-[13px] font-semibold tabular-nums md:text-[16px]">{n}</span>
                    <span className="hidden truncate text-[12px] text-on-accent/80 md:block">{EVENT_TYPE_LABEL[b.event]}</span>
                  </div>
                )
              }
              const closed = blocked.has(d)
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={closed}
                  aria-label={`${dayLabel(d)}: ${closed ? 'closed, click to open' : 'open, click to close'}`}
                  onClick={() => dispatch({ type: 'toggleBlocked', date: d })}
                  className={`flex aspect-square flex-col justify-between border p-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus md:aspect-[4/3] md:p-3 ${closed ? 'border-line bg-line/60 text-slate' : 'border-line bg-white text-ink hover:border-ink'}`}
                >
                  <span className={`text-[13px] font-semibold tabular-nums md:text-[16px] ${closed ? 'line-through' : ''}`}>{n}</span>
                  <span className="hidden text-[12px] uppercase tracking-[0.06em] md:block">{closed ? 'Closed' : 'Open'}</span>
                </button>
              )
            })}
          </div>

          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-slate">
            <span className="inline-flex items-center gap-2"><span aria-hidden className="size-3 border border-line bg-white" />Open: renters can book</span>
            <span className="inline-flex items-center gap-2"><span aria-hidden className="size-3 bg-line" />Closed by you</span>
            <span className="inline-flex items-center gap-2"><span aria-hidden className="size-3 bg-ink" />Booked (example)</span>
          </div>
        </section>

        <aside className="h-fit border border-line p-6 lg:sticky lg:top-28">
          <p className="e-eyebrow text-slate">{monthLabel(year, month)}</p>
          <dl className="mt-4 grid grid-cols-3 gap-4">
            {([['Open', open], ['Closed', counts.closed], ['Booked', counts.booked]] as const).map(([label, value]) => (
              <div key={label}>
                <dt className="e-eyebrow text-[12px] text-slate">{label}</dt>
                <dd className="e-display mt-1 text-[36px] text-ink tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[14px] text-slate">You stay in control: renters only see your open dates, and you can close one any time.</p>

          {monthBookings.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center gap-3">
                <p className="e-eyebrow text-[12px] text-slate">Bookings this month</p>
                <ExampleBadge />
              </div>
              <ul className="mt-2">
                {monthBookings.map((b) => (
                  <li key={b.date} className="e-rule flex justify-between gap-4 py-3 text-[14px]">
                    <span>{EVENT_TYPE_LABEL[b.event]}<span className="block text-slate">{b.renter}</span></span>
                    <span className="text-right tabular-nums text-slate">
                      {new Date(`${b.date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}
                      <span className="block">{b.unit === 'day' ? `${b.quantity} day${b.quantity > 1 ? 's' : ''}` : `${b.quantity} hours`}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button type="button" onClick={() => navigate('/owner/earnings')} className="btn-primary mt-6 h-12 w-full">See my earnings</button>
          <p className="mt-3 text-[13px] text-slate">Prototype: your choices stay in this browser tab.</p>
        </aside>
      </div>
    </div>
  )
}
