import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../lib/useReducedMotion'
import AiTag from '../AiTag'

export interface ThinkingStats {
  details: number
  checked: number
  licensed: number
  tooSmall: number
  ranked: number
  guests: number | null
}

const STEP_MS = [420, 380, 420, 380]
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export function stepLines(s: ThinkingStats): string[] {
  return [
    `Read ${plural(s.details, 'detail')} from your brief`,
    `Checked ${plural(s.checked, 'example space')} · ${s.licensed} licensed`,
    s.guests === null
      ? 'No guest count given, so no space was filtered out for size'
      : `Excluded ${s.tooSmall} ${s.tooSmall === 1 ? 'space' : 'spaces'} smaller than ${s.guests} guests`,
    `Ranked ${s.ranked} ${s.ranked === 1 ? 'match' : 'matches'} by fit, budget and location`,
  ]
}

export default function ThinkingSteps({
  summary,
  stats,
  onDone,
}: {
  summary: string
  stats: ThinkingStats
  onDone: () => void
}) {
  const reduced = useReducedMotion()
  const [done, setDone] = useState(reduced ? 4 : 0)
  const finished = useRef(false)
  const lines = stepLines(stats)

  const finish = () => {
    if (finished.current) return
    finished.current = true
    setDone(4)
    onDone()
  }

  useEffect(() => {
    const ctrl = new AbortController()
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms)
        ctrl.signal.addEventListener('abort', () => {
          window.clearTimeout(id)
          resolve()
        })
      })

    ;(async () => {
      if (reduced) {
        await wait(250)
      } else {
        for (let i = 0; i < 4; i++) {
          await wait(STEP_MS[i])
          if (ctrl.signal.aborted) return
          setDone(i + 1)
        }
        await wait(240)
      }
      if (!ctrl.signal.aborted) finish()
    })()

    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const running = done < 4

  return (
    <section aria-label="Rule-based matching trace" className="card mx-auto max-w-2xl p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AiTag>
          <span className="e-eyebrow text-slate">Rule-based venue matcher</span>
        </AiTag>
        {running && (
          <button type="button" onClick={finish} className="btn-ghost text-[14px] text-violet">
            Skip trace →
          </button>
        )}
      </div>

      <p className="mt-3 font-display text-[22px] font-bold leading-7 text-ink">{summary}</p>

      <ol className="mt-5 space-y-3">
        {lines.map((line, i) => {
          const ok = i < done
          const active = i === done
          return (
            <li key={line} className={`flex items-center gap-3 text-[15px] ${ok || active ? 'text-ink' : 'text-slate/65'}`}>
              <span className="grid size-6 shrink-0 place-items-center" aria-hidden="true">
                {ok ? (
                  <span className="grid size-5 place-items-center rounded-full bg-violet text-on-accent">
                    <svg width="11" height="11" viewBox="0 0 14 14">
                      <path d="M3 7.5l2.5 2.5L11 4.5" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                ) : active ? (
                  <span className="size-4 animate-spin rounded-full border-2 border-violet border-t-transparent" />
                ) : (
                  <span className="size-2 rounded-full bg-slate/40" />
                )}
              </span>
              <span>{line}</span>
            </li>
          )
        })}
      </ol>

      <p role="status" aria-live="polite" className="mt-4 text-[13px] text-slate">
        {running ? 'Checking licensed example spaces…' : `${stats.ranked} ${stats.ranked === 1 ? 'space fits' : 'spaces fit'} your brief.`}
      </p>
    </section>
  )
}
