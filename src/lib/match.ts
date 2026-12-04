import { EVENT_TYPE_LABEL, type City, type EventType, type SaudiFilterId } from '../config/business'
import { SPACES } from '../data/spaces'
import type { Space } from '../data/types'
import type { EventBrief } from './journey'
import { isLicensed } from './licences'
import { dayRateIsCheaper, formatSAR, priceBooking } from './pricing'

/**
 * Venue matching (AI feature, alpha version): a transparent rule-based scorer over the
 * sample spaces. No LLM. Matches are always worked out from the brief, never stored.
 */

// ---------------------------------------------------------------------------
// Reading a one-sentence brief ("Rather type it in one sentence?")
// ---------------------------------------------------------------------------

export type ParsedBrief = Pick<EventBrief, 'eventType' | 'guests' | 'city' | 'budgetSAR' | 'hours'>

const CITY_WORDS: [RegExp, City][] = [
  [/\b(?:al[\s-]?)?khobar\b|الخبر/i, 'Al Khobar'],
  [/\bdammam\b|الدمام/i, 'Dammam'],
  [/\bdhahran\b|الظهران/i, 'Dhahran'],
]

/** Checked in order: the first keyword found decides the event type. */
const EVENT_WORDS: [RegExp, EventType][] = [
  [/\bpop[\s-]?up\b/i, 'pop-up'],
  [/\b(?:launch|reveal|unveiling)\b/i, 'product-launch'],
  [/\b(?:activation|brand event)\b/i, 'brand-activation'],
  [/\bhackathon\b/i, 'hackathon'],
  [/\b(?:conference|summit|forum|seminar|symposium)\b/i, 'conference'],
  [/\bcompany gathering\b/i, 'company-gathering'],
  [/\b(?:caf[eé]|quiet[\s-]?hours?)\b/i, 'cafe-quiet-hours'],
  [/\b(?:eid|ramadan|iftar|suhoor)\b/i, 'eid-ramadan'],
  [/\b(?:new[\s-]?baby|baby reception|tamima|aqiqah)\b/i, 'new-baby'],
  [/\bfriends?['’]?\s*(?:get[\s-]?together|gathering)\b/i, 'friends-gathering'],
  [/\bbirthday\b/i, 'birthday-party'],
  [/\b(?:engagement|malka|milcha|milka)\b/i, 'engagement'],
  [/\bgraduation\b/i, 'graduation'],
  [/\bsunset\b/i, 'sunset-dinner'],
  [/\b(?:retreat|team[\s-]?building|team day)\b/i, 'team-retreat'],
  [/\bmeeting\b/i, 'business-meeting'],
  [/\b(?:shoot|photo|photoshoot|video|filming|film)\b/i, 'shoot'],
  [/\b(?:workshop|class|course|training|masterclass)\b/i, 'workshop'],
  [/\b(?:exhibition|expo|gallery|art show|showcase)\b/i, 'exhibition'],
  [/\b(?:offsite|off-site|corporate)\b/i, 'corporate-offsite'],
  [/\b(?:party|gathering|dinner|reunion)\b/i, 'private-gathering'],
]

/** Checks whether a space satisfies all active Saudi event filters. */
export function matchesSaudiFilters(space: Space, filters: readonly SaudiFilterId[] = []): boolean {
  for (const filter of filters) {
    if (filter === 'prayer-space' && !space.saudiFeatures.prayerSpace) return false
    if (filter === 'parking' && !space.saudiFeatures.parking) return false
    if (filter === 'separate-or-women-only' && !space.saudiFeatures.separateOrWomenOnly) return false
    if (filter === 'evening-timing' && !space.saudiFeatures.eveningTiming) return false
    if (filter === 'noise-limits-ok' && !space.saudiFeatures.noiseLimitsOk) return false
  }
  return true
}

const num = (s: string) => Number(s.replace(/,/g, ''))

/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits to ASCII, plus Arabic thousands separator. */
export function normalizeDigits(text: string): string {
  return text
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\u066C/g, ',')
}

/** Pulls event type, guests, city, budget (SAR) and hours out of free text, English or Arabic. */
export function parseBrief(raw: string): ParsedBrief {
  const text = normalizeDigits(raw)
  const guests =
    text.match(/(\d{1,4})\s*(?:guests?|people|persons?|pax|attendees|visitors|ضيف|شخص)/i) ??
    text.match(/\bfor\s+(?:about\s+|around\s+)?(\d{1,4})(?![\d,]|\s*(?:hours?|hrs?|sar\b|riyals?|sr\b|ريال|ساعات|ساعة))/i)
  const budget =
    text.match(/(\d[\d,]*)\s*(?:(?:sar|riyals?|sr)\b|ريال)/i) ?? text.match(/(?:sar|budget(?:\s+of)?)\s*(\d[\d,]*)/i)
  const hours = text.match(/(\d{1,2})\s*(?:hours?|hrs?|ساعات|ساعة)/i)
  return {
    eventType: EVENT_WORDS.find(([re]) => re.test(text))?.[1] ?? null,
    guests: guests ? num(guests[1]) : null,
    city: CITY_WORDS.find(([re]) => re.test(text))?.[1] ?? null,
    budgetSAR: budget ? num(budget[1]) : null,
    hours: hours ? num(hours[1]) : null,
  }
}

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const
export type Weekday = (typeof WEEKDAYS)[number]
export type TimeOfDay = 'morning' | 'afternoon' | 'evening'

export interface BriefExtras {
  weekday: Weekday | null
  timeOfDay: TimeOfDay | null
}

const WEEKDAY_WORDS: [RegExp, Weekday][] = [
  [/\bsun(?:day)?\b|الأحد|الاحد/i, 'Sunday'],
  [/\bmon(?:day)?\b|الإثنين|الاثنين/i, 'Monday'],
  [/\btue(?:s|sday)?\b|الثلاثاء/i, 'Tuesday'],
  [/\bwed(?:nesday)?\b|الأربعاء|الاربعاء/i, 'Wednesday'],
  [/\bthu(?:rs|rsday)?\b|الخميس/i, 'Thursday'],
  [/\bfri(?:day)?\b|الجمعة/i, 'Friday'],
  [/\bsat(?:urday)?\b|السبت/i, 'Saturday'],
]

const TIME_WORDS: [RegExp, TimeOfDay][] = [
  [/\b(?:evening|night|tonight)\b|after (?:maghrib|isha)|مساء|الليل|ليلة/i, 'evening'],
  [/\bafternoon\b|العصر|بعد الظهر/i, 'afternoon'],
  [/\bmorning\b|صباح/i, 'morning'],
]

export function parseBriefExtras(text: string): BriefExtras {
  return {
    weekday: WEEKDAY_WORDS.find(([re]) => re.test(text))?.[1] ?? null,
    timeOfDay: TIME_WORDS.find(([re]) => re.test(text))?.[1] ?? null,
  }
}

/** The brief the matcher uses: fields the renter chose win; free text fills the gaps. */
export function effectiveBrief(brief: EventBrief): ParsedBrief & Pick<EventBrief, 'date'> {
  const parsed = parseBrief(brief.freeText)
  return {
    eventType: brief.eventType ?? parsed.eventType,
    guests: brief.guests ?? parsed.guests,
    city: brief.city ?? parsed.city,
    budgetSAR: brief.budgetSAR ?? parsed.budgetSAR,
    hours: brief.hours ?? parsed.hours,
    date: brief.date,
  }
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

export type CriterionKey = 'guests' | 'event' | 'city' | 'budget'
export const CRITERIA: readonly CriterionKey[] = ['guests', 'event', 'city', 'budget']

export interface Criterion {
  key: CriterionKey
  /** True = met, false = not met, null = the brief did not ask about it. */
  met: boolean | null
  label: string
  detail?: string
}

export interface Match {
  space: Space
  score: number
  /** How the "for your event" price is worked out. */
  unit: 'hour' | 'day'
  quantity: number
  /** Renter total incl. VAT, from lib/pricing.ts. */
  total: number
  withinBudget: boolean | null
  /** Match score shown with the AI tag: points scored out of the points the brief makes possible. Null for an empty brief. */
  matchPercent: number | null
  /** "Why it fits": guests, a highlight, location, price. */
  reasons: string[]
  /** Structured per-criterion check for the 4-segment fit ring. */
  criteria: Criterion[]
  extras: string[]
}

export const MAX_MATCHES = 5
/** Matches scoring more than this far below the best one are not worth showing. */
export const MAX_SCORE_GAP = 4
/** A space more than this many times the guest count feels empty. */
const ROOMY_FACTOR = 3
/** Months (1-12) when indoor, air-conditioned spaces get a bonus. */
const HOT_MONTHS = [5, 6, 7, 8, 9]

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const pluralLabel = (label: string) =>
  /(?:ch|sh|x)$/.test(label) ? `${label}es` : /[^aeiou]y$/.test(label) ? `${label.slice(0, -1)}ies` : /s$/.test(label) ? label : `${label}s`

function scoreSpace(space: Space, b: ReturnType<typeof effectiveBrief>): Match | null {
  if (b.guests !== null && b.guests > space.capacity) return null

  const hours = Math.max(space.minHours, Math.ceil(b.hours ?? 0))
  const byDay = dayRateIsCheaper(space, hours)
  const unit = byDay ? 'day' : 'hour'
  const quantity = byDay ? 1 : hours
  const total = priceBooking({ space, unit, quantity, addOnIds: [] }).total
  const withinBudget = b.budgetSAR === null ? null : total <= b.budgetSAR
  const roomy = b.guests !== null && space.capacity > b.guests * ROOMY_FACTOR
  const month = b.date ? Number(b.date.slice(5, 7)) : null

  let score = 0
  if (b.guests !== null) score += roomy ? 2 : 3
  if (b.eventType && space.bestFor.includes(b.eventType)) score += 3
  if (b.city && space.city === b.city) score += 2
  if (withinBudget === true) score += 2
  if (withinBudget === false) score -= 2
  const hotMonth = month !== null && HOT_MONTHS.includes(month)
  if (hotMonth && space.indoor && space.airConditioned) score += 1
  const possible = (b.guests !== null ? 3 : 0) + (b.eventType ? 3 : 0) + (b.city ? 2 : 0) + (b.budgetSAR !== null ? 2 : 0) + (hotMonth ? 1 : 0)
  const matchPercent = possible === 0 ? null : Math.max(0, Math.min(100, Math.round((score / possible) * 100)))

  const duration = byDay ? 'a full day' : plural(hours, 'hour')
  const reasons = [
    b.guests === null
      ? `Up to ${space.capacity} guests`
      : `Fits ${b.guests} guests${roomy ? '' : ' with room to move'} (up to ${space.capacity})`,
    space.highlights[0],
    b.city && space.city !== b.city ? `In ${space.city}, not ${b.city.replace('Al ', '')}` : `In ${space.district}, ${space.city}`,
    withinBudget === null
      ? `${formatSAR(total)} for ${duration} incl. VAT`
      : withinBudget
        ? `Within budget: ${formatSAR(total)} for ${duration} incl. VAT`
        : `Over budget by ${formatSAR(total - b.budgetSAR!)}`,
  ]

  const eventLabel = b.eventType ? EVENT_TYPE_LABEL[b.eventType].toLowerCase() : null
  const suits = b.eventType !== null && space.bestFor.includes(b.eventType)
  const bestFor = space.bestFor.slice(0, 2).map((e) => EVENT_TYPE_LABEL[e].toLowerCase()).join(' and ')
  const criteria: Criterion[] = [
    {
      key: 'guests',
      met: b.guests === null ? null : true,
      label: b.guests === null ? `Holds up to ${space.capacity} guests` : `Fits ${b.guests} guests (up to ${space.capacity})`,
      detail: roomy ? 'Roomy for this group, so it may feel empty' : undefined,
    },
    {
      key: 'event',
      met: eventLabel === null ? null : suits,
      label: eventLabel === null ? `Good for ${bestFor}` : suits ? `Good for ${pluralLabel(eventLabel)}` : `Not listed for ${pluralLabel(eventLabel)}`,
      detail: eventLabel !== null && !suits ? `Best for ${bestFor}` : undefined,
    },
    {
      key: 'city',
      met: b.city === null ? null : space.city === b.city,
      label: b.city && space.city !== b.city ? `In ${space.city}, not ${b.city}` : `In ${space.district}, ${space.city}`,
    },
    {
      key: 'budget',
      met: withinBudget,
      label:
        withinBudget === null
          ? `${formatSAR(total)} for ${duration}`
          : withinBudget
            ? `Within ${formatSAR(b.budgetSAR!)}`
            : `Over budget by ${formatSAR(total - b.budgetSAR!)}`,
      detail: `${formatSAR(total)} for ${duration} incl. VAT`,
    },
  ]
  const extras = hotMonth && space.indoor && space.airConditioned ? ['Indoor and air-conditioned, useful in the hot months'] : []

  return { space, score, unit, quantity, total, withinBudget, matchPercent, reasons, criteria, extras }
}

/**
 * Best spaces for a brief, best first (up to MAX_MATCHES). Only licensed spaces are matched
 * (municipal licence + Civil Defense, legal check). Spaces too small for the guests are left out,
 * and so are weak matches more than MAX_SCORE_GAP points behind the best one.
 * Ties go to featured spaces, then the roomier space, then the lower price.
 */
export function matchSpaces(brief: EventBrief, spaces: Space[] = SPACES): Match[] {
  const b = effectiveBrief(brief)
  const filters = brief.filters ?? []
  const ranked = spaces
    .filter(isLicensed)
    .filter((s) => matchesSaudiFilters(s, filters))
    .map((s) => scoreSpace(s, b))
    .filter((m): m is Match => m !== null)
    .sort(
      (x, y) =>
        y.score - x.score ||
        Number(!!y.space.featured) - Number(!!x.space.featured) ||
        y.space.capacity - x.space.capacity ||
        x.total - y.total,
    )
  const best = ranked[0]?.score ?? 0
  return ranked.filter((m) => m.score >= best - MAX_SCORE_GAP).slice(0, MAX_MATCHES)
}

/** Real rule-based matching counts shown in ThinkingSteps. */
export function matchStats(brief: EventBrief, spaces: Space[] = SPACES) {
  const b = effectiveBrief(brief)
  const licensed = spaces.filter(isLicensed)
  return {
    details: [b.eventType, b.guests, b.city, b.budgetSAR, b.hours].filter((v) => v !== null).length,
    checked: spaces.length,
    licensed: licensed.length,
    tooSmall: b.guests === null ? 0 : licensed.filter((s) => s.capacity < b.guests!).length,
    ranked: matchSpaces(brief, spaces).length,
  }
}
