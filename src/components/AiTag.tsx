import type { ReactNode } from 'react'

/**
 * The AI tag (handoff README, "The AI tag"): a Lime Pulse pill with Deep Ink text reading "AI".
 * Required on every AI feature: venue matching, set-up previews, owner price suggestions and the
 * WhatsApp assistant. Optional text after the pill, e.g. <AiTag>96% match</AiTag>.
 */
export default function AiTag({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span className="ai-tag" title="AI feature">AI</span>
      {children}
    </span>
  )
}

/** Label on every set-up preview: the AI tag plus "not a photo". The image itself carries the "AI preview" watermark. */
export function PreviewBadge({ className = '' }: { className?: string }) {
  return (
    <span className={`badge gap-2 bg-white text-ink ${className}`}>
      <span className="ai-tag">AI</span>Set-up preview, not a photo
    </span>
  )
}
