import { useState } from 'react'
import { EVENT_TYPE_LABEL, type EventType } from '../config/business'
import type { AngleNumber, Space } from '../data/types'
import { angleWithPreview, getAngle, hasPhotos, heroShot, previewEvents, previewEventFor, withArticle } from '../lib/photos'
import CompareSlider from './CompareSlider'
import SpaceImage from './SpaceImage'
import { PreviewBadge } from './AiTag'

/**
 * Space page gallery: draggable before-after transform slider with Empty | Compare | Set up
 * controls, event-type preview switcher chips, and four camera angle thumbnails.
 * Every preview carries the AI tag label and an "AI preview" watermark.
 */

type GalleryMode = 'empty' | 'compare' | 'setup'

const pad = (n: number) => String(n).padStart(2, '0')
const chip = (on: boolean) =>
  `focus-ring rounded-full border px-4 py-2 text-[14px] transition ${on ? 'border-violet bg-violet-tint font-semibold text-ink' : 'border-line bg-white text-ink hover:border-ink/40'}`
const seg = (on: boolean) =>
  `focus-ring h-11 px-4 text-[14px] font-semibold transition md:px-5 md:text-[15px] ${on ? 'bg-ink text-on-accent' : 'bg-white text-ink hover:bg-cloud'}`

export default function SpaceGallery({ space, wanted }: { space: Space; wanted: EventType | null }) {
  const events = previewEvents(space)
  const [event, setEvent] = useState<EventType | null>(() => previewEventFor(space, wanted))
  const [angle, setAngle] = useState<AngleNumber>(() => heroShot(space, wanted).angle)
  const [mode, setMode] = useState<GalleryMode>('compare')
  const [customSplit, setCustomSplit] = useState<number | null>(null)

  if (!hasPhotos(space)) return <Placeholders space={space} event={wanted} />

  const a = getAngle(space, angle)!
  const hasPreview = Boolean(event && a.previews[event])
  const targetPos = mode === 'empty' ? 100 : mode === 'setup' ? 0 : 50
  const eventLabel = event ? EVENT_TYPE_LABEL[event].toLowerCase() : 'event'

  const jumpToPreview = (e: EventType | null) => {
    const n = angleWithPreview(space, e, angle)
    if (n) setAngle(n)
  }

  const chooseMode = (next: GalleryMode) => {
    setCustomSplit(null)
    setMode(next)
    if (next !== 'empty') jumpToPreview(event)
  }

  const chooseEvent = (e: EventType) => {
    setEvent(e)
    setCustomSplit(null)
    if (mode === 'empty') setMode('compare')
    jumpToPreview(e)
  }

  const activeSplit = customSplit ?? targetPos
  const caption =
    !hasPreview
      ? `No ${eventLabel} preview of this view yet · shown empty`
      : activeSplit >= 99
        ? 'Empty · as it is today'
        : activeSplit <= 1
          ? `Set up for ${withArticle(eventLabel)} · AI set-up preview`
          : `Drag handle to compare empty vs ${withArticle(eventLabel)} · AI set-up preview`

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div role="group" aria-label="Show the space empty, compare, or set up" className="inline-flex overflow-hidden rounded-full border border-ink">
          <button type="button" aria-pressed={mode === 'empty'} onClick={() => chooseMode('empty')} className={seg(mode === 'empty')}>
            Empty
          </button>
          <button type="button" aria-pressed={mode === 'compare'} onClick={() => chooseMode('compare')} className={seg(mode === 'compare')}>
            Compare
          </button>
          <button type="button" aria-pressed={mode === 'setup'} onClick={() => chooseMode('setup')} className={seg(mode === 'setup')}>
            Set up
          </button>
        </div>

        {events.length > 0 && (
          <div role="group" aria-label="Event shown in the preview" className="flex flex-wrap items-center gap-2">
            <span className="e-eyebrow mr-1 text-[11px] text-slate">Event theme</span>
            {events.map((e) => (
              <button
                key={e}
                type="button"
                aria-pressed={mode !== 'empty' && event === e}
                onClick={() => chooseEvent(e)}
                className={chip(mode !== 'empty' && event === e)}
              >
                {EVENT_TYPE_LABEL[e]}
              </button>
            ))}
          </div>
        )}
      </div>

      <figure className="mt-6">
        <div className="relative overflow-hidden rounded-card border border-line">
          {hasPreview && event ? (
            <CompareSlider
              space={space}
              angle={angle}
              event={event}
              targetPos={targetPos}
              onUserDrag={(pos) => setCustomSplit(pos)}
            />
          ) : (
            <SpaceImage space={space} kind="empty" angle={angle} className="aspect-[16/9] w-full" />
          )}
        </div>
        <figcaption className="e-rule mt-4 flex flex-wrap justify-between gap-x-4 gap-y-1 pt-3 text-[12px] text-slate">
          <span className="e-eyebrow">{pad(angle)} · {a.name}</span>
          <span className="e-eyebrow" aria-live="polite">{caption}</span>
        </figcaption>
      </figure>

      <ul className="mt-6 grid grid-cols-4 gap-2 md:gap-4" aria-label="Views of the space">
        {space.photos.map((p) => (
          <li key={p.n}>
            <button
              type="button"
              onClick={() => {
                setCustomSplit(null)
                setAngle(p.n)
              }}
              aria-pressed={p.n === angle}
              aria-label={`View ${p.n}: ${p.name}`}
              className={`group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${p.n === angle ? '' : 'opacity-70 hover:opacity-100'}`}
            >
              <span className={`block overflow-hidden border-b-2 ${p.n === angle ? 'border-violet' : 'border-transparent'}`}>
                <SpaceImage space={space} kind="empty" angle={p.n} compact lazy className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-[1.03]" />
              </span>
              <span className="e-eyebrow mt-2 block text-[11px] text-slate md:text-[12px]">
                {pad(p.n)}<span className="hidden md:inline"> · {p.name}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Spaces without images yet: the empty and set-up placeholders side by side. */
function Placeholders({ space, event }: { space: Space; event: EventType | null }) {
  const label = event ? EVENT_TYPE_LABEL[event].toLowerCase() : 'event'
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <figure>
        <SpaceImage space={space} kind="empty" compact className="aspect-[4/3] w-full" />
        <figcaption className="e-rule e-eyebrow mt-4 pt-3 text-[12px] text-slate">Empty · as it is today</figcaption>
      </figure>
      <figure>
        <div className="relative">
          <SpaceImage space={space} kind="preview" event={event} compact className="aspect-[4/3] w-full" />
          <PreviewBadge className="absolute left-3 top-3" />
        </div>
        <figcaption className="e-rule e-eyebrow mt-4 pt-3 text-[12px] text-slate">Set up for {withArticle(label)} · AI set-up preview</figcaption>
      </figure>
    </div>
  )
}
