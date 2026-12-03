import { useEffect, useState } from 'react'

/**
 * Lightweight brand loading splash adapted from docs/handoff/masa7a/06_Motion/Masa7a Loading Screen.html.
 * Runs once per browser session (~1.15s + fade), respects prefers-reduced-motion,
 * and never renders during Playwright automation or ?off=1 rehearsals.
 */

const SPLASH_KEY = 'masa7a-splash-seen'
const HOLD_MS = 1150
const FADE_MS = 260

function shouldShowSplash(): boolean {
  if (typeof window === 'undefined') return false
  if (navigator.webdriver) return false
  if (new URLSearchParams(window.location.search).has('off')) return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  try {
    if (sessionStorage.getItem(SPLASH_KEY) === '1') return false
    sessionStorage.setItem(SPLASH_KEY, '1')
    return true
  } catch {
    return false
  }
}

export default function BrandSplash() {
  const [visible, setVisible] = useState(shouldShowSplash)
  const [fading, setFading] = useState(false)

  useEffect(() => {
    if (!visible) return
    const fadeTimer = setTimeout(() => setFading(true), HOLD_MS)
    const hideTimer = setTimeout(() => setVisible(false), HOLD_MS + FADE_MS)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVisible(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(fadeTimer)
      clearTimeout(hideTimer)
      window.removeEventListener('keydown', onKey)
    }
  }, [visible])

  if (!visible) return null

  return (
    <div
      role="status"
      aria-label="Loading Masa7a"
      onClick={() => setVisible(false)}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-deep text-paper transition-opacity duration-300 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 -top-40 size-[460px] rounded-full opacity-30 blur-[100px]"
        style={{ background: 'var(--sr-violet-a)' }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 -right-28 size-[420px] rounded-full opacity-25 blur-[100px]"
        style={{ background: 'var(--sr-mint-b)' }}
      />

      <div className="relative flex flex-col items-center">
        <svg viewBox="0 0 100 100" fill="none" className="size-24 md:size-28 overflow-visible" aria-hidden>
          <path
            d="M60 22H32a10 10 0 0 0-10 10v36a10 10 0 0 0 10 10h36a10 10 0 0 0 10-10V40"
            stroke="var(--sr-cloud)"
            strokeOpacity="0.16"
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M60 22H32a10 10 0 0 0-10 10v36a10 10 0 0 0 10 10h36a10 10 0 0 0 10-10V40"
            stroke="var(--sr-white)"
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="masa7a-splash-stroke"
          />
          <circle cx="78" cy="22" r="8.25" fill="var(--sr-lime-a)" className="masa7a-splash-dot" />
        </svg>

        <p className="mt-6 font-body text-[15px] font-medium tracking-[0.01em] text-paper/75">
          Loading your space
        </p>
        <p className="mt-8 font-display text-[20px] font-bold tracking-[-0.035em] text-paper/55">
          masa7a
        </p>
      </div>
    </div>
  )
}
