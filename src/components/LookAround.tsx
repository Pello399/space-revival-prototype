import { Link } from 'react-router-dom'
import AiTag from './AiTag'
import ExampleBadge from './ExampleBadge'
import type { Space } from '../data/types'
import { sceneOf, tourForSpace, tourHonesty } from '../data/tours'

/**
 * 360° entry card for SpacePage, plus `TourChip` for heroes and match cards.
 * Uses the space's own local AI-made 360° scenes (and 3D dollhouse where available).
 */
export function TourChip({ space, className = '' }: { space: Space; className?: string }) {
  const tour = tourForSpace(space.id)
  if (!tour) return null
  return (
    <Link
      to={`/space/${space.id}/tour`}
      aria-label={`Open 360° tour for ${space.name}`}
      className={`focus-ring inline-flex min-h-8 items-center gap-1.5 rounded-full border border-paper/30 bg-deep/75 px-3 py-1 text-[12px] font-semibold text-paper backdrop-blur transition hover:border-paper/70 hover:bg-deep ${className}`}
    >
      <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
        <ellipse cx="12" cy="12" rx="9" ry="4.2" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 3v2M12 19v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="12" r="2" fill="currentColor" />
      </svg>
      <span>360°{tour.model ? ' · 3D' : ''}</span>
    </Link>
  )
}

export default function LookAround({ space }: { space: Space }) {
  const tour = tourForSpace(space.id)

  if (!tour) {
    return (
      <div className="card p-6 text-slate">
        <p className="e-eyebrow text-slate">360° tour</p>
        <p className="mt-2">No 360° view for {space.name} yet. The owner can add one after going live.</p>
      </div>
    )
  }

  const first = sceneOf(tour, tour.firstScene)
  const spots = tour.scenes.length

  return (
    <div className="card overflow-hidden">
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-deep">
        <img
          src={first.preview}
          alt={first.alt}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-deep/85 via-deep/25 to-transparent" />

        <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
          <AiTag>
            <span className="rounded-full bg-deep/80 px-2.5 py-0.5 text-[12px] font-semibold text-paper">
              {tourHonesty(tour)}
            </span>
          </AiTag>
          <ExampleBadge />
        </div>

        <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-4 text-paper md:inset-x-6 md:bottom-6">
          <div>
            <p className="e-eyebrow text-[11px] text-paper/80">
              {spots} {spots === 1 ? '360° spot' : '360° spots'}
              {tour.plan ? ' · Interactive floor plan' : ''}
              {tour.model ? ' · 3D dollhouse' : ''}
            </p>
            <p className="mt-1 font-display text-[22px] font-bold leading-7 text-paper md:text-[28px]">
              {first.title} &amp; full walk-through
            </p>
          </div>
          <Link to={`/space/${space.id}/tour`} className="btn-secondary border-paper bg-white text-ink hover:bg-cloud">
            Open 360°{tour.model ? ' & 3D' : ''} tour →
          </Link>
        </div>
      </div>
    </div>
  )
}
