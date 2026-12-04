import { EVENT_TYPE_LABEL } from '../config/business'
import type { EventBrief } from './journey'
import { effectiveBrief, parseBriefExtras, type BriefExtras } from './match'
import { formatSAR } from './pricing'

export type BriefChipKey = 'event' | 'guests' | 'city' | 'budget' | 'hours' | 'when'

export interface BriefChip {
  key: BriefChipKey
  value: string | null
  name: string
  edited: boolean
}

const NAMES: Record<BriefChipKey, string> = {
  event: 'Event',
  guests: 'Guests',
  city: 'City',
  budget: 'Budget',
  hours: 'Hours',
  when: 'When',
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function whenText(extras: BriefExtras): string | null {
  const parts = [extras.weekday, extras.timeOfDay].filter(Boolean) as string[]
  return parts.length ? cap(parts.join(' ')) : null
}

/** Ordered chips under the Describe composer: Event · Guests · City · Budget · Hours (+ When). */
export function briefChips(brief: EventBrief): BriefChip[] {
  const b = effectiveBrief(brief)
  const when = whenText(parseBriefExtras(brief.freeText))
  const chip = (key: BriefChipKey, value: string | null, edited: boolean): BriefChip => ({ key, value, name: NAMES[key], edited })
  const chips = [
    chip('event', b.eventType && EVENT_TYPE_LABEL[b.eventType], brief.eventType !== null),
    chip('guests', b.guests !== null ? `${b.guests} guests` : null, brief.guests !== null),
    chip('city', b.city, brief.city !== null),
    chip('budget', b.budgetSAR !== null ? `Up to ${formatSAR(b.budgetSAR)}` : null, brief.budgetSAR !== null),
    chip('hours', b.hours !== null ? `${b.hours} hours` : null, brief.hours !== null),
  ]
  if (when) chips.push(chip('when', when, false))
  return chips
}

export const foundCount = (chips: BriefChip[]) => chips.filter((c) => c.value !== null).length

export function briefStatus(chips: BriefChip[]): string {
  const found = chips.filter((c) => c.value).map((c) => c.value!.toLowerCase())
  const missing = chips.filter((c) => !c.value).map((c) => c.name.toLowerCase())
  if (!found.length) return 'Nothing understood yet.'
  return `Understood: ${found.join(', ')}.${missing.length ? ` Missing: ${missing.join(', ')}.` : ''}`
}

export function briefSummary(brief: EventBrief): string {
  const b = effectiveBrief(brief)
  const event = b.eventType ? EVENT_TYPE_LABEL[b.eventType].toLowerCase() : null
  const article = event && /^[aeiou]/.test(event) ? 'an' : 'a'
  let line = event ? `Looking for ${article} ${event} venue` : 'Looking for a venue'
  if (b.guests !== null) line += ` for ${b.guests} guests`
  if (b.city) line += ` in ${b.city}`
  if (b.budgetSAR !== null) line += `, up to ${formatSAR(b.budgetSAR)}`
  if (b.hours !== null) line += `, ${b.hours} hours`
  return `${line}.`
}
