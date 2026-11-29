import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ExampleBadge from '../../components/ExampleBadge'
import PriceSummary from '../../components/PriceSummary'
import { SPACE_TYPE_LABEL } from '../../config/business'
import { ADDONS } from '../../data/addons'
import { getSpace } from '../../data/spaces'
import type { AddOn } from '../../data/types'
import { makeReference, type BookingDraft } from '../../lib/journey'
import { addOnHours, addOnPrice, dayRateIsCheaper, formatSAR, priceBooking, validateBooking } from '../../lib/pricing'
import { useJourney } from '../../state/JourneyContext'

/**
 * Renter step 4: book. Direction E style (docs/DESIGN.md). Pre-filled from the brief (date, hours);
 * the price breakdown is worked out live from lib/pricing.ts, never stored.
 */

const MAX_HOURS = 12
const MAX_DAYS = 7

export default function Book() {
  const { id = '' } = useParams()
  const { state, dispatch } = useJourney()
  const navigate = useNavigate()
  const space = getSpace(id)
  const draft = state.draft?.spaceId === id ? state.draft : null
  const [consent, setConsent] = useState(false)

  // Arriving from a link or the slider: start (or keep) the draft for this space.
  useEffect(() => {
    if (space && state.draft?.spaceId !== space.id) dispatch({ type: 'selectSpace', spaceId: space.id })
  }, [space, state.draft?.spaceId, dispatch])

  if (!space) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-20 md:px-6">
        <p className="e-eyebrow text-muted">Space not found</p>
        <h1 className="e-display mt-4 text-[clamp(40px,6vw,72px)]">We couldn't find that space</h1>
        <Link to="/find" className="e-line-btn mt-8 text-ink">Find a venue<span className="e-arrow" aria-hidden>→</span></Link>
      </section>
    )
  }
  if (!draft) return null

  const { unit, quantity, addOnIds } = draft
  const update = (patch: Partial<Omit<BookingDraft, 'spaceId'>>) => dispatch({ type: 'updateDraft', patch })
  const problem = validateBooking(space, unit, quantity)
  const breakdown = problem ? null : priceBooking({ space, unit, quantity, addOnIds })
  const dayIsCheaper = unit === 'hour' && dayRateIsCheaper(space, quantity)
  const hourlyTotal = space.pricePerHour * quantity
  const min = unit === 'hour' ? space.minHours : 1
  const max = unit === 'hour' ? MAX_HOURS : MAX_DAYS
  const canConfirm = Boolean(breakdown && draft.date && consent)
  const toggleAddOn = (a: AddOn['id']) =>
    update({ addOnIds: addOnIds.includes(a) ? addOnIds.filter((x) => x !== a) : [...addOnIds, a] })
  const setUnit = (u: 'hour' | 'day') => u !== unit && update({ unit: u, quantity: u === 'hour' ? space.minHours : 1 })
  const confirm = () => {
    if (!canConfirm) return
    dispatch({ type: 'confirm', reference: makeReference(), confirmedAt: new Date().toISOString() })
    navigate('/confirmation')
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-12">
      <header className="pt-12 md:pt-16">
        <div className="flex flex-wrap items-center gap-3">
          <span className="e-eyebrow text-muted">Book · {SPACE_TYPE_LABEL[space.type]} · {space.district} · {space.city}</span>
          <ExampleBadge />
        </div>
        <h1 className="e-display mt-4 text-[clamp(40px,6vw,96px)] text-ink">{space.name}</h1>
      </header>

      <div className="grid gap-16 py-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:py-16">
        <div className="space-y-14">
          <section>
            <label htmlFor="book-date" className="e-eyebrow block text-muted">Date</label>
            <input
              id="book-date"
              type="date"
              value={draft.date ?? ''}
              onChange={(e) => update({ date: e.target.value || null })}
              className="input mt-3 max-w-xs rounded-none"
            />
          </section>

          <section>
            <p className="e-eyebrow text-muted">How long</p>
            <div role="group" aria-label="Booking unit" className="mt-3 inline-flex border border-ink">
              {(['hour', 'day'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={unit === u}
                  onClick={() => setUnit(u)}
                  className={`h-12 px-5 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-teal ${unit === u ? 'bg-ink text-sand' : 'text-ink hover:bg-ink/5'}`}
                >
                  {u === 'hour' ? 'By the hour' : 'Full day'}
                </button>
              ))}
            </div>

            <div className="mt-5 flex items-center gap-4">
              <button type="button" className="e-line-btn w-12 justify-center px-0! text-ink disabled:opacity-30" aria-label={`One ${unit} less`} disabled={quantity <= min} onClick={() => update({ quantity: quantity - 1 })}>−</button>
              <p className="e-display min-w-40 text-center text-[40px] tabular-nums" aria-live="polite">
                {quantity} <span className="text-[0.5em]">{unit === 'hour' ? (quantity === 1 ? 'hour' : 'hours') : quantity === 1 ? 'day' : 'days'}</span>
              </p>
              <button type="button" className="e-line-btn w-12 justify-center px-0! text-ink disabled:opacity-30" aria-label={`One ${unit} more`} disabled={quantity >= max} onClick={() => update({ quantity: quantity + 1 })}>+</button>
            </div>
            <p className="mt-3 text-[14px] text-muted">
              {unit === 'hour'
                ? `${formatSAR(space.pricePerHour)} / hour · minimum ${space.minHours} hours`
                : `${formatSAR(space.pricePerDay)} / day`}
            </p>
            {problem && <p className="mt-2 text-[14px] text-coral" role="alert">{problem.message}</p>}

            {dayIsCheaper && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-l-2 border-coral bg-white px-5 py-4">
                <p>
                  A full day costs <strong className="tabular-nums">{formatSAR(space.pricePerDay)}</strong>, less than{' '}
                  <span className="tabular-nums">{formatSAR(hourlyTotal)}</span> for {quantity} hours.
                </p>
                <button type="button" onClick={() => setUnit('day')} className="e-line-btn text-ink">Switch to a full day<span className="e-arrow" aria-hidden>→</span></button>
              </div>
            )}
          </section>

          <section>
            <p className="e-eyebrow text-muted">Add-ons</p>
            <p className="mt-1 text-[14px] text-muted">Sourced and set up by the Space Revival team.</p>
            <ul className="mt-4">
              {ADDONS.map((a) => {
                const on = addOnIds.includes(a.id)
                return (
                  <li key={a.id} className="e-rule">
                    <label className="flex cursor-pointer items-center gap-4 py-4">
                      <input type="checkbox" checked={on} onChange={() => toggleAddOn(a.id)} className="size-5 accent-[var(--sr-ink)]" />
                      <span className="flex-1">
                        <span className="font-medium">{a.name}</span>
                        <span className="block text-[14px] text-muted">
                          {a.description}{a.unit === 'hour' ? ` · ${addOnHours(unit, quantity)} h` : ''}
                        </span>
                      </span>
                      <span className="tabular-nums">{formatSAR(addOnPrice(a, unit, quantity))}</span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>

        <aside className="h-fit border border-line p-6 lg:sticky lg:top-28">
          <p className="e-eyebrow text-muted">Your booking</p>
          <p className="mt-2 text-muted">
            {draft.date ? new Date(`${draft.date}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : 'Choose a date'}
          </p>
          <div className="mt-4">
            {breakdown ? <PriceSummary breakdown={breakdown} /> : <p className="text-muted">Fix the booking length to see the price.</p>}
          </div>

          <label className="mt-6 flex cursor-pointer items-start gap-3 text-[14px] leading-[20px]">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--sr-ink)]" required />
            <span>
              I agree that Space Revival processes my booking details to arrange this booking, under Saudi Arabia's
              Personal Data Protection Law (PDPL).
            </span>
          </label>

          <button type="button" onClick={confirm} disabled={!canConfirm} className="btn-primary mt-6 h-12 w-full">Confirm booking</button>
          {!canConfirm && (
            <p className="mt-2 text-[13px] text-muted">
              {!draft.date ? 'Choose a date' : problem ? 'Fix the booking length' : 'Tick the consent box'} to confirm.
            </p>
          )}
          <p className="mt-4 text-[13px] text-muted">Prototype: no payment is taken and nothing is sent. Prices are examples.</p>
        </aside>
      </div>
    </div>
  )
}
