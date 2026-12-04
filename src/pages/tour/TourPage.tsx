import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import AiTag from '../../components/AiTag'
import ExampleBadge from '../../components/ExampleBadge'
import GyroButton from '../../components/tour/GyroButton'
import HotspotSheet from '../../components/tour/HotspotSheet'
import MiniMap from '../../components/tour/MiniMap'
import ModeBar, { type TourMode } from '../../components/tour/ModeBar'
import TourAutoplay from '../../components/tour/TourAutoplay'
import TourViewer from '../../components/tour/TourViewer'
import type { PannellumViewer } from '../../components/tour/pannellum'
import { getSpace } from '../../data/spaces'
import {
  guidedSteps,
  infoHotspots,
  sceneOf,
  tourCredit,
  tourForSpace,
  tourHonesty,
  type Tour,
  type TourHotspot,
} from '../../data/tours'
import { useReducedMotion } from '../../lib/useReducedMotion'

const Dollhouse = lazy(() => import('../../components/tour/Dollhouse'))

/**
 * Full-screen 360° tour route (`/space/:id/tour`) built for desktop 1920×1080 and mobile 390×844.
 * Supports Look (linked Pannellum scenes), Plan (interactive SVG floor map), Tour (guided captions),
 * and 3D (lazy-loaded local GLB dollhouse), with Fresh Signal tokens and honest AI/Example labels.
 */
export default function TourPage() {
  const { id = '' } = useParams()
  const space = getSpace(id)
  const tour = tourForSpace(id)

  if (!space) return <Navigate to="/" replace />
  if (!tour) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-deep px-6 text-center text-paper">
        <p className="label text-[#03F2AA]">360° view</p>
        <h1 className="mt-2 font-display text-[28px] font-bold text-paper">No 360° view for {space.name} yet</h1>
        <p className="mt-3 max-w-md text-[16px] text-paper/80">The owner can add one after the listing goes live.</p>
        <Link to={`/space/${space.id}`} className="btn-secondary mt-6 border-paper/40 text-paper hover:bg-paper/10">
          ← Back to space
        </Link>
      </div>
    )
  }

  return <TourScreen key={tour.id} tour={tour} spaceId={space.id} spaceName={space.name} />
}

function TourScreen({ tour, spaceId, spaceName }: { tour: Tour; spaceId: string; spaceName: string }) {
  const navigate = useNavigate()
  const reduced = useReducedMotion()

  const [viewer, setViewer] = useState<PannellumViewer | null>(null)
  const [sceneId, setSceneId] = useState(tour.firstScene)
  const [mode, setMode] = useState<TourMode>('look')
  const [guided, setGuided] = useState(false)
  const [paused, setPaused] = useState(false)
  const [sheetIndex, setSheetIndex] = useState<number | null>(null)

  const scene = sceneOf(tour, sceneId)
  const items = useMemo(() => infoHotspots(tour), [tour])
  const steps = useMemo(() => guidedSteps(tour), [tour])
  const sceneIndex = tour.scenes.findIndex((s) => s.id === sceneId)
  const modes: TourMode[] = ['look', ...(tour.plan ? (['plan'] as const) : []), 'tour', ...(tour.model ? (['3d'] as const) : [])]

  useEffect(() => {
    if (!viewer) return
    try {
      if (reduced || guided) viewer.stopAutoRotate()
      else if (mode === 'look') viewer.startAutoRotate(-1.2)
    } catch {
      /* viewer loading */
    }
  }, [viewer, reduced, guided, mode])

  const stopGuided = useCallback(() => {
    setGuided(false)
    setPaused(false)
    setMode('look')
  }, [])

  const loadScene = useCallback(
    (targetId: string, view?: { pitch?: number; yaw?: number }) => {
      if (!viewer) return
      const target = sceneOf(tour, targetId)
      try {
        viewer.loadScene(target.id, view?.pitch ?? target.pitch, view?.yaw ?? target.yaw, viewer.getHfov())
      } catch {
        /* viewer not ready */
      }
    },
    [viewer, tour],
  )

  const onHotspot = useCallback(
    (hotspot: TourHotspot) => {
      if (hotspot.kind === 'scene' && hotspot.target) {
        loadScene(hotspot.target)
        return
      }
      const idx = items.findIndex((it) => it.hotspot.id === hotspot.id)
      if (idx >= 0) setSheetIndex(idx)
    },
    [items, loadScene],
  )

  const pageTo = (i: number) => {
    setSheetIndex(i)
    const it = items[i]
    loadScene(it.scene.id, { pitch: it.hotspot.pitch - 14, yaw: it.hotspot.yaw })
  }

  const chooseMode = (m: TourMode) => {
    if (m === 'tour') {
      setSheetIndex(null)
      setPaused(false)
      setGuided(true)
      setMode('tour')
      return
    }
    if (guided) setGuided(false)
    setMode(m)
  }

  const openSetup = () => {
    setSheetIndex(null)
    navigate(`/space/${spaceId}#setup-preview`)
  }

  const showChrome = mode !== '3d'

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-deep" aria-label={`360° tour, ${spaceName}`}>
      <TourViewer
        tour={tour}
        initialScene={tour.firstScene}
        reduced={reduced}
        onReady={setViewer}
        onSceneChange={setSceneId}
        onHotspot={onHotspot}
        onInteract={() => guided && setPaused(true)}
      />
      <p className="sr-only" aria-live="polite">
        {scene.alt}
      </p>

      <div className="tour-shade-top pointer-events-none fixed inset-x-0 top-0 z-10 h-32" aria-hidden="true" />
      <div className="tour-shade-bottom pointer-events-none fixed inset-x-0 bottom-0 z-10 h-40" aria-hidden="true" />

      <header className="fixed inset-x-3 top-3 z-30 mx-auto flex max-w-[1440px] items-center justify-between gap-3 md:inset-x-6 md:top-4">
        <Link
          to={`/space/${spaceId}`}
          className="focus-ring tour-scrim inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-paper/20 px-4 text-[14px] font-semibold text-paper hover:border-paper/50"
        >
          <span aria-hidden="true">←</span>
          <span>Back to space</span>
        </Link>

        <div className="tour-scrim flex min-h-11 min-w-0 items-center gap-3 rounded-full border border-paper/15 px-4 py-1.5">
          <h1 className="truncate font-display text-[15px] font-semibold text-paper md:text-[17px]">
            {spaceName} · {mode === '3d' ? '3D dollhouse' : scene.title}
            {tour.scenes.length > 1 && mode !== '3d' && (
              <span className="ml-2 text-[13px] font-medium text-paper/75 tabular-nums">
                {sceneIndex + 1} of {tour.scenes.length}
              </span>
            )}
          </h1>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <AiTag>
            <span className="tour-scrim rounded-full border border-paper/15 px-3 py-1.5 text-[12px] font-medium text-paper">
              {tourHonesty(tour)}
            </span>
          </AiTag>
          <ExampleBadge />
        </div>
      </header>

      {/* Mobile honesty pill */}
      <div className="fixed left-3 top-[66px] z-20 flex items-center gap-2 md:hidden">
        <AiTag>
          <span className="tour-scrim rounded-full border border-paper/15 px-2.5 py-1 text-[11px] font-medium text-paper">
            {tourHonesty(tour)}
          </span>
        </AiTag>
        <ExampleBadge />
      </div>

      {showChrome && tour.plan && mode !== 'plan' && (
        <div className="fixed right-3 top-[68px] z-20 md:right-6 md:top-20">
          <MiniMap tour={tour} sceneId={sceneId} viewer={viewer} variant="compact" onOpen={() => chooseMode('plan')} />
        </div>
      )}

      {mode === 'tour' && guided && (
        <TourAutoplay
          key={tour.id}
          viewer={viewer}
          steps={steps}
          reduced={reduced}
          paused={paused}
          onPausedChange={setPaused}
          onFinish={stopGuided}
        />
      )}

      {showChrome && !guided && (
        <div className="fixed bottom-24 left-3 z-20 md:left-6">
          <GyroButton viewer={viewer} onStart={() => viewer?.stopAutoRotate()} />
        </div>
      )}

      {mode === '3d' && tour.model && (
        <div className="fixed inset-0 z-10">
          <Suspense fallback={<div className="grid h-full place-items-center text-paper">Loading the 3D view…</div>}>
            <Dollhouse
              model={tour.model}
              tour={tour}
              reduced={reduced}
              onPickRoom={(sid) => {
                setMode('look')
                loadScene(sid)
              }}
            />
          </Suspense>
        </div>
      )}

      <footer className="fixed inset-x-0 bottom-3 z-30 flex flex-col items-center gap-2 px-3 md:bottom-5">
        <ModeBar mode={mode} modes={modes} onMode={chooseMode} />
        <p className="tour-scrim rounded-full px-3 py-1 text-[11px] text-paper/85">
          {tourCredit(tour)}
        </p>
      </footer>

      {tour.plan && mode === 'plan' && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-deep/55 p-3 backdrop-blur-[2px] md:items-center md:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Map of the 360° spots"
          onClick={() => setMode('look')}
        >
          <div
            className="max-h-[85dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-white p-5 text-ink shadow-2 md:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="label">Floor plan (example layout)</p>
                <h2 className="mt-1 font-display text-[22px] font-bold text-ink">Map of the 360° spots</h2>
              </div>
              <button
                type="button"
                onClick={() => setMode('look')}
                className="focus-ring min-h-11 rounded-full border border-line px-4 text-[14px] font-semibold text-ink hover:bg-cloud"
              >
                Close
              </button>
            </div>
            <MiniMap
              tour={tour}
              sceneId={sceneId}
              viewer={viewer}
              variant="full"
              onPickRoom={(sid) => {
                loadScene(sid)
                setMode('look')
              }}
            />
          </div>
        </div>
      )}

      <HotspotSheet
        open={sheetIndex !== null}
        onClose={() => setSheetIndex(null)}
        items={items}
        index={sheetIndex ?? 0}
        onIndex={pageTo}
        onOpenSetup={openSetup}
      />
    </div>
  )
}
