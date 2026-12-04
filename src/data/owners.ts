import { OWNERS, SPACE_OWNER } from './owners.generated'
import { getSpace } from './spaces'
import type { Space } from './types'
import type { Owner } from './ownerTypes'

export type { Owner }

const SPACE_OWNER_ALIAS: Record<string, string> = {
  'olaya-roastery-cafe': 'khobar-quiet-cafe',
  'khobar-quiet-cafe': 'olaya-roastery-cafe',
}

export function ownerById(id: string): Owner | undefined {
  return OWNERS.find((o) => o.id === id)
}

export function ownerOfSpace(spaceId: string): Owner | undefined {
  const id = SPACE_OWNER[spaceId] ?? (SPACE_OWNER_ALIAS[spaceId] ? SPACE_OWNER[SPACE_OWNER_ALIAS[spaceId]] : undefined)
  return id ? ownerById(id) : undefined
}

export function spacesForOwner(owner: Owner): Space[] {
  return owner.spaceIds
    .map((id) => getSpace(id) ?? (SPACE_OWNER_ALIAS[id] ? getSpace(SPACE_OWNER_ALIAS[id]) : undefined))
    .filter((s): s is Space => s !== undefined)
}

/** "Majed Al-Qahtani" → "Majed". */
export const firstName = (o: Owner) => o.name.split(' ')[0]
