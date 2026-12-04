import { animate, motion, useMotionValue, useMotionValueEvent, useTransform } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { EventType } from '../config/business'
import type { AngleNumber, Space } from '../data/types'
import { EVENT_TYPE_LABEL } from '../config/business'
import { useReducedMotion } from '../lib/useReducedMotion'
import { PreviewBadge } from './AiTag'
import SpaceImage from './SpaceImage'

/**
 * Interactive draggable before/after transform slider comparing an empty angle
 * with its AI set-up preview. Always keeps the "AI preview" watermark and
 * "AI · Set-up preview, not a photo" badge visible whenever the preview is revealed.
 */
export default function CompareSlider({
  space,
  angle,
  event,
  targetPos,
  onUserDrag,
}: {
  space: Space
  angle: AngleNumber
  event: EventType
  /** Desired divider % from left (100 = empty only, 50 = half/half compare, 0 = set-up only). */
  targetPos: number
  /** Called when the user drags or uses keyboard controls to pick a custom split. */
  onUserDrag?: (pos: number) => void
}) {
  const reduced = useReducedMotion()
  const boxRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const pos = useMotionValue(targetPos)
  const [value, setValue] = useState(targetPos)
  const [sweeping, setSweeping] = useState(false)
  const animRef = useRef<ReturnType<typeof animate> | null>(null)

  useMotionValueEvent(pos, 'change', (v) => setValue(Math.round(v)))

  const clipPath = useTransform(pos, (p) => `inset(0 0 0 ${p}%)`)
  const leftPct = useTransform(pos, (p) => `${p}%`)

  useEffect(() => {
    animRef.current?.stop()
    if (reduced) {
      pos.set(targetPos)
      setSweeping(false)
      return
    }
    setSweeping(targetPos === 50)
    animRef.current = animate(pos, targetPos, {
      duration: 0.65,
      ease: [0.65, 0, 0.35, 1],
      onComplete: () => setSweeping(false),
      onStop: () => setSweeping(false),
    })
    return () => animRef.current?.stop()
  }, [targetPos, reduced, pos, angle, event])

  const moveToClientX = (clientX: number) => {
    const rect = boxRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return
    const next = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100))
    pos.set(next)
    onUserDrag?.(Math.round(next))
  }

  const eventLabel = EVENT_TYPE_LABEL[event].toLowerCase()
  const previewShown = value < 99

  return (
    <div
      ref={boxRef}
      className="relative aspect-[16/9] w-full select-none overflow-hidden bg-deep"
      style={{ WebkitTouchCallout: 'none' }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <SpaceImage space={space} kind="empty" angle={angle} className="h-full w-full" />

      <motion.div className="pointer-events-none absolute inset-0" style={{ clipPath }} aria-hidden={!previewShown}>
        <SpaceImage space={space} kind="preview" angle={angle} event={event} className="h-full w-full" />
      </motion.div>

      {previewShown && <PreviewBadge className="pointer-events-none absolute left-3 top-3 z-20" />}

      {value > 6 && value < 94 && (
        <>
          <span className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-full bg-deep/75 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-paper backdrop-blur-sm">
            Empty
          </span>
          <span className="pointer-events-none absolute right-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-deep/75 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-paper backdrop-blur-sm">
            <span className="ai-tag">AI</span>
            <span>Set-up</span>
          </span>
        </>
      )}

      {/* Draggable divider line + knob */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-y-0 z-30 w-12 -translate-x-1/2 cursor-ew-resize"
        style={{ left: leftPct, touchAction: 'none' }}
        onPointerDown={(e) => {
          animRef.current?.stop()
          setSweeping(false)
          dragging.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          moveToClientX(e.clientX)
        }}
        onPointerMove={(e) => {
          if (dragging.current) moveToClientX(e.clientX)
        }}
        onPointerUp={() => {
          dragging.current = false
        }}
        onPointerCancel={() => {
          dragging.current = false
        }}
      >
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-white/95 shadow-[0_0_10px_rgb(11_18_64/0.45)]" />
        <div
          className={`pointer-events-none absolute left-1/2 top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-ink/15 bg-white text-ink shadow-2 transition-shadow ${
            sweeping ? 'ring-4 ring-[#03F2AA]/70' : ''
          }`}
        >
          <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M8 6l-4 5 4 5M14 6l4 5-4 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </motion.div>

      <input
        type="range"
        min={0}
        max={100}
        value={100 - value}
        onChange={(e) => {
          animRef.current?.stop()
          const next = 100 - Number(e.target.value)
          pos.set(next)
          onUserDrag?.(next)
        }}
        aria-label={`Drag to compare empty space and AI set-up preview for ${eventLabel}`}
        aria-valuetext={`${100 - value}% AI set-up preview`}
        className="sr-only"
      />
    </div>
  )
}
