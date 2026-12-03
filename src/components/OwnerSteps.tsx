import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** Owner journey header: seven steps as a thin numbered row, then the page title. Direction E style. */

const STEPS = [
  ['Space', '/owner/list'],
  ['Verify', '/owner/verify'],
  ['Price', '/owner/price'],
  ['Calendar', '/owner/availability'],
  ['Earnings', '/owner/earnings'],
  ['Payouts & Sign', '/owner/payouts'],
  ['Live', '/owner/live'],
] as const

export type OwnerStep = 1 | 2 | 3 | 4 | 5 | 6 | 7

export default function OwnerSteps({ step, title, children }: { step: OwnerStep; title: string; children?: ReactNode }) {
  return (
    <header className="pt-12 md:pt-16">
      <nav aria-label="Owner steps">
        <ol className="flex flex-wrap gap-x-4 gap-y-2 md:gap-x-6">
          {STEPS.map(([label, to], k) => {
            const n = k + 1
            const current = n === step
            return (
              <li key={label} className={`e-eyebrow text-[12px] ${current ? 'text-ink' : 'text-slate'}`}>
                <Link
                  to={to}
                  aria-current={current ? 'step' : undefined}
                  className={`inline-flex gap-2 border-b-2 pb-1 whitespace-nowrap hover:text-ink focus-visible:outline-2 focus-visible:outline-focus ${current ? 'border-violet' : 'border-transparent'}`}
                >
                  <span className="tabular-nums">{String(n).padStart(2, '0')}</span>
                  {label}
                </Link>
              </li>
            )
          })}
        </ol>
      </nav>
      <h1 className="e-display mt-8 text-[clamp(40px,6vw,96px)] text-ink">{title}</h1>
      {children}
    </header>
  )
}
