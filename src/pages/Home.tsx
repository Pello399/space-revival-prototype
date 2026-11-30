import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ExampleBadge from '../components/ExampleBadge'
import { SPACE_TYPE_LABEL } from '../config/business'
import { SPACES } from '../data/spaces'
import { formatSAR } from '../lib/pricing'
import SpaceImage from '../components/SpaceImage'
import { hasPhotos } from '../lib/photos'

/**
 * Home, direction E (docs/DESIGN.md): a light full-screen slider cycling featured example spaces,
 * then Céragrès-style sections below the first screen.
 */

const CYCLE_MS = 5000
const pad = (n: number) => String(n).padStart(2, '0')

const STEPS = [
  ['Describe', 'Answer four quick questions about your event, or type it in one sentence'],
  ['Match', 'See the three to five spaces that fit, each with its reasons and a price'],
  ['Preview', 'See the raw space set up for your event before you book'],
  ['Book', 'By the hour or the day, with furniture, lighting, AV, cleaning or security'],
] as const

export default function Home() {
  // Spaces with example images first, so the slider and the grid lead with them.
  const byPhotos = useMemo(() => SPACES.filter(hasPhotos).concat(SPACES.filter((s) => !hasPhotos(s))), [])
  const slides = byPhotos.slice(0, 4)
  const grid = byPhotos.slice(0, 6)
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const n = slides.length

  useEffect(() => {
    if (paused) return
    const t = setTimeout(() => setI((x) => (x + 1) % n), CYCLE_MS)
    return () => clearTimeout(t)
  }, [i, paused, n])

  const s = slides[i]

  return (
    <>
      <section
        aria-roledescription="carousel"
        aria-label="Example spaces"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        className="relative h-[calc(100svh-var(--e-chrome,104px))] min-h-[600px] overflow-hidden bg-deep text-on-accent"
      >
        {slides.map((sp, k) => (
          <div key={sp.id} className={`e-crossfade absolute inset-0 ${k === i ? 'opacity-100' : 'opacity-0'}`} aria-hidden={k !== i}>
            <SpaceImage space={sp} kind="empty" labelAt="right" className="absolute inset-0 h-full w-full" />
          </div>
        ))}
        <div aria-hidden className="absolute inset-0 bg-linear-to-r from-deep/85 via-deep/40 to-transparent" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-48 bg-linear-to-t from-deep/80 to-transparent" />

        <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col px-5 pt-10 pb-6 md:px-12 md:pb-8">
          <div className="flex flex-1 flex-col justify-center">
            <p className="e-eyebrow text-on-accent/75">Al Khobar · Dammam · Dhahran</p>
            <h1 className="e-display mt-4 text-[clamp(56px,9vw,148px)] text-on-accent">Find. Fix. Fill.</h1>
            <p className="mt-6 max-w-xl text-[18px] leading-[28px] text-on-accent/85">
              Idle warehouses, shops, rooftops, farms and heritage houses in the Eastern Province, made
              event-ready and booked by the hour or the day, with permit know-how built in.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/find" className="btn-primary h-12 px-6">Describe your event</Link>
              <Link to="/owner/list" className="e-line-btn text-on-accent">List your idle space<span className="e-arrow" aria-hidden>→</span></Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 md:gap-6">
            <div key={s.id} className="e-rise mr-auto flex min-w-0 items-center gap-3">
              <span className="e-eyebrow truncate text-on-accent/80">{s.name} · {s.city}</span>
              <ExampleBadge />
            </div>
            <button type="button" className="e-round" aria-label="Previous space" onClick={() => setI((i - 1 + n) % n)}>←</button>
            <button type="button" className="e-round" aria-label="Next space" onClick={() => setI((i + 1) % n)}>→</button>
            <div className="relative hidden h-px w-40 bg-on-accent/30 md:block">
              <div className="absolute inset-0 origin-left bg-coral transition-transform duration-500" style={{ transform: `scaleX(${(i + 1) / n})` }} />
            </div>
            <p className="e-display text-[40px] tabular-nums md:text-[56px]">
              {pad(i + 1)}<span className="ml-2 text-[0.45em] text-on-accent/55">/ {pad(n)}</span>
            </p>
          </div>
        </div>
      </section>

      {/* Below the first screen: Céragrès-style sections */}
      <section className="mx-auto max-w-[1440px] px-5 py-24 md:px-12 md:py-32">
        <p className="e-eyebrow text-muted">What we do</p>
        <h2 className="e-display mt-6 max-w-5xl text-[clamp(36px,5.2vw,80px)] text-ink">
          We find, fix and fill idle spaces, with permit know-how built in
        </h2>
        <div className="mt-10 grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
          <p className="max-w-2xl text-[18px] leading-[30px] text-muted">
            We vet each space for ownership, permits, safety and access, help set it up, and coordinate
            the booking, the vendors and the cleanup. One point of contact from brief to day-of.
          </p>
          <Link to="/find" className="e-line-btn text-ink">Find a venue<span className="e-arrow" aria-hidden>→</span></Link>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 pb-24 md:px-12 md:pb-32">
        <p className="e-eyebrow text-muted">How it works</p>
        <ol className="mt-8 grid gap-10 md:grid-cols-4 md:gap-8">
          {STEPS.map(([title, text], k) => (
            <li key={title} className="e-rule pt-6">
              <p className="e-display text-[56px] text-ink/20 tabular-nums">{pad(k + 1)}</p>
              <p className="e-eyebrow mt-4 text-ink">{title}</p>
              <p className="mt-2 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 pb-28 md:px-12 md:pb-36">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="e-eyebrow text-muted">{SPACES.length} example spaces · 3 cities</p>
            <h2 className="e-display mt-4 text-[clamp(36px,5.2vw,80px)] text-ink">Example spaces</h2>
          </div>
          <Link to="/find" className="e-line-btn text-ink">Describe your event<span className="e-arrow" aria-hidden>→</span></Link>
        </div>
        <div className="mt-12 grid gap-x-6 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {grid.map((sp) => (
            <Link key={sp.id} to={`/space/${sp.id}`} className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal">
              <div className="overflow-hidden">
                <SpaceImage space={sp} kind="empty" compact lazy className="aspect-[4/5] w-full transition-transform duration-500 group-hover:scale-[1.02]" />
              </div>
              <div className="e-rule mt-4 flex items-center justify-between gap-3 pt-3">
                <span className="e-eyebrow text-[12px] text-muted">{SPACE_TYPE_LABEL[sp.type]} · {sp.sizeSqm} m² · {sp.city}</span>
                <ExampleBadge />
              </div>
              <p className="e-display mt-3 text-[26px] text-ink">{sp.name}</p>
              <p className="mt-1 text-muted">Up to {sp.capacity} guests · from {formatSAR(sp.pricePerHour)} / hour</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
