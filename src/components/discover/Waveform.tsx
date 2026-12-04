import { useReducedMotion } from '../../lib/useReducedMotion'

/**
 * Scripted CSS waveform bars for the simulated voice request (no microphone API).
 * Bars stay still under `prefers-reduced-motion`.
 */
const PATTERN = [0.35, 0.6, 0.9, 0.5, 0.75, 1, 0.55, 0.8, 0.4, 0.95, 0.65, 0.45, 0.85, 0.6, 1, 0.5, 0.7, 0.9, 0.4, 0.65, 0.8, 0.5, 0.35, 0.6]

export default function Waveform({ state, className = '' }: { state: 'live' | 'done'; className?: string }) {
  const reduced = useReducedMotion()
  const animate = state === 'live' && !reduced

  return (
    <div aria-hidden="true" className={`flex items-center gap-[3px] ${className || 'h-8 justify-start'}`}>
      {PATTERN.map((h, i) => (
        <span
          key={i}
          className="block w-[3px] rounded-full bg-violet transition-transform"
          style={{
            height: `${Math.round(h * 100)}%`,
            opacity: state === 'done' ? 0.45 : 0.85,
            animation: animate ? `masa7a-wave 0.9s ease-in-out ${(i % 6) * 90 + (i % 4) * 40}ms infinite alternate` : 'none',
          }}
        />
      ))}
      <style>{'@keyframes masa7a-wave{from{transform:scaleY(0.35)}to{transform:scaleY(1)}}'}</style>
    </div>
  )
}
