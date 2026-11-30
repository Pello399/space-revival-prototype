import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import ExampleBadge from '../components/ExampleBadge'
import { COORDINATOR_GUEST_THRESHOLD, SAMPLE_COORDINATOR } from '../config/business'
import { QUICK_REPLIES, assistantReply, isArabic, welcome, type AssistantReply } from '../lib/assistant'

/**
 * WhatsApp assistant mock (supporting). Direction E page with a WhatsApp-style chat in brand
 * colours. Replies come from lib/assistant.ts: scripted rules, no AI, nothing is sent anywhere.
 */

type Message = { id: number; from: 'you'; text: string } | { id: number; from: 'bot'; reply: AssistantReply }

const TYPING_MS = 700
const FEATURES = [
  'Answers in Arabic and English',
  'Shows example spaces and prices',
  'Lists likely permit steps, never final advice: the team confirms permits',
  `Passes events of ${COORDINATOR_GUEST_THRESHOLD}+ guests, and anything it can't answer, to a person`,
]

function BotBubble({ reply }: { reply: AssistantReply }) {
  const rtl = reply.lang === 'ar'
  return (
    <div className="flex justify-start">
      <div dir={rtl ? 'rtl' : 'ltr'} lang={reply.lang} className={`max-w-[85%] rounded-[14px] rounded-tl-[4px] bg-white px-4 py-3 text-[15px] leading-[22px] text-ink shadow-sm ${rtl ? 'text-right' : ''}`}>
        {reply.text.map((t) => <p key={t} className="mt-2 first:mt-0">{t}</p>)}
        {reply.spaces && (
          <ul className="mt-3 space-y-2" dir="ltr">
            {reply.spaces.map((s) => (
              <li key={s.id}>
                <Link to={`/space/${s.id}`} className="block border border-line px-3 py-2 text-left hover:border-ink focus-visible:outline-2 focus-visible:outline-teal">
                  <span className="flex items-center justify-between gap-2"><span className="font-semibold">{s.name}</span><ExampleBadge /></span>
                  <span className="block text-[13px] text-muted">{s.detail}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {reply.link && (
          <Link to={reply.link.to} className="mt-3 inline-block font-semibold text-coral underline underline-offset-4">{reply.link.label} →</Link>
        )}
      </div>
    </div>
  )
}

export default function Assistant() {
  const [messages, setMessages] = useState<Message[]>(() => [{ id: 0, from: 'bot', reply: welcome() }])
  const [draft, setDraft] = useState('')
  const [typing, setTyping] = useState(false)
  const nextId = useRef(1)
  const scroller = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages, typing])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const send = (text: string) => {
    const t = text.trim()
    if (!t || typing) return
    setMessages((m) => [...m, { id: nextId.current++, from: 'you', text: t }])
    setDraft('')
    setTyping(true)
    timer.current = window.setTimeout(() => {
      setMessages((m) => [...m, { id: nextId.current++, from: 'bot', reply: assistantReply(t) }])
      setTyping(false)
    }, TYPING_MS)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    send(draft)
  }
  const handedOff = messages.some((m) => m.from === 'bot' && m.reply.handoff)

  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-12">
      <div className="grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_460px] lg:gap-16 lg:py-16">
        <section>
          <p className="e-eyebrow text-muted">WhatsApp assistant · scripted demo</p>
          <h1 className="e-display mt-6 text-[clamp(40px,6vw,96px)] text-ink">Ask us on WhatsApp</h1>
          <p className="mt-6 max-w-xl text-[18px] leading-[28px] text-muted">
            Renters and owners already use WhatsApp, so that's where our assistant answers the quick questions and hands
            the rest to a person.
          </p>
          <ul className="mt-10 max-w-xl">
            {FEATURES.map((f) => (
              <li key={f} className="e-rule flex gap-3 py-4 text-[17px]"><span aria-hidden className="text-coral">✓</span>{f}</li>
            ))}
          </ul>
          <p className="mt-6 max-w-xl text-[14px] text-muted">
            Prototype: replies are prepared rules, not AI, and nothing is sent to WhatsApp. Spaces and prices are examples; the
            coordinator is a sample contact.
          </p>
        </section>

        <section aria-label="Chat with the Space Revival assistant" className="flex h-[min(760px,78svh)] min-h-[560px] flex-col overflow-hidden rounded-[28px] border border-line bg-sand shadow-xl">
          <header className="flex items-center gap-3 bg-deep px-5 py-4 text-on-accent">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-coral">
              <img src="./logos/icon-white.svg" alt="" className="size-6" />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold">Space Revival</span>
              <span className="block truncate text-[13px] text-on-accent/70">{handedOff ? `${SAMPLE_COORDINATOR.name} · sample contact` : 'Assistant · scripted demo'}</span>
            </span>
          </header>

          <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-4 py-5" aria-live="polite">
            {messages.map((m) =>
              m.from === 'you' ? (
                <div key={m.id} className="flex justify-end">
                  <p dir={isArabic(m.text) ? 'rtl' : 'ltr'} className="max-w-[85%] rounded-[14px] rounded-tr-[4px] bg-green-tint px-4 py-3 text-[15px] leading-[22px] text-ink shadow-sm">{m.text}</p>
                </div>
              ) : (
                <div key={m.id}>
                  <BotBubble reply={m.reply} />
                  {m.reply.handoff && (
                    <p className="mx-auto mt-3 w-fit rounded-full bg-white/70 px-4 py-1.5 text-center text-[12px] text-muted">
                      Passed to {SAMPLE_COORDINATOR.name} · sample contact
                    </p>
                  )}
                </div>
              ),
            )}
            {typing && (
              <div className="flex justify-start" aria-label="The assistant is typing">
                <span className="rounded-[14px] rounded-tl-[4px] bg-white px-4 py-3 text-muted shadow-sm">
                  <span className="inline-flex gap-1" aria-hidden><span className="animate-pulse">●</span><span className="animate-pulse [animation-delay:150ms]">●</span><span className="animate-pulse [animation-delay:300ms]">●</span></span>
                </span>
              </div>
            )}
          </div>

          <div className="border-t border-line bg-sand px-3 pt-3">
            <div className="flex gap-2 overflow-x-auto pb-3" role="group" aria-label="Quick questions">
              {QUICK_REPLIES.map((q) => (
                <button key={q} type="button" dir={isArabic(q) ? 'rtl' : 'ltr'} onClick={() => send(q)} disabled={typing}
                  className="focus-ring shrink-0 rounded-full border border-line bg-white px-3 py-1.5 text-[13px] text-ink transition hover:border-ink disabled:opacity-50">
                  {q}
                </button>
              ))}
            </div>
            <form onSubmit={submit} className="flex items-center gap-2 pb-3">
              <label htmlFor="chat-input" className="sr-only">Message</label>
              <input id="chat-input" value={draft} onChange={(e) => setDraft(e.target.value)} dir="auto" placeholder="Type a message (English or العربية)"
                className="input flex-1 rounded-full py-2.5" autoComplete="off" />
              <button type="submit" disabled={!draft.trim() || typing} aria-label="Send"
                className="focus-ring grid size-11 shrink-0 place-items-center rounded-full bg-ink text-on-accent transition disabled:opacity-40">
                ➤
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  )
}
