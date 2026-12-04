import type { BriefChip } from '../../lib/briefChips'
import { briefStatus } from '../../lib/briefChips'

/**
 * Live chips under the Describe sentence box showing what the rule-based parser extracted
 * (Event · Guests · City · Budget · Hours + When).
 */
export default function LiveChips({ chips }: { chips: BriefChip[] }) {
  return (
    <div className="mt-4">
      <p className="label">Understood from your brief</p>
      <ul className="mt-2 flex flex-wrap gap-2" aria-label="Details understood from your brief">
        {chips.map((c) =>
          c.value ? (
            <li key={c.key}>
              <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-mint-tint px-3.5 py-1 text-[14px] font-semibold text-ink">
                <span aria-hidden="true" className="grid size-4 place-items-center rounded-full bg-violet text-on-accent">
                  <svg width="10" height="10" viewBox="0 0 14 14">
                    <path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span>{c.value}</span>
              </span>
            </li>
          ) : (
            <li key={c.key}>
              <span className="inline-flex min-h-9 items-center rounded-full border border-dashed border-line bg-white px-3.5 py-1 text-[13px] font-medium text-slate">
                + {c.name}
              </span>
            </li>
          ),
        )}
      </ul>
      <p role="status" aria-live="polite" className="sr-only">
        {briefStatus(chips)}
      </p>
    </div>
  )
}
