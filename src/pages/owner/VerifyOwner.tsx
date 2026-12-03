import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ExampleBadge from '../../components/ExampleBadge'
import OwnerSteps from '../../components/OwnerSteps'
import { SPACE_TYPE_LABEL } from '../../config/business'
import { EXAMPLE_LISTING } from '../../data/owner'
import {
  DEFAULT_EXAMPLE_CR,
  lookupExampleCR,
  type CompanyInfo,
} from '../../lib/bookingTrack'
import type { OwnerListing } from '../../lib/journey'
import {
  OWNER_EXAMPLE_DOCS,
  OWNER_EXAMPLE_NAFATH,
  OWNER_HOUSE_RULES,
  OWNER_VISIT_SLOTS,
  defaultVisitDate,
  tomorrowIso,
  type OwnerDocs,
  type OwnerType,
  type RightToRentType,
} from '../../lib/ownerOnboarding'
import { useJourney } from '../../state/JourneyContext'

/**
 * Owner step 2: identity (Nafath + optional CR), right to rent (Sak / Ejar),
 * municipal (Balady) & Civil Defense licences, free team photo visit, and house rules.
 * All verification and uploads are mocked in this browser tab.
 */

const chip = (on: boolean) =>
  `focus-ring rounded-full border px-4 py-2 text-[15px] transition ${on ? 'border-ink bg-ink/5 font-semibold' : 'border-line bg-white hover:border-ink/40'}`

export default function VerifyOwner() {
  const { state, dispatch } = useJourney()
  const listing = state.listing

  if (!listing) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-20 md:px-6">
        <p className="e-eyebrow text-slate">Verify space</p>
        <h1 className="e-display mt-4 text-[clamp(40px,6vw,72px)]">List your space first</h1>
        <p className="mt-4 text-slate">Tell us about the property before verifying ownership and licences.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/owner/list" className="btn-primary h-12 px-6">List your space</Link>
          <button type="button" onClick={() => dispatch({ type: 'setListing', listing: { ...EXAMPLE_LISTING, pdplConsent: true } })} className="e-line-btn text-ink">
            Use the example warehouse<span className="e-arrow" aria-hidden>→</span>
          </button>
        </div>
      </section>
    )
  }

  return <VerifyForm listing={listing} />
}

function VerifyForm({ listing }: { listing: OwnerListing }) {
  const { dispatch } = useJourney()
  const navigate = useNavigate()

  const [ownerType, setOwnerType] = useState<OwnerType>(listing.ownerType ?? 'individual')
  const [pdplConsent, setPdplConsent] = useState(Boolean(listing.pdplConsent))
  const [nafathVerified, setNafathVerified] = useState(Boolean(listing.nafathVerified))
  const [crInput, setCrInput] = useState(listing.company?.crNumber ?? '')
  const [crError, setCrError] = useState<string | null>(null)
  const [company, setCompany] = useState<CompanyInfo | null>(listing.company ?? null)

  const [rightToRent, setRightToRent] = useState<RightToRentType>(listing.rightToRentType ?? 'sak')
  const [docs, setDocs] = useState<OwnerDocs>(listing.docs ?? {})

  const [visitDate, setVisitDate] = useState(listing.visitDate ?? '')
  const [visitSlot, setVisitSlot] = useState(listing.visitSlot ?? OWNER_VISIT_SLOTS[0])
  const [rulesTicked, setRulesTicked] = useState<Record<string, boolean>>(() =>
    listing.houseRulesConfirmed ? Object.fromEntries(OWNER_HOUSE_RULES.map((r) => [r.id, true])) : {},
  )

  const minVisit = tomorrowIso()
  const name = listing.name || `Your ${SPACE_TYPE_LABEL[listing.type].toLowerCase()}`

  const runCrLookup = (raw: string) => {
    const res = lookupExampleCR(raw)
    if (!res.ok) {
      setCrError(res.message)
      return
    }
    setCrError(null)
    setCrInput(res.company.crNumber)
    setCompany(res.company)
  }

  const attachExampleDoc = (key: keyof OwnerDocs, value: string) => {
    setDocs((prev) => ({ ...prev, [key]: value }))
  }

  const attachLocalFile = (key: keyof OwnerDocs, files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    setDocs((prev) => ({ ...prev, [key]: file.name }))
  }

  const attachAllExamples = () => {
    setDocs((prev) => ({
      ...prev,
      ...(rightToRent === 'sak'
        ? { sak: OWNER_EXAMPLE_DOCS.sak }
        : { ejar: OWNER_EXAMPLE_DOCS.ejar, landlordConsent: OWNER_EXAMPLE_DOCS.landlordConsent }),
      balady: OWNER_EXAMPLE_DOCS.balady,
      civilDefense: OWNER_EXAMPLE_DOCS.civilDefense,
    }))
  }

  const toggleRule = (id: string) => setRulesTicked((prev) => ({ ...prev, [id]: !prev[id] }))
  const tickAllRules = () => setRulesTicked(Object.fromEntries(OWNER_HOUSE_RULES.map((r) => [r.id, true])))

  const fillAllExamples = () => {
    setPdplConsent(true)
    setNafathVerified(true)
    if (ownerType === 'company') {
      setCrInput(DEFAULT_EXAMPLE_CR)
      const res = lookupExampleCR(DEFAULT_EXAMPLE_CR)
      if (res.ok) setCompany(res.company)
      setCrError(null)
    }
    attachAllExamples()
    setVisitDate(defaultVisitDate())
    setVisitSlot(OWNER_VISIT_SLOTS[0])
    tickAllRules()
  }

  const rightToRentDone =
    rightToRent === 'sak' ? Boolean(docs.sak) : Boolean(docs.ejar && docs.landlordConsent)
  const licencesDone = Boolean(docs.balady && docs.civilDefense)
  const identityDone = pdplConsent && nafathVerified && (ownerType === 'individual' || Boolean(company))
  const visitDone = Boolean(visitDate && visitDate >= minVisit && visitSlot)
  const rulesDone = OWNER_HOUSE_RULES.every((r) => Boolean(rulesTicked[r.id]))

  const missing = [
    !pdplConsent && 'PDPL consent',
    !nafathVerified && 'Nafath sign-in',
    ownerType === 'company' && !company && 'CR lookup',
    !rightToRentDone && (rightToRent === 'sak' ? 'title deed (Sak)' : 'Ejar lease and landlord consent'),
    !docs.balady && 'Balady municipal licence',
    !docs.civilDefense && 'Civil Defense approval',
    !visitDone && 'site-visit date',
    !rulesDone && 'owner house rules',
  ].filter((m): m is string => Boolean(m))

  const submit = () => {
    if (missing.length > 0) return
    dispatch({
      type: 'updateListing',
      patch: {
        ownerType,
        pdplConsent,
        nafathVerified,
        company: ownerType === 'company' ? company : null,
        rightToRentType: rightToRent,
        docs,
        visitDate,
        visitSlot,
        houseRulesConfirmed: true,
      },
    })
    navigate('/owner/price')
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-12">
      <OwnerSteps step={2} title="Verify identity & licences">
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <p className="e-eyebrow text-slate">
            {name} · {SPACE_TYPE_LABEL[listing.type]} · {listing.sizeSqm} m² · {listing.district ? `${listing.district}, ` : ''}{listing.city}
          </p>
          <button type="button" onClick={fillAllExamples} className="e-line-btn text-ink">
            Fill example details (demo)<span className="e-arrow" aria-hidden>→</span>
          </button>
        </div>
      </OwnerSteps>

      <div className="grid gap-14 py-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:py-16">
        <div className="space-y-14">
          {/* 1. Owner type, PDPL, Nafath, CR */}
          <section aria-labelledby="owner-identity-heading">
            <div className="flex flex-wrap items-center gap-3">
              <p id="owner-identity-heading" className="e-eyebrow text-slate">1 · Owner type &amp; identity</p>
              <ExampleBadge label="Demo verification" />
            </div>

            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Owner type">
              <button
                type="button"
                aria-pressed={ownerType === 'individual'}
                onClick={() => setOwnerType('individual')}
                className={chip(ownerType === 'individual')}
              >
                Individual owner
              </button>
              <button
                type="button"
                aria-pressed={ownerType === 'company'}
                onClick={() => setOwnerType('company')}
                className={chip(ownerType === 'company')}
              >
                Company / manager
              </button>
            </div>

            <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-chip border border-line bg-white p-4 text-[14px] leading-[20px]">
              <input
                type="checkbox"
                checked={pdplConsent}
                onChange={(e) => setPdplConsent(e.target.checked)}
                className="mt-0.5 size-5 shrink-0 accent-[var(--sr-ink)]"
              />
              <span>
                I consent under Saudi Arabia's Personal Data Protection Law (PDPL) to verify my identity, ownership documents, and
                licences in this prototype.{' '}
                <Link to="/privacy" className="underline underline-offset-2 hover:text-violet">Privacy notice</Link>
              </span>
            </label>

            <div className="card mt-6 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="e-eyebrow text-[12px] text-slate">Nafath verification (mocked)</p>
                  <p className="mt-1 font-display text-[20px] font-semibold text-ink">
                    {ownerType === 'company' ? 'Authorised signatory via Nafath' : 'National Single Sign-On (Nafath)'}
                  </p>
                </div>
                <span className={nafathVerified ? 'badge-vetted' : 'badge-example'}>
                  {nafathVerified ? 'Verified (demo)' : `Code ${OWNER_EXAMPLE_NAFATH.code}`}
                </span>
              </div>

              {nafathVerified ? (
                <div className="mt-4 rounded-chip border border-line bg-mint-tint p-4 text-[14px]">
                  <p className="font-semibold text-ink">
                    {OWNER_EXAMPLE_NAFATH.name} · ID {OWNER_EXAMPLE_NAFATH.idMasked}
                  </p>
                  <p className="mt-1 text-slate">
                    Mobile {OWNER_EXAMPLE_NAFATH.mobileMasked}
                    {ownerType === 'company' ? ` · ${OWNER_EXAMPLE_NAFATH.companyRole}` : ''}
                  </p>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <p className="max-w-md text-[14px] text-slate">
                    In production, you approve code <strong className="tabular-nums text-ink">{OWNER_EXAMPLE_NAFATH.code}</strong> in
                    the Nafath app. Demo only — no real sign-in occurs.
                  </p>
                  <button
                    type="button"
                    onClick={() => setNafathVerified(true)}
                    disabled={!pdplConsent}
                    className="btn-secondary h-11 px-5 text-[14px] disabled:opacity-50"
                  >
                    Simulate Nafath approval (demo)
                  </button>
                </div>
              )}
              {!pdplConsent && !nafathVerified && (
                <p className="mt-3 text-[13px] text-slate">Tick the PDPL consent box above before running Nafath sign-in.</p>
              )}
            </div>

            {ownerType === 'company' && (
              <div className="card mt-6 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="e-eyebrow text-[12px] text-slate">Commercial Registration · Wathq (mocked)</p>
                    <p className="mt-1 font-display text-[20px] font-semibold text-ink">Verify company CR</p>
                  </div>
                  <button type="button" onClick={() => { setCrInput(DEFAULT_EXAMPLE_CR); runCrLookup(DEFAULT_EXAMPLE_CR) }} className="e-line-btn text-[14px] text-ink">
                    Fill example company (demo)<span className="e-arrow" aria-hidden>→</span>
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap gap-3">
                  <label className="min-w-[220px] flex-1">
                    <span className="sr-only">10-digit Commercial Registration number</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={crInput}
                      onChange={(e) => { setCrInput(e.target.value); setCrError(null) }}
                      placeholder="10-digit CR e.g. 2050123456"
                      className="input rounded-chip py-2.5 tabular-nums"
                    />
                  </label>
                  <button type="button" onClick={() => runCrLookup(crInput)} className="btn-secondary h-11 px-5 text-[14px]">
                    Look up CR (demo)
                  </button>
                </div>
                {crError && <p className="mt-2 text-[13px] text-violet" role="alert">{crError}</p>}

                {company && (
                  <dl className="mt-4 grid gap-3 rounded-chip border border-line bg-cloud p-4 text-[14px] sm:grid-cols-2">
                    <div>
                      <dt className="e-eyebrow text-[11px] text-slate">Company name</dt>
                      <dd className="mt-1 font-semibold text-ink">{company.name}</dd>
                    </div>
                    <div>
                      <dt className="e-eyebrow text-[11px] text-slate">CR &amp; status</dt>
                      <dd className="mt-1 font-medium text-ink tabular-nums">{company.crNumber} · {company.status}</dd>
                    </div>
                    <div>
                      <dt className="e-eyebrow text-[11px] text-slate">VAT number</dt>
                      <dd className="mt-1 font-medium text-ink tabular-nums">{company.vatNumber}</dd>
                    </div>
                    <div>
                      <dt className="e-eyebrow text-[11px] text-slate">Address</dt>
                      <dd className="mt-1 text-slate">{company.address}</dd>
                    </div>
                  </dl>
                )}
              </div>
            )}
          </section>

          {/* 2. Right to rent & Space licences */}
          <section aria-labelledby="owner-docs-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <p id="owner-docs-heading" className="e-eyebrow text-slate">2 · Right to rent &amp; space licences</p>
                <ExampleBadge label="Mocked uploads" />
              </div>
              <button type="button" onClick={attachAllExamples} className="e-line-btn text-[14px] text-ink">
                Attach all example documents (demo)<span className="e-arrow" aria-hidden>→</span>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Proof of right to rent">
              <button
                type="button"
                aria-pressed={rightToRent === 'sak'}
                onClick={() => setRightToRent('sak')}
                className={chip(rightToRent === 'sak')}
              >
                Title deed (Sak)
              </button>
              <button
                type="button"
                aria-pressed={rightToRent === 'ejar'}
                onClick={() => setRightToRent('ejar')}
                className={chip(rightToRent === 'ejar')}
              >
                Ejar lease + landlord consent
              </button>
            </div>

            <div className="mt-6 space-y-4">
              {rightToRent === 'sak' ? (
                <DocRow
                  title="Electronic title deed (Sak)"
                  hint="Shows you own the property or hold legal authority."
                  fileName={docs.sak}
                  onAttachExample={() => attachExampleDoc('sak', OWNER_EXAMPLE_DOCS.sak)}
                  onFile={(files) => attachLocalFile('sak', files)}
                />
              ) : (
                <>
                  <DocRow
                    title="Registered Ejar commercial lease"
                    hint="Active Ejar contract covering the listing dates."
                    fileName={docs.ejar}
                    onAttachExample={() => attachExampleDoc('ejar', OWNER_EXAMPLE_DOCS.ejar)}
                    onFile={(files) => attachLocalFile('ejar', files)}
                  />
                  <DocRow
                    title="Landlord written consent"
                    hint="Signed consent allowing short-term event sub-leasing."
                    fileName={docs.landlordConsent}
                    onAttachExample={() => attachExampleDoc('landlordConsent', OWNER_EXAMPLE_DOCS.landlordConsent)}
                    onFile={(files) => attachLocalFile('landlordConsent', files)}
                  />
                </>
              )}

              <DocRow
                title="Municipal licence (Balady)"
                hint="Required before any space can go live on Masa7a."
                fileName={docs.balady}
                onAttachExample={() => attachExampleDoc('balady', OWNER_EXAMPLE_DOCS.balady)}
                onFile={(files) => attachLocalFile('balady', files)}
              />
              <DocRow
                title="Civil Defense approval"
                hint="Confirms exits, fire safety systems, and safe guest capacity."
                fileName={docs.civilDefense}
                onAttachExample={() => attachExampleDoc('civilDefense', OWNER_EXAMPLE_DOCS.civilDefense)}
                onFile={(files) => attachLocalFile('civilDefense', files)}
              />
            </div>

            <p className="mt-4 text-[13px] text-slate">
              Only spaces with valid Balady municipal and Civil Defense approvals go live. Demo files stay in this browser tab.
            </p>
          </section>

          {/* 3. Team visit & House rules */}
          <section aria-labelledby="owner-visit-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p id="owner-visit-heading" className="e-eyebrow text-slate">3 · Free team visit &amp; owner house rules</p>
              <button type="button" onClick={tickAllRules} className="e-line-btn text-[14px] text-ink">
                Tick all rules (demo)<span className="e-arrow" aria-hidden>→</span>
              </button>
            </div>

            <div className="card mt-4 p-6">
              <p className="font-display text-[20px] font-semibold text-ink">Book your free inspection &amp; photo shoot</p>
              <p className="mt-1 text-[14px] text-slate">
                Our team checks exits and measurements on site and takes your listing photos at no cost.
              </p>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <label className="block">
                  <span className="e-eyebrow text-[12px] text-slate">Visit date</span>
                  <input
                    type="date"
                    min={minVisit}
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="input mt-2 rounded-chip py-2.5"
                  />
                </label>
                <div>
                  <span className="e-eyebrow block text-[12px] text-slate">Preferred window</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {OWNER_VISIT_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        aria-pressed={visitSlot === slot}
                        onClick={() => setVisitSlot(slot)}
                        className={`focus-ring rounded-full border px-3 py-1.5 text-[13px] transition ${visitSlot === slot ? 'border-ink bg-ink/5 font-semibold' : 'border-line bg-white hover:border-ink/40'}`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {OWNER_HOUSE_RULES.map((rule) => (
                <label
                  key={rule.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-card border p-4 transition ${rulesTicked[rule.id] ? 'border-ink bg-white' : 'border-line bg-white hover:border-ink/40'}`}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(rulesTicked[rule.id])}
                    onChange={() => toggleRule(rule.id)}
                    className="mt-0.5 size-5 shrink-0 accent-[var(--sr-ink)]"
                  />
                  <span>
                    <span className="block font-semibold text-ink">{rule.title}</span>
                    <span className="mt-0.5 block text-[13px] text-slate">{rule.detail}</span>
                  </span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="h-fit border border-line p-6 lg:sticky lg:top-28">
          <p className="e-eyebrow text-slate">Verification checklist</p>
          <ul className="mt-4 text-[14px]">
            <li className="e-rule flex justify-between gap-4 py-3">
              <span className="text-slate">Identity ({ownerType === 'company' ? 'Nafath + CR' : 'Nafath'})</span>
              <span className={identityDone ? 'font-semibold text-ink' : 'text-slate'}>{identityDone ? 'Done' : 'Pending'}</span>
            </li>
            <li className="e-rule flex justify-between gap-4 py-3">
              <span className="text-slate">Right to rent ({rightToRent === 'sak' ? 'Sak' : 'Ejar'})</span>
              <span className={rightToRentDone ? 'font-semibold text-ink' : 'text-slate'}>{rightToRentDone ? 'Attached' : 'Pending'}</span>
            </li>
            <li className="e-rule flex justify-between gap-4 py-3">
              <span className="text-slate">Balady &amp; Civil Defense</span>
              <span className={licencesDone ? 'font-semibold text-ink' : 'text-slate'}>{licencesDone ? 'Attached' : 'Pending'}</span>
            </li>
            <li className="e-rule flex justify-between gap-4 py-3">
              <span className="text-slate">Free team photo visit</span>
              <span className={visitDone ? 'font-semibold text-ink' : 'text-slate'}>{visitDone ? visitDate : 'Pick date'}</span>
            </li>
            <li className="e-rule flex justify-between gap-4 py-3">
              <span className="text-slate">Owner house rules</span>
              <span className={rulesDone ? 'font-semibold text-ink' : 'text-slate'}>{rulesDone ? 'Confirmed' : 'Pending'}</span>
            </li>
          </ul>
          <p className="mt-4 text-[13px] text-slate">
            New income from idle space, with no long lease. Daytime and evening bookings only — no overnight stays.
          </p>
          <button
            type="button"
            onClick={submit}
            disabled={missing.length > 0}
            className="btn-primary mt-6 h-12 w-full"
          >
            Continue to AI price suggestion
          </button>
          {missing.length > 0 && <p className="mt-2 text-[13px] text-slate">Still needed: {missing.join(', ')}.</p>}
        </aside>
      </div>
    </div>
  )
}

function DocRow({
  title,
  hint,
  fileName,
  onAttachExample,
  onFile,
}: {
  title: string
  hint: string
  fileName?: string
  onAttachExample: () => void
  onFile: (files: FileList | null) => void
}) {
  return (
    <div className="card flex flex-wrap items-center justify-between gap-4 p-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-ink">{title}</p>
          {fileName && <span className="badge-vetted">Attached (demo)</span>}
        </div>
        <p className="mt-0.5 text-[13px] text-slate">{fileName ? `File: ${fileName}` : hint}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onAttachExample} className="btn-secondary h-10 px-4 text-[13px]">
          {fileName ? 'Use example file' : 'Attach example (demo)'}
        </button>
        <label className="btn-ghost h-10 cursor-pointer px-3 text-[13px]">
          Choose file
          <input
            type="file"
            accept=".pdf,image/*"
            className="sr-only"
            onChange={(e) => {
              onFile(e.target.files)
              e.target.value = ''
            }}
          />
        </label>
      </div>
    </div>
  )
}
