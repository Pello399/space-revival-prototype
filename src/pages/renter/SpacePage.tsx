import { useEffect, useMemo } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import ExampleBadge from '../../components/ExampleBadge'
import LookAround, { TourChip } from '../../components/LookAround'
import SpaceGallery from '../../components/SpaceGallery'
import AiTag from '../../components/AiTag'
import SpaceImage from '../../components/SpaceImage'
import { EVENT_TYPE_LABEL, SPACE_TYPE_LABEL } from '../../config/business'
import { ownerOfSpace } from '../../data/owners'
import { getSpace } from '../../data/spaces'
import { effectiveBrief, matchSpaces } from '../../lib/match'
import { isLicensed, licenceChips } from '../../lib/licences'
import { heroShot } from '../../lib/photos'
import { PERMIT_DISCLAIMER, likelyPermitSteps } from '../../lib/permits'
import { formatSAR } from '../../lib/pricing'
import { useJourney } from '../../state/JourneyContext'

/**
 * Renter step 3: the space page. Design: docs/DESIGN.md → Space page option A layout (photo on
 * top, details left, sticky booking card right) in the direction E (Céragrès) style.
 */
export default function SpacePage() {
  const { id = '' } = useParams()
  const { state, dispatch } = useJourney()
  const navigate = useNavigate()
  const location = useLocation()
  const space = getSpace(id)
  const brief = state.brief
  const b = brief ? effectiveBrief(brief) : null
  const owner = space ? ownerOfSpace(space.id) : undefined
  const match = useMemo(() => (brief && space ? matchSpaces(brief).find((m) => m.space.id === space.id) ?? null : null), [brief, space])

  useEffect(() => {
    if (location.hash === '#setup-preview') {
      document.getElementById('setup-preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [location.hash, id])

  if (!space) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-20 md:px-6">
        <p className="e-eyebrow text-slate">Space not found</p>
        <h1 className="e-display mt-4 text-[clamp(40px,6vw,72px)]">We couldn't find that space</h1>
        <Link to="/find" className="e-line-btn mt-8 text-ink">Find a venue<span className="e-arrow" aria-hidden>→</span></Link>
      </section>
    )
  }

  const event = b?.eventType ? EVENT_TYPE_LABEL[b.eventType].toLowerCase() : 'event'
  const facts = [
    ['Size', `${space.sizeSqm} m²`],
    ['Guests', `Up to ${space.capacity}`],
    ['Per hour', formatSAR(space.pricePerHour)],
    ['Per day', formatSAR(space.pricePerDay)],
    ['Minimum', `${space.minHours} hours`],
  ] as const
  const licensed = isLicensed(space)
  const book = () => {
    dispatch({ type: 'selectSpace', spaceId: space.id })
    navigate(`/book/${space.id}`)
  }

  return (
    <>
      <section className="relative h-[72svh] min-h-[520px] overflow-hidden bg-deep text-on-accent">
        <SpaceImage space={space} kind="empty" angle={heroShot(space, b?.eventType).angle} labelAt="right" className="absolute inset-0 h-full w-full" />
        <div aria-hidden className="absolute inset-0 bg-linear-to-r from-deep/80 via-deep/30 to-transparent" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-64 bg-linear-to-t from-deep/85 to-transparent" />
        <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-5 pb-10 md:px-12 md:pb-14">
          <div className="flex flex-wrap items-center gap-3">
            <span className="e-eyebrow text-on-accent/80">{SPACE_TYPE_LABEL[space.type]} · {space.district} · {space.city}</span>
            <ExampleBadge />
            <TourChip space={space} />
            {licenceChips(space).map((c) => (
              <span key={c.label} className={c.ok ? 'badge-vetted' : 'badge bg-white/85 text-ink'}>{c.label}</span>
            ))}
          </div>
          <h1 className={`e-display mt-4 text-on-accent ${space.name.length > 24 ? 'text-[clamp(40px,6vw,104px)]' : 'text-[clamp(44px,8vw,136px)]'}`}>{space.name}</h1>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-5 md:px-12">
        <dl className="grid grid-cols-2 border-b border-line md:grid-cols-5">
          {facts.map(([label, value]) => (
            <div key={label} className="border-line py-6 pr-4 md:border-r md:pl-6 md:first:pl-0 md:last:border-r-0">
              <dt className="e-eyebrow text-[12px] text-slate">{label}</dt>
              <dd className="e-display mt-2 text-[28px] text-ink tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-16 py-16 lg:grid-cols-[minmax(0,1fr)_380px] lg:py-24">
          <div>
            <p className="max-w-3xl text-[22px] leading-[34px]">{space.summary}</p>

            {match && (
              <section className="mt-16">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="e-eyebrow text-slate">Why it fits your {event}</p>
                  {match.matchPercent !== null && <AiTag><span className="text-[14px] font-semibold">{match.matchPercent}% match</span></AiTag>}
                </div>
                <ul className="mt-4">
                  {match.reasons.map((r) => (
                    <li key={r} className="e-rule flex gap-3 py-4 text-[17px]"><span aria-hidden className="text-violet">✓</span>{r}</li>
                  ))}
                </ul>
              </section>
            )}

            <section id="setup-preview" className="mt-20 scroll-mt-24">
              <AiTag><span className="e-eyebrow text-slate">See it set up</span></AiTag>
              <h2 className="e-display mt-4 text-[clamp(32px,4vw,56px)] text-ink">From empty to event-ready</h2>
              <p className="mt-3 text-slate">Example images made with AI to show the idea, not photos of a real place.</p>
              <div className="mt-8"><SpaceGallery key={space.id} space={space} wanted={b?.eventType ?? null} /></div>
            </section>

            <section className="mt-20">
              <p className="e-eyebrow text-slate">Look around</p>
              <h2 className="e-display mt-4 text-[clamp(32px,4vw,56px)] text-ink">Step inside in 360°</h2>
              <p className="mt-3 text-slate">Walk between rooms, check the floor plan, or launch the guided tour and 3D dollhouse.</p>
              <div className="mt-8"><LookAround space={space} /></div>
            </section>

            <section className="mt-20 grid gap-12 md:grid-cols-2">
              <div>
                <p className="e-eyebrow text-slate">What's there</p>
                <ul className="mt-4">
                  {space.amenities.map((a) => <li key={a} className="e-rule py-3">{a}</li>)}
                  <li className="e-rule py-3">
                    <span className="font-medium text-ink">Saudi event readiness:</span>{' '}
                    <span className="text-slate">
                      {[
                        space.saudiFeatures.prayerSpace && 'Prayer space',
                        space.saudiFeatures.parking && `Parking (${space.parkingSpots} spots)`,
                        space.saudiFeatures.separateOrWomenOnly && 'Separate / women-only option',
                        space.saudiFeatures.eveningTiming && 'Evening timing',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </li>
                  <li className="e-rule py-3 text-slate">Noise policy: {space.saudiFeatures.noiseNote}</li>
                  <li className="e-rule py-3 text-slate">Not allowed: overnight stays · fireworks · open flames indoors</li>
                </ul>
              </div>
              <div>
                <p className="e-eyebrow text-slate">Likely permit steps</p>
                <ol className="mt-4">
                  {likelyPermitSteps(space, b?.guests ?? null).map((p, k) => (
                    <li key={p} className="e-rule flex gap-4 py-3"><span className="tabular-nums text-slate">{String(k + 1).padStart(2, '0')}</span>{p}</li>
                  ))}
                </ol>
                <p className="mt-4 text-[14px] text-slate">{PERMIT_DISCLAIMER}</p>
              </div>
            </section>
          </div>

          <aside className="h-fit border border-line p-6 lg:sticky lg:top-28">
            <p className="e-eyebrow text-[12px] text-slate">From</p>
            <p className="mt-2"><span className="e-display text-[44px] text-ink">{formatSAR(space.pricePerHour)}</span> <span className="text-slate">/ hour</span></p>
            <p className="text-slate">or {formatSAR(space.pricePerDay)} / day · minimum {space.minHours} hours</p>
            {match && (
              <div className="e-rule mt-6 pt-6">
                <p className="e-eyebrow text-[12px] text-slate">For your {event}</p>
                <p className="mt-2 text-[18px]">
                  <strong className="tabular-nums">{formatSAR(match.total)}</strong>{' '}
                  <span className="text-slate">for {match.unit === 'day' ? '1 day' : `${match.quantity} hours`} incl. VAT</span>
                </p>
              </div>
            )}
            {licensed ? (
              <button type="button" onClick={book} className="btn-primary mt-6 h-12 w-full">Book this space</button>
            ) : (
              <p className="mt-6 border-l-2 border-violet bg-violet-tint px-4 py-3 text-[14px]">
                Not bookable yet: we list a space only once its municipal licence and Civil Defense approval are checked.
              </p>
            )}
            <p className="mt-3 text-[13px] text-slate">
              {space.regaAdLicence ? `REGA ad licence no. ${space.regaAdLicence} (placeholder)` : 'REGA ad licence: issued when the listing goes live'}
            </p>
            <p className="mt-4 text-[13px] text-slate">★ {space.sampleRating} · {space.sampleReviewCount} example reviews (sample data, not real)</p>

            {owner && (
              <Link
                to={`/owners/${owner.id}`}
                className="e-rule mt-5 flex items-center gap-3.5 pt-5 transition hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <Avatar seed={owner.id} gender={owner.gender} name={owner.name} size={48} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-slate">Hosted by</span>
                    <ExampleBadge label="Example owner" />
                  </div>
                  <p className="truncate font-display text-[16px] font-bold text-ink">{owner.name}</p>
                  <p className="truncate text-[13px] text-slate">Since {owner.since} · {owner.responds}</p>
                </div>
                <span aria-hidden className="text-slate">→</span>
              </Link>
            )}
          </aside>
        </div>
      </div>
    </>
  )
}
