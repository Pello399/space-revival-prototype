import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../lib/useReducedMotion'
import AiTag from '../AiTag'
import Waveform from './Waveform'

/**
 * Simulated sample voice request (never requests microphone permission).
 * Types the sample brief word by word while CSS waveform bars animate.
 */
export const SAMPLE_VOICE_SENTENCE = 'Product launch for 80 guests in Khobar, Thursday evening, budget 4,000 SAR'
export const SAMPLE_CAPTION = 'Sample voice request · voice input is simulated in this demo'
const WORD_MS = 160

export default function SampleVoice({
  sentence = SAMPLE_VOICE_SENTENCE,
  onText,
  onDone,
  onStop,
}: {
  sentence?: string
  onText: (text: string) => void
  onDone: () => void
  onStop: () => void
}) {
  const reduced = useReducedMotion()
  const [live, setLive] = useState(true)
  const cb = useRef({ onText, onDone })
  cb.current = { onText, onDone }

  useEffect(() => {
    const ctrl = new AbortController()
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms)
        ctrl.signal.addEventListener('abort', () => {
          window.clearTimeout(id)
          resolve()
        })
      })

    const words = sentence.split(' ')
    ;(async () => {
      if (reduced) {
        cb.current.onText(sentence)
      } else {
        await wait(220)
        for (let i = 1; i <= words.length; i++) {
          if (ctrl.signal.aborted) return
          cb.current.onText(words.slice(0, i).join(' '))
          await wait(WORD_MS)
        }
      }
      if (ctrl.signal.aborted) return
      setLive(false)
      await wait(reduced ? 300 : 450)
      if (!ctrl.signal.aborted) cb.current.onDone()
    })()

    return () => ctrl.abort()
  }, [sentence, reduced])

  return (
    <motion.section
      aria-label="Simulated voice request"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: reduced ? 0 : 0.22 }}
      className="card mt-4 p-4"
    >
      <div className="flex flex-wrap items-center gap-4">
        <span
          aria-hidden="true"
          className={`flex size-11 shrink-0 items-center justify-center rounded-full text-deep shadow-1 ${live && !reduced ? 'animate-pulse' : ''}`}
          style={{ backgroundImage: 'var(--sr-gradient-hero)' }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="2" width="6" height="12" rx="3" />
            <path d="M5 10a7 7 0 0 0 14 0" />
            <path d="M12 17v5" />
          </svg>
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <AiTag />
            <p className="text-[15px] font-semibold text-ink">{live ? 'Listening (simulated)…' : 'Brief captured'}</p>
          </div>
          <Waveform state={live ? 'live' : 'done'} className="mt-2 h-7 justify-start" />
        </div>

        <button type="button" onClick={onStop} className="btn-secondary h-10 px-4 text-[14px]" aria-label="Stop simulated voice request">
          Stop
        </button>
      </div>
      <p className="mt-2.5 text-[13px] text-slate">{SAMPLE_CAPTION}</p>
    </motion.section>
  )
}
