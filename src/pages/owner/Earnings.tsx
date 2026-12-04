import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import ExampleBadge from '../../components/ExampleBadge'
import OwnerSteps from '../../components/OwnerSteps'
import DemandRadar from '../../components/owner/DemandRadar'
import { COMMISSION_RATE, EVENT_TYPE_LABEL, SPACE_TYPE_LABEL } from '../../config/business'
import { EXAMPLE_LISTING } from '../../data/owner'
import { listingSpace, ownerEarnings } from '../../lib/owner'
import { suggestPrice } from '../../lib/priceSuggestion'
import { formatSAR } from '../../lib/pricing'
import { useJourney } from '../../state/JourneyContext'

/**
 * Owner step 4: earnings. Direction E style. Example bookings priced at the owner's rates with
 * lib/pricing.ts: booking value, commission (TEST value) and payout. Nothing is real or paid.
 */

const pct = Math.round(COMMISSION_RATE * 100)
const shortDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

export default function Earnings() {
  const { state, dispatch } = useJourney()
  const listing = state.listing
  const month = new Date().getMonth() + 1

  const rates = useMemo(() => {
    if (!listing) return null
    if (listing.pricePerHour && listing.pricePerDay) return { hourly: listing.pricePerHour, daily: listing.pricePerDay, accepted: true }
    const s = suggestPrice({ type: listing.type, city: listing.city, sizeSqm: listing.sizeSqm }, month)
    return { hourly: s.hourly, daily: s.daily, accepted: false }
  }, [listing, month])

  if (!listing || !rates) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-20 md:px-6">
        <p className="e-eyebrow text-slate">Earnings</p>
        <h1 className="e-display mt-4 text-[clamp(40px,6vw,72px)]">List your space first</h1>
        <p className="mt-4 text-slate">Then see what example bookings would pay you.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/owner/list" className="btn-primary h-12 px-6">List your space</Link>
          <button type="button" onClick={() => dispatch({ type: 'setListing', listing: EXAMPLE_LISTING })} className="e-line-btn text-ink">
            Use the example warehouse<span className="e-arrow" aria-hidden>→</span>
          </button>
        </div>
      </section>
    )
  }

  const space = listingSpace(listing, rates)
  const e = ownerEarnings(space)
  const totals = [
    ['Bookings', String(e.rows.length)],
    ['Booking value', formatSAR(e.gross)],
    [`Commission ${pct}%`, `− ${formatSAR(e.commission)}`],
  ] as const

  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-12">
      <OwnerSteps step={5} title="Your earnings">
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span className="e-eyebrow text-slate">{space.name} · {SPACE_TYPE_LABEL[listing.type]} · {listing.city} · December 2026</span>
          <ExampleBadge />
        </div>
      </OwnerSteps>

      <div className="mt-10 grid grid-cols-2 gap-8 border-y border-line py-8 md:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.4fr)]">
        {totals.map(([label, value]) => (
          <div key={label}>
            <p className="e-eyebrow text-[12px] text-slate">{label}</p>
            <p className="e-display mt-2 text-[24px] whitespace-nowrap text-ink tabular-nums md:text-[32px]">{value}</p>
          </div>
        ))}
        <div className="col-span-2 md:col-span-1">
          <p className="e-eyebrow text-[12px] text-slate">Your payout</p>
          <p className="e-display mt-1 text-[clamp(48px,5vw,72px)] leading-none text-ink tabular-nums">{formatSAR(e.payout)}</p>
        </div>
      </div>

      <div className="grid gap-16 py-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:py-16">
        <section className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <p className="e-eyebrow text-slate">Bookings</p>
            <ExampleBadge />
          </div>
          <p className="mt-1 text-[14px] text-slate">
            Example bookings at your {rates.accepted ? '' : 'suggested '}price: {formatSAR(rates.hourly)} / hour, {formatSAR(rates.daily)} / day.
            Space only; add-ons and VAT are handled by Masa7a.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[620px] text-left tabular-nums">
              <thead>
                <tr className="e-eyebrow text-[12px] text-slate">
                  <th className="py-3 pr-4 font-semibold">Date</th>
                  <th className="py-3 pr-4 font-semibold">Event</th>
                  <th className="py-3 pr-4 font-semibold">Length</th>
                  <th className="py-3 pr-4 text-right font-semibold">Value</th>
                  <th className="py-3 pr-4 text-right font-semibold">Commission</th>
                  <th className="py-3 text-right font-semibold">Payout</th>
                </tr>
              </thead>
              <tbody>
                {e.rows.map((r) => (
                  <tr key={r.booking.date} className="e-rule">
                    <td className="py-3 pr-4 whitespace-nowrap">{shortDate(r.booking.date)}</td>
                    <td className="py-3 pr-4">{EVENT_TYPE_LABEL[r.booking.event]}<span className="block text-[13px] text-slate">{r.booking.renter}</span></td>
                    <td className="py-3 pr-4 whitespace-nowrap">{r.booking.unit === 'day' ? `${r.booking.quantity} day${r.booking.quantity > 1 ? 's' : ''}` : `${r.booking.quantity} hours`}</td>
                    <td className="py-3 pr-4 text-right whitespace-nowrap">{formatSAR(r.gross)}</td>
                    <td className="py-3 pr-4 text-right whitespace-nowrap text-slate">− {formatSAR(r.commission)}</td>
                    <td className="py-3 text-right font-semibold whitespace-nowrap">{formatSAR(r.payout)}</td>
                  </tr>
                ))}
                <tr className="border-t border-ink">
                  <td className="py-4 pr-4 e-eyebrow" colSpan={3}>Total</td>
                  <td className="py-4 pr-4 text-right whitespace-nowrap">{formatSAR(e.gross)}</td>
                  <td className="py-4 pr-4 text-right whitespace-nowrap text-slate">− {formatSAR(e.commission)}</td>
                  <td className="py-4 text-right font-semibold whitespace-nowrap">{formatSAR(e.payout)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-[13px] text-slate">Example data: no real bookings or payments.</p>

          <div className="mt-12">
            <DemandRadar spaceType={listing.type} city={listing.city} />
          </div>
        </section>

        <aside className="h-fit space-y-8 border border-line p-6 lg:sticky lg:top-28">
          <div>
            <p className="e-eyebrow text-slate">What you pay</p>
            <p className="e-display mt-3 text-[28px] leading-[1.05] text-ink">Free photos and listing. Commission only.</p>
            <p className="mt-2 text-[14px] text-slate">{pct}% of each booking's space price. No booking, no charge.</p>
          </div>
          <div className="e-rule pt-6">
            <p className="e-eyebrow text-slate">New income, no long lease</p>
            <p className="mt-2 text-[14px]">
              This month's payout of <strong className="tabular-nums">{formatSAR(e.payout)}</strong> is new income from space that would
              otherwise sit idle, booked by the hour or the day, with no long lease.
            </p>
            <p className="mt-2 text-[13px] text-slate">Payouts come from our SAMA-licensed payment partner after each event, minus the commission.</p>
          </div>
          <div className="space-y-3">
            <Link to="/owner/payouts" className="btn-primary h-12 w-full">Set up payouts &amp; sign</Link>
            <div className="pt-1">
              <Link to="/owner/price" className="e-line-btn text-ink">Change my price<span className="e-arrow" aria-hidden>→</span></Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
