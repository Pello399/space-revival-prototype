import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AiTag from '../components/AiTag'
import ExampleBadge from '../components/ExampleBadge'
import { COORDINATOR_GUEST_THRESHOLD, SAMPLE_COORDINATOR } from '../config/business'
import { getSpace } from '../data/spaces'
import {
  QUICK_REPLIES,
  RULE_LABEL,
  assistantReply,
  formatDay,
  isArabic,
  welcome,
  type AssistantAction,
  type AssistantReply,
} from '../lib/assistant'
import { useJourney } from '../state/JourneyContext'

/**
 * WhatsApp assistant mock (100% offline scripted rules). Supports deterministic in-app
 * demo actions (start booking, move date, ask owner) and "Why this answer" transparency.
 */

type Message =
  | { id: number; from: 'you'; text: string }
  | { id: number; from: 'bot'; reply: AssistantReply; actionDone?: boolean }
  | { id: number; from: 'note'; text: string }

const TYPING_MS = 600
const OWNER_REPLY_MS = 2200
const FEATURES = [
  'Answers in Arabic and English (100% offline scripted rules)',
  'Shows example spaces and starts or updates a demo booking',
  'Lists likely permit steps, never final advice: the team confirms permits',
  `Passes events of ${COORDINATOR_GUEST_THRESHOLD}+ guests, and anything it can't answer, to a person`,
]

function BotBubble({
  msg,
  onAction,
}: {
  msg: Extract<Message, { from: 'bot' }>
  onAction: (id: number, action: AssistantAction) => void
}) {
  const { reply, actionDone } = msg
  const rtl = reply.lang === 'ar'
  const [whyOpen, setWhyOpen] = useState(false)

  return (
    <div className="flex justify-start">
      <div
        dir={rtl ? 'rtl' : 'ltr'}
        lang={reply.lang}
        className={`max-w-[88%] rounded-[14px] rounded-tl-[4px] bg-white px-4 py-3 text-[15px] leading-[22px] text-ink shadow-sm ${rtl ? 'text-right' : ''}`}
      >
        {reply.text.map((t) => (
          <p key={t} className="mt-2 first:mt-0">{t}</p>
        ))}

        {reply.spaces && (
          <ul className="mt-3 space-y-2" dir="ltr">
            {reply.spaces.map((s) => (
              <li key={s.id}>
                <Link
                  to={`/space/${s.id}`}
                  className="block rounded-chip border border-line px-3 py-2 text-left hover:border-ink focus-visible:outline-2 focus-visible:outline-focus"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{s.name}</span>
                    <ExampleBadge />
                  </span>
                  <span className="block text-[13px] text-slate">{s.detail}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {reply.action && (
          <div className="mt-3">
            <button
              type="button"
              disabled={actionDone}
              onClick={() => onAction(msg.id, reply.action!)}
              className="btn-secondary h-10 px-4 text-[13px] disabled:opacity-50"
            >
              {actionDone ? 'Done (demo)' : reply.action.label}
            </button>
          </div>
        )}

        {reply.link && (
          <Link to={reply.link.to} className="mt-3 inline-block font-semibold text-violet underline underline-offset-4">
            {reply.link.label} →
          </Link>
        )}

        <div className="mt-2.5 border-t border-line/70 pt-2" dir="ltr">
          <button
            type="button"
            aria-expanded={whyOpen}
            onClick={() => setWhyOpen((o) => !o)}
            className="text-[12px] font-medium text-slate underline underline-offset-2 hover:text-ink"
          >
            {whyOpen ? 'Hide why' : 'Why this answer'}
          </button>
          {whyOpen && (
            <p className="mt-1.5 text-[12px] leading-4 text-slate">
              Rule: <strong className="text-ink">{RULE_LABEL[reply.rule]}</strong>
              {reply.matched ? ` · matched "${reply.matched}"` : ''}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Assistant() {
  const { state, dispatch } = useJourney()
  const navigate = useNavigate()
  const [messages, setMessages] = useState<Message[]>(() => [{ id: 0, from: 'bot', reply: welcome() }])
  const [draft, setDraft] = useState('')
  const [typing, setTyping] = useState(false)
  const [lastSpaceId, setLastSpaceId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const nextId = useRef(1)
  const scroller = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const ownerTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages, typing])

  useEffect(() => () => {
    window.clearTimeout(timer.current)
    window.clearTimeout(ownerTimer.current)
  }, [])

  const quick = useMemo(() => {
    const lastBot = [...messages].reverse().find((m): m is Extract<Message, { from: 'bot' }> => m.from === 'bot')
    const follow = lastBot?.reply.followUps ?? []
    return [...new Set([...follow, ...QUICK_REPLIES])]
  }, [messages])

  const send = (text: string) => {
    const t = text.trim()
    if (!t || typing) return
    setMessages((m) => [...m, { id: nextId.current++, from: 'you', text: t }])
    setDraft('')
    setTyping(true)
    timer.current = window.setTimeout(() => {
      const reply = assistantReply(t, { draftSpaceId: state.draft?.spaceId ?? null, lastSpaceId })
      if (reply.spaces?.[0]?.id) setLastSpaceId(reply.spaces[0].id)
      setMessages((m) => [...m, { id: nextId.current++, from: 'bot', reply }])
      setTyping(false)
    }, TYPING_MS)
  }

  const runAction = (messageId: number, action: AssistantAction) => {
    setMessages((m) => m.map((item) => (item.id === messageId && item.from === 'bot' ? { ...item, actionDone: true } : item)))

    if (action.kind === 'startBooking') {
      dispatch({ type: 'selectSpace', spaceId: action.spaceId })
      if (action.date) dispatch({ type: 'updateDraft', patch: { date: action.date } })
      navigate(`/book/${action.spaceId}`)
      return
    }

    if (action.kind === 'setDate') {
      dispatch({ type: 'updateDraft', patch: { date: action.date } })
      setMessages((m) => [
        ...m,
        { id: nextId.current++, from: 'note', text: `Demo booking date updated to ${formatDay(action.date)}` },
      ])
      return
    }

    if (action.kind === 'askOwner') {
      const spaceName = getSpace(action.spaceId)?.name ?? 'the space'
      setMessages((m) => [
        ...m,
        { id: nextId.current++, from: 'note', text: `Demo request sent to the example owner of ${spaceName}` },
      ])
      window.clearTimeout(ownerTimer.current)
      ownerTimer.current = window.setTimeout(() => {
        setToast(`Demo notification · Example owner of ${spaceName} approved: ${action.request}`)
        setMessages((m) => [
          ...m,
          { id: nextId.current++, from: 'note', text: `Owner reply (demo): "${action.request}" works for ${spaceName}.` },
        ])
      }, OWNER_REPLY_MS)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    send(draft)
  }

  const handedOff = messages.some((m) => m.from === 'bot' && m.reply.handoff)

  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-12">
      {toast && (
        <div role="status" className="fixed right-4 top-20 z-50 flex max-w-sm items-start gap-3 rounded-card border border-line bg-white p-4 text-ink shadow-2">
          <span className="ai-tag shrink-0">Demo</span>
          <p className="flex-1 text-[13px] font-medium">{toast}</p>
          <button type="button" onClick={() => setToast(null)} className="text-[12px] font-semibold text-slate hover:text-ink">
            Close
          </button>
        </div>
      )}

      <div className="grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_460px] lg:gap-16 lg:py-16">
        <section>
          <AiTag><span className="e-eyebrow text-slate">WhatsApp assistant · scripted demo</span></AiTag>
          <h1 className="e-display mt-6 text-[clamp(40px,6vw,96px)] text-ink">Ask us on WhatsApp</h1>
          <p className="mt-6 max-w-xl text-[18px] leading-[28px] text-slate">
            Renters and owners already use WhatsApp, so that's where our assistant answers the quick questions, sets up a
            demo booking, and hands complex requests to a person.
          </p>
          <ul className="mt-10 max-w-xl">
            {FEATURES.map((f) => (
              <li key={f} className="e-rule flex gap-3 py-4 text-[17px]"><span aria-hidden className="text-violet">✓</span>{f}</li>
            ))}
          </ul>
          <p className="mt-6 max-w-xl text-[14px] text-slate">
            Prototype: replies and demo actions run 100% offline from prepared rules, and nothing is sent to WhatsApp.
            Spaces and prices are examples; the coordinator is a sample contact.
          </p>
        </section>

        <section aria-label="Chat with the Masa7a assistant" className="flex h-[min(760px,78svh)] min-h-[560px] flex-col overflow-hidden rounded-[28px] border border-line bg-cloud shadow-xl">
          <header className="flex items-center gap-3 bg-deep px-5 py-4 text-on-accent">
            <img src="./logos/masa7a-app-icon.svg" alt="" className="size-10 shrink-0" />
            <span className="min-w-0">
              <span className="block font-semibold">Masa7a</span>
              <span className="block truncate text-[13px] text-on-accent/70">
                {handedOff ? `${SAMPLE_COORDINATOR.name} · sample contact` : 'AI assistant · offline scripted demo'}
              </span>
            </span>
          </header>

          <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-4 py-5" aria-live="polite">
            {messages.map((m) =>
              m.from === 'you' ? (
                <div key={m.id} className="flex justify-end">
                  <p dir={isArabic(m.text) ? 'rtl' : 'ltr'} className="max-w-[85%] rounded-[14px] rounded-tr-[4px] bg-mint-tint px-4 py-3 text-[15px] leading-[22px] text-ink shadow-sm">
                    {m.text}
                  </p>
                </div>
              ) : m.from === 'note' ? (
                <p key={m.id} className="mx-auto w-fit rounded-full bg-white/80 px-4 py-1.5 text-center text-[12px] font-medium text-slate">
                  {m.text}
                </p>
              ) : (
                <div key={m.id}>
                  <BotBubble msg={m} onAction={runAction} />
                  {m.reply.handoff && (
                    <p className="mx-auto mt-3 w-fit rounded-full bg-white/70 px-4 py-1.5 text-center text-[12px] text-slate">
                      Passed to {SAMPLE_COORDINATOR.name} · sample contact
                    </p>
                  )}
                </div>
              ),
            )}
            {typing && (
              <div className="flex justify-start" aria-label="The assistant is typing">
                <span className="rounded-[14px] rounded-tl-[4px] bg-white px-4 py-3 text-slate shadow-sm">
                  <span className="inline-flex gap-1" aria-hidden>
                    <span className="animate-pulse">●</span>
                    <span className="animate-pulse [animation-delay:150ms]">●</span>
                    <span className="animate-pulse [animation-delay:300ms]">●</span>
                  </span>
                </span>
              </div>
            )}
          </div>

          <div className="border-t border-line bg-cloud px-3 pt-3">
            <div className="flex gap-2 overflow-x-auto pb-3" role="group" aria-label="Quick questions">
              {quick.map((q) => (
                <button
                  key={q}
                  type="button"
                  dir={isArabic(q) ? 'rtl' : 'ltr'}
                  onClick={() => send(q)}
                  disabled={typing}
                  className="focus-ring shrink-0 rounded-full border border-line bg-white px-3 py-1.5 text-[13px] text-ink transition hover:border-ink disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
            <form onSubmit={submit} className="flex items-center gap-2 pb-3">
              <label htmlFor="chat-input" className="sr-only">Message</label>
              <input
                id="chat-input"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                dir="auto"
                placeholder="Type a message (English or العربية)"
                className="input flex-1 rounded-full py-2.5"
                autoComplete="off"
              />
              <button
                type="submit"
                disabled={!draft.trim() || typing}
                aria-label="Send"
                className="focus-ring grid size-11 shrink-0 place-items-center rounded-full bg-ink text-on-accent transition disabled:opacity-40"
              >
                ➤
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  )
}
