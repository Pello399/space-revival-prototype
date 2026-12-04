import { animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Press-and-hold Electric Violet primary CTA (`btn-primary` with white text & strokes).
 * Hold for ~1.0 s (pointer or Space/Enter key) to trigger `onDone`; letting go early resets cleanly.
 */
type Phase = 'idle' | 'holding' | 'processing' | 'done'
const HOLD_S = 1.0
const PROCESS_MS = 450

export default function HoldToConfirm({
  label,
  hint = 'Press and hold to sign waiver & confirm (demo)',
  disabled = false,
  onDone,
}: {
  label: string
  hint?: string
  disabled?: boolean
  onDone: () => void
}) {
  const [phase, setPhase] = useState<Phase>('idle')
  const progress = useMotionValue(0)
  const dash = useTransform(progress, (p) => `${p * 100} 100`)
  const anim = useRef<AnimationPlaybackControls | null>(null)
  const phaseRef = useRef<Phase>('idle')
  const timers = useRef<number[]>([])

  const setBoth = useCallback((p: Phase) => {
    phaseRef.current = p
    setPhase(p)
  }, [])

  useEffect(
    () => () => {
      anim.current?.stop()
      timers.current.forEach(clearTimeout)
    },
    [],
  )

  const finish = useCallback(() => {
    setBoth('processing')
    timers.current.push(
      window.setTimeout(() => {
        setBoth('done')
        timers.current.push(
          window.setTimeout(() => {
            onDone()
          }, 250),
        )
      }, PROCESS_MS),
    )
  }, [onDone, setBoth])

  const begin = useCallback(() => {
    if (disabled || phaseRef.current !== 'idle') return
    setBoth('holding')
    anim.current = animate(progress, 1, {
      duration: HOLD_S * (1 - progress.get()),
      ease: 'linear',
      onComplete: finish,
    })
  }, [disabled, progress, finish, setBoth])

  const cancel = useCallback(() => {
    if (phaseRef.current !== 'holding') return
    anim.current?.stop()
    setBoth('idle')
    animate(progress, 0, { duration: 0.2, ease: 'easeOut' })
  }, [progress, setBoth])

  const busy = phase === 'processing' || phase === 'done'

  return (
    <div className="mt-6">
      <button
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-describedby="hold-confirm-hint"
        onPointerDown={(e) => {
          if (e.button !== 0) return
          ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
          begin()
        }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
            e.preventDefault()
            begin()
          }
        }}
        onKeyUp={(e) => (e.key === ' ' || e.key === 'Enter') && cancel()}
        className="btn-primary relative h-12 w-full touch-none select-none overflow-hidden text-on-accent"
        style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
      >
        <span className="relative inline-flex items-center gap-2.5">
          <span className="relative inline-flex size-7 items-center justify-center" aria-hidden="true">
            <svg viewBox="0 0 36 36" className="absolute inset-0 size-7 -rotate-90">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="3" />
              {phase !== 'processing' && (
                <motion.circle
                  cx="18"
                  cy="18"
                  r="15.9"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  pathLength={100}
                  style={{ strokeDasharray: dash }}
                />
              )}
              {phase === 'processing' && (
                <circle
                  cx="18"
                  cy="18"
                  r="15.9"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray="28 72"
                  className="hold-spin"
                />
              )}
            </svg>
            {phase === 'done' ? (
              <svg viewBox="0 0 20 20" className="relative size-4">
                <path
                  d="M4.5 10.5l3.6 3.6L15.5 6.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 20 20" className="relative size-3.5">
                <path d="M6 9V6.5a4 4 0 018 0V9M5 9h10v8H5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
            )}
          </span>
          <span aria-live="polite">
            {phase === 'idle' && label}
            {phase === 'holding' && 'Keep holding…'}
            {phase === 'processing' && 'Signing waiver (demo)…'}
            {phase === 'done' && 'Confirmed'}
          </span>
        </span>
      </button>
      <p id="hold-confirm-hint" className={`mt-2 text-center text-[12px] text-slate ${busy ? 'invisible' : ''}`}>
        {hint}
      </p>
      <style>{'@keyframes hold-spin{to{transform:rotate(360deg)}}.hold-spin{transform-origin:18px 18px;animation:hold-spin .8s linear infinite}'}</style>
    </div>
  )
}
