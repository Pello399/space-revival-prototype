import { useState } from 'react'
import { Link } from 'react-router-dom'
import AiTag from '../../components/AiTag'
import ExampleBadge from '../../components/ExampleBadge'
import PriceSummary from '../../components/PriceSummary'
import QrAccessPass from '../../components/QrAccessPass'
import { ADDONS } from '../../data/addons'
import {
  CANCELLATION_TERMS,
  COORDINATOR_GUEST_THRESHOLD,
  DEPOSIT_RELEASE_DAYS,
  SAMPLE_COORDINATOR,
} from '../../config/business'
import { getSpace } from '../../data/spaces'
import { EXAMPLE_NAFATH_PERSONAL, EXAMPLE_NAFATH_SIGNATORY } from '../../lib/bookingTrack'
import { confirmedBreakdown } from '../../lib/journey'
import { formatSAR } from '../../lib/pricing'
import { useJourney } from '../../state/JourneyContext'

/**
 * Renter step 5: confirmation. Direction E style (docs/DESIGN.md). Fake booking: a random
 * reference, nothing is sent and no payment is taken. The breakdown is worked out from the
 * confirmed inputs (lib/journey.ts confirmedBreakdown), never stored.
 */

const NEXT_STEPS = [
  ['Permit check', 'The Masa7a team checks which permits your event needs and confirms them with you. Our likely-steps list is not final advice.'],
  ['Setup visit', 'We walk the space with you to plan the layout, furniture, lighting and AV before the day.'],
  ['On the day', 'Your coordinator opens the space, meets the vendors and handles the cleanup afterwards.'],
] as const

const EXAMPLE_CHECKOUT_PHOTOS = [
  { id: 'main', label: 'Main hall cleared', file: 'main-area-checkout-example.jpg' },
  { id: 'entry', label: 'Entrance & doors locked', file: 'entrance-checkout-example.jpg' },
  { id: 'waste', label: 'Waste bagged & tidy', file: 'waste-cleared-example.jpg' },
] as const

const REVIEW_CHIPS = [
  'Clean on arrival',
  'Smooth check-in',
  'Great lighting',
  'Helpful coordinator',
] as const

export default function Confirmation() {
  const { state } = useJourney()
  const booking = state.confirmed
  const space = booking ? getSpace(booking.spaceId) : undefined

  const [afterTab, setAfterTab] = useState<'checkout' | 'review'>('checkout')
  const [checkoutPhotos, setCheckoutPhotos] = useState<{ id: string; label: string; file: string; isExample: boolean }[]>([])
  const [rating, setRating] = useState<number>(5)
  const [selectedTags, setSelectedTags] = useState<string[]>(['Clean on arrival'])
  const [reviewComment, setReviewComment] = useState('')
  const [reviewSubmitted, setReviewSubmitted] = useState(false)

  if (!booking || !space) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-20 md:px-6">
        <p className="e-eyebrow text-slate">Booking</p>
        <h1 className="e-display mt-4 text-[clamp(40px,6vw,72px)]">No booking yet</h1>
        <p className="mt-4 text-slate">Find a space and book it to see the confirmation here.</p>
        <Link to="/find" className="e-line-btn mt-8 text-ink">Find a venue<span className="e-arrow" aria-hidden>→</span></Link>
      </section>
    )
  }

  const breakdown = confirmedBreakdown(booking)
  const date = booking.date
    ? new Date(`${booking.date}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : 'Date to confirm'
  const duration = booking.unit === 'hour' ? `${booking.quantity} hours` : `${booking.quantity} ${booking.quantity === 1 ? 'day' : 'days'}`
  const addOns = ADDONS.filter((a) => booking.addOnIds.includes(a.id)).map((a) => a.name)
  const namedCoordinator = (booking.guests ?? 0) >= COORDINATOR_GUEST_THRESHOLD
  const isPro = booking.track === 'professional'
  const needsPermit = Boolean(booking.isPublic || booking.isTicketed)
  const signerName =
    booking.signatoryName ||
    booking.company?.signatory ||
    (isPro ? EXAMPLE_NAFATH_SIGNATORY.name : EXAMPLE_NAFATH_PERSONAL.name)
  const depositReleased = checkoutPhotos.length > 0

  const attachExampleCheckoutPhotos = () => {
    setCheckoutPhotos(EXAMPLE_CHECKOUT_PHOTOS.map((p) => ({ ...p, isExample: true })))
  }

  const addLocalCheckoutPhoto = (fileName: string) => {
    setCheckoutPhotos((prev) => [
      ...prev,
      { id: `local-${prev.length + 1}`, label: 'Uploaded check-out photo', file: fileName, isExample: false },
    ])
  }

  const toggleReviewChip = (chip: string) => {
    setSelectedTags((prev) => (prev.includes(chip) ? prev.filter((c) => c !== chip) : [...prev, chip]))
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-12">
      <header className="pt-12 md:pt-16">
        <div className="flex flex-wrap items-center gap-3">
          <span className="e-eyebrow text-slate">Booking confirmed · reference</span>
          <ExampleBadge />
          <span className={isPro ? 'badge bg-violet-tint text-violet' : 'badge-vetted'}>
            {isPro ? 'Professional · Business' : 'Personal · Private'}
          </span>
        </div>
        <h1 className="e-display mt-4 text-[clamp(56px,9vw,148px)] text-ink tabular-nums">{booking.reference}</h1>
        <p className="mt-4 text-[20px]">
          <strong>{space.name}</strong> · {space.district}, {space.city} · {date} · {duration}
        </p>
        <p className="mt-2 text-[14px] text-slate">
          Payment goes through a SAMA-licensed payment provider with split payouts to the owner. Masa7a only invoices its service fee with VAT; the deposit is a hold, not a charge. Prototype: this is an example booking. Nothing was sent and no payment was taken.
        </p>
      </header>

      <div className="grid gap-16 py-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:py-16">
        <div className="min-w-0 space-y-12">
          <QrAccessPass booking={booking} space={space} />

          <section className="card space-y-5 p-6 md:p-8" aria-label="AI assistant greeting">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <AiTag>
                <span className="font-display text-[15px] font-semibold text-ink">Masa7a assistant</span>
              </AiTag>
              <ExampleBadge label="Scripted demo" />
            </div>

            <div className="rounded-card border border-line bg-cloud p-5">
              <p className="font-medium text-ink">
                Hi {signerName}, I am the Masa7a AI assistant (scripted demo).
              </p>
              <p className="mt-2 text-[15px] leading-6 text-slate">
                {isPro
                  ? needsPermit
                    ? 'Your booking is queued for event coordination. Keep your GEA permit status updated—authorities decide on permits and Masa7a never guarantees approvals. Use the assistant to review crew load-in steps or add-ons, and upload check-out photos after the event to release the deposit hold.'
                    : 'Your company booking is set. Your named coordinator will confirm load-in timing, and you can use the assistant for add-on changes or check-out instructions to release the deposit hold.'
                  : 'Your private gathering pass is ready. We will share the exact street address and entry code 24 hours before check-in. Message me anytime for add-on timing or check-out photo steps to release your deposit hold.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-[13px] text-slate">
                AI disclosure: this assistant is an AI demo and never gives final permit advice; the Masa7a team confirms permits.
              </p>
              <Link to="/assistant" className="btn-primary min-h-11">
                Chat with the Masa7a assistant
              </Link>
            </div>
          </section>

          <section className="card space-y-6 p-6 md:p-8" aria-label="After your event demo">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="e-eyebrow text-slate">After your event (demo)</p>
                <h2 className="mt-1 font-display text-[24px] font-bold text-ink">Check-out photos and review</h2>
              </div>
              <ExampleBadge label="Demo simulation" />
            </div>

            <div className="inline-flex border border-ink" role="tablist" aria-label="Post-event actions">
              <button
                type="button"
                role="tab"
                aria-selected={afterTab === 'checkout'}
                onClick={() => setAfterTab('checkout')}
                className={`min-h-11 px-4 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-focus ${
                  afterTab === 'checkout' ? 'bg-ink text-cloud' : 'text-ink hover:bg-ink/5'
                }`}
              >
                Check-out & deposit
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={afterTab === 'review'}
                onClick={() => setAfterTab('review')}
                className={`min-h-11 px-4 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-focus ${
                  afterTab === 'review' ? 'bg-ink text-cloud' : 'text-ink hover:bg-ink/5'
                }`}
              >
                Venue review
              </button>
            </div>

            {afterTab === 'checkout' ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-chip border border-line bg-cloud p-4">
                  <div>
                    <p className="e-eyebrow text-[11px] text-slate">Refundable deposit hold</p>
                    <p className="mt-1 text-[15px] font-medium text-ink tabular-nums">
                      {formatSAR(breakdown.depositHold)} (hold, not a charge)
                    </p>
                  </div>
                  <span className={depositReleased ? 'badge-vetted' : 'badge bg-violet-tint text-violet'}>
                    {depositReleased
                      ? `Deposit hold released (demo) · ${formatSAR(breakdown.depositHold)}`
                      : `Deposit hold active · ${formatSAR(breakdown.depositHold)}`}
                  </span>
                </div>

                <p className="text-[14px] text-slate">
                  Attach check-out photos to simulate comparing the venue against check-in and releasing the refundable deposit hold via the SAMA-licensed payment partner. Files stay in this browser only.
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" onClick={attachExampleCheckoutPhotos} className="btn-secondary min-h-11">
                    Attach example check-out photos
                  </button>
                  <label className="btn-ghost min-h-11 cursor-pointer border border-line px-4 text-[14px]">
                    Add photo from device
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) addLocalCheckoutPhoto(file.name)
                      }}
                    />
                  </label>
                  {depositReleased && (
                    <button
                      type="button"
                      onClick={() => setCheckoutPhotos([])}
                      className="btn-ghost min-h-11 text-[14px] text-slate"
                    >
                      Reset demo
                    </button>
                  )}
                </div>

                {depositReleased && (
                  <div className="space-y-4">
                    <div role="status" className="rounded-chip bg-mint-tint px-4 py-3 text-[14px] text-ink">
                      Condition report matched ({checkoutPhotos.length} photos). Simulated deposit hold of{' '}
                      <strong className="tabular-nums">{formatSAR(breakdown.depositHold)}</strong> released via the SAMA-licensed payment partner (usually within {DEPOSIT_RELEASE_DAYS} days in production).
                    </div>
                    <ul className="grid gap-3 sm:grid-cols-3">
                      {checkoutPhotos.map((photo) => (
                        <li key={photo.id} className="rounded-card border border-line bg-cloud p-3">
                          <div className="flex h-20 items-center justify-center rounded-chip border border-line bg-white text-slate">
                            <svg className="size-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
                              <rect x="3" y="5" width="18" height="14" rx="2" />
                              <circle cx="9" cy="10" r="1.5" />
                              <path d="M21 15l-5-4-4 3-3-2-6 5" />
                            </svg>
                          </div>
                          <p className="mt-2 truncate text-[13px] font-medium text-ink">{photo.label}</p>
                          <div className="mt-1 flex items-center justify-between gap-2">
                            <span className="truncate text-[12px] text-slate">{photo.file}</span>
                            {photo.isExample && <span className="badge-example shrink-0">Example</span>}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[14px] text-slate">
                    Share a sample rating for {space.name}. Reviews in this prototype are demo-only and never published.
                  </p>
                  <ExampleBadge label="Example review" />
                </div>

                {!reviewSubmitted ? (
                  <>
                    <div>
                      <p className="e-eyebrow text-[11px] text-slate">Rating (Example)</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label="Venue star rating">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            aria-pressed={rating === star}
                            aria-label={`Rate ${star} out of 5`}
                            onClick={() => setRating(star)}
                            className={`focus-ring inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border px-3 text-[15px] font-semibold transition ${
                              star <= rating ? 'border-ink bg-ink text-cloud' : 'border-line bg-white text-slate hover:border-ink/40'
                            }`}
                          >
                            {star} ★
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="e-eyebrow text-[11px] text-slate">Highlights</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {REVIEW_CHIPS.map((chip) => {
                          const active = selectedTags.includes(chip)
                          return (
                            <button
                              key={chip}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleReviewChip(chip)}
                              className={`focus-ring min-h-11 rounded-full border px-4 py-2 text-[14px] font-medium transition ${
                                active ? 'border-ink bg-ink text-cloud' : 'border-line bg-white text-ink hover:border-ink/40'
                              }`}
                            >
                              {chip}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="demo-review-comment" className="e-eyebrow block text-[11px] text-slate">
                        Comment (optional, demo only)
                      </label>
                      <textarea
                        id="demo-review-comment"
                        rows={3}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Easy load-in and clear lighting setup."
                        className="input mt-2 rounded-none"
                      />
                    </div>

                    <button type="button" onClick={() => setReviewSubmitted(true)} className="btn-secondary min-h-11">
                      Submit demo review
                    </button>
                  </>
                ) : (
                  <div role="status" className="space-y-4 rounded-card border border-line bg-cloud p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="badge-vetted">Demo review recorded · {rating} / 5 ★</span>
                      <ExampleBadge label="Example" />
                    </div>
                    {selectedTags.length > 0 && (
                      <p className="text-[14px] font-medium text-ink">{selectedTags.join(' · ')}</p>
                    )}
                    {reviewComment && <p className="text-[14px] text-slate">“{reviewComment}”</p>}
                    <p className="text-[13px] text-slate">Saved in this demo session only — not published.</p>
                    <button
                      type="button"
                      onClick={() => setReviewSubmitted(false)}
                      className="btn-ghost min-h-11 text-[14px]"
                    >
                      Edit demo review
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          <section>
            <p className="e-eyebrow text-slate">What happens next</p>
            <ol className="mt-6 grid gap-8 md:grid-cols-3">
              {NEXT_STEPS.map(([title, text], k) => (
                <li key={title} className="e-rule pt-5">
                  <p className="e-display text-[48px] text-ink/20 tabular-nums">{String(k + 1).padStart(2, '0')}</p>
                  <p className="e-eyebrow mt-3 text-ink">{title}</p>
                  <p className="mt-2 text-slate">{text}</p>
                </li>
              ))}
            </ol>
          </section>

          {isPro && booking.company && (
            <section className="card space-y-4 p-6 md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="e-eyebrow text-slate">Company billing & permits</p>
                <ExampleBadge label="Demo company" />
              </div>
              <dl className="grid gap-4 text-[15px] sm:grid-cols-2">
                <div>
                  <dt className="text-slate">Company</dt>
                  <dd className="font-medium text-ink">{booking.company.name}</dd>
                </div>
                <div>
                  <dt className="text-slate">Signatory (Nafath demo)</dt>
                  <dd className="font-medium text-ink">{signerName}</dd>
                </div>
                <div>
                  <dt className="text-slate">CR number</dt>
                  <dd className="font-medium text-ink tabular-nums">{booking.company.crNumber}</dd>
                </div>
                <div>
                  <dt className="text-slate">VAT number</dt>
                  <dd className="font-medium text-ink tabular-nums">{booking.company.vatNumber}</dd>
                </div>
              </dl>
              <p className="text-[14px] text-slate">
                Tax invoice covers Masa7a's 5% service fee plus 15% VAT; venue rental passes directly to the owner through our SAMA-licensed payment partner.
              </p>
              {needsPermit && (
                <p className="border-l-2 border-violet bg-violet-tint px-4 py-3 text-[14px] text-ink">
                  GEA permit condition: public and ticketed bookings depend on receiving the GEA permit before the event; if the permit does not clear in time, the space fee is refunded.
                </p>
              )}
            </section>
          )}

          <section className="border border-line p-6 md:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <p className="e-eyebrow text-slate">Your contact</p>
              <span className="badge-example">Sample contact</span>
            </div>
            <p className="e-display mt-3 text-[28px] text-ink">{SAMPLE_COORDINATOR.name}</p>
            <p className="mt-2">WhatsApp <span className="tabular-nums">{SAMPLE_COORDINATOR.whatsapp}</span> · {SAMPLE_COORDINATOR.hours}</p>
            {namedCoordinator && (
              <p className="mt-3 text-slate">
                With {booking.guests} guests, a named event coordinator is assigned to your booking and will message you.
              </p>
            )}
          </section>

          <Link to="/" className="e-line-btn text-ink">Back to home<span className="e-arrow" aria-hidden>→</span></Link>
        </div>

        <aside className="h-fit border border-line p-6 lg:sticky lg:top-28">
          <p className="e-eyebrow text-slate">Summary</p>
          <dl className="mt-3 space-y-1 text-[15px]">
            <div className="flex justify-between gap-4"><dt className="text-slate">Date</dt><dd className="text-right">{date}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate">Length</dt><dd>{duration}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate">Add-ons</dt><dd className="text-right">{addOns.length ? addOns.join(', ') : 'None'}</dd></div>
          </dl>
          <div className="mt-4">
            <PriceSummary breakdown={breakdown} />
            <p className="e-eyebrow mt-6 text-[12px] text-slate">Cancellation</p>
            <ul className="mt-1 text-[13px] leading-5 text-slate">
              {CANCELLATION_TERMS.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
