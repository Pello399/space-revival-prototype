import { useState } from 'react'
import { EVENT_TYPE_LABEL, SPACE_TYPE_LABEL, type EventType } from '../config/business'
import type { AngleNumber, Space } from '../data/types'
import { emptyPhotoPath, getAngle, previewPath } from '../lib/photos'

/**
 * One prepared image of a space at one camera angle, or a clearly labelled placeholder when the
 * space has no image for it yet (see lib/photos.ts for the file names).
 *   empty   → the space as it is today (AI-generated example image)
 *   preview → the same angle set up for an event: an AI set-up preview, never presented as a photo.
 *             The image always carries an "AI preview" watermark; the caller adds the AI tag label.
 */
export default function SpaceImage({
  space,
  kind,
  angle,
  event = null,
  className = '',
  compact = false,
  labelAt = 'center',
  lazy = false,
}: {
  space: Space
  kind: 'empty' | 'preview'
  /** Camera angle (1–4); defaults to the space's hero angle. */
  angle?: AngleNumber
  /** For previews: which event the space is set up for. */
  event?: EventType | null
  className?: string
  /** Small label for cards and thumbnails. */
  compact?: boolean
  /** Where the placeholder label sits, so it doesn't collide with text laid over the image. */
  labelAt?: 'center' | 'right'
  lazy?: boolean
}) {
  const n = angle ?? space.heroAngle ?? 1
  const a = getAngle(space, n)
  const previewAlt = event ? a?.previews[event] : undefined
  const src = kind === 'empty' ? emptyPhotoPath(space, n) : previewPath(space, event, n)
  const alt =
    kind === 'empty'
      ? (a?.alt ?? `${space.name}, the empty ${SPACE_TYPE_LABEL[space.type].toLowerCase()} (example space)`)
      : (previewAlt ?? `AI set-up preview of ${space.name} set up for ${event ? `a ${EVENT_TYPE_LABEL[event].toLowerCase()}` : 'an event'}, not a photo`)
  const declared = kind === 'empty' ? Boolean(a) : Boolean(previewAlt)
  const [missingSrc, setMissingSrc] = useState<string | null>(null)

  if (declared && missingSrc !== src) {
    const img = (cls: string) => (
      <img src={src} alt={alt} loading={lazy ? 'lazy' : 'eager'} decoding="async" onError={() => setMissingSrc(src)} className={`object-cover ${cls}`} />
    )
    if (kind === 'empty') return img(className)
    // Every generated preview carries a visible "AI preview" watermark (legal check, SDAIA guidance).
    return (
      <div className={`relative overflow-hidden ${className}`}>
        {img('h-full w-full')}
        <span aria-hidden className={`pointer-events-none absolute bottom-2 right-2 rounded-full bg-deep/65 font-semibold uppercase tracking-[0.08em] text-paper backdrop-blur-sm ${compact ? 'px-2 py-0.5 text-[10px]' : 'px-3 py-1 text-[11px] md:bottom-4 md:right-4'}`}>
          AI preview
        </span>
      </div>
    )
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
