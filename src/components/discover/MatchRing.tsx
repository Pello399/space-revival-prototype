import { useEffect, useId, useState } from 'react'
import type { Criterion, CriterionKey } from '../../lib/match'
import { useReducedMotion } from '../../lib/useReducedMotion'

/**
 * 4-segment fit ring (guests · event · city · budget) styled with Fresh Signal
 * Mint Signal → Electric Violet gradient. Shows `met / of N` in the centre.
 */
const ORDER: CriterionKey[] = ['guests', 'event', 'city', 'budget']
const SHORT: Record<CriterionKey, string> = { guests: 'guests', event: 'event', city: 'city', budget: 'budget' }

export default function MatchRing({
  criteria,
  size = 64,
  play = true,
  tone = 'dark',
  className = '',
}: {
  criteria: Criterion[]
  size?: number
  play?: boolean
  tone?: 'light' | 'dark'
  className?: string
}) {
  const reduced = useReducedMotion()
  const gid = useId()
  const [filled, setFilled] = useState(reduced)

  useEffect(() => {
    if (reduced) {
      setFilled(true)
      return
    }
    if (!play) return
    const t = requestAnimationFrame(() => requestAnimationFrame(() => setFilled(true)))
    return () => cancelAnimationFrame(t)
  }, [play, reduced])

  const by = Object.fromEntries(criteria.map((c) => [c.key, c])) as Record<CriterionKey, Criterion>
  const asked = criteria.filter((c) => c.met !== null)
  const met = asked.filter((c) => c.met).length
  const stroke = 5
  const r = (size - stroke) / 2 - 2
  const c = 2 * Math.PI * r
  const gap = 6
  const seg = c / 4 - gap

  const label = `Fits ${met} of ${asked.length}: ${ORDER.map((k) => `${SHORT[k]} ${by[k]?.met === null ? 'not asked' : by[k]?.met ? 'met' : 'not met'}`).join(', ')}`
  const dark = tone === 'dark'

  return (
    <div
      role="img"
      aria-label={label}
      className={`relative grid shrink-0 place-items-center rounded-full ${
        dark ? 'bg-deep/80 text-paper backdrop-blur-sm' : 'bg-white text-ink shadow-1 border border-line'
      } ${className}`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#03F2AA" />
            <stop offset="100%" stopColor="#953EFD" />
          </linearGradient>
        </defs>
        {ORDER.map((k, i) => {
          const m = by[k]?.met ?? null
          const offset = (c / 4) * i + gap / 2
          return (
            <g key={k}>
              <circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={dark ? '#F5F7FC' : '#0B1240'}
                strokeOpacity={m === false ? 0.35 : 0.16}
                strokeWidth={m === false ? 2 : stroke}
                strokeDasharray={`${seg} ${c - seg}`}
                strokeDashoffset={-offset}
                strokeLinecap="round"
              />
              {m === true && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={`url(#${gid})`}
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  strokeDasharray={`${seg} ${c - seg}`}
                  strokeDashoffset={-offset}
                  style={{
                    opacity: filled ? 1 : 0,
                    transition: reduced ? 'none' : 'opacity 260ms ease-out',
                    transitionDelay: reduced ? '0ms' : `${i * 120}ms`,
                  }}
                />
              )}
            </g>
          )
        })}
      </svg>
      <span className="relative text-center leading-none" aria-hidden="true">
        <span className="block font-display text-[17px] font-bold tabular-nums">{asked.length ? met : '–'}</span>
        <span className={`block text-[10px] font-semibold ${dark ? 'text-paper/75' : 'text-slate'}`}>
          {asked.length ? `of ${asked.length}` : 'any'}
        </span>
      </span>
    </div>
  )
}
