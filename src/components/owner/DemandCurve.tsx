import { motion } from 'motion/react'
import { useId, useMemo, useRef, useState, type PointerEvent } from 'react'
import { bookedHoursAt, clampToCurve, demandBand, demandCurve, type DemandBand } from '../../lib/priceSuggestion'
import { formatSAR } from '../../lib/pricing'
import { useReducedMotion } from '../../lib/useReducedMotion'
import AiTag from '../AiTag'
import ExampleBadge from '../ExampleBadge'

/**
 * Interactive EXAMPLE demand curve for the owner price suggestion page.
 * Styled with Fresh Signal tokens: Mint Signal demand fill, Electric Violet payout curve & scrub handle,
 * and Lime Pulse AI "Suggested" peak marker. Wired strictly to the locked 10% commission rate.
 */
const W = 440
const H = 220
const PAD = { l: 14, r: 14, t: 38, b: 32 }
const PLOT_W = W - PAD.l - PAD.r
const PLOT_H = H - PAD.t - PAD.b

export interface DemandCurveProps {
  suggested: number
  season: 'busy' | 'quiet'
  price: number
  onChange: (price: number) => void
  commissionRate: number
}

const BAND_TEXT: Record<DemandBand, string> = {
  high: 'Books fast',
  steady: 'Steady demand',
  low: 'Books slowly',
}

export default function DemandCurve({ suggested, season, price, onChange, commissionRate }: DemandCurveProps) {
  const reduced = useReducedMotion()
  const gradientId = useId()
  const lineGradId = useId()
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; moved: boolean } | null>(null)
  const [scrubbing, setScrubbing] = useState(false)

  const curve = useMemo(() => demandCurve(suggested, season, commissionRate), [suggested, season, commissionRate])
  const { min, max } = curve
  const baseHours = curve.points[0]?.hours ?? 1
  const maxPayout = Math.max(...curve.points.map((p) => p.payout))

  const xOf = (p: number) => PAD.l + ((p - min) / (max - min)) * PLOT_W
  const yHours = (h: number) => PAD.t + (1 - h / baseHours) * PLOT_H
  const yPayout = (v: number) => PAD.t + (1 - v / maxPayout) * PLOT_H * 0.92 + PLOT_H * 0.08

  const demandPath = curve.points.map((p, k) => `${k ? 'L' : 'M'}${xOf(p.price).toFixed(1)},${yHours(p.hours).toFixed(1)}`).join('')
  const areaPath = `${demandPath}L${xOf(max).toFixed(1)},${PAD.t + PLOT_H}L${xOf(min).toFixed(1)},${PAD.t + PLOT_H}Z`
  const payoutPath = curve.points.map((p, k) => `${k ? 'L' : 'M'}${xOf(p.price).toFixed(1)},${yPayout(p.payout).toFixed(1)}`).join('')

  const shown = clampToCurve(price, suggested)
  const hx = xOf(shown)
  const hy = yHours(bookedHoursAt(shown, suggested, season))
  const sx = xOf(suggested)
  const sy = yHours(bookedHoursAt(suggested, suggested, season))
  const band = demandBand(shown, suggested)

  const priceAt = (clientX: number) => {
    const rect = box.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return shown
    const svgX = ((clientX - rect.left) / rect.width) * W
    return clampToCurve(min + ((svgX - PAD.l) / PLOT_W) * (max - min), suggested)
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    drag.current = { id: e.pointerId, x: e.clientX, moved: false }
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    if (!d.moved && Math.abs(e.clientX - d.x) > 3) {
      d.moved = true
      setScrubbing(true)
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
    }
    if (d.moved) onChange(priceAt(e.clientX))
  }
  const end = (e: PointerEvent<HTMLDivElement>, tap: boolean) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    if (tap && !d.moved) onChange(priceAt(e.clientX))
    drag.current = null
    setScrubbing(false)
  }

  const hoursNow = Math.round(bookedHoursAt(shown, suggested, season))

  return (
    <div className="card p-5 md:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <AiTag>
            <span className="e-eyebrow text-[12px] text-slate">Demand &amp; payout curve</span>
          </AiTag>
          <ExampleBadge label="Example curve" />
        </div>
        <span className="text-[13px] font-semibold text-ink tabular-nums" aria-live="polite">
          {BAND_TEXT[band]} · ~{hoursNow} h/month
        </span>
      </div>

      <div className="relative rounded-chip focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
        <div
          ref={box}
          className="relative cursor-ew-resize select-none"
          style={{ touchAction: 'pan-y' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => end(e, true)}
          onPointerCancel={(e) => end(e, false)}
          aria-hidden="true"
        >
          <svg viewBox={`0 0 ${W} ${H}`} className="block w-full overflow-visible">
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#03F2AA" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#1A8DF9" stopOpacity="0.03" />
              </linearGradient>
              <linearGradient id={lineGradId} x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="#03F2AA" />
                <stop offset="100%" stopColor="#1A8DF9" />
              </linearGradient>
            </defs>

            {[0.25, 0.5, 0.75].map((f) => (
              <line key={f} x1={PAD.l} x2={W - PAD.r} y1={PAD.t + PLOT_H * f} y2={PAD.t + PLOT_H * f} stroke="var(--c-line)" strokeWidth="1" />
            ))}
            <line x1={PAD.l} x2={W - PAD.r} y1={PAD.t + PLOT_H} y2={PAD.t + PLOT_H} stroke="var(--c-slate)" strokeOpacity="0.45" strokeWidth="1" />

            <path d={areaPath} fill={`url(#${gradientId})`} />
            <path d={demandPath} fill="none" stroke={`url(#${lineGradId})`} strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" />
            <path d={payoutPath} fill="none" stroke="var(--c-violet)" strokeOpacity="0.8" strokeWidth="2" strokeDasharray="5 4" />

            {/* Suggested peak marker */}
            <line x1={sx} x2={sx} y1={PAD.t - 6} y2={PAD.t + PLOT_H} stroke="var(--c-ink)" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 3" />
            <circle cx={sx} cy={sy} r="4.5" fill="var(--c-white)" stroke="var(--c-ink)" strokeWidth="2" />

            {/* Interactive scrub handle */}
            <motion.g
              initial={false}
              animate={{ x: hx, y: hy }}
              transition={scrubbing || reduced ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 32 }}
            >
              <line x1="0" x2="0" y1={PAD.t - hy - 2} y2={PAD.t + PLOT_H - hy} stroke="var(--c-violet)" strokeWidth="1.5" />
              <circle r="15" fill="var(--c-violet)" fillOpacity="0.14" />
              <circle r="9" fill="var(--c-white)" stroke="var(--c-violet)" strokeWidth="3" />
            </motion.g>

            <text x={PAD.l} y={H - 8} fontSize="11" fill="var(--c-slate)">{formatSAR(min)}</text>
            <text x={W - PAD.r} y={H - 8} fontSize="11" fill="var(--c-slate)" textAnchor="end">{formatSAR(max)}</text>
          </svg>

          <span
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-line bg-white px-2 py-0.5 text-[11px] font-semibold text-ink shadow-1"
            style={{ left: `${(Math.min(Math.max(sx, PAD.l + 56), W - PAD.r - 56) / W) * 100}%`, top: `${((PAD.t - 18) / H) * 100}%` }}
          >
            <AiTag>Suggested</AiTag>
          </span>
        </div>

        <label className="sr-only">
          Hourly price on the demand curve
          <input
            type="range"
            min={min}
            max={max}
            step={curve.step}
            value={shown}
            onChange={(e) => onChange(Number(e.target.value))}
            aria-valuetext={`${formatSAR(shown)} an hour. ${BAND_TEXT[band]}, about ${hoursNow} booked hours a month.`}
          />
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-line pt-3 text-[13px] text-slate">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-[3px] w-4 rounded-full" style={{ backgroundImage: 'var(--sr-gradient-hero)' }} />
          Example booked hours / month
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block w-4 border-t-2 border-dashed border-violet" />
          Owner payout after {Math.round(commissionRate * 100)}% commission
        </span>
      </div>
      <p className="mt-2 text-[12px] text-slate">
        Drag or click along the curve to test hourly rates. Rule-based example illustration, not a revenue forecast.
      </p>
    </div>
  )
}
