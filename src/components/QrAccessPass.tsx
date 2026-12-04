import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import {
  CANCELLATION_TERMS,
  DEPOSIT_HOLD,
  DEPOSIT_RELEASE_DAYS,
  SAMPLE_COORDINATOR,
} from '../config/business'
import type { Space } from '../data/types'
import { getHouseRules, paymentMethodLabel } from '../lib/checkout'
import type { ConfirmedBooking } from '../lib/journey'
import { useReducedMotion } from '../lib/useReducedMotion'
import ExampleBadge from './ExampleBadge'
import SpaceImage from './SpaceImage'
import PassQr from './pass/PassQr'
import ScanMode from './pass/ScanMode'
import { LIVE_CODE_SECONDS, downloadCalendar, liveWindow, passDate, passTimes, qrPayload } from './pass/passData'

/**
 * Interactive scannable demo QR access pass (`lean-qr`) with Fresh Signal Mint Signal
 * header band (Deep Ink text), 15 s live-code ring, pointer sheen, front/back flip,
 * Scan Mode modal, and offline `.ics` calendar export.
 * Always labelled "Demo access pass" and "NOT VALID FOR ENTRY".
 */

function useLiveCode() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [])
  return {
    window: liveWindow(now),
    secs: LIVE_CODE_SECONDS - Math.floor((now / 1000) % LIVE_CODE_SECONDS),
  }
}

export default function QrAccessPass({ booking, space }: { booking: ConfirmedBooking; space: Space }) {
  const reduced = useReducedMotion()
  const [flipped, setFlipped] = useState(false)
  const [scanOpen, setScanOpen] = useState(false)
  const [calNote, setCalNote] = useState<string | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const live = useLiveCode()
  const { start, end } = passTimes(booking)

  const onMove = (e: React.PointerEvent) => {
    if (reduced || !cardRef.current) return
    const r = cardRef.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    cardRef.current.style.setProperty('--sheen-x', `${x * 100}%`)
    cardRef.current.style.setProperty('--tilt-y', `${(x - 0.5) * 6}deg`)
    cardRef.current.style.setProperty('--tilt-x', `${(0.5 - y) * 4}deg`)
  }

  const onLeave = () => {
    cardRef.current?.style.setProperty('--tilt-x', '0deg')
    cardRef.current?.style.setProperty('--tilt-y', '0deg')
    cardRef.current?.style.removeProperty('--sheen-x')
  }

  const handleCalendar = async () => {
    const ok = await downloadCalendar(booking, space)
    setCalNote(ok ? 'Calendar file (.ics) prepared offline.' : 'Add a booking date first to export a calendar event.')
  }

  return (
    <section className="card space-y-5 p-6 md:p-8" aria-label="Venue QR access pass">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <p className="e-eyebrow text-slate">Venue access pass</p>
          <ExampleBadge label="Demo access pass" />
        </div>
        <span className="badge-vetted tabular-nums">{booking.reference}</span>
      </div>

      <div className="mx-auto w-full max-w-[660px]" style={{ perspective: 1200 }}>
        <div ref={cardRef} onPointerMove={onMove} onPointerLeave={onLeave} className="pass-tilt relative">
          {reduced ? (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={flipped ? 'back' : 'front'}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
              >
                {flipped ? (
                  <PassBack booking={booking} space={space} onFlip={() => setFlipped(false)} />
                ) : (
                  <PassFront
                    booking={booking}
                    space={space}
                    start={start}
                    end={end}
                    live={live}
                    onScan={() => setScanOpen(true)}
                    onFlip={() => setFlipped(true)}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          ) : (
            <motion.div
              className="relative"
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ duration: 0.45, ease: [0.65, 0, 0.35, 1] }}
              style={{ transformStyle: 'preserve-3d' }}
            >
              <PassFront
                booking={booking}
                space={space}
                start={start}
                end={end}
                live={live}
                onScan={() => setScanOpen(true)}
                onFlip={() => setFlipped(true)}
              />
              <PassBack booking={booking} space={space} onFlip={() => setFlipped(false)} />
            </motion.div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setScanOpen(true)} className="btn-secondary h-11 px-4 text-[14px]">
            Full-screen scan mode
          </button>
          <button type="button" onClick={handleCalendar} className="btn-ghost h-11 border border-line px-4 text-[14px]">
            Add to calendar (.ics)
          </button>
        </div>
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="btn-ghost h-11 text-[14px] text-violet"
        >
          {flipped ? 'Show QR pass' : 'Flip for terms & house rules →'}
        </button>
      </div>

      {calNote && (
        <p role="status" className="rounded-chip bg-mint-tint px-4 py-2 text-[13px] font-medium text-ink">
          {calNote}
        </p>
      )}

      {scanOpen && (
        <ScanMode
          booking={booking}
          space={space}
          liveWindow={live.window}
          secs={live.secs}
          onClose={() => setScanOpen(false)}
        />
      )}

      <style>{PASS_CSS}</style>
    </section>
  )
}

function PassFront({
  booking,
  space,
  start,
  end,
  live,
  onScan,
  onFlip,
}: {
  booking: ConfirmedBooking
  space: Space
  start: string
  end: string
  live: { window: number; secs: number }
  onScan: () => void
  onFlip: () => void
}) {
  return (
    <article
      className="pass-face relative overflow-hidden rounded-[20px] border border-ink/15 bg-deep text-paper shadow-2"
      aria-label={`Access pass for ${space.name}`}
    >
      {/* Mint Signal band with Deep Ink text (strict Fresh Signal contrast rule) */}
      <div
        className="relative flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-deep"
        style={{ background: 'var(--sr-gradient-hero)' }}
      >
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em]">Demo access pass · not valid for entry</p>
          <p className="mt-0.5 font-display text-[17px] font-bold tabular-nums">Ref {booking.reference}</p>
        </div>
        <div className="text-right">
          <p className="font-display text-[19px] font-bold leading-6 tabular-nums">{passDate(booking.date)}</p>
          <p className="font-display text-[14px] font-semibold tabular-nums">{start} – {end}</p>
        </div>
        <span aria-hidden="true" className="pass-sheen pointer-events-none absolute inset-0" />
      </div>

      <div className="pass-guilloche grid items-center gap-6 px-5 py-6 sm:grid-cols-[190px_minmax(0,1fr)]">
        <button
          type="button"
          onClick={onScan}
          aria-label="Open full-screen QR scan mode"
          className="focus-ring mx-auto block w-44 rounded-card bg-white p-3 text-center text-ink shadow-1 transition hover:scale-[1.02] sm:mx-0"
        >
          <PassQr
            text={qrPayload(booking, space, live.window)}
            className="block h-auto w-full"
            label={`Demo QR access pass for ${booking.reference} at ${space.name}`}
          />
          <span className="mt-2 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-ink tabular-nums">
            <LiveRing secs={live.secs} />
            <span>Live demo · {live.secs}s</span>
          </span>
        </button>

        <div className="min-w-0 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <img src="./logos/masa7a-lockup-horizontal-white.svg" alt="Masa7a" className="h-5" />
              <h2 className="mt-2 font-display text-[24px] font-bold leading-7 text-paper">{space.name}</h2>
              <p className="mt-0.5 text-[14px] text-paper/75">{space.district}, {space.city}</p>
            </div>
            <SpaceImage space={space} kind="empty" compact className="size-16 shrink-0 rounded-xl" />
          </div>

          <dl className="grid grid-cols-2 gap-3 rounded-chip border border-paper/15 bg-white/5 p-3.5 text-[13px]">
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-paper/65">Guests</dt>
              <dd className="mt-0.5 font-semibold text-paper tabular-nums">{booking.guests ?? space.capacity} guests</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-paper/65">Payment</dt>
              <dd className="mt-0.5 font-semibold text-paper">{paymentMethodLabel(booking.paymentMethod)} (demo)</dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-paper/75">
            <span>Exact street address and gate code shared 24 h before check-in.</span>
            <button type="button" onClick={onFlip} className="font-semibold text-[#C4FB8D] underline underline-offset-4">
              Details
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

function PassBack({ booking, space, onFlip }: { booking: ConfirmedBooking; space: Space; onFlip: () => void }) {
  return (
    <article
      className="pass-face pass-back absolute inset-0 overflow-y-auto rounded-[20px] border border-ink/15 bg-deep p-6 text-paper shadow-2"
      aria-label="Access pass terms and house rules"
    >
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#03F2AA]">Pass details &amp; terms</p>
        <button type="button" onClick={onFlip} className="focus-ring min-h-10 rounded-full bg-paper/10 px-4 text-[13px] font-semibold text-paper hover:bg-paper/20">
          Back to QR
        </button>
      </div>
      <dl className="mt-4 grid gap-3 text-[13px] leading-5 sm:grid-cols-2">
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-paper/60">Venue</dt>
          <dd className="text-paper/90">{space.name} · {space.district}, {space.city}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-paper/60">Support</dt>
          <dd className="text-paper/90">{SAMPLE_COORDINATOR.name} · {SAMPLE_COORDINATOR.hours}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-paper/60">House rules</dt>
          <dd className="text-paper/90">{getHouseRules(space.capacity).map((r) => r.title).join(' · ')}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-paper/60">Deposit hold</dt>
          <dd className="text-paper/90">
            SAR {DEPOSIT_HOLD[booking.track].toLocaleString('en-US')} hold, released within {DEPOSIT_RELEASE_DAYS} days after clean check-out photos.
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-paper/60">Cancellation</dt>
          <dd className="text-paper/90">{CANCELLATION_TERMS.join(' · ')}</dd>
        </div>
      </dl>
    </article>
  )
}

function LiveRing({ secs }: { secs: number }) {
  return (
    <svg viewBox="0 0 20 20" className="size-4 -rotate-90" aria-hidden="true">
      <circle cx="10" cy="10" r="8" fill="none" stroke="var(--sr-line)" strokeWidth="2.5" />
      <circle
        cx="10"
        cy="10"
        r="8"
        fill="none"
        stroke="var(--c-violet)"
        strokeWidth="2.5"
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray={`${(secs / LIVE_CODE_SECONDS) * 100} 100`}
        style={{ transition: 'stroke-dasharray 1s linear' }}
      />
    </svg>
  )
}

const PASS_CSS = `
.pass-tilt { transform: rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)); transition: transform 300ms ease-out; }
.pass-face { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.pass-back { transform: rotateY(180deg); }
.pass-sheen {
  background: linear-gradient(115deg, transparent 35%, color-mix(in srgb, var(--sr-white) 55%, transparent) 50%, transparent 65%);
  background-size: 250% 100%;
  background-position: var(--sheen-x, 120%) 0;
  animation: pass-sheen 4s ease-in-out infinite;
  mix-blend-mode: soft-light;
}
.pass-tilt:hover .pass-sheen, .pass-tilt:active .pass-sheen { animation-play-state: paused; }
@keyframes pass-sheen { 0%, 55% { background-position: 120% 0; } 100% { background-position: -20% 0; } }
.pass-guilloche {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='40'%3E%3Ctext x='0' y='24' font-family='sans-serif' font-size='9' font-weight='700' fill='white' fill-opacity='0.03' letter-spacing='2'%3EMASA7A %C2%B7 MASA7A %C2%B7%3C/text%3E%3C/svg%3E");
}
@media (prefers-reduced-motion: reduce) {
  .pass-tilt { transform: none; }
  .pass-sheen { animation: none; background-position: 120% 0; }
}
`
