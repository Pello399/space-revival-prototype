import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import ExampleBadge from '../../components/ExampleBadge'
import SpacePhoto from '../../components/SpacePhoto'
import { EVENT_TYPE_LABEL, SPACE_TYPE_LABEL } from '../../config/business'
import type { Space } from '../../data/types'
import type { EventBrief } from '../../lib/journey'
import { effectiveBrief, matchSpaces } from '../../lib/match'
import { formatSAR } from '../../lib/pricing'
import { useJourney } from '../../state/JourneyContext'

/**
 * Renter step 2: matched spaces. Design: docs/DESIGN.md → "Matched spaces", option A (ranked list).
 * Matches are worked out from the brief on every render, never stored.
 */

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

function briefChips(brief: EventBrief): string[] {
  const b = effectiveBrief(brief)
  return [
    b.eventType && EVENT_TYPE_LABEL[b.eventType],
    b.guests && `${b.guests} guests`,
    b.city,
    b.date && formatDate(b.date),
    b.hours && `${b.hours} hours`,
    b.budgetSAR && `Budget ${formatSAR(b.budgetSAR)}`,
  ].filter((c): c is string => Boolean(c))
}

const Badges = ({ space }: { space: Space }) => (
  <div className="flex flex-wrap gap-2">
    {space.vetted && <span className="badge-vetted">Vetted</span>}
    {space.permitReady && <span className="badge-permit">Permit-ready</span>}
    <ExampleBadge />
  </div>
)

export default function Matches() {
  const { state } = useJourney()
  const brief = state.brief
  const matches = useMemo(() => (brief ? matchSpaces(brief) : []), [brief])

  if (!brief) {
    return (
      <section className="mx-auto max-w-3xl px-4 md:px-6 py-16">
        <h2>Tell us about your event first</h2>
        <p className="mt-2 text-muted">Four quick questions, then we show the spaces that fit.</p>
        <Link to="/find" className="btn-primary mt-6">Describe your event</Link>
      </section>
    )
  }

  const chips = briefChips(brief)
  const eventType = effectiveBrief(brief).eventType
  const what = eventType ? EVENT_TYPE_LABEL[eventType].toLowerCase() : 'event'

  return (
    <section className="mx-auto max-w-6xl px-4 md:px-6 py-8 md:py-12">
      <div className="card p-4 md:p-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="label">Your brief</span>
        <div className="flex flex-wrap gap-2">
          {chips.length > 0
            ? chips.map((c) => <span key={c} className="badge bg-sand text-ink border border-line">{c}</span>)
            : <span className="text-muted">{brief.freeText ? `“${brief.freeText}”` : 'No details yet'}</span>}
        </div>
        <Link to="/find" className="btn-ghost ml-auto">Edit</Link>
      </div>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-2">
        <h2>
          {matches.length === 0
            ? `No sample space fits your ${what} yet`
            : `${matches.length} ${matches.length === 1 ? 'space fits' : 'spaces fit'} your ${what}`}
        </h2>
        <p className="caption">Smart match: sample spaces ranked by fit to your guests, event type, city and budget.</p>
      </div>

      {matches.length === 0 && (
        <p className="mt-4 text-muted">
          None of our example spaces holds that many guests. <Link to="/find" className="underline">Change the guest count</Link> to see options.
        </p>
      )}

      <ol className="mt-5 space-y-4">
        {matches.map((m, i) => (
          <li key={m.space.id} className={`card overflow-hidden grid md:grid-cols-[260px_1fr_230px] ${i === 0 ? 'card-stripe-coral' : ''}`}>
            <SpacePhoto space={m.space} className="h-40 md:h-full w-full" />
            <div className="p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display font-semibold text-muted">#{i + 1}</span>
                {i === 0 && <span className="badge bg-coral-tint text-coral">Best match</span>}
                <span className="label">{SPACE_TYPE_LABEL[m.space.type]} · {m.space.city}</span>
              </div>
              <h3 className="mt-1">{m.space.name}</h3>
              <ul className="mt-3 space-y-1.5">
                {m.reasons.map((r) => (
                  <li key={r} className="flex gap-2">
                    <span aria-hidden className={r.startsWith('Over budget') ? 'text-amber' : 'text-green'}>{r.startsWith('Over budget') ? '!' : '✓'}</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4"><Badges space={m.space} /></div>
            </div>
            <div className="p-5 md:border-l border-t md:border-t-0 border-line flex flex-col justify-between gap-4">
              <div>
                <p className="label">For your event</p>
                <p className="mt-1 font-display text-[24px] font-semibold">{formatSAR(m.total)}</p>
                <p className="caption">
                  {m.unit === 'day' ? '1 day' : `${m.quantity} hours`} incl. VAT · from {formatSAR(m.space.pricePerHour)}/hour
                </p>
              </div>
              <Link to={`/space/${m.space.id}`} className="btn-secondary w-full">View space</Link>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
