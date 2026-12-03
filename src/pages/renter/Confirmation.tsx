import { Link } from 'react-router-dom'
import ExampleBadge from '../../components/ExampleBadge'
import PriceSummary from '../../components/PriceSummary'
import { ADDONS } from '../../data/addons'
import { CANCELLATION_TERMS, COORDINATOR_GUEST_THRESHOLD, SAMPLE_COORDINATOR } from '../../config/business'
import { getSpace } from '../../data/spaces'
import { confirmedBreakdown } from '../../lib/journey'
import { useJourney } from '../../state/JourneyContext'

/**
 * Renter step 5: confirmation. Direction E style (docs/DESIGN.md). Fake booking: a random
 * reference, nothing is sent and no payment is taken. The breakdown is worked out from the
 * confirmed inputs (lib/journey.ts confirmedBreakdown), never stored.
 */

const NEXT_STEPS = [
  ['Permit check', 'The Masa7a team checks which permits your event needs and confirms them with you. Our likely-steps list is not final advice.'],
  ['Setup visit', 'We walk the space with you to plan the layout, furniture, lighting and AV before the day.'],
  ['On the day', 'Your coordinator opens the space, meets the vendors and handles the cleanup afterwards.'],
] as const

export default function Confirmation() {
  const { state } = useJourney()
  const booking = state.confirmed
  const space = booking ? getSpace(booking.spaceId) : undefined

  if (!booking || !space) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-20 md:px-6">
        <p className="e-eyebrow text-slate">Booking</p>
        <h1 className="e-display mt-4 text-[clamp(40px,6vw,72px)]">No booking yet</h1>
        <p className="mt-4 text-slate">Find a space and book it to see the confirmation here.</p>
        <Link to="/find" className="e-line-btn mt-8 text-ink">Find a venue<span className="e-arrow" aria-hidden>→</span></Link>
      </section>
    )
  }

  const breakdown = confirmedBreakdown(booking)
  const date = booking.date
    ? new Date(`${booking.date}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : 'Date to confirm'
  const duration = booking.unit === 'hour' ? `${booking.quantity} hours` : `${booking.quantity} ${booking.quantity === 1 ? 'day' : 'days'}`
  const addOns = ADDONS.filter((a) => booking.addOnIds.includes(a.id)).map((a) => a.name)
  const namedCoordinator = (booking.guests ?? 0) >= COORDINATOR_GUEST_THRESHOLD

  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-12">
      <header className="pt-12 md:pt-16">
        <div className="flex flex-wrap items-center gap-3">
          <span className="e-eyebrow text-slate">Booking confirmed · reference</span>
          <ExampleBadge />
          <span className={booking.track === 'professional' ? 'badge bg-violet-tint text-violet' : 'badge-vetted'}>
            {booking.track === 'professional' ? 'Professional · Business' : 'Personal · Private'}
          </span>
        </div>
        <h1 className="e-display mt-4 text-[clamp(56px,9vw,148px)] text-ink tabular-nums">{booking.reference}</h1>
        <p className="mt-4 text-[20px]">
          <strong>{space.name}</strong> · {space.district}, {space.city} · {date} · {duration}
        </p>
        <p className="mt-2 text-[14px] text-slate">
          Payment goes through a SAMA-licensed payment provider with split payouts to the owner. Masa7a only invoices its service fee with VAT; the deposit is a hold, not a charge. Prototype: this is an example booking. Nothing was sent and no payment was taken.
        </p>
      </header>

      <div className="grid gap-16 py-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:py-16">
        <div className="space-y-16">
          <section>
            <p className="e-eyebrow text-slate">What happens next</p>
            <ol className="mt-6 grid gap-8 md:grid-cols-3">
              {NEXT_STEPS.map(([title, text], k) => (
                <li key={title} className="e-rule pt-5">
                  <p className="e-display text-[48px] text-ink/20 tabular-nums">{String(k + 1).padStart(2, '0')}</p>
                  <p className="e-eyebrow mt-3 text-ink">{title}</p>
                  <p className="mt-2 text-slate">{text}</p>
                </li>
              ))}
            </ol>
          </section>

          {booking.track === 'professional' && booking.company && (
            <section className="card space-y-4 p-6 md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="e-eyebrow text-slate">Company billing & permits</p>
                <ExampleBadge label="Demo company" />
              </div>
              <dl className="grid gap-4 text-[15px] sm:grid-cols-2">
                <div>
                  <dt className="text-slate">Company</dt>
                  <dd className="font-medium text-ink">{booking.company.name}</dd>
                </div>
                <div>
                  <dt className="text-slate">Signatory (Nafath demo)</dt>
                  <dd className="font-medium text-ink">{booking.company.signatory}</dd>
                </div>
                <div>
                  <dt className="text-slate">CR number</dt>
                  <dd className="font-medium text-ink tabular-nums">{booking.company.crNumber}</dd>
                </div>
                <div>
                  <dt className="text-slate">VAT number</dt>
                  <dd className="font-medium text-ink tabular-nums">{booking.company.vatNumber}</dd>
                </div>
              </dl>
              <p className="text-[14px] text-slate">
                Tax invoice covers Masa7a's 5% service fee plus 15% VAT; venue rental passes directly to the owner through our SAMA-licensed payment partner.
              </p>
              {(booking.isPublic || booking.isTicketed) && (
                <p className="border-l-2 border-violet bg-violet-tint px-4 py-3 text-[14px] text-ink">
                  GEA permit condition: public and ticketed bookings depend on receiving the GEA permit before the event; if the permit does not clear in time, the space fee is refunded.
                </p>
              )}
            </section>
          )}

          <section className="border border-line p-6 md:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <p className="e-eyebrow text-slate">Your contact</p>
              <span className="badge-example">Sample contact</span>
            </div>
            <p className="e-display mt-3 text-[28px] text-ink">{SAMPLE_COORDINATOR.name}</p>
            <p className="mt-2">WhatsApp <span className="tabular-nums">{SAMPLE_COORDINATOR.whatsapp}</span> · {SAMPLE_COORDINATOR.hours}</p>
            {namedCoordinator && (
              <p className="mt-3 text-slate">
                With {booking.guests} guests, a named event coordinator is assigned to your booking and will message you.
              </p>
            )}
          </section>

          <Link to="/" className="e-line-btn text-ink">Back to home<span className="e-arrow" aria-hidden>→</span></Link>
        </div>

        <aside className="h-fit border border-line p-6 lg:sticky lg:top-28">
          <p className="e-eyebrow text-slate">Summary</p>
          <dl className="mt-3 space-y-1 text-[15px]">
            <div className="flex justify-between gap-4"><dt className="text-slate">Date</dt><dd className="text-right">{date}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate">Length</dt><dd>{duration}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate">Add-ons</dt><dd className="text-right">{addOns.length ? addOns.join(', ') : 'None'}</dd></div>
          </dl>
          <div className="mt-4">
            <PriceSummary breakdown={breakdown} />
            <p className="e-eyebrow mt-6 text-[12px] text-slate">Cancellation</p>
            <ul className="mt-1 text-[13px] leading-5 text-slate">
              {CANCELLATION_TERMS.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
