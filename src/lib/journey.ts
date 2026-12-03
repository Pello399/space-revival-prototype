import {
  CITIES,
  EVENT_TYPES,
  PERSONAL_MAX_GUESTS,
  SAUDI_FILTER_IDS,
  SPACE_TYPES,
  type BookingUnit,
  type City,
  type EventType,
  type RenterTrack,
  type SaudiFilterId,
  type SpaceType,
} from '../config/business'
import { ADDONS } from '../data/addons'
import { getSpace } from '../data/spaces'
import type { AddOn } from '../data/types'
import { resolveTrack, type CompanyInfo } from './bookingTrack'
import { PAYMENT_METHOD_IDS, type PaymentMethodId } from './checkout'
import type { OwnerDocs, OwnerType, RightToRentType } from './ownerOnboarding'
import { priceBooking, validateBooking, type PriceBreakdown } from './pricing'

/**
 * Shared state for the renter journey (Describe → Matches → Space → Book → Confirmation)
 * and the owner journey (List → Price → Availability → Earnings).
 *
 * Only inputs are stored. Anything that can be worked out from them (matches from the
 * brief, the price from the booking) is derived when a screen renders, so editing the
 * brief or the sample data can never leave stale results behind.
 */

/** What the renter told us on /find. Every structured field is optional; free text may carry the rest. */
export interface EventBrief {
  eventType: EventType | null
  guests: number | null
  city: City | null
  /** 'YYYY-MM-DD' */
  date: string | null
  budgetSAR: number | null
  hours: number | null
  freeText: string
  filters?: SaudiFilterId[]
}

/** The booking being put together on /book/:id. Its space is the one the renter chose. */
export interface BookingDraft {
  spaceId: string
  unit: BookingUnit
  /** Whole hours when unit = 'hour', whole days when unit = 'day'. */
  quantity: number
  /** 'YYYY-MM-DD' */
  date: string | null
  addOnIds: AddOn['id'][]
  /** Track chosen by the renter (auto-switch to Professional applies if public, ticketed, or > 150 guests). */
  track: RenterTrack
  isPublic: boolean | null
  isTicketed: boolean | null
  guests: number | null
  pdplConsent: boolean
  nafathVerified: boolean
  company: CompanyInfo | null
  paymentMethod: PaymentMethodId
  signatoryName: string
  signatoryTitle: string
  waiverSignedAt: string | null
}

/** A booking the renter confirmed. Fake: nothing is sent anywhere. */
export interface ConfirmedBooking extends BookingDraft {
  /** Fake reference shown on /confirmation, e.g. 'MS7-4821'. */
  reference: string
  /** ISO timestamp. */
  confirmedAt: string
}

/** The space an owner lists on /owner/list, then verifies, prices, schedules, and publishes. Fake: nothing is sent. */
export interface OwnerListing {
  name: string
  type: SpaceType
  city: City
  district: string
  sizeSqm: number
  capacity: number | null
  availableFor: EventType[]
  /** Photos stay on the device as previews; only the count is kept. */
  photoCount: number
  /** The rates the owner accepted on /owner/price; null until then. */
  pricePerHour: number | null
  pricePerDay: number | null
  /** 'YYYY-MM-DD' dates the owner closed on /owner/availability. */
  blockedDates: string[]
  ownerType?: OwnerType
  pdplConsent?: boolean
  nafathVerified?: boolean
  company?: CompanyInfo | null
  rightToRentType?: RightToRentType
  docs?: OwnerDocs
  visitDate?: string | null
  visitSlot?: string
  houseRulesConfirmed?: boolean
  iban?: string
  accountHolder?: string
  vatNumber?: string
  agreementSignedAt?: string | null
  regaAdLicence?: string | null
  publishedAt?: string | null
}

export interface JourneyState {
  brief: EventBrief | null
  draft: BookingDraft | null
  confirmed: ConfirmedBooking | null
  listing: OwnerListing | null
}

export type JourneyAction =
  | { type: 'setBrief'; brief: EventBrief }
  | { type: 'selectSpace'; spaceId: string }
  | { type: 'updateDraft'; patch: Partial<Omit<BookingDraft, 'spaceId'>> }
  /** `reference` and `confirmedAt` come from the caller so the reducer stays pure. */
  | { type: 'confirm'; reference: string; confirmedAt: string }
  /** Starts (or replaces) the owner's listing; price and blocked dates start empty. */
  | { type: 'setListing'; listing: Omit<OwnerListing, 'pricePerHour' | 'pricePerDay' | 'blockedDates'> }
  | { type: 'updateListing'; patch: Partial<OwnerListing> }
  | { type: 'setOwnerPrice'; pricePerHour: number; pricePerDay: number }
  | { type: 'toggleBlocked'; date: string }
  | { type: 'reset' }

export const INITIAL_JOURNEY: JourneyState = { brief: null, draft: null, confirmed: null, listing: null }

export const EMPTY_BRIEF: EventBrief = {
  eventType: null,
  guests: null,
  city: null,
  date: null,
  budgetSAR: null,
  hours: null,
  freeText: '',
  filters: [],
}

export function journeyReducer(state: JourneyState, action: JourneyAction): JourneyState {
  switch (action.type) {
    case 'setBrief':
      return { ...state, brief: action.brief }

    case 'selectSpace': {
      const space = getSpace(action.spaceId)
      if (!space) return state
      // Coming back to the same space keeps the renter's choices.
      if (state.draft?.spaceId === space.id) return state
      const briefHours = state.brief?.hours
      const quantity =
        briefHours != null && Number.isInteger(briefHours) && briefHours >= space.minHours ? briefHours : space.minHours
      const briefGuests = state.brief?.guests ?? null
      const track: RenterTrack = briefGuests !== null && briefGuests > PERSONAL_MAX_GUESTS ? 'professional' : 'personal'
      return {
        ...state,
        draft: {
          spaceId: space.id,
          unit: 'hour',
          quantity,
          date: state.brief?.date ?? null,
          addOnIds: [],
          track,
          isPublic: null,
          isTicketed: null,
          guests: briefGuests,
          pdplConsent: false,
          nafathVerified: false,
          company: null,
          paymentMethod: 'mada',
          signatoryName: '',
          signatoryTitle: '',
          waiverSignedAt: null,
        },
      }
    }

    case 'updateDraft':
      if (!state.draft) return state
      return { ...state, draft: { ...state.draft, ...action.patch } }

    case 'confirm': {
      const { draft } = state
      if (!draft) return state
      const space = getSpace(draft.spaceId)
      if (!space || validateBooking(space, draft.unit, draft.quantity)) return state
      const guests = draft.guests ?? state.brief?.guests ?? null
      const resolved = resolveTrack({
        chosenTrack: draft.track,
        isPublic: Boolean(draft.isPublic),
        isTicketed: Boolean(draft.isTicketed),
        guests,
      })
      return {
        ...state,
        draft: null,
        confirmed: {
          ...draft,
          track: resolved.effectiveTrack,
          guests,
          addOnIds: [...draft.addOnIds],
          waiverSignedAt: draft.waiverSignedAt ?? action.confirmedAt,
          reference: action.reference,
          confirmedAt: action.confirmedAt,
        },
      }
    }

    case 'setListing':
      return { ...state, listing: { ...action.listing, availableFor: [...action.listing.availableFor], pricePerHour: null, pricePerDay: null, blockedDates: [] } }

    case 'updateListing':
      if (!state.listing) return state
      return {
        ...state,
        listing: {
          ...state.listing,
          ...action.patch,
          availableFor: action.patch.availableFor ? [...action.patch.availableFor] : state.listing.availableFor,
          blockedDates: action.patch.blockedDates ? [...action.patch.blockedDates] : state.listing.blockedDates,
          docs: action.patch.docs ? { ...action.patch.docs } : state.listing.docs,
        },
      }

    case 'setOwnerPrice':
      if (!state.listing || !(action.pricePerHour > 0) || !(action.pricePerDay > 0)) return state
      return { ...state, listing: { ...state.listing, pricePerHour: action.pricePerHour, pricePerDay: action.pricePerDay } }

    case 'toggleBlocked': {
      if (!state.listing || !isDate(action.date)) return state
      const blocked = state.listing.blockedDates
      const blockedDates = blocked.includes(action.date) ? blocked.filter((d) => d !== action.date) : [...blocked, action.date].sort()
      return { ...state, listing: { ...state.listing, blockedDates } }
    }

    case 'reset':
      return INITIAL_JOURNEY
  }
}

/** Fake booking reference, e.g. 'MS7-4821'. Pass a seeded `random` in tests. */
export function makeReference(random: () => number = Math.random): string {
  return `MS7-${1000 + Math.floor(random() * 9000)}`
}

/** Price of a confirmed booking, worked out from its inputs (never stored). */
export function confirmedBreakdown(booking: ConfirmedBooking): PriceBreakdown {
  const space = getSpace(booking.spaceId)
  if (!space) throw new Error(`Unknown space ${booking.spaceId}`)
  return priceBooking({
    space,
    unit: booking.unit,
    quantity: booking.quantity,
    addOnIds: booking.addOnIds,
    track: booking.track,
  })
}

// ---------------------------------------------------------------------------
// Persistence: sessionStorage, so a refresh mid-demo keeps progress and a new
// tab starts clean. Bump the key when the shape changes; old data is ignored.
// ---------------------------------------------------------------------------

export const STORAGE_KEY = 'sr-journey-v1'

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** Reads saved progress. Missing, corrupt or blocked storage all give a fresh journey. */
export function loadJourney(storage: StorageLike | undefined): JourneyState {
  if (!storage) return INITIAL_JOURNEY
  try {
    const raw = storage.getItem(STORAGE_KEY)
    return raw ? sanitizeJourney(JSON.parse(raw)) : INITIAL_JOURNEY
  } catch {
    return INITIAL_JOURNEY
  }
}

/** Saves progress; an empty journey removes the key. Never throws (private mode, quota). */
export function saveJourney(storage: StorageLike | undefined, state: JourneyState): void {
  if (!storage) return
  try {
    if (!state.brief && !state.draft && !state.confirmed && !state.listing) storage.removeItem(STORAGE_KEY)
    else storage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage unavailable: the demo still works, it just won't survive a refresh.
  }
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const positive = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null)
const oneOf = <T extends string>(list: readonly T[], v: unknown): T | null =>
  typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : null
const ADDON_IDS = ADDONS.map((a) => a.id)
const addOnIds = (v: unknown): AddOn['id'][] =>
  Array.isArray(v) ? [...new Set(v.map((id) => oneOf(ADDON_IDS, id)).filter((id) => id !== null))] : []

function sanitizeBrief(v: unknown): EventBrief | null {
  if (!isObj(v)) return null
  return {
    eventType: oneOf(EVENT_TYPES, v.eventType),
    guests: positive(v.guests),
    city: oneOf(CITIES, v.city),
    date: isDate(v.date) ? v.date : null,
    budgetSAR: positive(v.budgetSAR),
    hours: positive(v.hours),
    freeText: typeof v.freeText === 'string' ? v.freeText : '',
    filters: Array.isArray(v.filters)
      ? [...new Set(v.filters.map((f) => oneOf(SAUDI_FILTER_IDS, f)).filter((f): f is SaudiFilterId => f !== null))]
      : [],
  }
}

const boolOrNull = (v: unknown): boolean | null => (typeof v === 'boolean' ? v : null)

function sanitizeCompany(v: unknown): CompanyInfo | null {
  if (!isObj(v)) return null
  if (typeof v.crNumber !== 'string' || typeof v.name !== 'string' || typeof v.vatNumber !== 'string') return null
  return {
    crNumber: v.crNumber,
    name: v.name,
    vatNumber: v.vatNumber,
    status: typeof v.status === 'string' ? v.status : 'Active',
    expiry: typeof v.expiry === 'string' ? v.expiry : '',
    address: typeof v.address === 'string' ? v.address : '',
    signatory: typeof v.signatory === 'string' ? v.signatory : '',
  }
}

/** Drops the draft if its space no longer exists; repairs anything else. */
function sanitizeDraft(v: unknown): BookingDraft | null {
  if (!isObj(v) || typeof v.spaceId !== 'string') return null
  const space = getSpace(v.spaceId)
  if (!space) return null
  const unit = oneOf(['hour', 'day'] as const, v.unit) ?? 'hour'
  const q = positive(v.quantity)
  const quantity = q !== null && !validateBooking(space, unit, q) ? q : unit === 'hour' ? space.minHours : 1
  return {
    spaceId: space.id,
    unit,
    quantity,
    date: isDate(v.date) ? v.date : null,
    addOnIds: addOnIds(v.addOnIds),
    track: oneOf(['personal', 'professional'] as const, v.track) ?? 'personal',
    isPublic: boolOrNull(v.isPublic),
    isTicketed: boolOrNull(v.isTicketed),
    guests: positive(v.guests),
    pdplConsent: Boolean(v.pdplConsent),
    nafathVerified: Boolean(v.nafathVerified),
    company: sanitizeCompany(v.company),
    paymentMethod: oneOf(PAYMENT_METHOD_IDS, v.paymentMethod) ?? 'mada',
    signatoryName: typeof v.signatoryName === 'string' ? v.signatoryName : '',
    signatoryTitle: typeof v.signatoryTitle === 'string' ? v.signatoryTitle : '',
    waiverSignedAt: typeof v.waiverSignedAt === 'string' ? v.waiverSignedAt : null,
  }
}

/** A confirmed booking is all-or-nothing: if any part is off, it's dropped. */
function sanitizeConfirmed(v: unknown): ConfirmedBooking | null {
  if (!isObj(v) || typeof v.reference !== 'string' || typeof v.confirmedAt !== 'string') return null
  if (typeof v.spaceId !== 'string') return null
  const space = getSpace(v.spaceId)
  const unit = oneOf(['hour', 'day'] as const, v.unit)
  if (!space || !unit || typeof v.quantity !== 'number' || validateBooking(space, unit, v.quantity)) return null
  return {
    spaceId: space.id,
    unit,
    quantity: v.quantity,
    date: isDate(v.date) ? v.date : null,
    addOnIds: addOnIds(v.addOnIds),
    track: oneOf(['personal', 'professional'] as const, v.track) ?? 'personal',
    isPublic: boolOrNull(v.isPublic),
    isTicketed: boolOrNull(v.isTicketed),
    guests: positive(v.guests),
    pdplConsent: Boolean(v.pdplConsent),
    nafathVerified: Boolean(v.nafathVerified),
    company: sanitizeCompany(v.company),
    paymentMethod: oneOf(PAYMENT_METHOD_IDS, v.paymentMethod) ?? 'mada',
    signatoryName: typeof v.signatoryName === 'string' ? v.signatoryName : '',
    signatoryTitle: typeof v.signatoryTitle === 'string' ? v.signatoryTitle : '',
    waiverSignedAt: typeof v.waiverSignedAt === 'string' ? v.waiverSignedAt : null,
    reference: v.reference,
    confirmedAt: v.confirmedAt,
  }
}

function sanitizeDocs(v: unknown): OwnerDocs | undefined {
  if (!isObj(v)) return undefined
  const docs: OwnerDocs = {}
  if (typeof v.sak === 'string') docs.sak = v.sak
  if (typeof v.ejar === 'string') docs.ejar = v.ejar
  if (typeof v.landlordConsent === 'string') docs.landlordConsent = v.landlordConsent
  if (typeof v.balady === 'string') docs.balady = v.balady
  if (typeof v.civilDefense === 'string') docs.civilDefense = v.civilDefense
  return docs
}

/** A listing needs a type, a city and a size; anything else is repaired. */
function sanitizeListing(v: unknown): OwnerListing | null {
  if (!isObj(v)) return null
  const type = oneOf(SPACE_TYPES, v.type)
  const city = oneOf(CITIES, v.city)
  const sizeSqm = positive(v.sizeSqm)
  if (!type || !city || !sizeSqm) return null
  const hour = positive(v.pricePerHour)
  const day = positive(v.pricePerDay)
  const ownerType = oneOf(['individual', 'company'] as const, v.ownerType)
  const rightToRentType = oneOf(['sak', 'ejar'] as const, v.rightToRentType)
  return {
    name: typeof v.name === 'string' ? v.name : '',
    type,
    city,
    district: typeof v.district === 'string' ? v.district : '',
    sizeSqm,
    capacity: positive(v.capacity),
    availableFor: Array.isArray(v.availableFor) ? [...new Set(v.availableFor.map((e) => oneOf(EVENT_TYPES, e)).filter((e) => e !== null))] : [],
    photoCount: positive(v.photoCount) ?? 0,
    pricePerHour: hour && day ? hour : null,
    pricePerDay: hour && day ? day : null,
    blockedDates: Array.isArray(v.blockedDates) ? [...new Set(v.blockedDates.filter(isDate))].sort() : [],
    ...(ownerType ? { ownerType } : {}),
    ...(typeof v.pdplConsent === 'boolean' ? { pdplConsent: v.pdplConsent } : {}),
    ...(typeof v.nafathVerified === 'boolean' ? { nafathVerified: v.nafathVerified } : {}),
    ...(v.company !== undefined ? { company: sanitizeCompany(v.company) } : {}),
    ...(rightToRentType ? { rightToRentType } : {}),
    ...(v.docs !== undefined ? { docs: sanitizeDocs(v.docs) } : {}),
    ...(v.visitDate !== undefined ? { visitDate: isDate(v.visitDate) ? v.visitDate : null } : {}),
    ...(typeof v.visitSlot === 'string' ? { visitSlot: v.visitSlot } : {}),
    ...(typeof v.houseRulesConfirmed === 'boolean' ? { houseRulesConfirmed: v.houseRulesConfirmed } : {}),
    ...(typeof v.iban === 'string' ? { iban: v.iban } : {}),
    ...(typeof v.accountHolder === 'string' ? { accountHolder: v.accountHolder } : {}),
    ...(typeof v.vatNumber === 'string' ? { vatNumber: v.vatNumber } : {}),
    ...(v.agreementSignedAt !== undefined ? { agreementSignedAt: typeof v.agreementSignedAt === 'string' ? v.agreementSignedAt : null } : {}),
    ...(v.regaAdLicence !== undefined ? { regaAdLicence: typeof v.regaAdLicence === 'string' ? v.regaAdLicence : null } : {}),
    ...(v.publishedAt !== undefined ? { publishedAt: typeof v.publishedAt === 'string' ? v.publishedAt : null } : {}),
  }
}

export function sanitizeJourney(v: unknown): JourneyState {
  if (!isObj(v)) return INITIAL_JOURNEY
  return {
    brief: sanitizeBrief(v.brief),
    draft: sanitizeDraft(v.draft),
    confirmed: sanitizeConfirmed(v.confirmed),
    listing: sanitizeListing(v.listing),
  }
}
