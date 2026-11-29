import { useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ExampleBadge from '../../components/ExampleBadge'
import LookAround from '../../components/LookAround'
import SpaceImage from '../../components/SpaceImage'
import { EVENT_TYPE_LABEL, SPACE_TYPE_LABEL } from '../../config/business'
import { getSpace } from '../../data/spaces'
import { effectiveBrief, matchSpaces } from '../../lib/match'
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
  const space = getSpace(id)
  const brief = state.brief
  const b = brief ? effectiveBrief(brief) : null
  const match = useMemo(() => (brief && space ? matchSpaces(brief).find((m) => m.space.id === space.id) ?? null : null), [brief, space])

  if (!space) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-20 md:px-6">
        <p className="e-eyebrow text-muted">Space not found</p>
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
  const book = () => {
    dispatch({ type: 'selectSpace', spaceId: space.id })
    navigate(`/book/${space.id}`)
  }

  return (
    <>
      <section className="relative h-[72svh] min-h-[520px] overflow-hidden bg-deep text-on-accent">
        <SpaceImage space={space} kind="empty" labelAt="right" className="absolute inset-0 h-full w-full" />
        <div aria-hidden className="absolute inset-0 bg-linear-to-r from-deep/80 via-deep/30 to-transparent" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-64 bg-linear-to-t from-deep/85 to-transparent" />
        <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-5 pb-10 md:px-12 md:pb-14">
          <div className="flex flex-wrap items-center gap-3">
            <span className="e-eyebrow text-on-accent/80">{SPACE_TYPE_LABEL[space.type]} · {space.district} · {space.city}</span>
            <ExampleBadge />
            {space.vetted && <span className="badge-vetted">Vetted</span>}
            {space.permitReady && <span className="badge-permit">Permit-ready</span>}
          </div>
          <h1 className="e-display mt-4 text-[clamp(44px,8vw,136px)] text-on-accent">{space.name}</h1>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-5 md:px-12">
        <dl className="grid grid-cols-2 border-b border-line md:grid-cols-5">
          {facts.map(([label, value]) => (
            <div key={label} className="border-line py-6 pr-4 md:border-r md:pl-6 md:first:pl-0 md:last:border-r-0">
              <dt className="e-eyebrow text-[12px] text-muted">{label}</dt>
              <dd className="e-display mt-2 text-[28px] text-ink tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-16 py-16 lg:grid-cols-[minmax(0,1fr)_380px] lg:py-24">
          <div>
            <p className="max-w-3xl text-[22px] leading-[34px]">{space.summary}</p>

            {match && (
              <section className="mt-16">
                <p className="e-eyebrow text-muted">Why it fits your {event}</p>
                <ul className="mt-4">
                  {match.reasons.map((r) => (
                    <li key={r} className="e-rule flex gap-3 py-4 text-[17px]"><span aria-hidden className="text-coral">✓</span>{r}</li>
                  ))}
                </ul>
              </section>
            )}

            <section className="mt-20">
              <p className="e-eyebrow text-muted">See it set up</p>
              <h2 className="e-display mt-4 text-[clamp(32px,4vw,56px)] text-ink">From empty to your {event}</h2>
              <div className="mt-10 grid gap-6 md:grid-cols-2">
                <figure>
                  <SpaceImage space={space} kind="empty" compact className="aspect-[4/3] w-full" />
                  <figcaption className="e-rule e-eyebrow mt-4 pt-3 text-[12px] text-muted">Empty · as it is today</figcaption>
                </figure>
                <figure>
                  <div className="relative">
                    <SpaceImage space={space} kind="preview" eventType={b?.eventType} compact className="aspect-[4/3] w-full" />
                    <span className="badge absolute left-3 top-3 bg-white text-ink">Concept preview, not a photo</span>
                  </div>
                  <figcaption className="e-rule e-eyebrow mt-4 pt-3 text-[12px] text-muted">Set up for a {event} · concept preview</figcaption>
                </figure>
              </div>
            </section>

            <section className="mt-20">
              <p className="e-eyebrow text-muted">Look around</p>
              <h2 className="e-display mt-4 text-[clamp(32px,4vw,56px)] text-ink">Step inside in 360°</h2>
              <p className="mt-3 text-muted">Drag to look around. This is an example view to show the idea, not this space.</p>
              <div className="mt-8"><LookAround space={space} /></div>
            </section>

            <section className="mt-20 grid gap-12 md:grid-cols-2">
              <div>
                <p className="e-eyebrow text-muted">What's there</p>
                <ul className="mt-4">
                  {space.amenities.map((a) => <li key={a} className="e-rule py-3">{a}</li>)}
                </ul>
              </div>
              <div>
                <p className="e-eyebrow text-muted">Likely permit steps</p>
                <ol className="mt-4">
                  {likelyPermitSteps(space, b?.guests ?? null).map((p, k) => (
                    <li key={p} className="e-rule flex gap-4 py-3"><span className="tabular-nums text-muted">{String(k + 1).padStart(2, '0')}</span>{p}</li>
                  ))}
                </ol>
                <p className="mt-4 text-[14px] text-muted">{PERMIT_DISCLAIMER}</p>
              </div>
            </section>
          </div>

          <aside className="h-fit border border-line p-6 lg:sticky lg:top-28">
            <p className="e-eyebrow text-[12px] text-muted">From</p>
            <p className="mt-2"><span className="e-display text-[44px] text-ink">{formatSAR(space.pricePerHour)}</span> <span className="text-muted">/ hour</span></p>
            <p className="text-muted">or {formatSAR(space.pricePerDay)} / day · minimum {space.minHours} hours</p>
            {match && (
              <div className="e-rule mt-6 pt-6">
                <p className="e-eyebrow text-[12px] text-muted">For your {event}</p>
                <p className="mt-2 text-[18px]">
                  <strong className="tabular-nums">{formatSAR(match.total)}</strong>{' '}
                  <span className="text-muted">for {match.unit === 'day' ? '1 day' : `${match.quantity} hours`} incl. VAT</span>
                </p>
              </div>
            )}
            <button type="button" onClick={book} className="btn-primary mt-6 h-12 w-full">Book this space</button>
            <p className="mt-4 text-[13px] text-muted">★ {space.sampleRating} · {space.sampleReviewCount} example reviews (sample data, not real)</p>
          </aside>
        </div>
      </div>
    </>
  )
}
