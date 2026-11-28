import { Link } from 'react-router-dom'
import ExampleBadge from '../components/ExampleBadge'
import SpacePhoto from '../components/SpacePhoto'
import { SPACE_TYPE_LABEL } from '../config/business'
import { SPACES } from '../data/spaces'
import { formatSAR } from '../lib/pricing'

export default function Home() {
  const featured = SPACES.filter((s) => s.featured).concat(SPACES.filter((s) => !s.featured)).slice(0, 3)
  return (
    <>
      <section className="mx-auto max-w-6xl px-6 pt-16 pb-12 grid gap-10 md:grid-cols-[1.1fr_1fr] items-center">
        <div>
          <p className="label">Al Khobar · Dammam · Dhahran</p>
          <h1 className="mt-3">
            Find. Fix. <span className="text-coral">Fill.</span>
          </h1>
          <p className="mt-4 max-w-xl text-muted">
            Distinctive, vetted venues in the Eastern Province: warehouses, empty shops, rooftops,
            farms and heritage houses. Booked by the hour or the day at a clear price, with permit
            know-how built in and one point of contact.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/find" className="btn-primary">Describe your event</Link>
            <Link to="/owner/list" className="btn-secondary">List your idle space</Link>
          </div>
        </div>
        <div className="card-dark p-8">
          <p className="label text-peach!">How it works</p>
          <ol className="mt-4 space-y-3">
            <li><strong>1. Describe</strong> the event in a sentence.</li>
            <li><strong>2. Match</strong> with three to five vetted spaces, each with a reason it fits.</li>
            <li><strong>3. Preview</strong> the raw space set up for your event.</li>
            <li><strong>4. Book</strong> by the hour, add furniture, lighting, AV, cleaning or security.</li>
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="flex items-end justify-between">
          <h3>Example spaces</h3>
          <span className="caption">{SPACES.length} sample spaces across 3 cities</span>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {featured.map((s) => (
            <Link key={s.id} to={`/space/${s.id}`} className="card focus-ring overflow-hidden hover:shadow-md transition">
              <SpacePhoto space={s} className="h-44 w-full" />
              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="label">{SPACE_TYPE_LABEL[s.type]} · {s.city}</span>
                  <ExampleBadge />
                </div>
                <h3 className="mt-2 text-[19px]">{s.name}</h3>
                <p className="caption mt-1">Up to {s.capacity} guests · {s.sizeSqm} m²</p>
                <p className="mt-3 font-semibold">from {formatSAR(s.pricePerHour)} / hour</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
