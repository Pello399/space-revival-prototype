import { Link, Navigate, useParams } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import ExampleBadge from '../../components/ExampleBadge'
import SpaceImage from '../../components/SpaceImage'
import { SPACE_TYPE_LABEL } from '../../config/business'
import { firstName, ownerById, spacesForOwner } from '../../data/owners'
import { formatSAR } from '../../lib/pricing'

/**
 * Fictional example owner profile (`/owners/:id`) in Masa7a's desktop editorial layout.
 */
export default function OwnerProfile() {
  const { id = '' } = useParams()
  const owner = ownerById(id)
  if (!owner) return <Navigate to="/" replace />

  const spaces = spacesForOwner(owner)
  const rating = spaces.reduce((n, s) => n + s.sampleRating, 0) / Math.max(1, spaces.length)
  const years = Math.max(1, 2026 - owner.since)

  return (
    <article className="mx-auto max-w-[1440px] px-5 py-12 md:px-12 md:py-16">
      <Link to={spaces[0] ? `/space/${spaces[0].id}` : '/'} className="btn-ghost -ml-3 text-[14px] text-slate hover:text-ink">
        ← Back to space
      </Link>

      <header className="mt-6 flex flex-col gap-6 border-b border-line pb-10 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-5">
          <Avatar seed={owner.id} gender={owner.gender} name={owner.name} size={104} />
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="e-eyebrow text-slate">Host profile</p>
              <ExampleBadge label="Example owner" />
            </div>
            <h1 className="e-display mt-2 text-[clamp(32px,4.5vw,56px)] text-ink">{owner.name}</h1>
            <p className="mt-1 text-[15px] text-slate">Owner since {owner.since} · {owner.responds}</p>
          </div>
        </div>

        <dl className="grid grid-cols-3 divide-x divide-line rounded-card border border-line bg-white px-4 py-4 text-center md:min-w-[360px]">
          <div className="px-3">
            <dt className="label">Spaces</dt>
            <dd className="mt-1 font-display text-[26px] font-bold text-ink tabular-nums">{spaces.length}</dd>
          </div>
          <div className="px-3">
            <dt className="label">Example rating</dt>
            <dd className="mt-1 font-display text-[26px] font-bold text-ink tabular-nums">{rating.toFixed(1)} ★</dd>
          </div>
          <div className="px-3">
            <dt className="label">Hosting</dt>
            <dd className="mt-1 font-display text-[26px] font-bold text-ink tabular-nums">{years} {years === 1 ? 'yr' : 'yrs'}</dd>
          </div>
        </dl>
      </header>

      <section className="mt-8 max-w-3xl rounded-card border border-line bg-white p-6" aria-label={`About ${firstName(owner)}`}>
        <p className="e-eyebrow text-slate">About {firstName(owner)} (example)</p>
        <p className="mt-3 text-[18px] leading-7 text-ink">“{owner.bio}”</p>
        <p className="mt-3 text-[13px] text-slate">Sample host profile for the prototype — fictional owner and listing details.</p>
      </section>

      <section className="mt-12">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="e-display text-[28px] text-ink">Spaces listed by {firstName(owner)}</h2>
          <ExampleBadge />
        </div>
        <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {spaces.map((s) => (
            <li key={s.id}>
              <Link to={`/space/${s.id}`} className="card group block overflow-hidden transition hover:border-ink/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <SpaceImage space={s} kind="empty" compact className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]" />
                </div>
                <div className="p-5">
                  <p className="label">{SPACE_TYPE_LABEL[s.type]} · {s.district}, {s.city}</p>
                  <p className="mt-1 font-display text-[20px] font-bold text-ink">{s.name}</p>
                  <p className="mt-2 text-[14px] text-slate">
                    <span className="font-semibold text-ink tabular-nums">{formatSAR(s.pricePerHour)}</span> / hour · up to {s.capacity} guests · ★ {s.sampleRating.toFixed(1)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </article>
  )
}
