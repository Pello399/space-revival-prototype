import { useEffect, useRef, useState } from 'react'
import AiTag from '../AiTag'
import type { GuidedStep } from '../../data/tours'
import type { PannellumViewer } from './pannellum'

/**
 * Guided tour overlay with captions, segmented progress, Pause/Play, and End tour.
 * Under Reduce Motion it becomes manual (Back / Next) and cuts directly between views.
 */
export interface TourAutoplayProps {
  viewer: PannellumViewer | null
  steps: GuidedStep[]
  reduced: boolean
  paused: boolean
  onPausedChange: (paused: boolean) => void
  onFinish: (completed: boolean) => void
}

const MOVE_MS = 1800

function goToStep(viewer: PannellumViewer, step: GuidedStep, animate: boolean): Promise<void> {
  return new Promise((resolve) => {
    let settled = false
    const end = () => {
      if (settled) return
      settled = true
      resolve()
    }
    try {
      const sameScene = viewer.getScene() === step.scene
      if (!sameScene) {
        let onLoad: (() => void) | null = null
        const timer = window.setTimeout(() => {
          if (onLoad) viewer.off('load', onLoad)
          end()
        }, 3200)
        onLoad = () => {
          window.clearTimeout(timer)
          viewer.off('load', onLoad!)
          window.setTimeout(end, 400)
        }
        viewer.on('load', onLoad)
        viewer.loadScene(step.scene, step.pitch, step.yaw, step.hfov ?? viewer.getHfov())
      } else if (animate) {
        viewer.lookAt(step.pitch, step.yaw, step.hfov ?? viewer.getHfov(), MOVE_MS, end)
      } else {
        viewer.lookAt(step.pitch, step.yaw, step.hfov ?? viewer.getHfov(), false)
        end()
      }
    } catch {
      end()
    }
  })
}

export default function TourAutoplay({ viewer, steps, reduced, paused, onPausedChange, onFinish }: TourAutoplayProps) {
  const manual = reduced
  const [index, setIndex] = useState(0)
  const [arrived, setArrived] = useState(false)
  const finishRef = useRef(onFinish)
  finishRef.current = onFinish
  const step = steps[index]

  useEffect(() => {
    if (!viewer || !step) return
    let cancelled = false
    setArrived(false)
    try {
      viewer.stopAutoRotate()
    } catch {
      /* not loaded yet */
    }
    goToStep(viewer, step, !reduced).then(() => !cancelled && setArrived(true))
    return () => {
      cancelled = true
    }
  }, [viewer, step, reduced])

  useEffect(() => {
    if (!arrived || manual || paused) return
    const id = window.setTimeout(() => {
      if (index + 1 < steps.length) setIndex(index + 1)
      else finishRef.current(true)
    }, step.holdMs)
    return () => window.clearTimeout(id)
  }, [arrived, manual, paused, index, steps.length, step])

  if (!step) return null
  const n = steps.length

  return (
    <>
      <div
        className="pointer-events-none absolute inset-x-4 top-[74px] z-20 mx-auto flex max-w-xl gap-1.5"
        role="progressbar"
        aria-label="Guided tour"
        aria-valuemin={1}
        aria-valuemax={n}
        aria-valuenow={index + 1}
        aria-valuetext={`Step ${index + 1} of ${n}`}
      >
        {steps.map((s, i) => (
          <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-paper/30">
            <span
              key={i === index ? `run-${index}-${arrived}` : 'idle'}
              className="tour-progress-fill block h-full w-full"
              style={
                i < index
                  ? { transform: 'scaleX(1)' }
                  : i > index
                    ? { transform: 'scaleX(0)' }
                    : manual || reduced
                      ? { transform: 'scaleX(1)' }
                      : {
                          transform: 'scaleX(0)',
                          animation: `tour-fill ${arrived ? s.holdMs : MOVE_MS + s.holdMs}ms linear forwards`,
                          animationPlayState: paused ? 'paused' : 'running',
                        }
              }
            />
          </span>
        ))}
      </div>
      <style>{'@keyframes tour-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}'}</style>

      <div
        className="tour-scrim absolute inset-x-3 bottom-24 z-20 mx-auto max-w-[520px] rounded-2xl border border-paper/15 p-4"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#C4FB8D]">
          <span>Guided tour · {index + 1} of {n}</span>
          {step.ai && <AiTag />}
        </div>
        <p className="mt-1.5 text-[16px] leading-6 text-paper">{step.caption}</p>
        <div className="mt-3 flex items-center gap-2">
          {manual ? (
            <>
              <button
                type="button"
                className="focus-ring min-h-11 rounded-full border border-paper/50 px-4 text-[14px] font-semibold text-paper disabled:opacity-40"
                onClick={() => setIndex(Math.max(0, index - 1))}
                disabled={index === 0}
              >
                Back
              </button>
              <button
                type="button"
                className="focus-ring min-h-11 rounded-full bg-paper px-5 text-[14px] font-semibold text-deep"
                onClick={() => (index + 1 < n ? setIndex(index + 1) : finishRef.current(true))}
              >
                {index + 1 < n ? 'Next' : 'Done'}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="focus-ring min-h-11 rounded-full bg-paper px-5 text-[14px] font-semibold text-deep"
              onClick={() => onPausedChange(!paused)}
            >
              {paused ? 'Play' : 'Pause'}
            </button>
          )}
          <button
            type="button"
            className="focus-ring ml-auto min-h-11 rounded-full px-3 text-[14px] font-semibold text-paper hover:bg-paper/10"
            onClick={() => finishRef.current(false)}
          >
            End tour
          </button>
        </div>
      </div>
    </>
  )
}
