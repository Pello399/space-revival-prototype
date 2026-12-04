import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AiTag from '../components/AiTag'
import ExampleBadge from '../components/ExampleBadge'
import IdleCalculator from '../components/IdleCalculator'
import SpaceImage from '../components/SpaceImage'
import { EVENT_TYPE_LABEL, SPACE_TYPE_LABEL } from '../config/business'
import { SPACES } from '../data/spaces'
import type { Space } from '../data/types'
import { heroShot } from '../lib/photos'
import { formatSAR } from '../lib/pricing'
import { useJourney } from '../state/JourneyContext'
import '../styles/home.css'

/**
 * Masa7a landing page: Mint Signal → Cloud stage, 4 architectural grid lines,
 * integrated 3-column glass nav with one Electric Violet CTA, rising hero visual,
 * cycling empty → AI set-up preview card, and "Spaces, revived" before/after grid.
 */

const FEATURED_IDS = ['rakah-warehouse', 'corniche-rooftop', 'khobar-office-floor', 'beach-villa'] as const
const HAS_HERO_CUTOUT = Object.keys(import.meta.glob('../../public/hero/building-cutout.png')).length > 0

const EMPTY_PHASE_MS = 2200
const PREVIEW_PHASE_MS = 3200

const HERO_LINES = [
  { words: ['IDLE', 'SPACES'], indent: true },
  { words: ['IDLE', 'HOURS'], indent: false },
  { words: ['REVIVED'], indent: false },
] as const

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export default function Home() {
  const { state } = useJourney()
  const spaces = useMemo(
    () => FEATURED_IDS.map((id) => SPACES.find((s) => s.id === id)).filter((s): s is Space => Boolean(s)),
    [],
  )

  const [useCutout, setUseCutout] = useState(HAS_HERO_CUTOUT)
  const [menuOpen, setMenuOpen] = useState(false)
  const [signInOpen, setSignInOpen] = useState(false)

  // Bottom-left preview card cycling state
  const [activeIdx, setActiveIdx] = useState(0)
  const [cardPreview, setCardPreview] = useState(false)
  const [cardPaused, setCardPaused] = useState(false)

  // Section 2 scroll reveal & before/after states
  const revivedRef = useRef<HTMLHeadingElement>(null)
  const [revivedVisible, setRevivedVisible] = useState(() => prefersReducedMotion())
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [toggledIds, setToggledIds] = useState<Record<string, boolean>>({})

  // Close mobile drawer or Sign-in modal on Escape
  useEffect(() => {
    if (!menuOpen && !signInOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        setSignInOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen, signInOpen])

  // Auto-cycle empty → AI set-up preview across the 4 example spaces.
  // Hovering/focusing holds on the revealed set-up preview without blocking the initial reveal.
  useEffect(() => {
    if (prefersReducedMotion()) return
    if (cardPreview && cardPaused) return
    const ms = cardPreview ? PREVIEW_PHASE_MS : EMPTY_PHASE_MS
    const t = setTimeout(() => {
      if (cardPreview) {
        setCardPreview(false)
        setActiveIdx((i) => (i + 1) % spaces.length)
      } else {
        setCardPreview(true)
      }
    }, ms)
    return () => clearTimeout(t)
  }, [activeIdx, cardPreview, cardPaused, spaces.length])

  // Scroll-triggered reveal for "Spaces, revived"
  useEffect(() => {
    if (revivedVisible) return
    const el = revivedRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRevivedVisible(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setRevivedVisible(true)
          io.disconnect()
        }
      },
      { threshold: 0.05 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [revivedVisible])

  const activeSpace = spaces[activeIdx] ?? spaces[0]
  const activeShot = heroShot(activeSpace, null)
  const exploreTarget = state.brief ? '/matches' : '/find'

  const jumpToSpace = (idx: number) => {
    if (idx === activeIdx && prefersReducedMotion()) {
      setCardPreview((v) => !v)
      return
    }
    setActiveIdx(idx)
    setCardPreview(false)
  }

  const toggleCardReveal = (id: string) => {
    setToggledIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  let wordCounter = 0

  return (
    <div className="home-stage">
      {/* 4 vertical architectural grid lines */}
      <div aria-hidden="true" className="home-grid-lines">
        <span className="home-grid-line home-grid-line--1" />
        <span className="home-grid-line home-grid-line--2" />
        <span className="home-grid-line home-grid-line--3" />
        <span className="home-grid-line home-grid-line--4" />
      </div>

      {/* Header / Nav */}
      <header className="home-header">
        <Link to="/" aria-label="Masa7a home" className="home-nav-in home-nav-in--1 focus-ring justify-self-start rounded-chip">
          <img src="./logos/masa7a-lockup-horizontal.svg" alt="masa7a" className="h-[26px] w-auto sm:h-7 md:h-9" />
        </Link>

        <nav aria-label="Main" className="home-glass-nav home-nav-in home-nav-in--2 justify-self-center">
          <Link to="/find" className="home-glass-pill focus-ring">Find a venue</Link>
          <Link to="/owner/list" className="home-glass-pill focus-ring">List your space</Link>
          <Link to="/assistant" className="home-glass-pill focus-ring">Assistant</Link>
          <button type="button" onClick={() => setSignInOpen(true)} className="home-glass-pill focus-ring">
            Sign in
          </button>
        </nav>

        <div className="home-nav-in home-nav-in--3 flex items-center gap-2 justify-self-end">
          <Link to="/find" className="btn-primary min-h-[44px] px-3.5 py-2 text-[13px] whitespace-nowrap md:h-12 md:px-6 md:text-[15px]">
            Describe your event
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="home-mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
            className="home-mobile-menu-btn focus-ring"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              {menuOpen ? (
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              ) : (
                <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>

        {menuOpen && (
          <nav id="home-mobile-menu" aria-label="Mobile navigation" className="home-mobile-drawer">
            <Link to="/find" onClick={() => setMenuOpen(false)} className="home-glass-pill focus-ring">Find a venue</Link>
            <Link to="/owner/list" onClick={() => setMenuOpen(false)} className="home-glass-pill focus-ring">List your space</Link>
            <Link to="/assistant" onClick={() => setMenuOpen(false)} className="home-glass-pill focus-ring">Assistant</Link>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false)
                setSignInOpen(true)
              }}
              className="home-glass-pill focus-ring text-left"
            >
              Sign in
            </button>
          </nav>
        )}
      </header>

      {/* Hero Section */}
      <section aria-label="Masa7a overview" className="home-hero">
        <img
          src={useCutout ? './hero/building-cutout.png' : './spaces/rakah-warehouse/empty-1.jpg'}
          alt=""
          aria-hidden="true"
          onError={() => {
            if (useCutout) setUseCutout(false)
          }}
          className={`home-hero-visual ${useCutout ? '' : 'home-hero-visual--fallback'}`}
        />

        <div className="home-hero-inner">
          <h1 className="home-h1">
            {HERO_LINES.map((line, lineIdx) => (
              <span key={lineIdx} className={`home-h1-line ${line.indent ? 'home-h1-line--indent' : ''}`}>
                {line.words.map((word, wIdx) => {
                  const delay = 0.14 + wordCounter * 0.11
                  wordCounter += 1
                  return (
                    <span key={word}>
                      <span className="home-word" style={{ animationDelay: `${delay}s` }}>
                        {word}
                      </span>
                      {wIdx < line.words.length - 1 ? ' ' : ''}
                    </span>
                  )
                })}
              </span>
            ))}
          </h1>

          <div className="home-tagline-wrap">
            <p className="text-[16px] leading-[25px] font-medium text-ink md:text-[18px] md:leading-[28px]">
              Warehouses, shops, rooftops and cafés in Dammam, Al Khobar and Dhahran, made event-ready and booked by the hour.
            </p>
            <Link to={exploreTarget} className="home-explore-link focus-ring">
              <span>Explore spaces</span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M4.5 11.5L11.5 4.5M11.5 4.5H5.5M11.5 4.5V10.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </div>
        </div>

        {/* Bottom-left cycling AI set-up preview card */}
        <aside
          aria-label="Example AI set-up preview switcher"
          onMouseEnter={() => setCardPaused(true)}
          onMouseLeave={() => setCardPaused(false)}
          onFocusCapture={() => setCardPaused(true)}
          onBlurCapture={() => setCardPaused(false)}
          className="home-preview-card"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <AiTag>
              <span className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.06em] text-slate">
                {cardPreview ? 'Set up' : 'Empty'}
              </span>
            </AiTag>
            <ExampleBadge />
          </div>

          <Link
            to={`/space/${activeSpace.id}`}
            aria-label={`Open ${activeSpace.name}`}
            className="focus-ring relative block aspect-[16/10] overflow-hidden rounded-[10px] bg-deep"
          >
            <SpaceImage
              space={activeSpace}
              kind="empty"
              angle={activeShot.angle}
              compact
              className="absolute inset-0 h-full w-full"
            />
            <div
              className={`home-crossfade absolute inset-0 ${cardPreview ? 'opacity-100' : 'opacity-0'}`}
              aria-hidden={!cardPreview}
            >
              <SpaceImage
                space={activeSpace}
                kind="preview"
                angle={activeShot.angle}
                event={activeShot.event}
                compact
                className="h-full w-full"
              />
            </div>
          </Link>

          <p className="mt-2.5 text-[13px] leading-[18px] font-semibold text-ink">
            See your event before you book
          </p>
          <p className="truncate text-[12px] leading-[16px] text-slate">
            {activeSpace.name} · {activeSpace.city}
          </p>

          <div className="home-progress-row" role="tablist" aria-label="Preview spaces">
            {spaces.map((sp, idx) => {
              const isActive = idx === activeIdx
              return (
                <button
                  key={sp.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Show ${sp.name}`}
                  onClick={() => jumpToSpace(idx)}
                  className={`home-progress-btn focus-ring rounded-full ${isActive ? 'is-active' : ''}`}
                >
                  <span className="home-progress-track" />
                </button>
              )
            })}
          </div>
        </aside>
      </section>

      {/* Section 2 — Spaces, revived */}
      <section aria-labelledby="spaces-revived-heading" className="home-revived">
        <div className="home-revived-grid">
          <div className="md:sticky md:top-10">
            <p className="label text-ink">Example spaces · 3 cities</p>
            <h2
              id="spaces-revived-heading"
              ref={revivedRef}
              className="mt-3 font-display text-[clamp(34px,4vw,56px)] leading-[1.02] font-bold tracking-[-0.025em] text-ink"
            >
              <span className={`home-scroll-word ${revivedVisible ? 'is-visible' : ''}`}>Spaces,</span>{' '}
              <span
                className={`home-scroll-word ${revivedVisible ? 'is-visible' : ''}`}
                style={{ transitionDelay: '120ms' }}
              >
                revived
              </span>
            </h2>
            <p className="mt-4 max-w-sm text-[15px] leading-[24px] text-slate">
              Hover on desktop or tap on mobile to switch each example space between its empty shell and an AI set-up preview.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <AiTag>
                <span className="caption">Concept preview, not a photo</span>
              </AiTag>
            </div>
          </div>

          <div className="home-cards-track">
            {spaces.map((sp) => {
              const shot = heroShot(sp, null)
              const showPreview = Boolean(toggledIds[sp.id]) || hoveredId === sp.id
              const eventLabel = shot.event ? EVENT_TYPE_LABEL[shot.event] : 'Event'

              return (
                <article
                  key={sp.id}
                  onMouseEnter={() => setHoveredId(sp.id)}
                  onMouseLeave={() => setHoveredId((cur) => (cur === sp.id ? null : cur))}
                  className="home-revived-card"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-deep">
                    <button
                      type="button"
                      aria-pressed={showPreview}
                      aria-label={
                        showPreview
                          ? `Showing AI set-up preview for ${sp.name}. Activate to show empty space.`
                          : `Showing empty ${sp.name}. Activate to preview AI set-up.`
                      }
                      onClick={() => toggleCardReveal(sp.id)}
                      className="focus-ring relative block h-full w-full cursor-pointer text-left"
                    >
                      <SpaceImage
                        space={sp}
                        kind="empty"
                        angle={shot.angle}
                        compact
                        lazy
                        className="absolute inset-0 h-full w-full"
                      />
                      <div
                        className={`home-crossfade absolute inset-0 ${showPreview ? 'opacity-100' : 'opacity-0'}`}
                        aria-hidden={!showPreview}
                      >
                        <SpaceImage
                          space={sp}
                          kind="preview"
                          angle={shot.angle}
                          event={shot.event}
                          compact
                          lazy
                          className="h-full w-full"
                        />
                      </div>
                      <span className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/92 px-3 py-1 text-[11px] font-semibold text-ink shadow-1 backdrop-blur-sm">
                        {showPreview ? (
                          <>
                            <span className="ai-tag">AI</span>
                            <span>{eventLabel} preview</span>
                          </>
                        ) : (
                          <span>Empty · hover or tap</span>
                        )}
                      </span>
                    </button>
                  </div>

                  <Link
                    to={`/space/${sp.id}`}
                    className="focus-ring flex flex-1 flex-col justify-between p-5 hover:bg-cloud/40"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="label text-slate">
                          {SPACE_TYPE_LABEL[sp.type]} · {sp.city}
                        </span>
                        <ExampleBadge />
                      </div>
                      <h3 className="mt-2 font-display text-[20px] leading-[26px] font-semibold text-ink">
                        {sp.name}
                      </h3>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3 text-[14px] text-slate">
                      <span>Up to {sp.capacity} guests</span>
                      <span className="font-semibold text-ink">
                        {formatSAR(sp.pricePerHour)} / hour →
                      </span>
                    </div>
                  </Link>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* Section 3 — Idle Hours ROI Calculator */}
      <IdleCalculator />

      {/* Lightweight prototype Sign-in modal */}
      {signInOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="home-signin-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-deep/55 p-4 backdrop-blur-sm"
        >
          <div className="card w-full max-w-md p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="label text-slate">Alpha prototype</p>
                <h2 id="home-signin-title" className="mt-1 font-display text-[24px] leading-[30px] font-bold text-ink">
                  Sign in with Nafath
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close sign in dialog"
                onClick={() => setSignInOpen(false)}
                className="btn-ghost min-h-[44px] min-w-[44px] justify-center"
              >
                ✕
              </button>
            </div>
            <p className="mt-3 text-[15px] leading-[23px] text-slate">
              Accounts and Nafath sign-in are mocked in this prototype. Choose a journey below to walk through the renter or owner flow with sample data.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/find"
                onClick={() => setSignInOpen(false)}
                className="btn-secondary min-h-[44px] flex-1"
              >
                Book a space
              </Link>
              <Link
                to="/owner/list"
                onClick={() => setSignInOpen(false)}
                className="btn-secondary min-h-[44px] flex-1"
              >
                List your space
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
