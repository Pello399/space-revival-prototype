import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AiTag from '../../components/AiTag'
import LiveChips from '../../components/discover/LiveChips'
import SampleVoice, { SAMPLE_VOICE_SENTENCE } from '../../components/discover/SampleVoice'
import {
  CITIES,
  COMING_LATER_EVENTS,
  EVENT_TYPE_LABEL,
  LAUNCH_EVENT_GROUPS,
  SAUDI_FILTER_IDS,
  SAUDI_FILTER_LABEL,
  type City,
  type EventType,
  type SaudiFilterId,
} from '../../config/business'
import { briefChips } from '../../lib/briefChips'
import { EMPTY_BRIEF } from '../../lib/journey'
import { formatSAR } from '../../lib/pricing'
import { useJourney } from '../../state/JourneyContext'

/**
 * Renter step 1: describe the event (step-by-step or one sentence with live parse chips
 * and simulated sample voice request).
 */

const STEPS = ['Event', 'Guests', 'Where, when & needs', 'Budget'] as const
const GUEST_PRESETS = [20, 40, 60, 80, 150, 200]
const BUDGET_PRESETS = [1500, 3000, 4000, 6000]

const chip = (on: boolean) =>
  `focus-ring rounded-full border px-4 py-2 text-[15px] transition ${on ? 'border-ink bg-ink/5 font-semibold' : 'border-line bg-white hover:border-ink/40'}`

export default function DescribeEvent() {
  const { state, dispatch } = useJourney()
  const navigate = useNavigate()
  const saved = state.brief ?? EMPTY_BRIEF
  const savedAsText = saved.freeText !== '' && !saved.eventType && !saved.guests && !saved.city && !saved.budgetSAR

  const [mode, setMode] = useState<'steps' | 'text'>(savedAsText ? 'text' : 'steps')
  const [step, setStep] = useState(0)
  const [eventType, setEventType] = useState<EventType | null>(saved.eventType)
  const [guests, setGuests] = useState<number | null>(saved.guests)
  const [city, setCity] = useState<City | null>(saved.city)
  const [date, setDate] = useState(saved.date ?? '')
  const [budget, setBudget] = useState<number | null>(saved.budgetSAR)
  const [filters, setFilters] = useState<SaudiFilterId[]>(saved.filters ?? [])
  const [text, setText] = useState(saved.freeText)
  const [voicePlaying, setVoicePlaying] = useState(false)

  const toggleFilter = (id: SaudiFilterId) =>
    setFilters((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  const liveChips = useMemo(
    () => briefChips({ ...EMPTY_BRIEF, freeText: text, filters }),
    [text, filters],
  )

  const findSpaces = () => {
    dispatch({
      type: 'setBrief',
      brief:
        mode === 'text'
          ? { ...EMPTY_BRIEF, freeText: text.trim(), filters }
          : { ...EMPTY_BRIEF, eventType, guests, city, date: date || null, budgetSAR: budget, filters },
    })
    navigate('/matches')
  }

  const startSampleVoice = () => {
    setMode('text')
    setText('')
    setVoicePlaying(true)
  }

  if (mode === 'text') {
    return (
      <section className="mx-auto max-w-3xl px-4 py-10 md:px-6 md:py-16">
        <h1 className="sr-only">Describe your event</h1>
        <p className="label">Find a venue</p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h2>Describe your event in one sentence</h2>
          {!voicePlaying && (
            <button type="button" onClick={startSampleVoice} className="btn-secondary h-11 px-4 text-[14px]">
              Play sample voice brief
            </button>
          )}
        </div>
        <AiTag className="mt-3"><span className="text-[14px] text-slate">We read your sentence and match it to licensed spaces that fit.</span></AiTag>
        <p className="mt-1 text-slate">What it is, how many guests, which city and your budget in SAR.</p>

        {voicePlaying && (
          <SampleVoice
            sentence={SAMPLE_VOICE_SENTENCE}
            onText={setText}
            onDone={() => setVoicePlaying(false)}
            onStop={() => setVoicePlaying(false)}
          />
        )}

        <label htmlFor="brief-text" className="sr-only">Your event in one sentence</label>
        <textarea
          id="brief-text"
          rows={3}
          value={text}
          onChange={(e) => {
            setVoicePlaying(false)
            setText(e.target.value)
          }}
          placeholder="Product launch for 80 guests in Khobar, Thursday evening, budget 4,000 SAR"
          className="input mt-6 text-[19px] leading-relaxed"
        />

        <LiveChips chips={liveChips} />

        <div className="mt-6">
          <p className="label">Optional space needs</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {SAUDI_FILTER_IDS.map((id) => (
              <button key={id} type="button" aria-pressed={filters.includes(id)} onClick={() => toggleFilter(id)} className={chip(filters.includes(id))}>
                {SAUDI_FILTER_LABEL[id]}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => { setVoicePlaying(false); setMode('steps') }} className="btn-ghost">Back to the questions</button>
          <button type="button" onClick={findSpaces} className="btn-primary">Find my spaces</button>
        </div>
      </section>
    )
  }

  const last = step === STEPS.length - 1
  return (
    <section className="mx-auto max-w-3xl px-4 py-10 md:px-6 md:py-16">
      <h1 className="sr-only">Describe your event</h1>
      <div className="flex gap-2" aria-hidden>
        {STEPS.map((s, i) => <div key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-ink' : 'bg-line'}`} />)}
      </div>
      <p className="label mt-4">Step {step + 1} of {STEPS.length} · {STEPS[step]}</p>

      {step === 0 && (
        <>
          <h2 className="mt-2">What are you planning?</h2>
          <AiTag className="mt-3"><span className="text-[14px] text-slate">Your answers drive AI matching: only licensed spaces that fit.</span></AiTag>

          <div className="mt-6 space-y-6">
            {LAUNCH_EVENT_GROUPS.map((group) => (
              <div key={group.label}>
                <p className="label text-slate">{group.label}</p>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {group.events.map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={eventType === t}
                      onClick={() => setEventType(t)}
                      className={`card focus-ring p-4 text-left font-semibold transition ${eventType === t ? 'border-ink! bg-ink/5' : 'hover:border-ink/40'}`}
                    >
                      {EVENT_TYPE_LABEL[t]}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div className="border-t border-line pt-6">
              <p className="label text-slate">Coming later (not available at launch)</p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {COMING_LATER_EVENTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled
                    aria-disabled="true"
                    className="rounded-card border border-line bg-cloud/70 p-4 text-left opacity-60 cursor-not-allowed"
                  >
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate">{item.label}</span>
                      <span className="badge bg-line text-slate">Coming later</span>
                    </span>
                    <span className="mt-1.5 block text-[13px] text-slate">{item.note}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
      {step === 1 && (
        <>
          <h2 className="mt-2">How many guests?</h2>
          <div className="mt-6 flex flex-wrap gap-2">
            {GUEST_PRESETS.map((g) => (
              <button key={g} type="button" aria-pressed={guests === g} onClick={() => setGuests(g)} className={chip(guests === g)}>
                {g === 200 ? '200+' : `About ${g}`}
              </button>
            ))}
          </div>
        </>
      )}
      {step === 2 && (
        <>
          <h2 className="mt-2">Where, when &amp; space needs</h2>
          <div className="mt-6 flex flex-wrap gap-2">
            {CITIES.map((c) => (
              <button key={c} type="button" aria-pressed={city === c} onClick={() => setCity(c)} className={chip(city === c)}>{c}</button>
            ))}
          </div>
          <label className="mt-5 block max-w-xs">
            <span className="label">Date</span>
            <input className="input mt-1" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <div className="mt-6">
            <p className="label">Event requirements (optional)</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SAUDI_FILTER_IDS.map((id) => (
                <button key={id} type="button" aria-pressed={filters.includes(id)} onClick={() => toggleFilter(id)} className={chip(filters.includes(id))}>
                  {SAUDI_FILTER_LABEL[id]}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
      {step === 3 && (
        <>
          <h2 className="mt-2">What's your budget?</h2>
          <p className="mt-1 text-slate">For the space, incl. VAT. Add-ons come later.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {BUDGET_PRESETS.map((b) => (
              <button key={b} type="button" aria-pressed={budget === b} onClick={() => setBudget(b)} className={chip(budget === b)}>
                Up to {formatSAR(b)}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="mt-10 flex flex-wrap items-center gap-3">
        {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="btn-ghost">Back</button>}
        {last ? (
          <button type="button" onClick={findSpaces} className="btn-primary">Find my spaces</button>
        ) : (
          <button type="button" onClick={() => setStep(step + 1)} className="btn-secondary">Next</button>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button type="button" onClick={startSampleVoice} className="btn-ghost text-violet">
            Try sample voice brief
          </button>
          <button type="button" onClick={() => setMode('text')} className="btn-ghost text-slate">
            Rather type it in one sentence?
          </button>
        </div>
      </div>
    </section>
  )
}
