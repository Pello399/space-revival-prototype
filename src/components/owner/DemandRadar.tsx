import { useEffect, useMemo, useState } from 'react'
import { SPACE_TYPE_LABEL, type City, type SpaceType } from '../../config/business'
import { RADAR_PREVIEW_TYPES, getDemandRadar } from '../../lib/demandRadar'
import AiTag from '../AiTag'

/**
 * Permit-safe Host AI Demand Radar mounted on owner Earnings & ListingLive views.
 * Shows rule-based Eastern Province demand insights with interactive demo toggles
 * and an embedded Saudi GEA compliance guardrail. Never alters booking payout math.
 */

export interface DemandRadarProps {
  spaceType: SpaceType
  city?: City
}

export default function DemandRadar({ spaceType, city = 'Al Khobar' }: DemandRadarProps) {
  const [activeType, setActiveType] = useState<SpaceType>(spaceType)
  const [appliedIds, setAppliedIds] = useState<Record<string, boolean>>({})

  useEffect(() => {
    setActiveType(spaceType)
  }, [spaceType])

  const previewTypes = useMemo(() => {
    if (RADAR_PREVIEW_TYPES.includes(spaceType)) return RADAR_PREVIEW_TYPES
    return [spaceType, ...RADAR_PREVIEW_TYPES]
  }, [spaceType])

  const radar = useMemo(() => getDemandRadar(activeType, city), [activeType, city])

  const toggleApply = (id: string) => {
    setAppliedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <section aria-label="Host AI Demand Radar" className="card card-stripe p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AiTag>
          <span className="e-eyebrow text-[12px] text-slate">Host AI Demand Radar</span>
        </AiTag>
        <span className="badge-example whitespace-normal text-left">
          Rule-based demand insights · Example data
        </span>
      </div>

      <h2 className="mt-3 font-display text-[24px] leading-[30px] font-bold text-ink">
        Permit-safe demand signals in {city}
      </h2>
      <p className="mt-1.5 text-[14px] leading-[22px] text-slate">
        Preview rule-based local search demand for your space category. Toggling a demo slot highlights it without changing your payout table.
      </p>

      {/* Space type preview switcher */}
      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Demand radar space category">
        {previewTypes.map((t) => {
          const active = t === activeType
          return (
            <button
              key={t}
              type="button"
              aria-pressed={active}
              onClick={() => setActiveType(t)}
              className={`focus-ring min-h-[44px] rounded-full border px-4 py-2 text-[13.5px] transition ${
                active
                  ? 'border-ink bg-mint-tint font-semibold text-ink'
                  : 'border-line bg-white text-ink hover:border-ink/40'
              }`}
            >
              {SPACE_TYPE_LABEL[t]}
            </button>
          )
        })}
      </div>

      {/* Recommendation cards */}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {radar.recommendations.map((rec) => {
          const applied = Boolean(appliedIds[rec.id])
          return (
            <article
              key={rec.id}
              className="flex flex-col justify-between gap-4 rounded-card border border-line bg-white p-5"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-cloud px-3 py-1 text-[12px] font-semibold text-ink tabular-nums">
                    {rec.windowLabel}
                  </span>
                  <span className="badge-vetted normal-case tracking-normal font-medium">
                    {rec.permitSafeTag}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-[17px] leading-[23px] font-semibold text-ink">
                  {rec.title}
                </h3>
                <p className="mt-2 text-[14px] leading-[22px] text-slate">{rec.summary}</p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  aria-pressed={applied}
                  onClick={() => toggleApply(rec.id)}
                  className={
                    applied
                      ? 'focus-ring inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-ink bg-mint-tint px-4 py-2 text-[14px] font-semibold text-ink transition'
                      : 'btn-secondary min-h-[44px] w-full justify-center px-4 py-2 text-[14px]'
                  }
                >
                  {applied ? `✓ ${rec.appliedLabel}` : rec.actionLabel}
                </button>

                {applied && (
                  <div className="rounded-chip bg-lime-tint px-3 py-2 text-[12.5px] leading-[18px] font-medium text-ink">
                    {rec.previewNote}
                  </div>
                )}
              </div>
            </article>
          )
        })}
      </div>

      {/* Built-in Saudi GEA compliance guardrail */}
      <div
        role="note"
        aria-label="Saudi GEA compliance guardrail"
        className="mt-6 rounded-card border border-line border-l-4 border-l-violet bg-cloud p-5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge-permit">{radar.guardrail.badge}</span>
        </div>
        <h3 className="mt-2.5 font-display text-[17px] leading-[23px] font-semibold text-ink">
          {radar.guardrail.title}
        </h3>
        <p className="mt-1.5 text-[14px] leading-[22px] text-ink">{radar.guardrail.summary}</p>
        <ul className="mt-3 space-y-1.5 text-[13.5px] leading-[20px] text-slate">
          {radar.guardrail.details.map((line) => (
            <li key={line}>• {line}</li>
          ))}
        </ul>
        <p className="mt-3 border-t border-line pt-3 text-[13px] leading-[19px] text-slate">
          {radar.guardrail.disclaimer}
        </p>
      </div>
    </section>
  )
}
