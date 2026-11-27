import type { AddOn } from './types'

/** Sample vendor prices in SAR. Space Revival's margin is added in lib/pricing.ts. */
export const ADDONS: AddOn[] = [
  { id: 'furniture', name: 'Furniture', description: 'Lounge set, 30 chairs, 4 high tables', vendorCost: 480, unit: 'booking' },
  { id: 'lighting', name: 'Lighting', description: 'Warm wash lights and 2 feature spots', vendorCost: 360, unit: 'booking' },
  { id: 'av', name: 'AV', description: 'Speaker pair, 2 mics, projector and screen', vendorCost: 440, unit: 'booking' },
  { id: 'cleaning', name: 'Cleaning', description: 'Before and after the event', vendorCost: 240, unit: 'booking' },
  { id: 'security', name: 'Security', description: 'One licensed guard', vendorCost: 64, unit: 'hour' },
]
