/**
 * 360° tours: every sample space has its own tour built from its approved AI-made 360° images
 * (`spaceTours.generated.ts`), plus an example 3D dollhouse for Rakah Warehouse.
 * The spaces are fictional, and every scene says so.
 */
import { SPACE_TOURS } from './spaceTours.generated'

export interface TourHotspot {
  id: string
  pitch: number
  yaw: number
  /** 'scene' links to another scene (floor arrow); 'info' opens the hotspot sheet; 'ai' opens the set-up idea. */
  kind: 'scene' | 'info' | 'ai'
  /** Short label on the hotspot itself, e.g. "Main floor" or "Power". */
  label: string
  /** Scene id for 'scene' hotspots. */
  target?: string
  /** Sheet title and body for 'info' and 'ai' hotspots. */
  title?: string
  text?: string
}

export interface TourScene {
  id: string
  /** Room name, also the floor-plan button label. */
  title: string
  /** Path under public/, relative (the build uses base './'). */
  image: string
  preview: string
  /** Where the camera looks when the scene opens. */
  yaw: number
  pitch: number
  hotspots: TourHotspot[]
  source?: string
  /** Plain description of what the image really shows (alt text for the viewer). */
  alt: string
  /** Floor plan: where the camera stands (plan units) and how yaw maps to the plan. */
  plan?: { x: number; y: number; yawOffset: number }
}

/** A spot on the map, in map order (its number is its place in this list, plus 1). */
export interface PlanRoom {
  sceneId: string
  label: string
}

export type MapShapeKind =
  | 'floor'
  | 'room'
  | 'service'
  | 'upper'
  | 'open'
  | 'shade'
  | 'green'
  | 'water'
  | 'street'
  | 'edge'
  | 'wall'
  | 'opening'

export type MapShape = { kind: MapShapeKind; d: string } | { kind: 'tree'; points: [number, number][] }

export interface GuidedStep {
  scene: string
  yaw: number
  pitch: number
  hfov?: number
  caption: string
  holdMs: number
  ai?: boolean
}

export interface Tour {
  id: string
  spaceIds: string[]
  title: string
  scenes: TourScene[]
  firstScene: string
  plan?: {
    rooms: PlanRoom[]
    shapes?: MapShape[]
  }
  guided?: GuidedStep[]
  honesty?: string
  credit?: string
  model?: {
    src: string
    alt: string
    poster?: string
    ownSpace?: boolean
    orbit?: string
    spots?: Record<string, string>
  }
}

const DOLLHOUSE: Record<string, Tour['model']> = {
  'rakah-warehouse': {
    src: './models/warehouse-dollhouse.glb',
    alt: '3D dollhouse of a warehouse event space: entrance yard, main floor with a stage and tables, and a loading bay',
  },
}

/** Map desktop space IDs whose slug differs from Baraa's generated tour IDs. */
const SPACE_TOUR_ALIAS: Record<string, string> = {
  'olaya-roastery-cafe': 'khobar-quiet-cafe',
}

export const TOURS: Tour[] = SPACE_TOURS.map((tour) => {
  if (tour.model) return tour
  const model = DOLLHOUSE[tour.id]
  return model ? { ...tour, model } : tour
})

export function tourForSpace(spaceId: string): Tour | undefined {
  const lookup = SPACE_TOUR_ALIAS[spaceId] ?? spaceId
  return TOURS.find((tour) => tour.spaceIds.includes(spaceId) || tour.spaceIds.includes(lookup))
}

export function sceneOf(tour: Tour, sceneId: string): TourScene {
  return tour.scenes.find((s) => s.id === sceneId) ?? tour.scenes[0]
}

export function infoHotspots(tour: Tour): { scene: TourScene; hotspot: TourHotspot }[] {
  return tour.scenes.flatMap((scene) =>
    scene.hotspots.filter((h) => h.kind !== 'scene').map((hotspot) => ({ scene, hotspot })),
  )
}

export function spotNumber(tour: Tour, sceneId: string): number {
  const rooms = tour.plan?.rooms
  const i = rooms ? rooms.findIndex((r) => r.sceneId === sceneId) : -1
  return (i >= 0 ? i : tour.scenes.findIndex((s) => s.id === sceneId)) + 1
}

export function planHeading(scene: TourScene, yaw: number): number {
  const deg = yaw + (scene.plan?.yawOffset ?? 0)
  return ((deg % 360) + 360) % 360
}

export const TOUR_CREDIT = '360° images: AI-made concept, fictional space'
export const TOUR_HONESTY = 'AI-made 360° view'
export const tourHonesty = (tour: Tour) => tour.honesty ?? TOUR_HONESTY
export const tourCredit = (tour: Tour) => tour.credit ?? TOUR_CREDIT

const wrapYaw = (yaw: number) => ((((yaw + 180) % 360) + 360) % 360) - 180

export function guidedSteps(tour: Tour): GuidedStep[] {
  if (tour.guided?.length) return tour.guided
  const s = tour.scenes[0]
  return [
    { scene: s.id, yaw: s.yaw, pitch: s.pitch, caption: `${s.title}.`, holdMs: 2400 },
    { scene: s.id, yaw: wrapYaw(s.yaw + 120), pitch: s.pitch, caption: 'Drag to look around. Scroll or pinch to zoom in.', holdMs: 2200 },
    { scene: s.id, yaw: wrapYaw(s.yaw + 240), pitch: s.pitch, caption: `${tourHonesty(tour)}.`, holdMs: 2400 },
  ]
}
