import { Link } from 'react-router-dom'

/**
 * Privacy notice (legal check: PDPL consent screens link to a privacy notice). A short,
 * plain-language PLACEHOLDER for the prototype; the real notice needs a lawyer's review.
 */

const SECTIONS = [
  ['What we collect', 'Your name, mobile number and ID details from Nafath when you sign in; your event details and booking; for businesses, the Commercial Registration and VAT number; for owners, the space, its licences and where to send payouts.'],
  ['Why', 'To arrange your booking or listing, check that spaces and renters meet the rules, send receipts and tax invoices, and keep everyone safe on the day.'],
  ['Your consent', 'We ask before collecting anything, and separately for anything beyond running the booking. You can withdraw consent at any time.'],
  ['Who sees it', 'The owner sees what they need for your booking. Payments go through a SAMA-licensed payment provider; we never store card details. We do not sell your data.'],
  ['Where it is kept', 'In Saudi Arabia where possible. If a service outside the Kingdom is used, we tell you and ask first, as the PDPL requires.'],
  ['AI features', 'Matching, set-up previews, price suggestions and the WhatsApp assistant use your event details. AI features are labelled with the AI tag.'],
  ['How long', 'As long as the law requires for bookings and invoices, then deleted.'],
  ['Your rights', 'Ask to see, correct or delete your data, or to get a copy, by contacting the Masa7a team.'],
] as const

export default function Privacy() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-12 md:px-6 md:py-16">
      <p className="e-eyebrow text-slate">Privacy notice · PDPL</p>
      <h1 className="e-display mt-4 text-[clamp(40px,6vw,72px)] text-ink">How we use your data</h1>
      <p className="mt-4 text-[18px] leading-[28px] text-slate">
        Masa7a follows Saudi Arabia's Personal Data Protection Law (PDPL).
      </p>
      <p className="mt-4 border-l-2 border-violet bg-violet-tint px-4 py-3 text-[14px]">
        Placeholder for the prototype: this short notice shows where the real one goes. It is not legal text, and this prototype
        stores nothing: your answers stay in this browser tab.
      </p>
      <dl className="mt-10">
        {SECTIONS.map(([title, text]) => (
          <div key={title} className="e-rule py-5">
            <dt className="font-display text-[20px] font-semibold text-ink">{title}</dt>
            <dd className="mt-2 text-slate">{text}</dd>
          </div>
        ))}
      </dl>
      <Link to="/" className="e-line-btn mt-8 text-ink">Back to home<span className="e-arrow" aria-hidden>→</span></Link>
    </div>
  )
}
