import type { City, EventType, SpaceType } from '../config/business'

export interface SaudiFeatures {
  prayerSpace: boolean
  parking: boolean
  separateOrWomenOnly: boolean
  eveningTiming: boolean
  noiseLimitsOk: boolean
  noiseNote: string
}

export interface Space {
  id: string
  /** Always fictional. The UI must show the "Example" badge on every space. */
  name: string
  type: SpaceType
  city: City
  district: string
  sizeSqm: number
  /** Standing / mingling capacity. */
  capacity: number
  pricePerHour: number
  pricePerDay: number
  minHours: number
  /** Licences we have checked. Only spaces with both can be listed and matched (legal check). */
  licences: { municipal: boolean; civilDefense: boolean }
  /** REGA ad licence number shown on the listing (placeholder); null until the listing can go live. */
  regaAdLicence: string | null
  /** Event types this space suits best; drives matching and "why it fits". */
  bestFor: EventType[]
  amenities: string[]
  /** Short, plain description in the brand voice. */
  summary: string
  /** Facts the matcher can quote in "why it fits". */
  highlights: string[]
  indoor: boolean
  airConditioned: boolean
  parkingSpots: number
  saudiFeatures: SaudiFeatures
  /** Sample rating shown with an "example" label; never presented as real reviews. */
  sampleRating: number
  sampleReviewCount: number
  /**
   * Prepared example images, one entry per camera angle. Empty = labelled placeholder.
   * AI-generated concept images, not photos of a real place.
   */
  photos: SpaceAngle[]
  /** Angle used on Home, the Matches slider and the space page hero (default 1). */
  heroAngle?: AngleNumber
  featured?: boolean
}

/** 1 = outside, 2 = main area, 3 = secondary area, 4 = smaller room or detail. */
export type AngleNumber = 1 | 2 | 3 | 4

/**
 * One camera angle of a space.
 *   empty photo  → public/spaces/<id>/empty-<n>.jpg
 *   event preview → public/previews/<id>-<event>-<n>.jpg (same angle, set up for that event)
 * Paths are built in lib/photos.ts and stay relative (the build uses base './').
 */
export interface SpaceAngle {
  n: AngleNumber
  /** Short name of the angle, e.g. "Pool deck". */
  name: string
  /** Alt text for the empty photo. */
  alt: string
  /** Alt text of each concept preview of this angle, by event type. */
  previews: Partial<Record<EventType, string>>
}

export interface AddOn {
  id: 'furniture' | 'lighting' | 'av' | 'cleaning' | 'security'
  name: string
  description: string
  /** Vendor cost before Masa7a's margin. */
  vendorCost: number
  unit: 'booking' | 'hour'
}
