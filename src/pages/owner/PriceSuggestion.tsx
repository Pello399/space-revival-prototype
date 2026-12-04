import NumberFlow from '@number-flow/react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AiTag from '../../components/AiTag'
import ExampleBadge from '../../components/ExampleBadge'
import OwnerSteps from '../../components/OwnerSteps'
import DemandCurve from '../../components/owner/DemandCurve'
import { COMMISSION_RATE, DAY_RATE_HOURS, OWNER_MIN_HOURS, SPACE_TYPE_LABEL } from '../../config/business'
import { EXAMPLE_LISTING } from '../../data/owner'
import type { OwnerListing } from '../../lib/journey'
import { bookedHoursAt, monthlyPayoutAt, perSqmHour, roundTo, suggestPrice } from '../../lib/priceSuggestion'
import { formatSAR } from '../../lib/pricing'
import { useJourney } from '../../state/JourneyContext'

/**
 * Owner step 3: suggested price with interactive example demand curve.
 * Wired strictly to the locked 10% owner commission (COMMISSION_RATE).
 */

const MAX_HOURLY_FACTOR = 12

function Stepper({ label, value, step, onChange, suffix }: { label: string; value: number; step: number; onChange: (n: number) => void; suffix: string }) {
  const id = `price-${suffix}`
  return (
    <div>
      <label htmlFor={id} className="e-eyebrow text-[12px] text-slate">{label}</label>
      <div className="mt-2 flex items-stretch">
        <button type="button" className="e-line-btn w-12 justify-center px-0! text-ink" aria-label={`${label}: ${step} less`} onClick={() => onChange(Math.max(step, value - step))}>−</button>
        <div className="flex flex-1 items-center border-y border-ink px-3">
          <span className="text-slate">SAR</span>
          <input
            id={id}
            type="number"
            inputMode="numeric"
            min={step}
            step={step}
            value={value || ''}
            onChange={(e) => onChange(Math.max(0, Math.round(Number(e.target.value))))}
            className="w-full bg-transparent px-2 py-2 text-right text-[22px] font-semibold tabular-nums focus:outline-none"
          />
          <span className="text-slate">/{suffix}</span>
        </div>
        <button type="button" className="e-line-btn w-12 justify-center px-0! text-ink" aria-label={`${label}: ${step} more`} onClick={() => onChange(value + step)}>+</button>
      </div>
    </div>
  )
}

export default function PriceSuggestion() {
  const { state, dispatch } = useJourney()
  const listing = state.listing
  if (!listing) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-20 md:px-6">
        <p className="e-eyebrow text-slate">Suggested price</p>
        <h1 className="e-display mt-4 text-[clamp(40px,6vw,72px)]">List your space first</h1>
        <p className="mt-4 text-slate">We suggest a price from its type, city and size.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/owner/list" className="btn-primary h-12 px-6">List your space</Link>
          <button type="button" onClick={() => dispatch({ type: 'setListing', listing: EXAMPLE_LISTING })} className="e-line-btn text-ink">
            Use the example warehouse<span className="e-arrow" aria-hidden>→</span>
          </button>
        </div>
      </section>
    )
  }
  return <Suggested key={`${listing.type}-${listing.city}-${listing.sizeSqm}`} listing={listing} />
}

function Suggested({ listing }: { listing: OwnerListing }) {
  const { dispatch } = useJourney()
  const navigate = useNavigate()
  const currentMonth = new Date().getMonth() + 1
  const initialSuggestion = useMemo(
    () => suggestPrice({ type: listing.type, city: listing.city, sizeSqm: listing.sizeSqm }, currentMonth),
    [listing, currentMonth],
  )
  const [season, setSeason] = useState<'busy' | 'quiet'>(initialSuggestion.season)
  const seasonMonth = season === 'busy' ? 11 : 7
  const suggestion = useMemo(
    () => suggestPrice({ type: listing.type, city: listing.city, sizeSqm: listing.sizeSqm }, seasonMonth),
    [listing, seasonMonth],
  )

  const [hourly, setHourly] = useState(listing.pricePerHour ?? suggestion.hourly)
  const [daily, setDaily] = useState(listing.pricePerDay ?? suggestion.daily)
  const [dailyTouched, setDailyTouched] = useState(Boolean(listing.pricePerDay))

  const updateHourly = (next: number) => {
    setHourly(next)
    if (!dailyTouched && next > 0) {
      setDaily(roundTo(next * DAY_RATE_HOURS, 100))
    }
  }

  const switchSeason = (next: 'busy' | 'quiet') => {
    setSeason(next)
    const s = suggestPrice({ type: listing.type, city: listing.city, sizeSqm: listing.sizeSqm }, next === 'busy' ? 11 : 7)
    setHourly(s.hourly)
    setDaily(s.daily)
    setDailyTouched(false)
  }

  const name = listing.name || `Your ${SPACE_TYPE_LABEL[listing.type].toLowerCase()}`
  const changed = hourly !== suggestion.hourly || daily !== suggestion.daily
  const problem =
    !(hourly > 0) || !(daily > 0)
      ? 'Set both prices.'
      : daily <= hourly * OWNER_MIN_HOURS
        ? `A day should cost more than the ${OWNER_MIN_HOURS}-hour minimum (${formatSAR(hourly * OWNER_MIN_HOURS)}).`
        : daily >= hourly * MAX_HOURLY_FACTOR
          ? `A day should cost less than ${MAX_HOURLY_FACTOR} hours (${formatSAR(hourly * MAX_HOURLY_FACTOR)}).`
          : null

  const exampleHours = 4
  const examplePayout = hourly * exampleHours * (1 - COMMISSION_RATE)
  const estHoursMonth = Math.round(bookedHoursAt(Math.max(10, hourly), suggestion.hourly, season))
  const estMonthlyPayout = monthlyPayoutAt(Math.max(10, hourly), suggestion.hourly, season, COMMISSION_RATE)

  const accept = () => {
    if (problem) return
    dispatch({ type: 'setOwnerPrice', pricePerHour: hourly, pricePerDay: daily })
    navigate('/owner/availability')
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-12">
      <OwnerSteps step={3} title="Your suggested price">
        <p className="e-eyebrow mt-6 text-slate">
          {name} · {SPACE_TYPE_LABEL[listing.type]} · {listing.sizeSqm} m² · {listing.district ? `${listing.district}, ` : ''}{listing.city}
        </p>
      </OwnerSteps>

      <div className="grid gap-16 py-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:py-16">
        <div className="space-y-12">
          <div className="flex flex-wrap items-end gap-x-12 gap-y-6">
            <div>
              <AiTag><span className="e-eyebrow text-[12px] text-slate">Your selected hourly rate</span></AiTag>
              <p className="e-display mt-2 text-[clamp(56px,7vw,108px)] leading-[0.95] text-ink tabular-nums">
                SAR <NumberFlow value={hourly} format={{ useGrouping: true }} />
              </p>
            </div>
            <div className="pb-1">
              <p className="e-eyebrow text-[12px] text-slate">Per day</p>
              <p className="e-display mt-2 text-[40px] text-ink tabular-nums">
                SAR <NumberFlow value={daily} format={{ useGrouping: true }} />
              </p>
            </div>
            <div className="pb-1">
              <p className="e-eyebrow text-[12px] text-slate">Est. monthly payout</p>
              <p className="e-display mt-2 text-[40px] text-violet tabular-nums">
                SAR <NumberFlow value={estMonthlyPayout} format={{ useGrouping: true }} />
              </p>
            </div>
          </div>

          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div role="group" aria-label="Season demand view" className="inline-flex overflow-hidden rounded-full border border-ink">
                <button
                  type="button"
                  aria-pressed={season === 'busy'}
                  onClick={() => switchSeason('busy')}
                  className={`focus-ring h-10 px-4 text-[13px] font-semibold transition ${season === 'busy' ? 'bg-ink text-on-accent' : 'bg-white text-ink hover:bg-cloud'}`}
                >
                  Oct–Apr (busy)
                </button>
                <button
                  type="button"
                  aria-pressed={season === 'quiet'}
                  onClick={() => switchSeason('quiet')}
                  className={`focus-ring h-10 px-4 text-[13px] font-semibold transition ${season === 'quiet' ? 'bg-ink text-on-accent' : 'bg-white text-ink hover:bg-cloud'}`}
                >
                  Summer (quiet)
                </button>
              </div>
              <p className="text-[14px] text-slate tabular-nums">
                Suggested: <strong className="text-ink">{formatSAR(suggestion.hourly)}/hr</strong> · Thu–Sat evenings {formatSAR(suggestion.peakHourly)}/hr
              </p>
            </div>

            <DemandCurve
              suggested={suggestion.hourly}
              season={season}
              price={hourly}
              onChange={updateHourly}
              commissionRate={COMMISSION_RATE}
            />
          </div>

          <section>
            <p className="e-eyebrow text-slate">Why this price</p>
            <ol className="mt-4">
              {suggestion.reasons.map((r, k) => (
                <li key={r} className="e-rule flex gap-4 py-4 text-[17px]">
                  <span className="tabular-nums text-slate">{String(k + 1).padStart(2, '0')}</span>
                  <span>{r}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-[14px] text-slate">
              AI price suggestion: in this prototype a rule-based estimate from our example spaces, not a valuation. The season and demand factors are
              test values. The team reviews every price with you before the space goes live.
            </p>
          </section>
        </div>

        <aside className="h-fit border border-line bg-white p-6 lg:sticky lg:top-28">
          <p className="e-eyebrow text-slate">Your price</p>
          <p className="mt-1 text-[14px] text-slate">Drag the curve or adjust the numbers below. You can change them any time.</p>
          <div className="mt-6 space-y-5">
            <Stepper label="Per hour" value={hourly} step={10} onChange={updateHourly} suffix="hour" />
            <Stepper
              label="Per day"
              value={daily}
              step={100}
              onChange={(n) => {
                setDailyTouched(true)
                setDaily(n)
              }}
              suffix="day"
            />
          </div>
          {problem ? (
            <p className="mt-3 text-[14px] text-violet" role="alert">{problem}</p>
          ) : (
            <div className="mt-5 space-y-2 rounded-chip border border-line bg-cloud p-4 text-[14px]">
              <p>
                A {exampleHours}-hour booking pays you <strong className="tabular-nums">{formatSAR(examplePayout)}</strong> after the{' '}
                {Math.round(COMMISSION_RATE * 100)}% commission.
              </p>
              <p className="text-slate">
                At ~{estHoursMonth} example booked hours/month: <strong className="text-ink tabular-nums">{formatSAR(estMonthlyPayout)}</strong> payout.
              </p>
            </div>
          )}
          {changed && (
            <button
              type="button"
              onClick={() => {
                setHourly(suggestion.hourly)
                setDaily(suggestion.daily)
                setDailyTouched(false)
              }}
              className="mt-3 text-[14px] underline underline-offset-4 hover:text-violet"
            >
              Back to the suggestion
            </button>
          )}
          <button type="button" onClick={accept} disabled={Boolean(problem)} className="btn-primary mt-6 h-12 w-full">
            {changed ? 'Use my price' : 'Use this price'}
          </button>
          <p className="mt-3 text-[13px] text-slate">Minimum booking: {OWNER_MIN_HOURS} hours (test value).</p>
        </aside>
      </div>

      <section className="pb-24">
        <p className="e-eyebrow text-slate">Similar example spaces</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left tabular-nums">
            <thead>
              <tr className="e-eyebrow text-[12px] text-slate">
                <th className="py-3 pr-4 font-semibold">Space</th>
                <th className="py-3 pr-4 font-semibold">City</th>
                <th className="py-3 pr-4 text-right font-semibold">Size</th>
                <th className="py-3 pr-4 text-right font-semibold">Per hour</th>
                <th className="py-3 text-right font-semibold">Per m² per hour</th>
              </tr>
            </thead>
            <tbody>
              {suggestion.comparables.map((s) => (
                <tr key={s.id} className="e-rule">
                  <td className="py-3 pr-4">
                    <Link to={`/space/${s.id}`} className="font-medium hover:underline">{s.name}</Link>{' '}
                    <span className="ml-2 align-middle"><ExampleBadge /></span>
                    <span className="block text-[13px] text-slate">{SPACE_TYPE_LABEL[s.type]}</span>
                  </td>
                  <td className="py-3 pr-4">{s.city}</td>
                  <td className="py-3 pr-4 text-right">{s.sizeSqm} m²</td>
                  <td className="py-3 pr-4 text-right">{formatSAR(s.pricePerHour)}</td>
                  <td className="py-3 text-right">{formatSAR(Math.round(perSqmHour(s) * 100) / 100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
