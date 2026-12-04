import { useEffect, useRef } from 'react'
import type { Space } from '../../data/types'
import type { ConfirmedBooking } from '../../lib/journey'
import PassQr from './PassQr'
import { LIVE_CODE_SECONDS, qrPayload } from './passData'

/**
 * Full-screen white high-contrast QR scan dialog with optional Wake Lock
 * and honest `Demo access pass · NOT VALID FOR ENTRY` labelling.
 */
export default function ScanMode({
  booking,
  space,
  liveWindow,
  secs,
  onClose,
}: {
  booking: ConfirmedBooking
  space: Space
  liveWindow: number
  secs: number
  onClose: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    let cancelled = false
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinel> } }
    nav.wakeLock
      ?.request('screen')
      .then((l) => {
        if (cancelled) void l.release()
        else lock = l
      })
      .catch(() => {})

    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      cancelled = true
      void lock?.release()
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Entry code, full screen"
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[var(--sr-white)] px-6 py-8 text-[var(--sr-ink)]"
    >
      <div className="flex w-full max-w-md items-center justify-between">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-slate">Demo access pass</p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-violet">Not valid for entry</p>
        </div>
        <button ref={closeRef} type="button" onClick={onClose} className="btn-secondary h-11 px-5 text-[14px]">
          Close
        </button>
      </div>

      <div className="flex flex-col items-center text-center">
        <p className="font-display text-[24px] font-bold">{space.name}</p>
        <p className="mt-1 text-[15px] font-semibold tabular-nums text-slate">{booking.reference}</p>
        <div className="mt-6 w-[76vw] max-w-[320px] rounded-card border border-line bg-white p-4 shadow-2">
          <PassQr
            text={qrPayload(booking, space, liveWindow)}
            className="block w-full"
            label={`Demo QR access pass for ${booking.reference} at ${space.name}`}
          />
        </div>
        <p className="mt-5 text-[13px] font-bold uppercase tracking-[0.1em]">Show this code at the gate</p>
        <p className="mt-1 text-[14px] text-slate tabular-nums">
          Live demo code refreshes in {secs}s (every {LIVE_CODE_SECONDS}s)
        </p>
      </div>

      <p className="max-w-sm text-center text-[14px] text-slate">
        Turn brightness up for scanning. The screen stays awake while this view is open where supported.
      </p>
    </div>
  )
}
