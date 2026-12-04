import { useState } from 'react'
import { Link } from 'react-router-dom'
import ExampleBadge from '../../components/ExampleBadge'
import OwnerSteps from '../../components/OwnerSteps'
import DemandRadar from '../../components/owner/DemandRadar'
import GoLiveCelebration from '../../components/owner/GoLiveCelebration'
import { COMMISSION_RATE, REGA_FAL_LICENCE, SPACE_TYPE_LABEL } from '../../config/business'
import { EXAMPLE_LISTING } from '../../data/owner'
import {
  EXAMPLE_FIRST_REQUEST,
  OWNER_EXAMPLE_IBAN,
  OWNER_EXAMPLE_NAFATH,
  makeExampleRegaLicence,
  maskIban,
} from '../../lib/ownerOnboarding'
import { formatSAR } from '../../lib/pricing'
import { useJourney } from '../../state/JourneyContext'

/**
 * Owner step 7: Listing Live confirmation with placeholder REGA ad licence number
 * and interactive demo first booking request review.
 */

export default function ListingLive() {
  const { state, dispatch } = useJourney()
  const [requestDecision, setRequestDecision] = useState<'pending' | 'accepted' | 'declined'>('pending')
  const listing = state.listing

  if (!listing) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-20 md:px-6">
        <p className="e-eyebrow text-slate">Listing live</p>
        <h1 className="e-display mt-4 text-[clamp(40px,6vw,72px)]">List your space first</h1>
        <p className="mt-4 text-slate">Complete listing, verification, pricing, and payouts to publish your space.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/owner/list" className="btn-primary h-12 px-6">List your space</Link>
          <button
            type="button"
            onClick={() =>
              dispatch({
                type: 'setListing',
                listing: {
                  ...EXAMPLE_LISTING,
                  ownerType: 'individual',
                  pdplConsent: true,
                  nafathVerified: true,
                  iban: OWNER_EXAMPLE_IBAN,
                  accountHolder: OWNER_EXAMPLE_NAFATH.name,
                  regaAdLicence: makeExampleRegaLicence(),
                  publishedAt: new Date().toISOString(),
                },
              })
            }
            className="e-line-btn text-ink"
          >
            Use the example warehouse<span className="e-arrow" aria-hidden>→</span>
          </button>
        </div>
      </section>
    )
  }

  const name = listing.name || `Your ${SPACE_TYPE_LABEL[listing.type].toLowerCase()}`
  const regaNumber = listing.regaAdLicence ?? makeExampleRegaLicence()
  const payoutMasked = listing.iban ? maskIban(listing.iban) : maskIban(OWNER_EXAMPLE_IBAN)
  const pct = Math.round(COMMISSION_RATE * 100)

  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-12">
      <GoLiveCelebration fire={listing ? 1 : 0} />
      <OwnerSteps step={7} title="Your space is live">
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <ExampleBadge label="Demo listing" />
          <span className="badge-vetted">Municipal licence ✓</span>
          <span className="badge-vetted">Civil Defense ✓</span>
          <span className="badge-permit">No overnight stays</span>
        </div>
      </OwnerSteps>

      <div className="grid gap-14 py-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:py-16">
        <div className="space-y-8">
          {/* REGA Ad Licence Card */}
          <section className="card card-stripe p-6 md:p-8" aria-label="REGA ad licence">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="e-eyebrow text-slate">REGA ad licence (placeholder)</p>
              <ExampleBadge label="Example" />
            </div>
            <p className="e-display mt-3 text-[clamp(32px,4vw,48px)] text-ink tabular-nums">
              No. {regaNumber}
            </p>
            <p className="mt-2 text-[14px] text-slate">
              Issued for this demo listing under Masa7a's REGA FAL platform framework (licence {REGA_FAL_LICENCE}). Prototype
              only — no live listing is published.
            </p>
          </section>

          {/* Space & Payout Summary */}
          <section className="card p-6 md:p-8" aria-label="Published listing summary">
            <p className="e-eyebrow text-slate">Listing summary</p>
            <h2 className="mt-2 font-display text-[26px] font-bold text-ink">{name}</h2>
            <p className="mt-1 text-[15px] text-slate">
              {SPACE_TYPE_LABEL[listing.type]} · {listing.sizeSqm} m²
              {listing.capacity ? ` · up to ${listing.capacity} guests` : ''} · {listing.district ? `${listing.district}, ` : ''}
              {listing.city}
            </p>

            <dl className="mt-6 grid gap-4 rounded-chip border border-line bg-cloud p-4 text-[14px] sm:grid-cols-2">
              <div>
                <dt className="e-eyebrow text-[11px] text-slate">Rates</dt>
                <dd className="mt-1 font-semibold text-ink tabular-nums">
                  {listing.pricePerHour ? `${formatSAR(listing.pricePerHour)} / hour` : 'Suggested rate pending'}
                  {listing.pricePerDay ? ` · ${formatSAR(listing.pricePerDay)} / day` : ''}
                </dd>
              </div>
              <div>
                <dt className="e-eyebrow text-[11px] text-slate">Owner verification</dt>
                <dd className="mt-1 font-medium text-ink">
                  {listing.ownerType === 'company' && listing.company
                    ? `${listing.company.name} (CR ${listing.company.crNumber})`
                    : `${OWNER_EXAMPLE_NAFATH.name} · Nafath (demo)`}
                </dd>
              </div>
              <div>
                <dt className="e-eyebrow text-[11px] text-slate">Payout account</dt>
                <dd className="mt-1 font-medium text-ink tabular-nums">
                  {payoutMasked} · {pct}% commission
                </dd>
              </div>
              <div>
                <dt className="e-eyebrow text-[11px] text-slate">Free team photo visit</dt>
                <dd className="mt-1 font-medium text-ink">
                  {listing.visitDate ? `${listing.visitDate}${listing.visitSlot ? ` · ${listing.visitSlot}` : ''}` : 'Scheduled with Masa7a team (demo)'}
                </dd>
              </div>
            </dl>
          </section>

          {/* First booking request to review */}
          <section className="card p-6 md:p-8" aria-label="First booking request">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <p className="e-eyebrow text-slate">First booking request</p>
                <ExampleBadge label="Demo request" />
              </div>
              {requestDecision !== 'pending' && (
                <span className={requestDecision === 'accepted' ? 'badge-vetted' : 'badge-example'}>
                  {requestDecision === 'accepted' ? 'Accepted (demo)' : 'Declined (demo)'}
                </span>
              )}
            </div>

            <div className="mt-4 grid gap-3 text-[14px] sm:grid-cols-2">
              <div>
                <p className="e-eyebrow text-[11px] text-slate">Renter</p>
                <p className="mt-1 font-semibold text-ink">{EXAMPLE_FIRST_REQUEST.renter} ({EXAMPLE_FIRST_REQUEST.track})</p>
              </div>
              <div>
                <p className="e-eyebrow text-[11px] text-slate">Event &amp; guests</p>
                <p className="mt-1 font-medium text-ink">{EXAMPLE_FIRST_REQUEST.event} · {EXAMPLE_FIRST_REQUEST.guests} guests</p>
              </div>
              <div>
                <p className="e-eyebrow text-[11px] text-slate">Date &amp; window</p>
                <p className="mt-1 font-medium text-ink tabular-nums">{EXAMPLE_FIRST_REQUEST.date} · {EXAMPLE_FIRST_REQUEST.duration}</p>
              </div>
              <div>
                <p className="e-eyebrow text-[11px] text-slate">Permit status</p>
                <p className="mt-1 text-slate">{EXAMPLE_FIRST_REQUEST.permitStatus}</p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setRequestDecision('accepted')}
                aria-pressed={requestDecision === 'accepted'}
                className="btn-secondary h-11 px-5 text-[14px]"
              >
                Accept request (demo)
              </button>
              <button
                type="button"
                onClick={() => setRequestDecision('declined')}
                aria-pressed={requestDecision === 'declined'}
                className="btn-ghost h-11 px-4 text-[14px]"
              >
                Decline (demo)
              </button>
            </div>
            <p className="mt-3 text-[13px] text-slate">
              Demo only — no real booking request or payout is triggered. Masa7a confirms permits where required.
            </p>
          </section>

          {/* Host AI Demand Radar */}
          <DemandRadar spaceType={listing.type} city={listing.city} />
        </div>

        <aside className="h-fit border border-line p-6 lg:sticky lg:top-28">
          <p className="e-eyebrow text-slate">What happens next</p>
          <p className="e-display mt-3 text-[28px] leading-[1.08] text-ink">New income from idle space, with no long lease.</p>
          <ul className="mt-5 space-y-3 text-[14px] text-slate">
            <li>1. Masa7a team visits on site for measurements and free listing photos.</li>
            <li>2. Renters only see your open dates and daytime/evening hours.</li>
            <li>3. Split payouts arrive 3 days after each event via our SAMA-licensed partner.</li>
          </ul>
          <Link to="/find" className="btn-primary mt-6 h-12 w-full">Preview renter flow</Link>
          <div className="mt-4 flex flex-wrap gap-4">
            <Link to="/owner/earnings" className="e-line-btn text-[14px] text-ink">View earnings<span className="e-arrow" aria-hidden>→</span></Link>
            <Link to="/owner/availability" className="e-line-btn text-[14px] text-ink">Edit calendar<span className="e-arrow" aria-hidden>→</span></Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
