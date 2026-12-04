import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ExampleBadge from '../../components/ExampleBadge'
import AiTag, { PreviewBadge } from '../../components/AiTag'
import { TourChip } from '../../components/LookAround'
import SpaceImage from '../../components/SpaceImage'
import ExploreMap from '../../components/discover/ExploreMap'
import MatchRing from '../../components/discover/MatchRing'
import ThinkingSteps from '../../components/discover/ThinkingSteps'
import { EVENT_TYPE_LABEL, SAUDI_FILTER_IDS, SAUDI_FILTER_LABEL, type EventType, type SaudiFilterId } from '../../config/business'
import { tourForSpace } from '../../data/tours'
import { briefSummary } from '../../lib/briefChips'
import type { EventBrief } from '../../lib/journey'
import { effectiveBrief, matchSpaces, matchStats, type Match } from '../../lib/match'
import { heroShot, withArticle } from '../../lib/photos'
import { formatSAR } from '../../lib/pricing'
import { useReducedMotion } from '../../lib/useReducedMotion'
import { useJourney } from '../../state/JourneyContext'

/**
 * Renter step 2: matched spaces. Full-screen photo slider + offline Eastern Province
 * coast map toggle, 4-segment fit ring, rule-based thinking trace, and Saudi event filters.
 */

const PREVIEW_AFTER_MS = 2000
const LAYER_MS = 650
const pad = (n: number) => String(n).padStart(2, '0')
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface Layer {
  key: number
  idx: number
  clip?: string
  opacity: number
  frozenPreview?: boolean
}

function briefLine(brief: EventBrief): string {
  const b = effectiveBrief(brief)
  const parts = [
    b.eventType && EVENT_TYPE_LABEL[b.eventType],
    b.guests && `${b.guests} guests`,
    b.city,
    b.budgetSAR && `up to ${formatSAR(b.budgetSAR)}`,
  ].filter((p): p is string => Boolean(p))
  return parts.length ? parts.join(' · ') : brief.freeText || 'No details yet'
}

function SlideBackground({ match, preview, eventType }: { match: Match; preview: boolean; eventType: EventType | null }) {
  const shot = heroShot(match.space, eventType)
  return (
    <>
      <SpaceImage space={match.space} kind="empty" angle={shot.angle} labelAt="right" className="absolute inset-0 h-full w-full" />
      <div className={`e-crossfade absolute inset-0 ${preview ? 'opacity-100' : 'opacity-0'}`} aria-hidden={!preview}>
        <SpaceImage space={match.space} kind="preview" angle={shot.angle} event={shot.event} labelAt="right" className="absolute inset-0 h-full w-full" />
      </div>
    </>
  )
}

function Card({ match, eventType, onSelect, size }: { match: Match; eventType: EventType | null; onSelect: (el: HTMLElement) => void; size: 'lg' | 'sm' }) {
  const hasTour = Boolean(tourForSpace(match.space.id))
  return (
    <button
      type="button"
      data-space={match.space.id}
      onClick={(e) => onSelect(e.currentTarget)}
      aria-label={`Show ${match.space.name}, ${match.space.city}`}
      className={`group relative shrink-0 snap-start overflow-hidden rounded-[12px] text-left shadow-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${size === 'lg' ? 'h-72 w-48 lg:h-80 lg:w-56' : 'h-56 w-40'}`}
    >
      <SpaceImage space={match.space} kind="empty" angle={heroShot(match.space, eventType).angle} compact className="absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-[1.03]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-deep/90 to-transparent" />
      {hasTour && (
        <span className="absolute right-2.5 top-2.5 rounded-full bg-deep/75 px-2.5 py-0.5 text-[11px] font-semibold text-paper backdrop-blur">
          360°
        </span>
      )}
      <div className="absolute inset-x-0 bottom-0 p-4">
        <p className="e-eyebrow text-[11px] text-on-accent/75">{match.space.city}</p>
        <p className="e-display mt-1 text-[20px] leading-none text-on-accent">{match.space.name}</p>
      </div>
    </button>
  )
}

export default function Matches() {
  const { state, dispatch } = useJourney()
  const navigate = useNavigate()
  const reduced = useReducedMotion()
  const brief = state.brief
  const activeFilters = brief?.filters ?? []
  const matches = useMemo(() => (brief ? matchSpaces(brief) : []), [brief])
  const stats = useMemo(() => (brief ? matchStats(brief) : null), [brief])
  const eventType = brief ? effectiveBrief(brief).eventType : null
  const n = matches.length

  const skipTraceParam = typeof window !== 'undefined' && /[?&](?:off=1|shot=)/.test(window.location.search)
  const [traceDone, setTraceDone] = useState<boolean>(() => skipTraceParam || reduced)
  const [traceKey, setTraceKey] = useState(0)
  const [view, setView] = useState<'slider' | 'map'>('slider')
  const [whyOpen, setWhyOpen] = useState(false)

  const [active, setActive] = useState(0)
  const [layers, setLayers] = useState<Layer[]>([{ key: 0, idx: 0, opacity: 1 }])
  const [preview, setPreview] = useState(false)
  const manual = useRef(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const nextKey = useRef(1)

  const toggleSaudiFilter = (id: SaudiFilterId) => {
    if (!brief) return
    const nextFilters = activeFilters.includes(id)
      ? activeFilters.filter((f) => f !== id)
      : [...activeFilters, id]
    dispatch({ type: 'setBrief', brief: { ...brief, filters: nextFilters } })
    setActive(0)
    setLayers([{ key: nextKey.current++, idx: 0, opacity: 1 }])
  }

  const clearSaudiFilters = () => {
    if (!brief) return
    dispatch({ type: 'setBrief', brief: { ...brief, filters: [] } })
    setActive(0)
    setLayers([{ key: nextKey.current++, idx: 0, opacity: 1 }])
  }

  useEffect(() => {
    manual.current = false
    setPreview(false)
    setWhyOpen(false)
    const t = setTimeout(() => !manual.current && setPreview(true), PREVIEW_AFTER_MS)
    return () => clearTimeout(t)
  }, [active])

  useEffect(() => {
    if (layers.length < 2) return
    const t = setTimeout(() => setLayers((ls) => ls.slice(-1)), LAYER_MS + 50)
    return () => clearTimeout(t)
  }, [layers.length])

  const go = useCallback(
    (to: number, from?: HTMLElement | null) => {
      if (to === active || n < 2) return
      const stage = stageRef.current
      let clip: string | undefined
      if (from && stage && !reducedMotion()) {
        const s = stage.getBoundingClientRect()
        const c = from.getBoundingClientRect()
        if (c.width > 0 && c.top >= s.top && c.bottom <= s.bottom) {
          clip = `inset(${c.top - s.top}px ${s.right - c.right}px ${s.bottom - c.bottom}px ${c.left - s.left}px round 12px)`
        }
      }
      const key = nextKey.current++
      setLayers((ls) => [
        ...ls.slice(-1).map((l) => ({ ...l, frozenPreview: preview })),
        { key, idx: to, clip, opacity: clip || reducedMotion() ? 1 : 0 },
      ])
      requestAnimationFrame(() =>
        requestAnimationFrame(() =>
          setLayers((ls) => ls.map((l) => (l.key === key ? { ...l, clip: clip ? 'inset(0px 0px 0px 0px round 0px)' : undefined, opacity: 1 } : l))),
        ),
      )
      setActive(to)
    },
    [active, n, preview],
  )

  const next = useCallback(() => {
    if (n < 2) return
    const to = (active + 1) % n
    go(to, stageRef.current?.querySelector<HTMLElement>(`[data-space="${matches[to].space.id}"]`))
  }, [active, n, go, matches])
  const prev = useCallback(() => n > 1 && go((active - 1 + n) % n), [active, n, go])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (view !== 'slider') return
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, view])

  if (!brief) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-20 md:px-6">
        <p className="e-eyebrow text-slate">Find a venue</p>
        <h1 className="e-display mt-4 text-[clamp(40px,6vw,72px)]">Tell us about your event first</h1>
        <p className="mt-4 text-slate">Four quick questions, then we show the spaces that fit.</p>
        <Link to="/find" className="btn-primary mt-8 h-12 px-6">Describe your event</Link>
      </section>
    )
  }

  if (!traceDone && stats) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 py-14 md:px-12 md:py-20">
        <ThinkingSteps
          key={traceKey}
          summary={briefSummary(brief)}
          stats={{
            details: stats.details,
            checked: stats.checked,
            licensed: stats.licensed,
            tooSmall: stats.tooSmall,
            ranked: stats.ranked,
            guests: effectiveBrief(brief).guests,
          }}
          onDone={() => setTraceDone(true)}
        />
      </div>
    )
  }

  if (n === 0) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-20 md:px-6">
        <p className="e-eyebrow text-slate">Your brief · {briefLine(brief)}</p>
        <h1 className="e-display mt-4 text-[clamp(40px,6vw,72px)]">No example space fits yet</h1>
        <p className="mt-4 text-slate">
          {activeFilters.length > 0
            ? 'None of our licensed example spaces match all of your active filters together.'
            : 'None of our example spaces holds that many guests.'}
        </p>
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Space filters">
          {SAUDI_FILTER_IDS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={activeFilters.includes(id)}
              onClick={() => toggleSaudiFilter(id)}
              className={`focus-ring rounded-full border px-4 py-2 text-[14px] transition ${activeFilters.includes(id) ? 'border-ink bg-ink/5 font-semibold' : 'border-line bg-white hover:border-ink/40'}`}
            >
              {SAUDI_FILTER_LABEL[id]}
            </button>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-4">
          {activeFilters.length > 0 && (
            <button type="button" onClick={clearSaudiFilters} className="btn-secondary h-11 px-5">
              Clear filters
            </button>
          )}
          <Link to="/find" className="e-line-btn text-ink">Edit your brief<span className="e-arrow" aria-hidden>→</span></Link>
        </div>
      </section>
    )
  }

  const bookSpace = (spaceId: string) => {
    dispatch({ type: 'selectSpace', spaceId })
    navigate(`/book/${spaceId}`)
  }

  if (view === 'map') {
    return (
      <section className="mx-auto max-w-[1440px] px-5 py-8 md:px-12 md:py-10" aria-label="Matched spaces on map">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="e-eyebrow text-slate">
              Your brief · {briefLine(brief)} ·{' '}
              <Link to="/find" className="underline underline-offset-4 hover:text-ink">Edit</Link>
            </p>
            <h1 className="e-display mt-2 text-[clamp(28px,3.5vw,44px)] text-ink">
              {n} licensed {n === 1 ? 'space fits' : 'spaces fit'} your brief
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => { setTraceKey((k) => k + 1); setTraceDone(false) }}
              className="btn-ghost text-[13px] text-slate"
            >
              Replay match trace
            </button>
            <div role="group" aria-label="Matches view mode" className="inline-flex overflow-hidden rounded-full border border-ink">
              <button
                type="button"
                aria-pressed={false}
                onClick={() => setView('slider')}
                className="focus-ring h-10 bg-white px-4 text-[13px] font-semibold text-ink hover:bg-cloud"
              >
                Slider
              </button>
              <button
                type="button"
                aria-pressed={true}
                onClick={() => setView('map')}
                className="focus-ring h-10 bg-ink px-4 text-[13px] font-semibold text-on-accent"
              >
                Map
              </button>
            </div>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by Saudi event needs">
          {SAUDI_FILTER_IDS.map((id) => {
            const on = activeFilters.includes(id)
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => toggleSaudiFilter(id)}
                className={`focus-ring rounded-full border px-3 py-1.5 text-[12px] font-medium transition ${
                  on ? 'border-ink bg-ink text-on-accent font-semibold' : 'border-line bg-white text-ink hover:border-ink/40'
                }`}
              >
                {SAUDI_FILTER_LABEL[id]}
              </button>
            )
          })}
        </div>

        <ExploreMap matches={matches} eventType={eventType} onBook={bookSpace} />
      </section>
    )
  }

  const m = matches[Math.min(active, n - 1)]
  const others = Array.from({ length: n - 1 }, (_, k) => (active + k + 1) % n)
  const top = layers[layers.length - 1]
  const duration = m.unit === 'day' ? '1 day' : `${m.quantity} hours`
  const shown = heroShot(m.space, eventType).event
  const setUpFor = shown && eventType && shown !== eventType ? ` for ${withArticle(EVENT_TYPE_LABEL[shown].toLowerCase())}` : ''
  const togglePreview = () => {
    manual.current = true
    setPreview((p) => !p)
  }

  return (
    <section aria-roledescription="carousel" aria-label="Spaces that fit your brief">
      <div ref={stageRef} className="relative min-h-[calc(100svh-var(--e-chrome,104px))] overflow-hidden bg-deep text-on-accent md:h-[calc(100svh-var(--e-chrome,104px))] md:min-h-[620px]">
        {layers.map((l) => (
          <div key={l.key} className="e-layer" style={{ clipPath: l.clip, opacity: l.opacity }}>
            <SlideBackground match={matches[Math.min(l.idx, n - 1)]} eventType={eventType} preview={l.key === top.key ? preview : !!l.frozenPreview} />
          </div>
        ))}

        <div aria-hidden className="absolute inset-0 bg-linear-to-r from-deep/90 via-deep/45 to-transparent" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-56 bg-linear-to-t from-deep/85 to-transparent" />

        {preview && (
          <PreviewBadge className="absolute right-12 top-8 z-20 hidden md:inline-flex" />
        )}

        <div className="relative z-10 mx-auto flex min-h-[calc(100svh-var(--e-chrome,104px))] max-w-[1440px] flex-col px-5 pt-5 pb-6 md:h-full md:px-12 md:pt-8 md:pb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-2.5 md:gap-3">
              <p className="e-eyebrow text-on-accent/65">
                Your brief<span className="hidden md:inline"> · {briefLine(brief)}</span> ·{' '}
                <Link to="/find" className="underline underline-offset-4 hover:text-on-accent">Edit</Link>
              </p>
              <div className="flex min-w-0 flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 md:flex-wrap md:gap-2 md:overflow-visible md:pb-0" role="group" aria-label="Filter by Saudi event needs">
                {SAUDI_FILTER_IDS.map((id) => {
                  const on = activeFilters.includes(id)
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleSaudiFilter(id)}
                      className={`focus-ring shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition md:px-3 md:text-[12px] ${
                        on
                          ? 'border-lime bg-lime text-deep font-semibold'
                          : 'border-on-accent/30 bg-deep/50 text-on-accent hover:border-on-accent/70'
                      }`}
                    >
                      {SAUDI_FILTER_LABEL[id]}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 self-start">
              <button
                type="button"
                onClick={() => { setTraceKey((k) => k + 1); setTraceDone(false) }}
                className="focus-ring hidden rounded-full border border-paper/25 bg-deep/60 px-3 py-1.5 text-[12px] font-medium text-paper/85 backdrop-blur hover:border-paper/60 md:inline-flex"
              >
                Match trace
              </button>
              <div role="group" aria-label="Matches view mode" className="inline-flex overflow-hidden rounded-full border border-paper/35 bg-deep/65 backdrop-blur">
                <button
                  type="button"
                  aria-pressed={true}
                  onClick={() => setView('slider')}
                  className="focus-ring h-9 bg-paper px-3.5 text-[12px] font-semibold text-deep"
                >
                  Slider
                </button>
                <button
                  type="button"
                  aria-pressed={false}
                  onClick={() => setView('map')}
                  className="focus-ring h-9 px-3.5 text-[12px] font-semibold text-paper hover:bg-paper/10"
                >
                  Map
                </button>
              </div>
            </div>
          </div>

          <div className="grid flex-1 items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
            <div key={active} className="max-w-2xl" aria-live="polite">
              <div className="e-rise flex flex-wrap items-center gap-3">
                <MatchRing criteria={m.criteria} size={58} tone="dark" />
                <span className="e-eyebrow text-on-accent/80">{m.space.district} · {m.space.city}</span>
                {m.matchPercent !== null && (
                  <AiTag><span className="text-[14px] font-semibold text-on-accent">{m.matchPercent}% match</span></AiTag>
                )}
                <ExampleBadge />
                <TourChip space={m.space} />
                {preview && <PreviewBadge className="md:hidden" />}
              </div>
              <h1 className={`e-display e-rise mt-4 text-on-accent ${m.space.name.length > 24 ? 'text-[clamp(40px,4.4vw,80px)]' : 'text-[clamp(44px,6vw,104px)]'}`}>
                <Link to={`/space/${m.space.id}`} className="decoration-2 underline-offset-8 hover:underline focus-visible:outline-2 focus-visible:outline-focus" title="See the space details">
                  {m.space.name}
                </Link>
              </h1>
              <ul className="e-rise-2 mt-5 space-y-2 text-[17px]">
                {[m.reasons[0], m.space.highlights[0], m.space.highlights[1]].filter(Boolean).map((r) => (
                  <li key={r} className="flex gap-3"><span aria-hidden className="text-lime">✓</span><span className="first-letter:uppercase">{r}</span></li>
                ))}
              </ul>

              <div className="e-rise-2 mt-3">
                <button
                  type="button"
                  aria-expanded={whyOpen}
                  onClick={() => setWhyOpen((o) => !o)}
                  className="text-[13px] font-medium text-paper/80 underline underline-offset-4 hover:text-paper"
                >
                  {whyOpen ? 'Hide fit breakdown' : 'Why this fit score?'}
                </button>
                {whyOpen && (
                  <ul className="mt-2 grid gap-1.5 rounded-card border border-paper/20 bg-deep/85 p-3 text-[13px] backdrop-blur sm:grid-cols-2">
                    {m.criteria.map((c) => (
                      <li key={c.key} className="flex items-start gap-2">
                        <span aria-hidden className={c.met === true ? 'text-lime' : c.met === false ? 'text-paper/60' : 'text-paper/45'}>
                          {c.met === true ? '✓' : c.met === false ? '×' : '·'}
                        </span>
                        <span className="text-paper/90">{c.label}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <p className="e-rise-2 mt-5">
                <span className="e-display text-[32px]">{formatSAR(m.total)}</span>
                <span className="ml-3 text-on-accent/75">
                  {duration} incl. VAT{m.withinBudget === true ? ' · within your budget' : m.withinBudget === false ? ' · over your budget' : ''}
                </span>
              </p>
              <div className="e-rise-2 mt-7 flex flex-wrap gap-3">
                <button type="button" onClick={() => bookSpace(m.space.id)} className="btn-primary h-12 px-6">Book this space</button>
                <button type="button" onClick={togglePreview} aria-pressed={preview} className="e-line-btn text-on-accent">
                  {preview ? 'See the empty space' : `See it set up${setUpFor}`}
                  <span className="e-arrow" aria-hidden>→</span>
                </button>
              </div>
            </div>

            {others.length > 0 && (
              <div key={`cards-${active}`} className="e-slide hidden gap-4 self-end pb-6 md:flex">
                {others.slice(0, 3).map((idx) => <Card key={matches[idx].space.id} match={matches[idx]} eventType={eventType} size="lg" onSelect={(el) => go(idx, el)} />)}
              </div>
            )}
          </div>

          <div className="mt-6 flex items-center gap-4 md:gap-6">
            <button type="button" className="e-round disabled:opacity-40" aria-label="Previous space" onClick={prev} disabled={n < 2}>←</button>
            <button type="button" className="e-round disabled:opacity-40" aria-label="Next space" onClick={next} disabled={n < 2}>→</button>
            <div className="relative h-px flex-1 bg-on-accent/30">
              <div className="absolute inset-0 origin-left bg-violet-light transition-transform duration-500" style={{ transform: `scaleX(${(active + 1) / n})` }} />
            </div>
            <p className="e-display text-[40px] tabular-nums md:text-[56px]">
              {pad(active + 1)}<span className="ml-2 text-[0.45em] text-on-accent/55">/ {pad(n)}</span>
            </p>
          </div>
        </div>
      </div>

      {others.length > 0 && (
        <div className="bg-deep px-5 pt-4 pb-6 md:hidden">
          <p className="e-eyebrow text-[11px] text-on-accent/60">More matches</p>
          <div key={`row-${active}`} className="e-slide mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
            {others.map((idx) => <Card key={matches[idx].space.id} match={matches[idx]} eventType={eventType} size="sm" onSelect={() => go(idx)} />)}
          </div>
        </div>
      )}
    </section>
  )
}
