import type { City, EventType, SpaceType } from '../config/business'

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
  vetted: boolean
  permitReady: boolean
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
  /** Sample rating shown with an "example" label; never presented as real reviews. */
  sampleRating: number
  sampleReviewCount: number
  /**
   * Relative paths, e.g. './spaces/rakah-warehouse/1.jpg' (files live in public/spaces/<id>/).
   * Never start with '/': the build uses base './' so it works offline and on GitHub Pages.
   * Empty = branded placeholder.
   */
  photos: string[]
  featured?: boolean
}

export interface AddOn {
  id: 'furniture' | 'lighting' | 'av' | 'cleaning' | 'security'
  name: string
  description: string
  /** Vendor cost before Space Revival's margin. */
  vendorCost: number
  unit: 'booking' | 'hour'
}
