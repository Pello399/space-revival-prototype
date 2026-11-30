import { useState } from 'react'
import { EVENT_TYPE_LABEL, type EventType } from '../config/business'
import type { AngleNumber, Space } from '../data/types'
import { angleWithPreview, getAngle, hasPhotos, heroShot, previewEvents, previewEventFor, withArticle } from '../lib/photos'
import SpaceImage from './SpaceImage'

/**
 * Space page gallery (docs/DESIGN.md → Space page gallery): one large image per camera angle,
 * an Empty / Set up toggle that switches the angle between the empty photo and its concept
 * preview, event chips when the space has previews for more than one event, and thumbnails
 * to pick the angle. Every preview carries "Concept preview, not a photo".
 */

const pad = (n: number) => String(n).padStart(2, '0')
const chip = (on: boolean) =>
  `focus-ring rounded-full border px-4 py-2 text-[15px] transition ${on ? 'border-ink bg-ink/5 font-semibold' : 'border-line bg-white hover:border-ink/40'}`
const seg = (on: boolean) =>
  `focus-ring h-11 px-5 text-[15px] font-semibold transition ${on ? 'bg-ink text-on-accent' : 'bg-white text-ink hover:bg-cloud'}`

export default function SpaceGallery({ space, wanted }: { space: Space; wanted: EventType | null }) {
  const events = previewEvents(space)
  const [event, setEvent] = useState<EventType | null>(() => previewEventFor(space, wanted))
  const [angle, setAngle] = useState<AngleNumber>(() => heroShot(space, wanted).angle)
  const [setUp, setSetUp] = useState(false)

  if (!hasPhotos(space)) return <Placeholders space={space} event={wanted} />

  const a = getAngle(space, angle)!
  const hasPreview = Boolean(event && a.previews[event])
  const showPreview = setUp && hasPreview
  const eventLabel = event ? EVENT_TYPE_LABEL[event].toLowerCase() : 'event'

  const jumpToPreview = (e: EventType | null) => {
    const n = angleWithPreview(space, e, angle)
    if (n) setAngle(n)
  }
  const chooseSetUp = (on: boolean) => {
    setSetUp(on)
    if (on) jumpToPreview(event)
  }
  const chooseEvent = (e: EventType) => {
    setEvent(e)
    setSetUp(true)
    jumpToPreview(e)
  }

  const caption = !setUp
    ? 'Empty · as it is today'
    : hasPreview
      ? `Set up for ${withArticle(eventLabel)} · concept preview`
      : `No ${eventLabel} preview of this view yet · shown empty`

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <div role="group" aria-label="Show the space empty or set up" className="inline-flex overflow-hidden rounded-full border border-ink">
          <button type="button" aria-pressed={!setUp} onClick={() => chooseSetUp(false)} className={seg(!setUp)}>Empty</button>
          <button type="button" aria-pressed={setUp} onClick={() => chooseSetUp(true)} className={seg(setUp)}>Set up</button>
        </div>
        {events.length > 1 && (
          <div role="group" aria-label="Event shown in the preview" className="flex flex-wrap gap-2">
            {events.map((e) => (
              <button key={e} type="button" aria-pressed={setUp && event === e} onClick={() => chooseEvent(e)} className={chip(setUp && event === e)}>
                {EVENT_TYPE_LABEL[e]}
              </button>
            ))}
          </div>
        )}
      </div>

      <figure className="mt-6">
        <div className="relative overflow-hidden">
          <SpaceImage space={space} kind="empty" angle={angle} className="aspect-[16/9] w-full" />
          {hasPreview && (
            <div className={`e-crossfade absolute inset-0 ${showPreview ? 'opacity-100' : 'opacity-0'}`} aria-hidden={!showPreview}>
              <SpaceImage space={space} kind="preview" angle={angle} event={event} className="h-full w-full" />
            </div>
          )}
          {showPreview && <span className="badge absolute left-3 top-3 bg-white text-ink">Concept preview, not a photo</span>}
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
              onClick={() => setAngle(p.n)}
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
          <span className="badge absolute left-3 top-3 bg-white text-ink">Concept preview, not a photo</span>
        </div>
        <figcaption className="e-rule e-eyebrow mt-4 pt-3 text-[12px] text-slate">Set up for {withArticle(label)} · concept preview</figcaption>
      </figure>
    </div>
  )
}
