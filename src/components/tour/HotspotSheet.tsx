import { useEffect } from 'react'
import AiTag from '../AiTag'
import ExampleBadge from '../ExampleBadge'
import type { TourHotspot, TourScene } from '../../data/tours'

/**
 * Accessible hotspot modal/drawer with "n of N" paging.
 * Fact hotspots are marked Example; AI hotspots carry the Lime Pulse AI tag
 * and link back to the space page's AI set-up preview section.
 */
export interface HotspotSheetProps {
  open: boolean
  onClose: () => void
  items: { scene: TourScene; hotspot: TourHotspot }[]
  index: number
  onIndex: (index: number) => void
  onOpenSetup: () => void
}

export default function HotspotSheet({ open, onClose, items, index, onIndex, onOpenSetup }: HotspotSheetProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  const item = items[index]
  if (!item) return null
  const { hotspot, scene } = item
  const ai = hotspot.kind === 'ai'
  const n = items.length
  const go = (next: number) => onIndex((next + n) % n)

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-deep/55 p-3 backdrop-blur-[2px] md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={hotspot.title ?? hotspot.label}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-line bg-white p-6 text-ink shadow-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {n > 1 && (
              <span className="text-[13px] font-semibold text-slate tabular-nums" aria-live="polite">
                {index + 1} of {n}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring min-h-11 rounded-full border border-line px-4 text-[14px] font-semibold text-ink hover:bg-cloud"
          >
            Close
          </button>
        </div>

        <p className="label mt-3">{scene.title}</p>
        <h2 className="mt-1 font-display text-[22px] font-semibold leading-7 text-ink">{hotspot.title ?? hotspot.label}</h2>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {ai ? (
            <AiTag>
              <span className="text-[13px] font-semibold text-ink">Set-up idea</span>
            </AiTag>
          ) : (
            <>
              <span className="badge-vetted">From the listing</span>
              <ExampleBadge label="Example fact" />
            </>
          )}
        </div>

        <p className="mt-4 text-[16px] leading-6 text-ink">{hotspot.text}</p>

        <p className="mt-3 text-[14px] leading-5 text-slate">
          {ai
            ? 'AI set-up ideas are rule-based concepts, not photos of the real space.'
            : 'Example listing detail — the owner confirms these specs before booking.'}
        </p>

        {n > 1 && (
          <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
            <button
              type="button"
              onClick={() => go(index - 1)}
              className="btn-ghost min-h-11 border border-line px-4 text-[14px]"
              aria-label="Previous hotspot"
            >
              ← Previous
            </button>
            <div className="flex gap-1.5" aria-hidden="true">
              {items.map((it, i) => (
                <span key={it.hotspot.id} className={`h-2 rounded-full transition-all ${i === index ? 'w-5 bg-violet' : 'w-2 bg-ink/20'}`} />
              ))}
            </div>
            <button
              type="button"
              onClick={() => go(index + 1)}
              className="btn-ghost min-h-11 border border-line px-4 text-[14px]"
              aria-label="Next hotspot"
            >
              Next →
            </button>
          </div>
        )}

        {ai && (
          <button type="button" onClick={onOpenSetup} className="btn-primary mt-5 min-h-12 w-full">
            See the set-up preview
          </button>
        )}
      </div>
    </div>
  )
}
