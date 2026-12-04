import { COMMISSION_RATE, RENTER_SERVICE_FEE_RATE, type SpaceType } from '../config/business'

/**
 * Market-grounded Idle Hours ROI calculator for Eastern Province venues
 * (Al Khobar, Dammam, Dhahran). Illustrative benchmarks only, not a guarantee.
 */

export type IdleSpaceType = 'cafe' | 'office' | 'warehouse' | 'rooftop'

export const IDLE_HOURS_MIN = 2
export const IDLE_HOURS_MAX = 24
export const IDLE_HOURS_DEFAULT = 4
export const WEEKS_PER_MONTH = 4

export interface IdleSpaceBenchmark {
  id: IdleSpaceType
  spaceType: SpaceType
  label: string
  shortLabel: string
  exampleContext: string
  minRate: number
  maxRate: number
  defaultRate: number
  stepRate: number
  typicalMonthlyRent: number | null
}

export const IDLE_BENCHMARKS: readonly IdleSpaceBenchmark[] = [
  {
    id: 'cafe',
    spaceType: 'cafe',
    label: 'Specialty Café (Quiet Hours)',
    shortLabel: 'Specialty Café',
    exampleContext: 'Al Khobar · weekday afternoon quiet hours',
    minRate: 180,
    maxRate: 280,
    defaultRate: 220,
    stepRate: 10,
    typicalMonthlyRent: 8500,
  },
  {
    id: 'office',
    spaceType: 'office',
    label: 'Vacant Office / Training Floor',
    shortLabel: 'Office / Training',
    exampleContext: 'Al Khobar & Dhahran · evening & weekend floor',
    minRate: 280,
    maxRate: 400,
    defaultRate: 320,
    stepRate: 10,
    typicalMonthlyRent: 11000,
  },
  {
    id: 'warehouse',
    spaceType: 'warehouse',
    label: 'Warehouse / Industrial Loft',
    shortLabel: 'Warehouse / Loft',
    exampleContext: 'Dammam & Al Khobar · pop-ups & launches',
    minRate: 350,
    maxRate: 500,
    defaultRate: 420,
    stepRate: 10,
    typicalMonthlyRent: 18000,
  },
  {
    id: 'rooftop',
    spaceType: 'rooftop',
    label: 'Rooftop / Daytime Gathering',
    shortLabel: 'Rooftop',
    exampleContext: 'Al Khobar Corniche · daytime & evening (no overnight stays)',
    minRate: 250,
    maxRate: 380,
    defaultRate: 320,
    stepRate: 10,
    typicalMonthlyRent: null,
  },
] as const

export interface IdleRoiInput {
  spaceType: IdleSpaceType
  hoursPerWeek: number
  hourlyRate?: number
}

export interface IdleRoiResult {
  benchmark: IdleSpaceBenchmark
  hoursPerWeek: number
  monthlyHours: number
  hourlyRate: number
  monthlyGross: number
  commissionRate: number
  commission: number
  renterServiceFeeRate: number
  renterServiceFee: number
  netMonthlyPayout: number
  typicalMonthlyRent: number | null
  rentCoveredPct: number | null
  rentCoverageCapped: boolean
  rentCoverageLabel: string
}

const round = (n: number): number => Math.round(n * 100) / 100

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value))

export function isIdleSpaceType(value: string | null | undefined): value is IdleSpaceType {
  return value === 'cafe' || value === 'office' || value === 'warehouse' || value === 'rooftop'
}

export function getIdleBenchmark(spaceType: IdleSpaceType): IdleSpaceBenchmark {
  const found = IDLE_BENCHMARKS.find((b) => b.id === spaceType)
  return found ?? IDLE_BENCHMARKS[0]
}

export function calculateIdleRoi(input: IdleRoiInput): IdleRoiResult {
  const benchmark = getIdleBenchmark(input.spaceType)
  const rawHours = Number.isFinite(input.hoursPerWeek) ? Math.round(input.hoursPerWeek) : IDLE_HOURS_DEFAULT
  const hoursPerWeek = clamp(rawHours, IDLE_HOURS_MIN, IDLE_HOURS_MAX)

  const rawRate =
    input.hourlyRate !== undefined && Number.isFinite(input.hourlyRate)
      ? Math.round(input.hourlyRate)
      : benchmark.defaultRate
  const hourlyRate = clamp(rawRate, benchmark.minRate, benchmark.maxRate)

  const monthlyHours = hoursPerWeek * WEEKS_PER_MONTH
  const monthlyGross = round(monthlyHours * hourlyRate)
  const commission = round(monthlyGross * COMMISSION_RATE)
  const netMonthlyPayout = round(monthlyGross - commission)
  const renterServiceFee = round(monthlyGross * RENTER_SERVICE_FEE_RATE)

  let rentCoveredPct: number | null = null
  let rentCoverageCapped = false
  let rentCoverageLabel = 'Pure incremental income'

  if (benchmark.typicalMonthlyRent !== null) {
    const rawPct = (netMonthlyPayout / benchmark.typicalMonthlyRent) * 100
    rentCoveredPct = Math.min(100, Math.round(rawPct))
    rentCoverageCapped = rawPct > 100
    rentCoverageLabel = `${rentCoveredPct}% of typical Khobar monthly rent`
  }

  return {
    benchmark,
    hoursPerWeek,
    monthlyHours,
    hourlyRate,
    monthlyGross,
    commissionRate: COMMISSION_RATE,
    commission,
    renterServiceFeeRate: RENTER_SERVICE_FEE_RATE,
    renterServiceFee,
    netMonthlyPayout,
    typicalMonthlyRent: benchmark.typicalMonthlyRent,
    rentCoveredPct,
    rentCoverageCapped,
    rentCoverageLabel,
  }
}
