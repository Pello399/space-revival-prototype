/**
 * Pure business logic and fictional demo constants for the Owner onboarding flow
 * (Step 2: Verify identity & licences, Step 6: Payouts & agreement, Step 7: Listing live).
 */

export type OwnerType = 'individual' | 'company'
export type RightToRentType = 'sak' | 'ejar'

export interface OwnerDocs {
  sak?: string
  ejar?: string
  landlordConsent?: string
  balady?: string
  civilDefense?: string
}

export const OWNER_EXAMPLE_NAFATH = {
  name: 'Khalid Al-Dossary',
  idMasked: '1•••••••64',
  mobileMasked: '05• ••• ••88',
  code: '53',
  companyRole: 'Authorised manager on CR',
} as const

export const OWNER_EXAMPLE_DOCS: Required<OwnerDocs> = {
  sak: 'sak-title-deed-7421-demo.pdf',
  ejar: 'ejar-lease-contract-demo.pdf',
  landlordConsent: 'landlord-written-consent-demo.pdf',
  balady: 'balady-municipal-licence-demo.pdf',
  civilDefense: 'civil-defense-approval-demo.pdf',
}

export const OWNER_VISIT_SLOTS = [
  'Morning (09:00 – 12:00)',
  'Afternoon (13:00 – 16:00)',
  'Late afternoon (16:00 – 18:00)',
] as const

export interface OwnerHouseRule {
  id: string
  title: string
  detail: string
}

export const OWNER_HOUSE_RULES: readonly OwnerHouseRule[] = [
  {
    id: 'no-overnight',
    title: 'No overnight stays',
    detail: 'Daytime and evening bookings only. Renters and crew must clear the space by the booked end time.',
  },
  {
    id: 'noise-curfew',
    title: 'Noise limits and local curfew',
    detail: 'Amplified sound ends by 11:00 PM in line with neighbourhood rules.',
  },
  {
    id: 'capacity-safety',
    title: 'Capacity and fire safety',
    detail: 'Fire exits stay clear and guest numbers stay within the Civil Defense limit.',
  },
  {
    id: 'active-licences',
    title: 'Valid Balady and Civil Defense licences',
    detail: 'Keep municipal and Civil Defense approvals current and notify Masa7a immediately if any status changes.',
  },
] as const

export const OWNER_EXAMPLE_IBAN = 'SA03 8000 0000 6080 1016 7519'
export const OWNER_EXAMPLE_VAT = '310123456700003'

/** Validates a Saudi IBAN (SA followed by 22 digits, spaces ignored). */
export function validateIban(raw: string): boolean {
  const cleaned = raw.replace(/\s+/g, '').toUpperCase()
  return /^SA\d{22}$/.test(cleaned)
}

/** Masks an IBAN for display on confirmation cards, keeping SA prefix and last 4 digits. */
export function maskIban(raw: string): string {
  const cleaned = raw.replace(/\s+/g, '').toUpperCase()
  if (cleaned.length < 8) return 'SA•• •••• •••• ••••'
  return `SA•• •••• •••• ${cleaned.slice(-4)}`
}

export interface OwnerAgreementClause {
  id: string
  title: string
  summary: string
}

export function getOwnerAgreementClauses(commissionPct: number): OwnerAgreementClause[] {
  return [
    {
      id: 'commission',
      title: `Commission: ${commissionPct}% per booking (locked rate)`,
      summary: `Listing and photography stay free. Masa7a takes ${commissionPct}% of each confirmed booking's space fee; add-ons and VAT on the renter service fee are handled separately.`,
    },
    {
      id: 'licences-safety',
      title: 'Valid licences and building safety',
      summary: 'You confirm your municipal (Balady) licence and Civil Defense approval are active, the building structure and safety systems are maintained, and you will report any change immediately.',
    },
    {
      id: 'no-overnight',
      title: 'No overnight stays at launch',
      summary: 'Bookings are daytime and evening only. Overnight stays and sleeping on site are not allowed under this agreement.',
    },
    {
      id: 'damage-payout',
      title: 'Split payouts and damage handling',
      summary: 'A SAMA-licensed payment partner handles split payouts 3 days after each event. Damage beyond normal wear is claimed from the renter deposit hold first, then insurance.',
    },
    {
      id: 'rega-authority',
      title: 'REGA listing authorisation',
      summary: 'You authorise Masa7a to display this space and its placeholder REGA ad licence number under Masa7a\'s REGA FAL platform framework.',
    },
  ]
}

export function makeExampleRegaLicence(seed = 4821): string {
  const suffix = String(Math.abs(Math.floor(seed)) % 9000 + 1000)
  return `7200 ${suffix}`
}

export function defaultVisitDate(baseIso?: string): string {
  const base = baseIso ? new Date(`${baseIso}T00:00:00Z`) : new Date()
  base.setUTCDate(base.getUTCDate() + 3)
  return base.toISOString().slice(0, 10)
}

export function tomorrowIso(baseIso?: string): string {
  const base = baseIso ? new Date(`${baseIso}T00:00:00Z`) : new Date()
  base.setUTCDate(base.getUTCDate() + 1)
  return base.toISOString().slice(0, 10)
}

export const EXAMPLE_FIRST_REQUEST = {
  renter: 'Bright Lane Marketing Co.',
  track: 'Professional',
  event: 'Product launch',
  guests: 80,
  date: '2026-12-10',
  duration: '4 hours',
  permitStatus: 'Private corporate event — no GEA permit needed',
} as const
