import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ExampleBadge from '../../components/ExampleBadge'
import PriceSummary from '../../components/PriceSummary'
import {
  CANCELLATION_TERMS,
  DEPOSIT_HOLD,
  GEA_PERMIT_WORKING_DAYS,
  PERSONAL_MAX_GUESTS,
  PERSONAL_MIN_LEAD_HOURS,
  RENTER_SERVICE_FEE_RATE,
  SPACE_TYPE_LABEL,
  VAT_RATE,
  type RenterTrack,
} from '../../config/business'
import { ADDONS } from '../../data/addons'
import { getSpace } from '../../data/spaces'
import type { AddOn } from '../../data/types'
import {
  DEFAULT_EXAMPLE_CR,
  EXAMPLE_NAFATH_PERSONAL,
  EXAMPLE_NAFATH_SIGNATORY,
  INITIAL_PRO_DOCUMENTS,
  PRO_DOCUMENTS,
  allProDocumentsResolved,
  earliestBookingDate,
  lookupExampleCR,
  resolveTrack,
  tooSoonForPersonal,
  type PermitRoute,
  type ProDocumentId,
  type ProDocumentsState,
} from '../../lib/bookingTrack'
import { makeReference, type BookingDraft } from '../../lib/journey'
import { isLicensed } from '../../lib/licences'
import { PERMIT_DISCLAIMER, likelyPermitSteps, tooSoonForPermit } from '../../lib/permits'
import { addOnHours, addOnPrice, dayRateIsCheaper, formatSAR, priceBooking, validateBooking } from '../../lib/pricing'
import { useJourney } from '../../state/JourneyContext'

/**
 * Renter step 4: book. Direction E style (docs/DESIGN.md).
 * Four-step flow with Personal vs. Professional track split, PDPL consent before sign-in,
 * mocked Nafath & Wathq CR/VAT lookup, document checklist, and quote/tax invoice preview.
 */

type BookStep = 1 | 2 | 3 | 4

const MAX_HOURS = 12
const MAX_DAYS = 7
const GUEST_CHIPS = [40, 80, 150, 180] as const

export default function Book() {
  const { id = '' } = useParams()
  const { state, dispatch } = useJourney()
  const navigate = useNavigate()
  const space = getSpace(id)
  const draft = state.draft?.spaceId === id ? state.draft : null

  const [step, setStep] = useState<BookStep>(1)
  const [confirm18, setConfirm18] = useState(false)
  const [confirmPrivate, setConfirmPrivate] = useState(false)
  const [crInput, setCrInput] = useState(draft?.company?.crNumber ?? '')
  const [crError, setCrError] = useState<string | null>(null)
  const [permitRoute, setPermitRoute] = useState<PermitRoute>('registered-organiser')
  const [permitNumber, setPermitNumber] = useState('')
  const [docs, setDocs] = useState<ProDocumentsState>(INITIAL_PRO_DOCUMENTS)
  const [poNumber, setPoNumber] = useState('')
  const [quoteSaved, setQuoteSaved] = useState(false)

  // Arriving from a link or the slider: start (or keep) the draft for this space.
  useEffect(() => {
    if (space && state.draft?.spaceId !== space.id) dispatch({ type: 'selectSpace', spaceId: space.id })
  }, [space, state.draft?.spaceId, dispatch])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [step])

  if (!space) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-20 md:px-6">
        <p className="e-eyebrow text-slate">Space not found</p>
        <h1 className="e-display mt-4 text-[clamp(40px,6vw,72px)]">We couldn't find that space</h1>
        <Link to="/find" className="e-line-btn mt-8 text-ink">Find a venue<span className="e-arrow" aria-hidden>→</span></Link>
      </section>
    )
  }
  if (!draft) return null

  const { unit, quantity, addOnIds } = draft
  const update = (patch: Partial<Omit<BookingDraft, 'spaceId'>>) => dispatch({ type: 'updateDraft', patch })

  const effectiveGuests = draft.guests ?? state.brief?.guests ?? null
  const needsGeaPermit = Boolean(draft.isPublic || draft.isTicketed)
  const resolution = resolveTrack({
    chosenTrack: draft.track,
    isPublic: Boolean(draft.isPublic),
    isTicketed: Boolean(draft.isTicketed),
    guests: effectiveGuests,
  })
  const effectiveTrack = resolution.effectiveTrack
  const isPro = effectiveTrack === 'professional'

  const problem = validateBooking(space, unit, quantity)
  const breakdown = problem ? null : priceBooking({ space, unit, quantity, addOnIds, track: effectiveTrack })
  const dayIsCheaper = unit === 'hour' && dayRateIsCheaper(space, quantity)
  const hourlyTotal = space.pricePerHour * quantity
  const min = unit === 'hour' ? space.minHours : 1
  const max = unit === 'hour' ? MAX_HOURS : MAX_DAYS

  const today = new Date().toISOString().slice(0, 10)
  const earliestDate = earliestBookingDate(today, needsGeaPermit)
  const tooSoonPermit = Boolean(needsGeaPermit && draft.date && tooSoonForPermit(draft.date, today))
  const tooSoonPrivate = Boolean(!needsGeaPermit && draft.date && tooSoonForPersonal(draft.date, today))
  const tooSoon = tooSoonPermit || tooSoonPrivate
  const licensed = isLicensed(space)

  const longDate = (d: string) =>
    new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

  const toggleAddOn = (a: AddOn['id']) =>
    update({ addOnIds: addOnIds.includes(a) ? addOnIds.filter((x) => x !== a) : [...addOnIds, a] })
  const setUnit = (u: 'hour' | 'day') => u !== unit && update({ unit: u, quantity: u === 'hour' ? space.minHours : 1 })

  const selectTrack = (track: RenterTrack) => {
    update({ track, nafathVerified: false })
  }

  const runCrLookup = (raw: string) => {
    const res = lookupExampleCR(raw)
    if (!res.ok) {
      setCrError(res.message)
      return
    }
    setCrError(null)
    setCrInput(res.company.crNumber)
    update({ company: res.company })
  }

  const fillExampleCompany = () => {
    setCrInput(DEFAULT_EXAMPLE_CR)
    runCrLookup(DEFAULT_EXAMPLE_CR)
  }

  const attachExampleDoc = (docId: ProDocumentId, fileName: string, isExample: boolean) => {
    setDocs((prev) => ({ ...prev, [docId]: { mode: 'attached', fileName, isExample } }))
  }

  const attachAllExamples = () => {
    setDocs({
      insurance: { mode: 'attached', fileName: PRO_DOCUMENTS[0].exampleFile, isExample: true },
      'operating-plan': { mode: 'attached', fileName: PRO_DOCUMENTS[1].exampleFile, isExample: true },
      'vendor-list': { mode: 'attached', fileName: PRO_DOCUMENTS[2].exampleFile, isExample: true },
    })
  }

  const markDocDeadline = (docId: ProDocumentId) => {
    setDocs((prev) => ({ ...prev, [docId]: { mode: 'deadline' } }))
  }

  const step1Ready = Boolean(licensed && breakdown && draft.date && draft.isPublic !== null && draft.isTicketed !== null && !tooSoon)
  const step2Ready = draft.pdplConsent
  const step3Ready = isPro
    ? draft.nafathVerified && Boolean(draft.company)
    : draft.nafathVerified && confirm18 && confirmPrivate
  const step4Ready = isPro ? allProDocumentsResolved(docs) : true
  const canConfirm = Boolean(step1Ready && step2Ready && step3Ready && step4Ready)

  const waitingOn = (() => {
    if (!licensed) return 'This space is not bookable yet'
    if (step === 1) {
      if (!draft.date) return 'Choose a date to continue'
      if (draft.isPublic === null) return 'Say whether the event is public to continue'
      if (draft.isTicketed === null) return 'Say whether tickets are issued to continue'
      if (tooSoon) return 'Choose an eligible date to continue'
      if (problem) return 'Fix the booking length to continue'
      return null
    }
    if (step === 2) {
      return draft.pdplConsent ? null : 'Tick the PDPL consent box to continue'
    }
    if (step === 3) {
      if (!draft.pdplConsent) return 'Complete PDPL consent first'
      if (!draft.nafathVerified) return 'Complete the demo Nafath approval to continue'
      if (!isPro && (!confirm18 || !confirmPrivate)) return 'Confirm age 18+ and private gathering rules to continue'
      if (isPro && !draft.company) return 'Look up or fill an example company CR to continue'
      return null
    }
    if (isPro && !allProDocumentsResolved(docs)) {
      return 'Attach each document or choose Submit before deadline to confirm'
    }
    return null
  })()

  const confirmBooking = () => {
    if (!canConfirm) return
    dispatch({ type: 'confirm', reference: makeReference(), confirmedAt: new Date().toISOString() })
    navigate('/confirmation')
  }

  const STEP_LABELS: { n: BookStep; label: string }[] = [
    { n: 1, label: 'Track & details' },
    { n: 2, label: 'PDPL consent' },
    { n: 3, label: 'Verify' },
    { n: 4, label: isPro ? 'Documents & confirm' : 'Review & confirm' },
  ]

  const primaryCta = (() => {
    if (step === 1) return { label: 'Continue to PDPL consent', disabled: !step1Ready, action: () => setStep(2) }
    if (step === 2) return { label: 'Continue to sign in', disabled: !step2Ready, action: () => setStep(3) }
    if (step === 3) return { label: 'Continue to review', disabled: !step3Ready, action: () => setStep(4) }
    return { label: isPro ? 'Confirm company booking' : 'Confirm booking', disabled: !canConfirm, action: confirmBooking }
  })()

  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-12">
      <header className="pt-12 md:pt-16">
        <nav aria-label="Booking steps">
          <ol className="flex flex-wrap gap-x-6 gap-y-2">
            {STEP_LABELS.map((s) => {
              const current = s.n === step
              const canJump = s.n < step
              return (
                <li key={s.n} className={`e-eyebrow text-[12px] ${current ? 'text-ink' : 'text-slate'}`}>
                  <button
                    type="button"
                    disabled={!canJump && !current}
                    onClick={() => canJump && setStep(s.n)}
                    aria-current={current ? 'step' : undefined}
                    className={`inline-flex min-h-11 items-center gap-2 border-b-2 pb-1 focus-visible:outline-2 focus-visible:outline-focus ${
                      current ? 'border-violet text-ink' : canJump ? 'border-transparent hover:text-ink' : 'cursor-default border-transparent opacity-60'
                    }`}
                  >
                    <span className="tabular-nums">{String(s.n).padStart(2, '0')}</span>
                    {s.label}
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span className="e-eyebrow text-slate">Book · {SPACE_TYPE_LABEL[space.type]} · {space.district} · {space.city}</span>
          <ExampleBadge />
          <span className={isPro ? 'badge bg-violet-tint text-violet' : 'badge-vetted'}>
            {isPro ? 'Professional · Business' : 'Personal · Private'}
          </span>
        </div>
        <h1 className="e-display mt-4 text-[clamp(40px,6vw,96px)] text-ink">{space.name}</h1>
      </header>

      <div className="grid gap-16 py-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:py-16">
        <div className="min-w-0 space-y-12">
          {step === 1 && (
            <>
              <section>
                <p className="e-eyebrow text-slate">Individual or business?</p>
                <h2 className="e-display mt-2 text-[28px] text-ink">Choose your booking track</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2" role="group" aria-label="Individual or business track">
                  <button
                    type="button"
                    aria-pressed={effectiveTrack === 'personal'}
                    onClick={() => selectTrack('personal')}
                    className={`focus-ring rounded-card border p-5 text-left transition ${
                      effectiveTrack === 'personal' ? 'border-ink bg-white shadow-1' : 'border-line bg-white hover:border-ink/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-[20px] font-bold text-ink">Personal</span>
                      <span className="badge-vetted">Individual</span>
                    </div>
                    <p className="mt-2 text-[14px] leading-5 text-slate">
                      One person, 18+, private gathering, no tickets, up to {PERSONAL_MAX_GUESTS} guests. Book from {PERSONAL_MIN_LEAD_HOURS} hours ahead. Nafath sign-in only.
                    </p>
                  </button>

                  <button
                    type="button"
                    aria-pressed={effectiveTrack === 'professional'}
                    onClick={() => selectTrack('professional')}
                    className={`focus-ring rounded-card border p-5 text-left transition ${
                      effectiveTrack === 'professional' ? 'border-ink bg-white shadow-1' : 'border-line bg-white hover:border-ink/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-[20px] font-bold text-ink">Professional</span>
                      {resolution.autoSwitched ? (
                        <span className="badge bg-violet-tint text-violet">Auto-switched</span>
                      ) : (
                        <span className="badge bg-violet-tint text-violet">Business · CR</span>
                      )}
                    </div>
                    <p className="mt-2 text-[14px] leading-5 text-slate">
                      A company with an active CR, brand or public events, tax invoice. Nafath signatory check, CR and VAT lookup, and permit guidance.
                    </p>
                  </button>
                </div>

                {resolution.autoSwitched && resolution.explanation && (
                  <div role="status" className="mt-4 border-l-2 border-violet bg-violet-tint px-5 py-4 text-[15px] text-ink">
                    <p className="e-eyebrow text-[11px] text-violet">Track updated to Professional</p>
                    <p className="mt-1">{resolution.explanation}</p>
                  </div>
                )}
              </section>

              <section className="space-y-8">
                <div>
                  <label htmlFor="book-guests" className="e-eyebrow block text-slate">Estimated guests</label>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <input
                      id="book-guests"
                      type="number"
                      min={1}
                      max={1000}
                      value={effectiveGuests ?? ''}
                      placeholder="e.g. 80"
                      onChange={(e) => {
                        const val = e.target.value ? Math.max(1, Math.round(Number(e.target.value))) : null
                        update({ guests: val })
                      }}
                      className="input w-36 rounded-none tabular-nums"
                    />
                    <div className="flex flex-wrap gap-2">
                      {GUEST_CHIPS.map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => update({ guests: g })}
                          aria-pressed={effectiveGuests === g}
                          className={`focus-ring min-h-11 rounded-full border px-4 py-2 text-[14px] font-medium transition ${
                            effectiveGuests === g ? 'border-ink bg-ink text-cloud' : 'border-line bg-white text-ink hover:border-ink/40'
                          }`}
                        >
                          {g} guests
                        </button>
                      ))}
                    </div>
                  </div>
                  {effectiveGuests !== null && effectiveGuests > space.capacity && (
                    <div className="mt-3 border-l-2 border-violet bg-white px-4 py-3 text-[14px] text-ink">
                      <p>
                        {effectiveGuests} guests exceeds {space.name}'s {space.capacity}-guest capacity.{' '}
                        <Link to="/book/dammam-industrial-loft" className="font-medium underline underline-offset-2 hover:text-violet">
                          Switch to Second Industrial Loft (up to 300 guests)
                        </Link>{' '}
                        or adjust the guest count.
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <p className="e-eyebrow text-slate">Open to the public?</p>
                  <div role="group" aria-label="Is the event open to the public?" className="mt-3 inline-flex border border-ink">
                    {([[false, 'No, private'], [true, 'Yes, public']] as const).map(([value, label]) => (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={draft.isPublic === value}
                        onClick={() => update({ isPublic: value })}
                        className={`h-12 px-5 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-focus ${
                          draft.isPublic === value ? 'bg-ink text-cloud' : 'text-ink hover:bg-ink/5'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="e-eyebrow text-slate">Selling or issuing tickets?</p>
                  <div role="group" aria-label="Are tickets issued or sold?" className="mt-3 inline-flex border border-ink">
                    {([[false, 'No tickets'], [true, 'Yes, ticketed']] as const).map(([value, label]) => (
                      <button
                        key={label}
                        type="button"
                        aria-pressed={draft.isTicketed === value}
                        onClick={() => update({ isTicketed: value })}
                        className={`h-12 px-5 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-focus ${
                          draft.isTicketed === value ? 'bg-ink text-cloud' : 'text-ink hover:bg-ink/5'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {draft.isPublic === false && draft.isTicketed === false && (effectiveGuests === null || effectiveGuests <= PERSONAL_MAX_GUESTS) && (
                  <p className="text-[14px] text-slate">
                    Private gathering with no tickets and up to {PERSONAL_MAX_GUESTS} guests: no GEA permit needed.
                  </p>
                )}

                {needsGeaPermit && (
                  <div className="max-w-2xl border-l-2 border-violet bg-white px-5 py-4 text-[15px]">
                    <p>
                      <strong>Public and ticketed events need a GEA permit.</strong> A GEA-registered organiser applies, and it takes about{' '}
                      {GEA_PERMIT_WORKING_DAYS} working days (2–6+ weeks). The earliest date you can book is{' '}
                      <strong>{longDate(earliestDate)}</strong>.
                    </p>
                    <ul className="mt-3 list-disc space-y-1 pl-5 text-[14px] text-slate">
                      {likelyPermitSteps(space, effectiveGuests).map((stepText) => (
                        <li key={stepText}>{stepText}</li>
                      ))}
                    </ul>
                    <p className="mt-3 text-[13px] text-slate">{PERMIT_DISCLAIMER}</p>
                  </div>
                )}
              </section>

              <section>
                <label htmlFor="book-date" className="e-eyebrow block text-slate">Date</label>
                <input
                  id="book-date"
                  type="date"
                  value={draft.date ?? ''}
                  min={earliestDate}
                  onChange={(e) => update({ date: e.target.value || null })}
                  className="input mt-3 max-w-xs rounded-none"
                />
                {tooSoonPermit && (
                  <p className="mt-2 text-[14px] text-violet" role="alert">
                    Too soon for a GEA permit. Public and ticketed events need about {GEA_PERMIT_WORKING_DAYS} working days. Choose {longDate(earliestDate)} or later.
                  </p>
                )}
                {tooSoonPrivate && (
                  <p className="mt-2 text-[14px] text-violet" role="alert">
                    Bookings open from {PERSONAL_MIN_LEAD_HOURS} hours ahead. Choose {longDate(earliestDate)} or later.
                  </p>
                )}
                <p className="mt-3 text-[14px] text-slate">Daytime and evening only: no overnight stays.</p>
              </section>

              <section>
                <p className="e-eyebrow text-slate">How long</p>
                <div role="group" aria-label="Booking unit" className="mt-3 inline-flex border border-ink">
                  {(['hour', 'day'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      aria-pressed={unit === u}
                      onClick={() => setUnit(u)}
                      className={`h-12 px-5 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-focus ${
                        unit === u ? 'bg-ink text-cloud' : 'text-ink hover:bg-ink/5'
                      }`}
                    >
                      {u === 'hour' ? 'By the hour' : 'Full day'}
                    </button>
                  ))}
                </div>

                <div className="mt-5 flex items-center gap-4">
                  <button
                    type="button"
                    className="e-line-btn w-12 justify-center px-0! text-ink disabled:opacity-30"
                    aria-label={`One ${unit} less`}
                    disabled={quantity <= min}
                    onClick={() => update({ quantity: quantity - 1 })}
                  >
                    −
                  </button>
                  <p className="e-display min-w-40 text-center text-[40px] tabular-nums" aria-live="polite">
                    {quantity} <span className="text-[0.5em]">{unit === 'hour' ? (quantity === 1 ? 'hour' : 'hours') : quantity === 1 ? 'day' : 'days'}</span>
                  </p>
                  <button
                    type="button"
                    className="e-line-btn w-12 justify-center px-0! text-ink disabled:opacity-30"
                    aria-label={`One ${unit} more`}
                    disabled={quantity >= max}
                    onClick={() => update({ quantity: quantity + 1 })}
                  >
                    +
                  </button>
                </div>
                <p className="mt-3 text-[14px] text-slate">
                  {unit === 'hour'
                    ? `${formatSAR(space.pricePerHour)} / hour · minimum ${space.minHours} hours`
                    : `${formatSAR(space.pricePerDay)} / day`}
                </p>
                {problem && <p className="mt-2 text-[14px] text-violet" role="alert">{problem.message}</p>}

                {dayIsCheaper && (
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-l-2 border-violet bg-white px-5 py-4">
                    <p>
                      A full day costs <strong className="tabular-nums">{formatSAR(space.pricePerDay)}</strong>, less than{' '}
                      <span className="tabular-nums">{formatSAR(hourlyTotal)}</span> for {quantity} hours.
                    </p>
                    <button type="button" onClick={() => setUnit('day')} className="e-line-btn text-ink">
                      Switch to a full day<span className="e-arrow" aria-hidden>→</span>
                    </button>
                  </div>
                )}
              </section>

              <section>
                <p className="e-eyebrow text-slate">Add-ons</p>
                <p className="mt-1 text-[14px] text-slate">Sourced and set up by the Masa7a team.</p>
                <ul className="mt-4">
                  {ADDONS.map((a) => {
                    const on = addOnIds.includes(a.id)
                    return (
                      <li key={a.id} className="e-rule">
                        <label className="flex cursor-pointer items-center gap-4 py-4">
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => toggleAddOn(a.id)}
                            className="size-5 accent-[var(--sr-ink)]"
                          />
                          <span className="flex-1">
                            <span className="font-medium">{a.name}</span>
                            <span className="block text-[14px] text-slate">
                              {a.description}{a.unit === 'hour' ? ` · ${addOnHours(unit, quantity)} h` : ''}
                            </span>
                          </span>
                          <span className="tabular-nums">{formatSAR(addOnPrice(a, unit, quantity))}</span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
              </section>
            </>
          )}

          {step === 2 && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <p className="e-eyebrow text-slate">Step 02 · Data protection</p>
                <ExampleBadge label="PDPL notice" />
              </div>
              <h2 className="e-display text-[clamp(28px,4vw,48px)] text-ink">Before you sign in</h2>
              <p className="max-w-2xl text-[17px] leading-relaxed text-slate">
                Under Saudi Arabia's Personal Data Protection Law (PDPL), we ask for your consent before collecting identity or company details.
              </p>

              <div className="card space-y-4 p-6">
                <p className="e-eyebrow text-[12px] text-slate">
                  What we will ask next ({isPro ? 'Professional track' : 'Personal track'})
                </p>
                <ul className="space-y-2 text-[15px] text-ink">
                  {isPro ? (
                    <>
                      <li className="e-rule py-2">Authorised signatory name and ID verification via Nafath (demo simulation).</li>
                      <li className="e-rule py-2">Company Commercial Registration (CR), VAT number, and national address via Wathq (demo simulation).</li>
                      <li className="e-rule py-2">Event documents (insurance, operating plan, vendor list) and permit plan.</li>
                    </>
                  ) : (
                    <>
                      <li className="e-rule py-2">Name, masked ID / Iqama, and mobile number via Nafath (demo simulation) to confirm age 18+.</li>
                      <li className="e-rule py-2">Private gathering confirmation and booking schedule.</li>
                    </>
                  )}
                  <li className="e-rule py-2">
                    Payments and refundable deposit holds go through a SAMA-licensed payment provider; Masa7a never stores card details.
                  </li>
                </ul>
                <p className="text-[14px] text-slate">
                  <Link to="/privacy" className="font-medium text-ink underline underline-offset-2 hover:text-violet">
                    Read the full privacy notice
                  </Link>
                </p>
              </div>

              <label htmlFor="pdpl-consent" className="flex min-h-12 cursor-pointer items-start gap-3 rounded-card border border-line bg-white p-5 text-[15px] leading-6">
                <input
                  id="pdpl-consent"
                  type="checkbox"
                  checked={draft.pdplConsent}
                  onChange={(e) => update({ pdplConsent: e.target.checked })}
                  className="mt-1 size-5 shrink-0 accent-[var(--sr-ink)]"
                />
                <span>
                  I agree that Masa7a processes my booking and verification details under Saudi Arabia's Personal Data Protection Law (PDPL) to arrange this booking.
                </span>
              </label>

              <button type="button" onClick={() => setStep(1)} className="btn-ghost min-h-11">
                <span aria-hidden>←</span> Back to track and details
              </button>
            </section>
          )}

          {step === 3 && (
            <section className="space-y-8">
              {!draft.pdplConsent ? (
                <div className="card space-y-4 p-6">
                  <p className="e-eyebrow text-violet">PDPL consent required</p>
                  <p className="text-slate">Please review and accept the PDPL consent screen before signing in.</p>
                  <button type="button" onClick={() => setStep(2)} className="btn-secondary">Go to PDPL consent</button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="e-eyebrow text-slate">Step 03 · Identity verification</p>
                    <ExampleBadge label="Demo simulation" />
                  </div>
                  <h2 className="e-display text-[clamp(28px,4vw,48px)] text-ink">
                    {isPro ? 'Verify signatory and company' : 'Sign in with Nafath'}
                  </h2>

                  <div className="card space-y-5 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="e-eyebrow text-[12px] text-slate">
                          {isPro ? 'Authorised signatory · Nafath demo' : 'Nafath sign-in · Demo'}
                        </p>
                        <p className="mt-1 text-[14px] text-slate">
                          Mocked Nafath demo — not connected to live Nafath.
                        </p>
                      </div>
                      <span className={draft.nafathVerified ? 'badge-vetted' : 'badge bg-violet-tint text-violet'}>
                        {draft.nafathVerified ? 'Verified · Demo' : 'Awaiting approval'}
                      </span>
                    </div>

                    {!draft.nafathVerified ? (
                      <div className="flex flex-wrap items-center justify-between gap-4 rounded-chip border border-line bg-cloud p-4">
                        <div className="flex items-center gap-4">
                          <span className="inline-flex h-12 min-w-14 items-center justify-center rounded-full bg-mint-tint px-4 font-display text-[22px] font-bold text-ink tabular-nums">
                            {isPro ? EXAMPLE_NAFATH_SIGNATORY.code : EXAMPLE_NAFATH_PERSONAL.code}
                          </span>
                          <p className="text-[14px] text-slate">
                            Open Nafath and tap <strong className="text-ink">{isPro ? EXAMPLE_NAFATH_SIGNATORY.code : EXAMPLE_NAFATH_PERSONAL.code}</strong> to simulate signatory sign-in.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => update({ nafathVerified: true })}
                          className="btn-secondary min-h-11"
                        >
                          Simulate Nafath approval
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <dl className="grid gap-4 rounded-chip border border-line bg-cloud p-4 sm:grid-cols-3">
                          <div>
                            <dt className="e-eyebrow text-[11px] text-slate">Name (Example)</dt>
                            <dd className="mt-1 font-medium text-ink">
                              {isPro ? EXAMPLE_NAFATH_SIGNATORY.name : EXAMPLE_NAFATH_PERSONAL.name}
                            </dd>
                          </div>
                          <div>
                            <dt className="e-eyebrow text-[11px] text-slate">ID / Iqama</dt>
                            <dd className="mt-1 font-medium text-ink tabular-nums">
                              {isPro ? EXAMPLE_NAFATH_SIGNATORY.idMasked : EXAMPLE_NAFATH_PERSONAL.idMasked}
                            </dd>
                          </div>
                          <div>
                            <dt className="e-eyebrow text-[11px] text-slate">{isPro ? 'Role' : 'Mobile'}</dt>
                            <dd className="mt-1 font-medium text-ink">
                              {isPro ? EXAMPLE_NAFATH_SIGNATORY.role : `${EXAMPLE_NAFATH_PERSONAL.mobileMasked} · 18+ verified`}
                            </dd>
                          </div>
                        </dl>
                        <button
                          type="button"
                          onClick={() => update({ nafathVerified: false })}
                          className="btn-ghost text-[14px] text-slate"
                        >
                          Reset demo sign-in
                        </button>
                      </div>
                    )}
                  </div>

                  {!isPro && (
                    <div className="card space-y-4 p-6">
                      <p className="e-eyebrow text-[12px] text-slate">Personal track confirmations</p>
                      <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[15px]">
                        <input
                          type="checkbox"
                          checked={confirm18}
                          onChange={(e) => setConfirm18(e.target.checked)}
                          className="mt-0.5 size-5 shrink-0 accent-[var(--sr-ink)]"
                        />
                        <span>I confirm I am 18 years or older.</span>
                      </label>
                      <label className="flex min-h-11 cursor-pointer items-start gap-3 text-[15px]">
                        <input
                          type="checkbox"
                          checked={confirmPrivate}
                          onChange={(e) => setConfirmPrivate(e.target.checked)}
                          className="mt-0.5 size-5 shrink-0 accent-[var(--sr-ink)]"
                        />
                        <span>
                          I confirm this is a private gathering (not open to the public, no tickets, up to {PERSONAL_MAX_GUESTS} guests, daytime and evening only with no overnight stays).
                        </span>
                      </label>
                    </div>
                  )}

                  {isPro && (
                    <>
                      <div className="card space-y-5 p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="e-eyebrow text-[12px] text-slate">Commercial Registration (CR) & VAT</p>
                            <p className="mt-1 text-[14px] text-slate">
                              Mocked Wathq CR lookup — fictional example companies only.
                            </p>
                          </div>
                          <ExampleBadge />
                        </div>

                        <div className="flex flex-wrap items-end gap-3">
                          <div className="min-w-56 flex-1">
                            <label htmlFor="cr-input" className="e-eyebrow block text-[11px] text-slate">
                              10-digit CR number
                            </label>
                            <input
                              id="cr-input"
                              type="text"
                              inputMode="numeric"
                              value={crInput}
                              onChange={(e) => setCrInput(e.target.value)}
                              placeholder="2050123456"
                              className="input mt-2 rounded-none tabular-nums"
                            />
                          </div>
                          <button type="button" onClick={() => runCrLookup(crInput)} className="btn-secondary min-h-12">
                            Look up CR
                          </button>
                          <button type="button" onClick={fillExampleCompany} className="btn-ghost min-h-12 border border-line px-4">
                            Fill example company
                          </button>
                        </div>

                        {crError && <p className="text-[14px] text-violet" role="alert">{crError}</p>}

                        {draft.company && (
                          <div className="rounded-chip border border-line bg-cloud p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-display text-[18px] font-bold text-ink">{draft.company.name}</p>
                              <div className="flex items-center gap-2">
                                <span className="badge-vetted">{draft.company.status} · exp. {draft.company.expiry}</span>
                                <ExampleBadge />
                              </div>
                            </div>
                            <dl className="mt-3 grid gap-3 text-[14px] sm:grid-cols-3">
                              <div>
                                <dt className="text-slate">CR number</dt>
                                <dd className="font-medium text-ink tabular-nums">{draft.company.crNumber}</dd>
                              </div>
                              <div>
                                <dt className="text-slate">VAT number</dt>
                                <dd className="font-medium text-ink tabular-nums">{draft.company.vatNumber}</dd>
                              </div>
                              <div>
                                <dt className="text-slate">National address</dt>
                                <dd className="font-medium text-ink">{draft.company.address}</dd>
                              </div>
                            </dl>
                          </div>
                        )}
                      </div>

                      {needsGeaPermit && (
                        <div className="card space-y-4 p-6">
                          <p className="e-eyebrow text-[12px] text-slate">GEA permit plan</p>
                          <p className="text-[14px] text-slate">
                            Public and ticketed events depend on receiving the GEA permit before the event. Choose how your company handles it:
                          </p>
                          <div className="space-y-3" role="radiogroup" aria-label="GEA permit route">
                            {(
                              [
                                ['registered-organiser', 'We will apply as a GEA-registered organiser'],
                                ['have-permit', 'We already have a GEA permit number'],
                                ['masa7a-support', 'Request Masa7a paperwork guidance (authorities decide)'],
                              ] as const
                            ).map(([value, label]) => (
                              <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
                                <input
                                  type="radio"
                                  name="permit-route"
                                  checked={permitRoute === value}
                                  onChange={() => setPermitRoute(value)}
                                  className="size-4 accent-[var(--sr-ink)]"
                                />
                                <span>{label}</span>
                              </label>
                            ))}
                          </div>
                          {permitRoute === 'have-permit' && (
                            <div className="max-w-xs">
                              <label htmlFor="permit-number" className="e-eyebrow block text-[11px] text-slate">
                                Permit reference (optional)
                              </label>
                              <input
                                id="permit-number"
                                type="text"
                                value={permitNumber}
                                onChange={(e) => setPermitNumber(e.target.value)}
                                placeholder="GEA-2026-0001 (demo)"
                                className="input mt-2 rounded-none"
                              />
                            </div>
                          )}
                          <p className="text-[13px] text-slate">{PERMIT_DISCLAIMER}</p>
                        </div>
                      )}
                    </>
                  )}

                  <button type="button" onClick={() => setStep(2)} className="btn-ghost min-h-11">
                    <span aria-hidden>←</span> Back to PDPL consent
                  </button>
                </>
              )}
            </section>
          )}

          {step === 4 && (
            <section className="space-y-8">
              <div className="flex flex-wrap items-center gap-3">
                <p className="e-eyebrow text-slate">Step 04 · {isPro ? 'Documents & tax invoice' : 'Final review'}</p>
                <ExampleBadge label="Demo preview" />
              </div>
              <h2 className="e-display text-[clamp(28px,4vw,48px)] text-ink">
                {isPro ? 'Documents and company quote' : 'Review and confirm'}
              </h2>

              {!isPro && (
                <div className="card space-y-4 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="e-eyebrow text-[12px] text-slate">Verified Personal renter</p>
                    <span className="badge-vetted">Nafath Demo ✓</span>
                  </div>
                  <dl className="grid gap-4 text-[15px] sm:grid-cols-2">
                    <div>
                      <dt className="text-slate">Renter (Example)</dt>
                      <dd className="font-medium text-ink">{EXAMPLE_NAFATH_PERSONAL.name}</dd>
                    </div>
                    <div>
                      <dt className="text-slate">Event date</dt>
                      <dd className="font-medium text-ink">{draft.date ? longDate(draft.date) : '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-slate">Guests & access</dt>
                      <dd className="font-medium text-ink">{effectiveGuests ?? 'Up to 150'} guests · Private, no tickets</dd>
                    </div>
                    <div>
                      <dt className="text-slate">House rules</dt>
                      <dd className="font-medium text-ink">Daytime and evening only · No overnight stays</dd>
                    </div>
                  </dl>
                </div>
              )}

              {isPro && (
                <>
                  <div className="card space-y-5 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="e-eyebrow text-[12px] text-slate">Required documents · Mocked upload</p>
                        <p className="mt-1 text-[14px] text-slate">
                          Files stay in your browser only; nothing is uploaded.
                        </p>
                      </div>
                      <button type="button" onClick={attachAllExamples} className="btn-ghost text-[14px]">
                        Attach all example files
                      </button>
                    </div>

                    <ul className="space-y-4">
                      {PRO_DOCUMENTS.map((doc) => {
                        const status = docs[doc.id]
                        return (
                          <li key={doc.id} className="rounded-chip border border-line bg-cloud p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="font-medium text-ink">{doc.title}</p>
                                <p className="text-[13px] text-slate">{doc.hint}</p>
                              </div>
                              {status.mode === 'attached' && (
                                <span className="badge-vetted">
                                  {status.fileName}{status.isExample ? ' · Example' : ''}
                                </span>
                              )}
                              {status.mode === 'deadline' && (
                                <span className="badge bg-violet-tint text-violet">Due before event</span>
                              )}
                            </div>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <label className="btn-secondary min-h-11 cursor-pointer px-4 py-2 text-[14px]">
                                Upload file
                                <input
                                  type="file"
                                  className="sr-only"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0]
                                    if (file) attachExampleDoc(doc.id, file.name, false)
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => attachExampleDoc(doc.id, doc.exampleFile, true)}
                                className="btn-ghost min-h-11 text-[14px]"
                              >
                                Use example file
                              </button>
                              <button
                                type="button"
                                onClick={() => markDocDeadline(doc.id)}
                                className="btn-ghost min-h-11 text-[14px] text-slate"
                              >
                                Submit before deadline
                              </button>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  </div>

                  {draft.company && breakdown && (
                    <div className="card space-y-5 p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="e-eyebrow text-[12px] text-slate">Quote and tax invoice preview</p>
                          <p className="mt-1 text-[13px] text-slate">ZATCA Fatoora format — demo preview, not a live tax invoice.</p>
                        </div>
                        <ExampleBadge label="Demo preview" />
                      </div>

                      <div className="grid gap-4 rounded-chip border border-line bg-cloud p-4 text-[14px] sm:grid-cols-2">
                        <div>
                          <p className="e-eyebrow text-[11px] text-slate">From</p>
                          <p className="mt-1 font-medium text-ink">Masa7a Platform (Demo)</p>
                          <p className="text-slate tabular-nums">VAT 300000000000003 (placeholder)</p>
                        </div>
                        <div>
                          <p className="e-eyebrow text-[11px] text-slate">Bill to</p>
                          <p className="mt-1 font-medium text-ink">{draft.company.name}</p>
                          <p className="text-slate tabular-nums">CR {draft.company.crNumber} · VAT {draft.company.vatNumber}</p>
                          <p className="text-slate">Signatory: {draft.company.signatory}</p>
                        </div>
                      </div>

                      <dl className="divide-y divide-line text-[14px] tabular-nums">
                        <div className="flex justify-between gap-4 py-2">
                          <dt className="text-slate">Venue rental pass-through (paid to owner via SAMA partner)</dt>
                          <dd className="font-medium text-ink">{formatSAR(breakdown.spaceLine.amount)}</dd>
                        </div>
                        {breakdown.addOnLines.map((line) => (
                          <div key={line.id} className="flex justify-between gap-4 py-2">
                            <dt className="text-slate">{line.label}</dt>
                            <dd className="font-medium text-ink">{formatSAR(line.amount)}</dd>
                          </div>
                        ))}
                        <div className="flex justify-between gap-4 py-2">
                          <dt className="text-slate">Masa7a service fee ({Math.round(RENTER_SERVICE_FEE_RATE * 100)}% of venue)</dt>
                          <dd className="font-medium text-ink">{formatSAR(breakdown.serviceFee)}</dd>
                        </div>
                        <div className="flex justify-between gap-4 py-2">
                          <dt className="text-slate">VAT ({Math.round(VAT_RATE * 100)}% on Masa7a service fee)</dt>
                          <dd className="font-medium text-ink">{formatSAR(breakdown.vat)}</dd>
                        </div>
                        <div className="flex justify-between gap-4 py-3 font-semibold text-ink">
                          <dt>Total payable</dt>
                          <dd>{formatSAR(breakdown.total)}</dd>
                        </div>
                      </dl>

                      <p className="text-[13px] text-slate">
                        Refundable deposit hold: {formatSAR(DEPOSIT_HOLD.professional)} (card hold or bank guarantee, not charged). Masa7a invoices only its service fee and VAT; the SAMA-licensed payment partner handles split payouts.
                      </p>

                      <div className="flex flex-wrap items-end justify-between gap-4">
                        <div className="min-w-52 flex-1">
                          <label htmlFor="po-number" className="e-eyebrow block text-[11px] text-slate">
                            Company PO number (optional)
                          </label>
                          <input
                            id="po-number"
                            type="text"
                            value={poNumber}
                            onChange={(e) => setPoNumber(e.target.value)}
                            placeholder="PO-2026-104"
                            className="input mt-2 rounded-none"
                          />
                        </div>
                        <button type="button" onClick={() => setQuoteSaved(true)} className="btn-secondary min-h-12">
                          Save quote preview
                        </button>
                      </div>
                      {quoteSaved && (
                        <p className="text-[13px] text-violet" role="status">
                          Demo preview saved in this session; no PDF is generated in the prototype.
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}

              <button type="button" onClick={() => setStep(3)} className="btn-ghost min-h-11">
                <span aria-hidden>←</span> Back to verification
              </button>
            </section>
          )}
        </div>

        <aside className="h-fit border border-line p-6 lg:sticky lg:top-28">
          <div className="flex items-center justify-between gap-2">
            <p className="e-eyebrow text-slate">Your booking</p>
            <span className="text-[12px] font-medium text-slate">
              {isPro ? 'Professional' : 'Personal'}
            </span>
          </div>
          <p className="mt-2 text-slate">
            {draft.date ? longDate(draft.date) : 'Choose a date'}
            {effectiveGuests ? ` · ${effectiveGuests} guests` : ''}
          </p>
          <div className="mt-4">
            {breakdown ? <PriceSummary breakdown={breakdown} /> : <p className="text-slate">Fix the booking length to see the price.</p>}
          </div>

          <div className="mt-5">
            <p className="e-eyebrow text-[12px] text-slate">Cancellation</p>
            <ul className="mt-1 text-[13px] leading-5 text-slate">
              {CANCELLATION_TERMS.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </div>

          <button
            type="button"
            onClick={primaryCta.action}
            disabled={primaryCta.disabled}
            className="btn-primary mt-6 h-12 w-full"
          >
            {primaryCta.label}
          </button>
          {waitingOn && <p className="mt-2 text-[13px] text-slate">{waitingOn}.</p>}
          <p className="mt-4 text-[13px] text-slate">
            Payment goes through a SAMA-licensed payment provider with split payouts to the owner. Masa7a only invoices its service fee with VAT; the deposit is a hold, not a charge.
            Prototype: no payment is taken and nothing is sent. Prices are examples.
          </p>
        </aside>
      </div>
    </div>
  )
}
