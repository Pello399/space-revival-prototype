import { useState } from 'react'
import { SPACE_TYPE_LABEL, type EventType } from '../config/business'
import type { Space } from '../data/types'

/**
 * A prepared image of a space, or a clearly labelled placeholder until the file exists:
 *   empty   → public/spaces/<id>/empty.jpg
 *   preview → public/previews/<id>-<event>.jpg   (concept preview, never presented as a photo)
 * Paths are relative because the build uses base './' (offline and GitHub Pages).
 */

/** Preview file key per event type. Product launches use "launch" (the scripted demo). */
export function previewKey(eventType: EventType | null | undefined): string {
  return !eventType || eventType === 'brand-activation' ? 'launch' : eventType
}

export const imagePath = (space: Space, kind: 'empty' | 'preview', eventType?: EventType | null) =>
  kind === 'empty' ? `./spaces/${space.id}/empty.jpg` : `./previews/${space.id}-${previewKey(eventType)}.jpg`

export default function SpaceImage({
  space,
  kind,
  eventType,
  className = '',
  compact = false,
  labelAt = 'center',
}: {
  space: Space
  kind: 'empty' | 'preview'
  /** For previews: which event the space is set up for. */
  eventType?: EventType | null
  className?: string
  /** Small label for cards and thumbnails. */
  compact?: boolean
  /** Where the placeholder label sits, so it doesn't collide with text laid over the image. */
  labelAt?: 'center' | 'right'
}) {
  const src = imagePath(space, kind, eventType)
  const [missingSrc, setMissingSrc] = useState<string | null>(null)
  const alt =
    kind === 'empty'
      ? `${space.name}, the empty ${SPACE_TYPE_LABEL[space.type].toLowerCase()} (example space)`
      : `Concept preview of ${space.name} set up for an event, not a photo`

  if (missingSrc !== src) {
    return <img src={src} alt={alt} onError={() => setMissingSrc(src)} className={`object-cover ${className}`} />
  }

  return (
    <div
      role="img"
      aria-label={`${alt}. Placeholder until the image is added.`}
      className={`${kind === 'empty' ? 'e-ph-empty' : 'e-ph-preview'} flex ${labelAt === 'right' ? 'items-start justify-end' : 'items-center justify-center'} ${className}`}
    >
      <div className={`text-on-accent/85 ${compact ? 'p-3 text-center' : labelAt === 'right' ? 'max-w-xs px-5 pt-6 text-right md:px-12 md:pt-24' : 'max-w-sm p-8 text-center'}`}>
        <p className="e-eyebrow text-[11px] md:text-[13px]">
          Placeholder<span className={labelAt === 'right' ? 'hidden md:inline' : ''}>{kind === 'empty' ? ' · empty space' : ' · event preview'}</span>
        </p>
        {!compact && <p className="mt-2 hidden text-[13px] opacity-80 md:block">Add {src.replace('./', 'public/')}</p>}
      </div>
    </div>
  )
}
