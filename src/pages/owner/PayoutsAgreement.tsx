import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ExampleBadge from '../../components/ExampleBadge'
import OwnerSteps from '../../components/OwnerSteps'
import { COMMISSION_RATE, SPACE_TYPE_LABEL } from '../../config/business'
import { EXAMPLE_LISTING } from '../../data/owner'
import { DEMO_OTP_CODE, verifyDemoOtp } from '../../lib/checkout'
import type { OwnerListing } from '../../lib/journey'
import {
  OWNER_EXAMPLE_IBAN,
  OWNER_EXAMPLE_NAFATH,
  OWNER_EXAMPLE_VAT,
  getOwnerAgreementClauses,
  makeExampleRegaLicence,
  validateIban,
} from '../../lib/ownerOnboarding'
import { useJourney } from '../../state/JourneyContext'

/**
 * Owner step 6: IBAN & VAT payout setup (SAMA-licensed payment partner split payouts),
 * owner agreement clauses (10% locked commission), and mocked OTP e-sign.
 */

const pct = Math.round(COMMISSION_RATE * 100)

export default function PayoutsAgreement() {
  const { state, dispatch } = useJourney()
  const listing = state.listing

  if (!listing) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-20 md:px-6">
        <p className="e-eyebrow text-slate">Payouts &amp; agreement</p>
        <h1 className="e-display mt-4 text-[clamp(40px,6vw,72px)]">List your space first</h1>
        <p className="mt-4 text-slate">Add your space details before setting up payouts and signing the agreement.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/owner/list" className="btn-primary h-12 px-6">List your space</Link>
          <button
            type="button"
            onClick={() => dispatch({ type: 'setListing', listing: { ...EXAMPLE_LISTING, pdplConsent: true, nafathVerified: true } })}
            className="e-line-btn text-ink"
          >
            Use the example warehouse<span className="e-arrow" aria-hidden>→</span>
          </button>
        </div>
      </section>
    )
  }

  return <PayoutsForm listing={listing} />
}

function PayoutsForm({ listing }: { listing: OwnerListing }) {
  const { dispatch } = useJourney()
  const navigate = useNavigate()

  const clauses = getOwnerAgreementClauses(pct)
  const defaultHolder = listing.accountHolder || listing.company?.name || OWNER_EXAMPLE_NAFATH.name

  const [iban, setIban] = useState(listing.iban ?? '')
  const [accountHolder, setAccountHolder] = useState(defaultHolder)
  const [vatNumber, setVatNumber] = useState(listing.vatNumber ?? listing.company?.vatNumber ?? '')
  const [clausesTicked, setClausesTicked] = useState<Record<string, boolean>>(() =>
    listing.agreementSignedAt ? Object.fromEntries(clauses.map((c) => [c.id, true])) : {},
  )
  const [otpSent, setOtpSent] = useState(false)
  const [otpInput, setOtpInput] = useState('')

  const name = listing.name || `Your ${SPACE_TYPE_LABEL[listing.type].toLowerCase()}`
  const ibanValid = validateIban(iban)
  const holderValid = accountHolder.trim().length > 1
  const allClausesAccepted = clauses.every((c) => Boolean(clausesTicked[c.id]))
  const otpValid = otpSent && verifyDemoOtp(otpInput)

  const toggleClause = (id: string) => setClausesTicked((prev) => ({ ...prev, [id]: !prev[id] }))
  const acceptAllClauses = () => setClausesTicked(Object.fromEntries(clauses.map((c) => [c.id, true])))

  const fillExample = () => {
    setIban(OWNER_EXAMPLE_IBAN)
    setAccountHolder(listing.company?.name || OWNER_EXAMPLE_NAFATH.name)
    setVatNumber(listing.company?.vatNumber || OWNER_EXAMPLE_VAT)
    acceptAllClauses()
    setOtpSent(true)
  }

  const missing = [
    !ibanValid && 'a valid Saudi IBAN (SA + 22 digits)',
    !holderValid && 'account holder name',
    !allClausesAccepted && 'all owner agreement clauses',
    !otpSent && 'send the demo OTP',
    otpSent && !otpValid && `enter demo OTP code ${DEMO_OTP_CODE}`,
  ].filter((m): m is string => Boolean(m))

  const publish = () => {
    if (missing.length > 0) return
    const now = new Date().toISOString()
    dispatch({
      type: 'updateListing',
      patch: {
        iban: iban.trim(),
        accountHolder: accountHolder.trim(),
        vatNumber: vatNumber.trim(),
        agreementSignedAt: now,
        regaAdLicence: listing.regaAdLicence ?? makeExampleRegaLicence(),
        publishedAt: now,
      },
    })
    navigate('/owner/live')
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-12">
      <OwnerSteps step={6} title="Payouts & owner agreement">
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <p className="e-eyebrow text-slate">{name} · {listing.district ? `${listing.district}, ` : ''}{listing.city}</p>
          <button type="button" onClick={fillExample} className="e-line-btn text-ink">
            Fill example details (demo)<span className="e-arrow" aria-hidden>→</span>
          </button>
        </div>
      </OwnerSteps>

      <div className="grid gap-14 py-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:py-16">
        <div className="space-y-14">
          <section aria-labelledby="payout-details-heading">
            <div className="flex flex-wrap items-center gap-3">
              <p id="payout-details-heading" className="e-eyebrow text-slate">1 · Where payouts go</p>
              <ExampleBadge label="Demo payout setup" />
            </div>

            <div className="mt-4 rounded-chip border border-line bg-mint-tint p-4 text-[14px]">
              <p className="font-semibold text-ink">SAMA-licensed payment partner split payouts</p>
              <p className="mt-1 text-slate">
                Split payouts are handled by our SAMA-licensed payment partner 3 days after each event, minus Masa7a's{' '}
                {pct}% commission. Masa7a never holds your funds.
              </p>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="e-eyebrow text-[12px] text-slate">Saudi IBAN</span>
                <input
                  type="text"
                  value={iban}
                  onChange={(e) => setIban(e.target.value)}
                  placeholder={OWNER_EXAMPLE_IBAN}
                  className="input mt-2 rounded-chip tabular-nums"
                />
                {iban.trim().length > 0 && !ibanValid && (
                  <span className="mt-1 block text-[13px] text-violet">Enter SA followed by 22 digits (demo: {OWNER_EXAMPLE_IBAN}).</span>
                )}
              </label>
              <label className="block">
                <span className="e-eyebrow text-[12px] text-slate">Account holder name</span>
                <input
                  type="text"
                  value={accountHolder}
                  onChange={(e) => setAccountHolder(e.target.value)}
                  placeholder="Khalid Al-Dossary"
                  className="input mt-2 rounded-chip"
                />
              </label>
              <label className="block">
                <span className="e-eyebrow text-[12px] text-slate">VAT number (if VAT-registered)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={vatNumber}
                  onChange={(e) => setVatNumber(e.target.value)}
                  placeholder="Optional · e.g. 310123456700003"
                  className="input mt-2 rounded-chip tabular-nums"
                />
              </label>
            </div>
          </section>

          <section aria-labelledby="owner-clauses-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p id="owner-clauses-heading" className="e-eyebrow text-slate">2 · Owner agreement &amp; waiver</p>
              <button type="button" onClick={acceptAllClauses} className="e-line-btn text-[14px] text-ink">
                Accept all clauses (demo)<span className="e-arrow" aria-hidden>→</span>
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {clauses.map((c) => (
                <label
                  key={c.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-card border p-4 transition ${clausesTicked[c.id] ? 'border-ink bg-white' : 'border-line bg-white hover:border-ink/40'}`}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(clausesTicked[c.id])}
                    onChange={() => toggleClause(c.id)}
                    className="mt-0.5 size-5 shrink-0 accent-[var(--sr-ink)]"
                  />
                  <span>
                    <span className="block font-semibold text-ink">{c.title}</span>
                    <span className="mt-1 block text-[14px] text-slate">{c.summary}</span>
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section aria-labelledby="owner-otp-heading">
            <div className="flex flex-wrap items-center gap-3">
              <p id="owner-otp-heading" className="e-eyebrow text-slate">3 · Sign with demo OTP</p>
              <ExampleBadge label="Demo OTP" />
            </div>

            <div className="card mt-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-ink">Confirm owner agreement via SMS OTP</p>
                  <p className="mt-1 text-[13px] text-slate">
                    {otpSent
                      ? `Demo OTP sent to ${OWNER_EXAMPLE_NAFATH.mobileMasked}. Enter code ${DEMO_OTP_CODE}.`
                      : 'Demo only — no real SMS is sent.'}
                  </p>
                </div>
                <button type="button" onClick={() => setOtpSent(true)} className="btn-secondary h-11 px-5 text-[14px]">
                  {otpSent ? 'Resend demo OTP' : 'Send demo OTP'}
                </button>
              </div>

              {otpSent && (
                <label className="mt-5 block max-w-xs">
                  <span className="e-eyebrow text-[12px] text-slate">4-digit demo OTP code</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder={DEMO_OTP_CODE}
                    aria-label="4-digit demo OTP code"
                    className="input mt-2 rounded-chip text-center text-[20px] font-semibold tracking-[0.25em] tabular-nums"
                  />
                </label>
              )}
            </div>
          </section>
        </div>

        <aside className="h-fit border border-line p-6 lg:sticky lg:top-28">
          <p className="e-eyebrow text-slate">Summary</p>
          <p className="e-display mt-3 text-[28px] leading-[1.08] text-ink">{name}</p>
          <ul className="mt-5 text-[14px]">
            <li className="e-rule flex justify-between gap-4 py-3">
              <span className="text-slate">Commission</span>
              <span className="font-semibold text-ink tabular-nums">{pct}% (locked)</span>
            </li>
            <li className="e-rule flex justify-between gap-4 py-3">
              <span className="text-slate">Payout IBAN</span>
              <span className={ibanValid ? 'font-semibold text-ink' : 'text-slate'}>{ibanValid ? 'Valid SA IBAN' : 'Pending'}</span>
            </li>
            <li className="e-rule flex justify-between gap-4 py-3">
              <span className="text-slate">Agreement clauses</span>
              <span className={allClausesAccepted ? 'font-semibold text-ink' : 'text-slate'}>
                {allClausesAccepted ? 'All accepted' : 'Pending'}
              </span>
            </li>
            <li className="e-rule flex justify-between gap-4 py-3">
              <span className="text-slate">OTP signature</span>
              <span className={otpValid ? 'font-semibold text-ink' : 'text-slate'}>{otpValid ? 'Ready' : 'Pending'}</span>
            </li>
          </ul>
          <p className="mt-4 text-[13px] text-slate">
            New income from idle space, with no long lease. Daytime and evening bookings only.
          </p>
          <button
            type="button"
            onClick={publish}
            disabled={missing.length > 0}
            className="btn-primary mt-6 h-12 w-full"
          >
            Sign agreement &amp; publish listing
          </button>
          {missing.length > 0 && <p className="mt-2 text-[13px] text-slate">Still needed: {missing.join(', ')}.</p>}
        </aside>
      </div>
    </div>
  )
}
