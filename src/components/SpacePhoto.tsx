import { SPACE_TYPE_LABEL } from '../config/business'
import type { Space } from '../data/types'

/** Placeholder gradient per space type. `deep` (not `ink`) so it stays dark in the dark theme. */
const TINT: Record<Space['type'], string> = {
  warehouse: 'from-deep to-deep/60',
  shop: 'from-teal to-teal/60',
  rooftop: 'from-coral to-peach',
  farm: 'from-green to-green/60',
  heritage: 'from-amber to-amber/60',
}

/**
 * Shows the space's first photo, or a branded placeholder until real photos
 * are added under public/spaces/<id>/. Swap freely; keep the alt text.
 */
export default function SpacePhoto({ space, className = '' }: { space: Space; className?: string }) {
  const src = space.photos[0]
  if (src) {
    return <img src={src} alt={`${space.name}, ${SPACE_TYPE_LABEL[space.type]} in ${space.city}`} className={`object-cover ${className}`} />
  }
  return (
    <div
      role="img"
      aria-label={`${SPACE_TYPE_LABEL[space.type]} placeholder image`}
      className={`bg-linear-to-br ${TINT[space.type]} flex items-end p-4 ${className}`}
    >
      <span className="label text-on-accent/90!">{SPACE_TYPE_LABEL[space.type]} · photo coming</span>
    </div>
  )
}
