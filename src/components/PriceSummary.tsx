import { DEPOSIT_RELEASE_DAYS, RENTER_SERVICE_FEE_RATE, VAT_RATE } from '../config/business'
import { formatSAR, type PriceBreakdown } from '../lib/pricing'

/** The renter's price breakdown: space, each add-on, subtotal, service fee, VAT on fee, total, and deposit hold. Used on Book and Confirmation. */
export default function PriceSummary({ breakdown }: { breakdown: PriceBreakdown }) {
  const row = 'flex items-baseline justify-between gap-4 py-3 [&>dd]:whitespace-nowrap'
  return (
    <>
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
          <dt className="text-slate">Service fee {Math.round(RENTER_SERVICE_FEE_RATE * 100)}%</dt>
          <dd>{formatSAR(breakdown.serviceFee)}</dd>
        </div>
        <div className={`e-rule ${row}`}>
          <dt className="text-slate">VAT {Math.round(VAT_RATE * 100)}% (on fee)</dt>
          <dd>{formatSAR(breakdown.vat)}</dd>
        </div>
        <div className={`e-rule ${row} border-t-ink!`}>
          <dt className="e-eyebrow">Total</dt>
          <dd className="e-display text-[32px]">{formatSAR(breakdown.total)}</dd>
        </div>
      </dl>
      <p className="mt-4 border-l-2 border-violet bg-violet-tint/60 px-4 py-3 text-[13px] leading-5 text-ink">
        Refundable deposit hold: <strong className="tabular-nums">{formatSAR(breakdown.depositHold)}</strong> (hold, not a charge; released within {DEPOSIT_RELEASE_DAYS} days after clean check-out).
      </p>
    </>
  )
}
