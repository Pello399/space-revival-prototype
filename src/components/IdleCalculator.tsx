import NumberFlow, { NumberFlowGroup } from '@number-flow/react'
import { useEffect, useId, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { COMMISSION_RATE, RENTER_SERVICE_FEE_RATE } from '../config/business'
import {
  IDLE_BENCHMARKS,
  IDLE_HOURS_DEFAULT,
  IDLE_HOURS_MAX,
  IDLE_HOURS_MIN,
  calculateIdleRoi,
  getIdleBenchmark,
  type IdleSpaceType,
} from '../lib/idleCalculator'
import { formatSAR } from '../lib/pricing'
import ExampleBadge from './ExampleBadge'

/**
 * Interactive Idle Hours ROI Calculator grounded in 2026 Eastern Province benchmarks.
 * Uses locked COMMISSION_RATE and RENTER_SERVICE_FEE_RATE from src/config/business.ts.
 * Styled with Fresh Signal tokens only; uses btn-secondary so pages keep one primary CTA.
 */

export interface IdleCalculatorProps {
  compact?: boolean
  initialSpaceType?: IdleSpaceType
  controlledSpaceType?: IdleSpaceType
  onSpaceTypeChange?: (type: IdleSpaceType) => void
}

const commissionPct = Math.round(COMMISSION_RATE * 100)
const renterFeePct = Math.round(RENTER_SERVICE_FEE_RATE * 100)
const disclosureCopy = `Illustrative Eastern Province estimate from local venue benchmarks, after ${commissionPct}% commission. Example only, not a guarantee.`

export default function IdleCalculator({
  compact = false,
  initialSpaceType = 'cafe',
  controlledSpaceType,
  onSpaceTypeChange,
}: IdleCalculatorProps) {
  const hoursId = useId()
  const rateId = useId()

  const [internalType, setInternalType] = useState<IdleSpaceType>(controlledSpaceType ?? initialSpaceType)
  const spaceType = controlledSpaceType ?? internalType

  const benchmark = useMemo(() => getIdleBenchmark(spaceType), [spaceType])
  const [hoursPerWeek, setHoursPerWeek] = useState<number>(IDLE_HOURS_DEFAULT)
  const [hourlyRate, setHourlyRate] = useState<number>(() => getIdleBenchmark(spaceType).defaultRate)

  // Reset hourly rate to the newly selected benchmark's default when space type changes externally or internally.
  useEffect(() => {
    setHourlyRate(benchmark.defaultRate)
  }, [benchmark])

  const selectSpaceType = (next: IdleSpaceType) => {
    setInternalType(next)
    setHourlyRate(getIdleBenchmark(next).defaultRate)
    onSpaceTypeChange?.(next)
  }

  const result = useMemo(
    () => calculateIdleRoi({ spaceType, hoursPerWeek, hourlyRate }),
    [spaceType, hoursPerWeek, hourlyRate],
  )

  if (compact) {
    return (
      <section aria-label="Idle hours ROI estimator" className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="e-eyebrow text-slate">Idle hours ROI estimator</p>
          <ExampleBadge label="Example" />
        </div>
        <p className="mt-1.5 text-[13px] leading-[19px] text-slate">
          See what {hoursPerWeek} hrs/week could pay net after {commissionPct}% commission. Daytime and evening only, no overnight stays.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2" role="group" aria-label="Benchmark space type">
          {IDLE_BENCHMARKS.map((item) => {
            const active = item.id === spaceType
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => selectSpaceType(item.id)}
                className={`focus-ring min-h-[44px] rounded-full border px-3 py-2 text-left text-[12.5px] leading-tight transition ${
                  active
                    ? 'border-ink bg-mint-tint font-semibold text-ink'
                    : 'border-line bg-white text-ink hover:border-ink/40'
                }`}
              >
                {item.shortLabel}
              </button>
            )
          })}
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <label htmlFor={hoursId} className="font-medium text-ink">
                Idle hours / week
              </label>
              <span className="font-semibold text-ink tabular-nums">
                {result.hoursPerWeek} hrs (~{result.monthlyHours}/mo)
              </span>
            </div>
            <input
              id={hoursId}
              type="range"
              min={IDLE_HOURS_MIN}
              max={IDLE_HOURS_MAX}
              step={1}
              value={result.hoursPerWeek}
              onChange={(e) => setHoursPerWeek(Number(e.target.value))}
              className="focus-ring mt-1.5 h-2 w-full cursor-pointer accent-[var(--c-violet)]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <label htmlFor={rateId} className="font-medium text-ink">
                Hourly rate
              </label>
              <span className="font-semibold text-ink tabular-nums">
                {formatSAR(result.hourlyRate)} / hr
              </span>
            </div>
            <input
              id={rateId}
              type="range"
              min={benchmark.minRate}
              max={benchmark.maxRate}
              step={benchmark.stepRate}
              value={result.hourlyRate}
              onChange={(e) => setHourlyRate(Number(e.target.value))}
              className="focus-ring mt-1.5 h-2 w-full cursor-pointer accent-[var(--c-violet)]"
            />
          </div>
        </div>

        <NumberFlowGroup>
          <div className="mt-4 rounded-chip border border-line bg-cloud p-4">
            <p className="label text-slate">Net owner payout / month</p>
            <p className="e-display mt-1 text-[32px] leading-tight text-ink tabular-nums">
              <NumberFlow
                value={result.netMonthlyPayout}
                locales="en-US"
                prefix="SAR "
                format={{ maximumFractionDigits: 0 }}
                respectMotionPreference
              />
            </p>
            <div className="mt-2.5">
              {result.rentCoveredPct !== null ? (
                <div className="rounded-chip bg-mint-tint px-3 py-2 text-[12.5px] font-semibold text-ink">
                  <NumberFlow value={result.rentCoveredPct} suffix="%" respectMotionPreference /> of typical Khobar monthly rent
                </div>
              ) : (
                <div className="rounded-chip bg-lime-tint px-3 py-2 text-[12.5px] font-semibold text-ink">
                  Pure incremental income
                </div>
              )}
            </div>
          </div>
        </NumberFlowGroup>

        <p className="mt-3 text-[12px] leading-[17px] text-slate">{disclosureCopy}</p>
      </section>
    )
  }

  return (
    <section aria-labelledby="idle-calculator-heading" className="home-calculator">
      <div className="mx-auto max-w-[1280px]">
        <div className="flex flex-wrap items-center gap-3">
          <p className="label text-ink">Host ROI estimator · Eastern Province</p>
          <ExampleBadge label="Example benchmarks" />
        </div>
        <h2
          id="idle-calculator-heading"
          className="mt-3 font-display text-[clamp(30px,3.8vw,48px)] leading-[1.06] font-bold tracking-[-0.025em] text-ink"
        >
          What your idle hours could earn
        </h2>
        <p className="mt-3 max-w-2xl text-[15px] leading-[24px] text-slate">
          Estimate monthly net payout from quiet hours or open days in Al Khobar, Dammam and Dhahran. Daytime and evening bookings only, no overnight stays.
        </p>

        <div className="card card-stripe mt-8 p-6 md:p-8">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start">
            {/* Controls column */}
            <div className="space-y-7">
              <div>
                <p className="label text-slate">1 · Choose your space type</p>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2" role="group" aria-label="Space type benchmarks">
                  {IDLE_BENCHMARKS.map((item) => {
                    const active = item.id === spaceType
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => selectSpaceType(item.id)}
                        className={`focus-ring flex min-h-[44px] flex-col items-start justify-center rounded-full border px-4 py-2.5 text-left transition ${
                          active
                            ? 'border-ink bg-mint-tint text-ink shadow-1'
                            : 'border-line bg-white text-ink hover:border-ink/40'
                        }`}
                      >
                        <span className="text-[14px] leading-[18px] font-semibold text-ink">{item.label}</span>
                        <span className="mt-0.5 text-[12px] leading-[16px] text-slate tabular-nums">
                          {formatSAR(item.minRate)}–{item.maxRate}/hr
                        </span>
                      </button>
                    )
                  })}
                </div>
                <p className="mt-2.5 text-[13px] text-slate">{benchmark.exampleContext}</p>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div className="rounded-chip border border-line bg-cloud p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <label htmlFor={hoursId} className="text-[14px] font-semibold text-ink">
                      2 · Idle hours / week
                    </label>
                    <span className="font-display text-[18px] font-bold text-ink tabular-nums">
                      {result.hoursPerWeek} hrs
                    </span>
                  </div>
                  <input
                    id={hoursId}
                    type="range"
                    min={IDLE_HOURS_MIN}
                    max={IDLE_HOURS_MAX}
                    step={1}
                    value={result.hoursPerWeek}
                    onChange={(e) => setHoursPerWeek(Number(e.target.value))}
                    className="focus-ring mt-3 h-2 w-full cursor-pointer accent-[var(--c-violet)]"
                  />
                  <div className="mt-2 flex justify-between text-[12px] text-slate tabular-nums">
                    <span>{IDLE_HOURS_MIN} hrs/wk</span>
                    <span>~{result.monthlyHours} hrs/month</span>
                    <span>{IDLE_HOURS_MAX} hrs/wk</span>
                  </div>
                </div>

                <div className="rounded-chip border border-line bg-cloud p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <label htmlFor={rateId} className="text-[14px] font-semibold text-ink">
                      3 · Hourly rate
                    </label>
                    <span className="font-display text-[18px] font-bold text-ink tabular-nums">
                      {formatSAR(result.hourlyRate)}/hr
                    </span>
                  </div>
                  <input
                    id={rateId}
                    type="range"
                    min={benchmark.minRate}
                    max={benchmark.maxRate}
                    step={benchmark.stepRate}
                    value={result.hourlyRate}
                    onChange={(e) => setHourlyRate(Number(e.target.value))}
                    className="focus-ring mt-3 h-2 w-full cursor-pointer accent-[var(--c-violet)]"
                  />
                  <div className="mt-2 flex justify-between text-[12px] text-slate tabular-nums">
                    <span>{formatSAR(benchmark.minRate)}</span>
                    <span>Default {formatSAR(benchmark.defaultRate)}</span>
                    <span>{formatSAR(benchmark.maxRate)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Output summary column */}
            <NumberFlowGroup>
              <div className="rounded-card border border-line bg-cloud p-6">
                <div className="flex items-center justify-between gap-2">
                  <p className="label text-slate">Net owner payout / month</p>
                  <ExampleBadge label="Example" />
                </div>

                <p className="e-display mt-2 text-[clamp(34px,4vw,52px)] leading-none text-ink tabular-nums">
                  <NumberFlow
                    value={result.netMonthlyPayout}
                    locales="en-US"
                    prefix="SAR "
                    format={{ maximumFractionDigits: 0 }}
                    respectMotionPreference
                  />
                </p>
                <p className="mt-2 text-[13px] text-slate tabular-nums">
                  Based on {result.hoursPerWeek} hrs/week ({result.monthlyHours} hrs/month) at {formatSAR(result.hourlyRate)}/hr
                </p>

                <div className="mt-5">
                  {result.rentCoveredPct !== null && result.typicalMonthlyRent !== null ? (
                    <div className="rounded-chip bg-mint-tint px-4 py-3 text-ink">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-display text-[20px] font-bold tabular-nums">
                          <NumberFlow value={result.rentCoveredPct} suffix="%" respectMotionPreference />
                        </span>
                        <span className="text-[13px] font-medium text-ink">
                          of typical Khobar monthly rent ({formatSAR(result.typicalMonthlyRent)}/mo)
                        </span>
                      </div>
                      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/85" aria-hidden="true">
                        <div
                          className="h-full rounded-full transition-[width] duration-300"
                          style={{
                            width: `${result.rentCoveredPct}%`,
                            backgroundImage: 'var(--sr-gradient-hero)',
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-chip bg-lime-tint px-4 py-3 text-ink">
                      <p className="font-display text-[18px] font-bold text-ink">Pure incremental income</p>
                      <p className="mt-0.5 text-[13px] text-ink">
                        No typical commercial rent benchmark for rooftops
                      </p>
                    </div>
                  )}
                </div>

                <dl className="mt-5 space-y-2.5 border-t border-line pt-4 text-[14px]">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate">
                      Monthly gross bookings ({result.monthlyHours} hrs × {formatSAR(result.hourlyRate)})
                    </dt>
                    <dd className="font-semibold text-ink tabular-nums">
                      <NumberFlow
                        value={result.monthlyGross}
                        locales="en-US"
                        prefix="SAR "
                        format={{ maximumFractionDigits: 0 }}
                        respectMotionPreference
                      />
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate">Masa7a commission ({commissionPct}%)</dt>
                    <dd className="font-medium text-slate tabular-nums">
                      −{' '}
                      <NumberFlow
                        value={result.commission}
                        locales="en-US"
                        prefix="SAR "
                        format={{ maximumFractionDigits: 0 }}
                        respectMotionPreference
                      />
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate">Renter service fee ({renterFeePct}%)</dt>
                    <dd className="text-[13px] font-medium text-slate">Paid by renter</dd>
                  </div>
                </dl>

                <Link
                  to={`/owner/list?type=${spaceType}`}
                  className="btn-secondary mt-6 min-h-[44px] w-full"
                >
                  List your space →
                </Link>
              </div>
            </NumberFlowGroup>
          </div>
        </div>

        <p className="mt-3 text-[13px] leading-[20px] text-slate">{disclosureCopy}</p>
      </div>
    </section>
  )
}
