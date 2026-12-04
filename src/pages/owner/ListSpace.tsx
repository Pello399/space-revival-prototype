import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import IdleCalculator from '../../components/IdleCalculator'
import OwnerSteps from '../../components/OwnerSteps'
import {
  CITIES,
  COMING_LATER_EVENTS,
  COMMISSION_RATE,
  EVENT_TYPES,
  EVENT_TYPE_LABEL,
  LAUNCH_EVENT_GROUPS,
  SPACE_TYPES,
  SPACE_TYPE_LABEL,
  type City,
  type EventType,
  type SpaceType,
} from '../../config/business'
import { EXAMPLE_LISTING } from '../../data/owner'
import { isIdleSpaceType } from '../../lib/idleCalculator'
import { useJourney } from '../../state/JourneyContext'

/**
 * Owner step 1: list a space. Direction E style (docs/DESIGN.md). Fake: nothing is uploaded
 * or sent; photos stay on this device as previews and only their count is kept.
 */

const chip = (on: boolean) =>
  `focus-ring rounded-full border px-4 py-2 text-[15px] transition ${on ? 'border-ink bg-ink/5 font-semibold' : 'border-line bg-white hover:border-ink/40'}`
const MAX_PHOTOS = 8

const LAUNCH_SET = new Set<EventType>(LAUNCH_EVENT_GROUPS.flatMap((g) => [...g.events]))
const EXTRA_EVENTS = EVENT_TYPES.filter((e) => !LAUNCH_SET.has(e))

export default function ListSpace() {
  const { state, dispatch } = useJourney()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const saved = state.listing

  const queryTypeParam = searchParams.get('type')
  const queryType: SpaceType | null =
    queryTypeParam && (SPACE_TYPES as readonly string[]).includes(queryTypeParam)
      ? (queryTypeParam as SpaceType)
      : null

  const [name, setName] = useState(saved?.name ?? '')
  const [type, setType] = useState<SpaceType | null>(queryType ?? saved?.type ?? null)

  useEffect(() => {
    if (queryType) setType(queryType)
  }, [queryType])
  const [city, setCity] = useState<City | null>(saved?.city ?? null)
  const [district, setDistrict] = useState(saved?.district ?? '')
  const [size, setSize] = useState(saved ? String(saved.sizeSqm) : '')
  const [capacity, setCapacity] = useState(saved?.capacity ? String(saved.capacity) : '')
  const [availableFor, setAvailableFor] = useState<EventType[]>(saved?.availableFor ?? [])
  const [photos, setPhotos] = useState<{ url: string; name: string }[]>([])
  const [consent, setConsent] = useState(Boolean(saved?.pdplConsent))

  // Previews live only in this tab; free them when one is removed or the page closes.
  const urls = useRef<string[]>([])
  useEffect(() => {
    urls.current = photos.map((p) => p.url)
  }, [photos])
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), [])
  const removePhoto = (url: string) => {
    URL.revokeObjectURL(url)
    setPhotos((all) => all.filter((x) => x.url !== url))
  }

  const sizeSqm = Number(size)
  const missing = [
    !type && 'the space type',
    !city && 'the city',
    !(sizeSqm > 0) && 'the size',
    availableFor.length === 0 && 'at least one kind of event',
    !consent && 'the consent box',
  ].filter((m): m is string => Boolean(m))

  const toggleEvent = (e: EventType) => setAvailableFor((a) => (a.includes(e) ? a.filter((x) => x !== e) : [...a, e]))
  const addPhotos = (files: FileList | null) => {
    if (!files) return
    const added = [...files].filter((f) => f.type.startsWith('image/')).map((f) => ({ url: URL.createObjectURL(f), name: f.name }))
    setPhotos((p) => [...p, ...added].slice(0, MAX_PHOTOS))
  }
  const fillExample = () => {
    const e = EXAMPLE_LISTING
    setName(e.name)
    setType(e.type)
    setCity(e.city)
    setDistrict(e.district)
    setSize(String(e.sizeSqm))
    setCapacity(e.capacity ? String(e.capacity) : '')
    setAvailableFor([...e.availableFor])
    setConsent(true)
  }
  const submit = () => {
    if (missing.length || !type || !city) return
    dispatch({
      type: 'setListing',
      listing: {
        name: name.trim(),
        type,
        city,
        district: district.trim(),
        sizeSqm,
        capacity: Number(capacity) > 0 ? Number(capacity) : null,
        availableFor,
        photoCount: photos.length,
        pdplConsent: consent,
      },
    })
    navigate('/owner/verify')
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 md:px-12">
      <OwnerSteps step={1} title="List your idle space">
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <p className="max-w-2xl text-[18px] leading-[28px] text-slate">
            Tell us what you have. We check it, photograph it, suggest a price and fill it with events.
          </p>
          <button type="button" onClick={fillExample} className="e-line-btn text-ink">Fill example details (demo)<span className="e-arrow" aria-hidden>→</span></button>
        </div>
      </OwnerSteps>

      <div className="grid gap-16 py-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:py-16">
        <form className="space-y-14" onSubmit={(e) => { e.preventDefault(); submit() }}>
          <fieldset>
            <legend className="e-eyebrow text-slate">What kind of space</legend>
            <div className="mt-4 flex flex-wrap gap-2">
              {SPACE_TYPES.map((t) => (
                <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} className={chip(type === t)}>{SPACE_TYPE_LABEL[t]}</button>
              ))}
            </div>
            <label className="mt-6 block max-w-md">
              <span className="e-eyebrow text-[12px] text-slate">Name it (optional)</span>
              <input className="input mt-2 rounded-none" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Al Rakah warehouse" />
            </label>
          </fieldset>

          <fieldset>
            <legend className="e-eyebrow text-slate">Where</legend>
            <div className="mt-4 flex flex-wrap gap-2">
              {CITIES.map((c) => (
                <button key={c} type="button" aria-pressed={city === c} onClick={() => setCity(c)} className={chip(city === c)}>{c}</button>
              ))}
            </div>
            <label className="mt-6 block max-w-md">
              <span className="e-eyebrow text-[12px] text-slate">District</span>
              <input className="input mt-2 rounded-none" value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="e.g. Al Rakah" />
            </label>
          </fieldset>

          <fieldset>
            <legend className="e-eyebrow text-slate">How big</legend>
            <div className="mt-4 grid max-w-md grid-cols-2 gap-4">
              <label className="block">
                <span className="e-eyebrow text-[12px] text-slate">Size in m²</span>
                <input className="input mt-2 rounded-none tabular-nums" type="number" inputMode="numeric" min={1} value={size} onChange={(e) => setSize(e.target.value)} placeholder="420" />
              </label>
              <label className="block">
                <span className="e-eyebrow text-[12px] text-slate">Guests (optional)</span>
                <input className="input mt-2 rounded-none tabular-nums" type="number" inputMode="numeric" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} placeholder="150" />
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend className="e-eyebrow text-slate">Available for (launch event types)</legend>
            <div className="mt-4 space-y-5">
              {LAUNCH_EVENT_GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="e-eyebrow text-[11px] text-slate">{group.label}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {group.events.map((e) => (
                      <button key={e} type="button" aria-pressed={availableFor.includes(e)} onClick={() => toggleEvent(e)} className={chip(availableFor.includes(e))}>{EVENT_TYPE_LABEL[e]}</button>
                    ))}
                  </div>
                </div>
              ))}
              <div>
                <p className="e-eyebrow text-[11px] text-slate">Other permitted formats</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {EXTRA_EVENTS.map((e) => (
                    <button key={e} type="button" aria-pressed={availableFor.includes(e)} onClick={() => toggleEvent(e)} className={chip(availableFor.includes(e))}>{EVENT_TYPE_LABEL[e]}</button>
                  ))}
                </div>
              </div>
              <p className="text-[13px] text-slate">
                Coming later (not bookable yet): {COMING_LATER_EVENTS.map((c) => c.label).join(' · ')}.
              </p>
            </div>
          </fieldset>

          <fieldset>
            <legend className="e-eyebrow text-slate">Photos</legend>
            <p className="mt-2 text-[14px] text-slate">
              A few phone photos help us plan. Our team takes the listing photos for free. In this prototype your photos stay on
              this device; nothing is uploaded.
            </p>
            <label className="e-line-btn mt-4 cursor-pointer text-ink focus-within:outline-2 focus-within:outline-focus">
              Add photos<span className="e-arrow" aria-hidden>+</span>
              <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { addPhotos(e.target.files); e.target.value = '' }} />
            </label>
            {photos.length > 0 && (
              <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 md:max-w-xl">
                {photos.map((p, k) => (
                  <li key={p.url} className="relative">
                    <img src={p.url} alt={`Your photo ${k + 1}: ${p.name}`} className="aspect-[4/3] w-full object-cover" />
                    <button type="button" onClick={() => removePhoto(p.url)} aria-label={`Remove photo ${k + 1}`} className="absolute right-1 top-1 grid size-7 place-items-center bg-white text-ink focus-visible:outline-2 focus-visible:outline-focus">×</button>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>
        </form>

        <div className="space-y-6 lg:sticky lg:top-28">
          <aside className="h-fit border border-line p-6">
            <p className="e-eyebrow text-slate">What it costs you</p>
            <p className="e-display mt-3 text-[32px] leading-[1.05] text-ink">Free photos and listing. Commission only.</p>
            <ul className="mt-6">
              <li className="e-rule flex justify-between gap-4 py-3"><span className="text-slate">Listing and photos</span><span>Free</span></li>
              <li className="e-rule flex justify-between gap-4 py-3"><span className="text-slate">Commission per booking</span><span className="tabular-nums">{Math.round(COMMISSION_RATE * 100)}%</span></li>
              <li className="e-rule flex justify-between gap-4 py-3"><span className="text-slate">Vetting, setup, renters</span><span>We handle it</span></li>
            </ul>
            <p className="mt-3 text-[13px] text-slate">
              Locked Financial Brief rate: 10% on venue fee only. New income from idle space, with no long lease.
            </p>

            <label className="mt-6 flex cursor-pointer items-start gap-3 text-[14px] leading-[20px]">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--sr-ink)]" required />
              <span>
                I agree that Masa7a processes these details to list and manage my space, under Saudi Arabia's Personal Data
                Protection Law (PDPL). <Link to="/privacy" className="underline underline-offset-2 hover:text-violet">Privacy notice</Link>
              </span>
            </label>
            <button type="button" onClick={submit} disabled={missing.length > 0} className="btn-primary mt-6 h-12 w-full">Continue to verify</button>
            {missing.length > 0 && <p className="mt-2 text-[13px] text-slate">Still needed: {missing.join(', ')}.</p>}
            <p className="mt-4 text-[13px] text-slate">Prototype: nothing is sent. The team checks ownership, permits and safety before a space goes live.</p>
          </aside>

          <IdleCalculator
            compact
            controlledSpaceType={isIdleSpaceType(type) ? type : undefined}
            onSpaceTypeChange={(next) => setType(next)}
          />
        </div>
      </div>
    </div>
  )
}
