import { useEffect, useRef, useState } from 'react'
import pannellumUrl from 'pannellum/build/pannellum.js?url'
import 'pannellum/build/pannellum.css'
import type { Space } from '../data/types'

/**
 * "Look around": a 360° viewer (Pannellum 2.5.7, bundled locally so it works offline).
 * Loads public/tours/<id>.jpg, an equirectangular image. MOCKED: the image is an example
 * 360° view, not this space, and always says so. Until the file exists: a labelled placeholder.
 */

interface PannellumViewer { destroy(): void }
declare global {
  interface Window {
    pannellum?: { viewer(container: HTMLElement, config: Record<string, unknown>): PannellumViewer }
  }
}

let scriptLoading: Promise<void> | null = null
/** Pannellum is a classic script that sets window.pannellum; load it once from the local bundle. */
function loadPannellum(): Promise<void> {
  if (window.pannellum) return Promise.resolve()
  scriptLoading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = pannellumUrl
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('Could not load the 360° viewer'))
    document.head.appendChild(s)
  })
  return scriptLoading
}

export const tourPath = (space: Space) => `./tours/${space.id}.jpg`

export default function LookAround({ space }: { space: Space }) {
  const src = tourPath(space)
  const holder = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'checking' | 'ready' | 'missing'>('checking')

  // Only start the viewer if the image is there.
  useEffect(() => {
    setStatus('checking')
    const img = new Image()
    img.onload = () => setStatus('ready')
    img.onerror = () => setStatus('missing')
    img.src = src
  }, [src])

  useEffect(() => {
    if (status !== 'ready' || !holder.current) return
    let viewer: PannellumViewer | null = null
    let cancelled = false
    loadPannellum()
      .then(() => {
        if (cancelled || !holder.current || !window.pannellum) return
        viewer = window.pannellum.viewer(holder.current, {
          type: 'equirectangular',
          panorama: src,
          autoLoad: true,
          autoRotate: -2,
          hfov: 100,
          showFullscreenCtrl: true,
          compass: false,
        })
      })
      .catch(() => !cancelled && setStatus('missing'))
    return () => {
      cancelled = true
      viewer?.destroy()
    }
  }, [status, src])

  return (
    <div className="relative">
      {status === 'missing' ? (
        <div
          role="img"
          aria-label="Placeholder for a 360° view, until the image is added"
          className="e-ph-empty flex aspect-[16/9] w-full items-center justify-center text-center"
        >
          <div className="p-8 text-on-accent/85">
            <p className="e-eyebrow">Placeholder · 360° view</p>
            <p className="mt-2 hidden text-[13px] opacity-80 md:block">Add {src.replace('./', 'public/')} (an equirectangular image)</p>
          </div>
        </div>
      ) : (
        <div ref={holder} className="aspect-[16/9] w-full bg-deep" aria-label={`360° view, drag to look around (example view, not ${space.name})`} />
      )}
      {/* Top right: Pannellum's zoom and fullscreen controls sit top left. */}
      <span className="badge pointer-events-none absolute right-3 top-3 z-10 bg-white text-ink">Example 360° view, not this space</span>
    </div>
  )
}
