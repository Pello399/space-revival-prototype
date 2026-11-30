import { VAT_RATE } from '../config/business'
import { formatSAR, type PriceBreakdown } from '../lib/pricing'

/** The renter's price breakdown: space, each add-on, subtotal, VAT and total. Used on Book and Confirmation. */
export default function PriceSummary({ breakdown }: { breakdown: PriceBreakdown }) {
  const row = 'flex items-baseline justify-between gap-4 py-3 [&>dd]:whitespace-nowrap'
  return (
    <dl className="tabular-nums">
      <div className={`e-rule ${row}`}>
        <dt>{breakdown.spaceLine.label}</dt>
        <dd>{formatSAR(breakdown.spaceLine.amount)}</dd>
      </div>
      {breakdown.addOnLines.map((l) => (
        <div key={l.id} className={`e-rule ${row}`}>
          <dt className="text-slate">{l.label}</dt>
          <dd>{formatSAR(l.amount)}</dd>
        </div>
      ))}
      <div className={`e-rule ${row}`}>
        <dt className="text-slate">Subtotal</dt>
        <dd>{formatSAR(breakdown.subtotal)}</dd>
      </div>
      <div className={`e-rule ${row}`}>
        <dt className="text-slate">VAT {Math.round(VAT_RATE * 100)}%</dt>
        <dd>{formatSAR(breakdown.vat)}</dd>
      </div>
      <div className={`e-rule ${row} border-t-ink!`}>
        <dt className="e-eyebrow">Total</dt>
        <dd className="e-display text-[32px]">{formatSAR(breakdown.total)}</dd>
      </div>
    </dl>
  )
}
