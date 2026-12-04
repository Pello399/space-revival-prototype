import { useState } from 'react'
import { Link } from 'react-router-dom'
import { EVENT_TYPE_LABEL, type EventType } from '../../config/business'
import type { Match } from '../../lib/match'
import { heroShot } from '../../lib/photos'
import { formatSAR } from '../../lib/pricing'
import AiTag from '../AiTag'
import ExampleBadge from '../ExampleBadge'
import { TourChip } from '../LookAround'
import SpaceImage from '../SpaceImage'
import MatchRing from './MatchRing'

/**
 * Offline SVG map of the Eastern Province coast (Dammam, Dhahran, Al Khobar, Half Moon Bay)
 * with clickable SAR price pins for licensed matched spaces only (zero external map tiles).
 */
const PIN: Record<string, [number, number]> = {
  'Al Shati': [214, 108],
  'Old Dammam': [184, 150],
  '2nd Industrial City': [112, 214],
  'Al Doha': [268, 238],
  'Al Aqrabiyah': [236, 292],
  'Al Corniche': [276, 318],
  'Al Rakah': [216, 336],
  'Al Olaya': [224, 348],
  'King Fahd Road': [250, 362],
  'Al Yarmouk': [214, 392],
  'Dhahran outskirts': [128, 330],
  'Half Moon Bay': [196, 520],
}

const COAST =
  'M232 0 C238 60 246 110 262 160 C276 205 300 225 310 262 C318 296 300 318 292 346 C282 384 262 410 246 446 C232 478 226 492 214 500 C204 508 198 520 204 536 C212 556 236 572 240 600 L238 640 L0 640 L0 0 Z'

export default function ExploreMap({
  matches,
  eventType,
  onBook,
}: {
  matches: Match[]
  eventType: EventType | null
  onBook: (spaceId: string) => void
}) {
  const [selectedId, setSelectedId] = useState<string>(() => matches[0]?.space.id ?? '')
  const selected = matches.find((m) => m.space.id === selectedId) ?? matches[0]

  if (!selected) return null

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      {/* Offline Coast Map */}
      <div className="relative aspect-[4/4.6] max-h-[640px] w-full overflow-hidden rounded-card border border-line bg-[#DDEFFB] shadow-1">
        <svg
          viewBox="0 0 390 640"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
          role="img"
          aria-label="Simplified offline map of Dammam, Al Khobar and Dhahran, not to scale"
        >
          <rect width="390" height="640" fill="#D5ECFB" />
          <path d={COAST} fill="#F5F7FC" stroke="#C6D4EC" strokeWidth="2" />
          <path
            d="M40 120 C120 170 170 200 230 300 M120 330 L280 330 M96 230 C150 300 190 420 200 520"
            fill="none"
            stroke="#DCE3F2"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <text x="108" y="132" fontSize="13" fontWeight="700" fill="#5A6488" fontFamily="var(--sr-font-body)">Dammam</text>
          <text x="58" y="296" fontSize="13" fontWeight="700" fill="#5A6488" fontFamily="var(--sr-font-body)">Dhahran</text>
          <text x="140" y="434" fontSize="13" fontWeight="700" fill="#5A6488" fontFamily="var(--sr-font-body)">Al Khobar</text>
          <text x="312" y="392" textAnchor="middle" fontSize="12" fontWeight="600" fill="#4B7FA3" fontFamily="var(--sr-font-body)">
            <tspan x="312">Arabian</tspan>
            <tspan x="312" dy="14">Gulf</tspan>
          </text>
          <text x="112" y="560" fontSize="12" fontWeight="600" fill="#5A6488" fontFamily="var(--sr-font-body)">Half Moon Bay</text>
        </svg>

        <ul aria-label="Matched spaces on the map" className="absolute inset-0">
          {matches.map((m) => {
            const [x, y] = PIN[m.space.district] ?? [200, 320]
            const active = selected.space.id === m.space.id
            return (
              <li
                key={m.space.id}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${(x / 390) * 100}%`, top: `${(y / 640) * 100}%` }}
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(m.space.id)}
                  aria-pressed={active}
                  aria-label={`${m.space.name}, ${formatSAR(m.space.pricePerHour)} an hour`}
                  className={`focus-ring inline-flex min-h-9 min-w-14 items-center justify-center rounded-full px-3 py-1 text-[13px] font-bold tabular-nums shadow-2 transition ${
                    active ? 'bg-deep text-paper ring-2 ring-violet scale-110' : 'border border-line bg-white text-ink hover:border-ink'
                  }`}
                >
                  {formatSAR(m.space.pricePerHour)}
                </button>
              </li>
            )
          })}
        </ul>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-line bg-white/95 px-3 py-1 text-[12px] font-medium text-ink shadow-1">
            Offline coast map · not to scale · licensed spaces only
          </span>
        </div>
      </div>

      {/* Selected Space Card + Ranked List */}
      <div className="flex flex-col gap-5">
        <article className="card overflow-hidden">
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-deep">
            <SpaceImage
              space={selected.space}
              kind="empty"
              angle={heroShot(selected.space, eventType).angle}
              className="h-full w-full"
            />
            <div className="absolute left-3 top-3 flex flex-wrap items-center gap-2">
              <ExampleBadge />
              <TourChip space={selected.space} />
            </div>
            <div className="absolute right-3 top-3">
              <MatchRing criteria={selected.criteria} size={62} tone="dark" />
            </div>
          </div>

          <div className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="e-eyebrow text-slate">{selected.space.district} · {selected.space.city}</p>
              {selected.matchPercent !== null && (
                <AiTag><span className="text-[13px] font-semibold text-ink">{selected.matchPercent}% match</span></AiTag>
              )}
            </div>

            <h2 className="mt-2 font-display text-[26px] font-bold text-ink">{selected.space.name}</h2>

            <ul className="mt-4 space-y-1.5 text-[14px] text-ink">
              {selected.reasons.slice(0, 3).map((r) => (
                <li key={r} className="flex gap-2">
                  <span aria-hidden className="text-violet font-bold">✓</span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap items-baseline justify-between gap-3 border-t border-line pt-4">
              <div>
                <span className="font-display text-[24px] font-bold text-ink tabular-nums">{formatSAR(selected.total)}</span>
                <span className="ml-2 text-[13px] text-slate">
                  {selected.unit === 'day' ? '1 day' : `${selected.quantity} hours`} incl. VAT
                  {eventType ? ` · ${EVENT_TYPE_LABEL[eventType]}` : ''}
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" onClick={() => onBook(selected.space.id)} className="btn-primary flex-1 min-w-[160px]">
                Book this space
              </button>
              <Link to={`/space/${selected.space.id}`} className="btn-secondary">
                View space
              </Link>
            </div>
          </div>
        </article>

        <div className="card divide-y divide-line overflow-hidden">
          <p className="label bg-cloud px-4 py-2.5">Matched spaces ({matches.length})</p>
          {matches.map((m) => {
            const active = m.space.id === selected.space.id
            return (
              <button
                key={m.space.id}
                type="button"
                onClick={() => setSelectedId(m.space.id)}
                className={`focus-ring flex w-full items-center gap-3 px-4 py-3 text-left transition ${
                  active ? 'bg-violet-tint/60' : 'bg-white hover:bg-cloud'
                }`}
              >
                <SpaceImage space={m.space} kind="empty" compact className="size-14 shrink-0 rounded-chip" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{m.space.name}</p>
                  <p className="truncate text-[13px] text-slate">{m.space.district}, {m.space.city} · up to {m.space.capacity}</p>
                </div>
                <span className="shrink-0 font-display text-[15px] font-bold text-ink tabular-nums">
                  {formatSAR(m.space.pricePerHour)}/hr
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
