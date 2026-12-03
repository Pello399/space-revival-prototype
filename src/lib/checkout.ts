import { CANCELLATION_TERMS, DEPOSIT_RELEASE_DAYS, type RenterTrack } from '../config/business'
import { formatSAR } from './pricing'

/**
 * Pure checkout helpers for Sprint 3:
 * house rules checklist, mocked SAMA payment methods, waiver clauses, and demo OTP verification.
 */

export interface HouseRule {
  id: string
  title: string
  detail: string
}

export function getHouseRules(capacity: number): HouseRule[] {
  return [
    {
      id: 'no-overnight',
      title: 'No overnight stays',
      detail: 'Daytime and evening bookings only. All guests and crew must leave by the booked end time.',
    },
    {
      id: 'noise-curfew',
      title: 'Respect noise limits and local curfew',
      detail: 'Keep music and sound within neighbourhood limits and switch amplified sound off by 11:00 PM.',
    },
    {
      id: 'guest-capacity',
      title: 'Stay within the guest capacity limit',
      detail: `Maximum ${capacity} guests on site at any time, keeping fire exits clear. No open flames or fireworks indoors.`,
    },
    {
      id: 'leave-tidy',
      title: 'Leave the space clean and as found',
      detail: 'Bag waste, clear event equipment on time, and leave the space in its check-in condition.',
    },
  ]
}

export function allHouseRulesTicked(ticked: Record<string, boolean>, rules: readonly HouseRule[]): boolean {
  return rules.every((rule) => Boolean(ticked[rule.id]))
}

export const PAYMENT_METHOD_IDS = ['mada', 'apple-pay', 'card', 'bank-transfer'] as const
export type PaymentMethodId = (typeof PAYMENT_METHOD_IDS)[number]

export interface PaymentMethod {
  id: PaymentMethodId
  label: string
  subtitle: string
  tracks: readonly RenterTrack[]
}

export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  {
    id: 'mada',
    label: 'mada',
    subtitle: 'Saudi debit card via SAMA-licensed payment partner',
    tracks: ['personal', 'professional'],
  },
  {
    id: 'apple-pay',
    label: 'Apple Pay',
    subtitle: 'Contactless checkout via SAMA-licensed gateway (demo)',
    tracks: ['personal', 'professional'],
  },
  {
    id: 'card',
    label: 'Credit / Debit card',
    subtitle: 'Visa or Mastercard via licensed payment partner',
    tracks: ['personal', 'professional'],
  },
  {
    id: 'bank-transfer',
    label: 'Bank transfer / invoice',
    subtitle: 'ZATCA tax invoice (fee + VAT) or SADAD transfer for companies',
    tracks: ['professional'],
  },
] as const

export function paymentMethodsForTrack(track: RenterTrack): PaymentMethod[] {
  return PAYMENT_METHODS.filter((method) => method.tracks.includes(track))
}

export function paymentMethodLabel(id: PaymentMethodId): string {
  return PAYMENT_METHODS.find((method) => method.id === id)?.label ?? 'mada'
}

export const DEMO_OTP_CODE = '4821'

export interface WaiverClause {
  id: string
  title: string
  summary: string
}

export function getWaiverClauses(
  track: RenterTrack,
  isPublicOrTicketed: boolean,
  depositSAR: number,
): WaiverClause[] {
  const isPro = track === 'professional'
  return [
    {
      id: 'no-overnight',
      title: 'No overnight stays',
      summary:
        'Bookings cover daytime and evening hours only. Overnight stays and sleeping on site are not permitted under this agreement.',
    },
    {
      id: 'deposit-damage',
      title: 'Deposit hold and damage terms',
      summary: isPro
        ? `A refundable security deposit hold of ${formatSAR(depositSAR)} (hold, not a charge) is released within ${DEPOSIT_RELEASE_DAYS} days after clean check-out photos. Damage beyond normal wear is covered from the deposit first, then company insurance, then the booking company.`
        : `A refundable security deposit hold of ${formatSAR(depositSAR)} (hold, not a charge) is released within ${DEPOSIT_RELEASE_DAYS} days after clean check-out photos. Damage beyond normal wear is paid from the deposit hold first, then by the renter.`,
    },
    {
      id: 'cancellation',
      title: 'Cancellation and refund terms',
      summary: `${CANCELLATION_TERMS.join('. ')}.`,
    },
    {
      id: 'permit-responsibility',
      title: 'Permit responsibility',
      summary: isPro
        ? isPublicOrTicketed
          ? 'The organiser and booking company are responsible for obtaining any required GEA permit; authorities decide on approvals. Masa7a provides permit guidance only and never guarantees permits. If a required permit does not clear before the deadline, the venue space fee is refunded.'
          : 'The organiser and booking company are responsible for complying with applicable regulations and permits; authorities decide on approvals. Masa7a provides permit guidance only and never guarantees permits.'
        : 'This gathering must remain private, non-ticketed, and within 150 guests. Masa7a provides permit guidance only and never guarantees permits.',
    },
  ]
}

export function allWaiverClausesTicked(ticked: Record<string, boolean>, clauses: readonly WaiverClause[]): boolean {
  return clauses.every((clause) => Boolean(ticked[clause.id]))
}

export function verifyDemoOtp(code: string): boolean {
  return code.trim() === DEMO_OTP_CODE
}
