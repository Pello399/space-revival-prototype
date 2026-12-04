import confetti from 'canvas-confetti'
import { useEffect } from 'react'
import { useReducedMotion } from '../../lib/useReducedMotion'

/**
 * Celebration confetti on Owner Listing Live using Fresh Signal tokens
 * (Electric Violet, Mint Signal, Lime Pulse, Cloud). Skipped under reduced motion
 * and during automated screenshot captures (`?shot=`).
 */
const FRESH_SIGNAL_CONFETTI = ['#953EFD', '#3E1DFE', '#03F2AA', '#C4FB8D', '#F5F7FC']

export default function GoLiveCelebration({ fire }: { fire: number }) {
  const reduced = useReducedMotion()

  useEffect(() => {
    const isScreenshot = typeof window !== 'undefined' && /[?&]shot=/.test(window.location.search)
    if (!fire || reduced || isScreenshot) return
    const base = {
      colors: FRESH_SIGNAL_CONFETTI,
      disableForReducedMotion: true,
      ticks: 160,
      gravity: 1.1,
      scalar: 0.9,
      zIndex: 70,
    }
    void confetti({ ...base, particleCount: 70, spread: 70, startVelocity: 42, origin: { x: 0.5, y: 0.72 } })
    const t = window.setTimeout(() => {
      void confetti({ ...base, particleCount: 40, angle: 60, spread: 55, origin: { x: 0, y: 0.8 } })
      void confetti({ ...base, particleCount: 40, angle: 120, spread: 55, origin: { x: 1, y: 0.8 } })
    }, 180)
    return () => window.clearTimeout(t)
  }, [fire, reduced])

  return null
}
