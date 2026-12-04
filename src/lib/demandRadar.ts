import {
  COMMISSION_RATE,
  GEA_PERMIT_WORKING_DAYS,
  SPACE_TYPE_LABEL,
  type City,
  type SpaceType,
} from '../config/business'
import { formatSAR } from './pricing'

/**
 * Deterministic, rule-based Host AI Demand Radar for Eastern Province venues.
 * Highlights permit-safe private and B2B demand only, never guarantees permits,
 * and embeds the Saudi GEA compliance guardrail.
 */

export interface DemandRecommendation {
  id: string
  title: string
  summary: string
  windowLabel: string
  actionLabel: string
  appliedLabel: string
  previewNote: string
  estimatedMonthlyNetSAR: number | null
  permitSafeTag: string
}

export interface ComplianceGuardrail {
  badge: string
  title: string
  summary: string
  details: readonly string[]
  disclaimer: string
}

export interface DemandRadarResult {
  spaceType: SpaceType
  spaceLabel: string
  city: City
  recommendations: readonly DemandRecommendation[]
  guardrail: ComplianceGuardrail
}

export const RADAR_PREVIEW_TYPES: readonly SpaceType[] = ['cafe', 'office', 'warehouse', 'rooftop']

const CAFE_QUIET_MONTHLY_NET = Math.round(16 * 220 * (1 - COMMISSION_RATE))

export function getDemandRadar(spaceType: SpaceType, city: City = 'Al Khobar'): DemandRadarResult {
  const recommendationsByType: Record<SpaceType, readonly DemandRecommendation[]> = {
    cafe: [
      {
        id: 'cafe-quiet-hours',
        title: 'Weekday quiet-hours workshops',
        summary: `26 renters searched for weekday workshops and quiet study meetups in Al Khobar this week. Open Tue/Wed 13:00–17:00 at SAR 220/hr for an estimated +${formatSAR(CAFE_QUIET_MONTHLY_NET)}/month net.`,
        windowLabel: 'Tue/Wed · 13:00–17:00',
        actionLabel: 'Apply quiet-hours boost (demo)',
        appliedLabel: 'Scheduled in demo',
        previewNote: 'Demo slot highlighted for Tue/Wed 13:00–17:00 · Daytime only, no overnight stays',
        estimatedMonthlyNetSAR: CAFE_QUIET_MONTHLY_NET,
        permitSafeTag: 'Private / B2B · No live-show permit needed',
      },
      {
        id: 'cafe-morning-buyout',
        title: 'Morning founder and team briefings',
        summary:
          'Small corporate teams in Dhahran and Al Khobar look for 2–3 hour morning buyouts with coffee service before lunch hours.',
        windowLabel: 'Sun–Tue · 09:00–12:00',
        actionLabel: 'Enable morning buyouts (demo)',
        appliedLabel: 'Scheduled in demo',
        previewNote: 'Demo morning buyout window highlighted · Private corporate meetings only',
        estimatedMonthlyNetSAR: null,
        permitSafeTag: 'Private B2B meeting',
      },
    ],
    office: [
      {
        id: 'office-kfupm-weeks',
        title: 'KFUPM project-week and corporate sprints',
        summary:
          'Corporate training and hackathon searches peak around KFUPM project weeks. Open Thu evening slots and enable turnkey setup packages.',
        windowLabel: 'Thu · 17:00–22:00',
        actionLabel: 'Open Thu evening slots (demo)',
        appliedLabel: 'Scheduled in demo',
        previewNote: 'Demo Thu evening window and turnkey setup package enabled · No overnight stays',
        estimatedMonthlyNetSAR: null,
        permitSafeTag: 'Private B2B training & hackathon',
      },
      {
        id: 'office-weekend-workshops',
        title: 'Saturday certification workshops',
        summary:
          'Training providers across Al Khobar and Dammam book full-day Saturday floors when screens, seating and parking are listed upfront.',
        windowLabel: 'Sat · 09:00–17:00',
        actionLabel: 'Highlight turnkey setup (demo)',
        appliedLabel: 'Scheduled in demo',
        previewNote: 'Demo turnkey AV and seating badge added to listing preview',
        estimatedMonthlyNetSAR: null,
        permitSafeTag: 'Private B2B workshop',
      },
    ],
    warehouse: [
      {
        id: 'warehouse-product-launch',
        title: 'Brand product launches 3 weeks ahead',
        summary:
          "Brand product-launch demand is rising 3 weeks ahead. Adding a Masa7a Setup Package removes renters' top friction.",
        windowLabel: '3 weeks ahead · Thu–Sat',
        actionLabel: 'Enable Setup Package (demo)',
        appliedLabel: 'Scheduled in demo',
        previewNote: 'Demo Masa7a Setup Package (lighting, furniture, AV) preview enabled',
        estimatedMonthlyNetSAR: null,
        permitSafeTag: 'Private launch · GEA required if public',
      },
      {
        id: 'warehouse-midweek-shoots',
        title: 'Midweek commercial shoots and pop-ups',
        summary:
          'Local studios and retail brands search for daytime warehouse blocks in Al Khobar and Dammam with drive-in loading access.',
        windowLabel: 'Sun–Wed · 10:00–18:00',
        actionLabel: 'Open midweek shoot blocks (demo)',
        appliedLabel: 'Scheduled in demo',
        previewNote: 'Demo midweek daytime shoot window highlighted · No overnight stays',
        estimatedMonthlyNetSAR: null,
        permitSafeTag: 'Private commercial booking',
      },
    ],
    rooftop: [
      {
        id: 'rooftop-cooler-evenings',
        title: 'Cooler season evening gatherings',
        summary:
          'Cooler evening gathering searches (Oct–Apr) are up 15% in Al Khobar. Enable prayer-space and family-friendly filters to capture private bookings.',
        windowLabel: 'Oct–Apr · 17:00–23:00',
        actionLabel: 'Enable Saudi family filters (demo)',
        appliedLabel: 'Scheduled in demo',
        previewNote:
          'Demo prayer-space and family-friendly filters active · Daytime & evening only, no overnight stays',
        estimatedMonthlyNetSAR: null,
        permitSafeTag: 'Private gathering · Up to 150 guests',
      },
      {
        id: 'rooftop-sunset-dinners',
        title: 'Private sunset receptions and team dinners',
        summary:
          'Small private celebrations and corporate dinners favour open-air rooftops with clear residential noise limits and dedicated parking.',
        windowLabel: 'Thu–Sat · 16:30–22:30',
        actionLabel: 'Highlight sunset slots (demo)',
        appliedLabel: 'Scheduled in demo',
        previewNote: 'Demo sunset slot highlighted · Residential noise-safe, no overnight stays',
        estimatedMonthlyNetSAR: null,
        permitSafeTag: 'Private gathering · Noise-safe',
      },
    ],
    shop: [
      {
        id: 'shop-brand-popup',
        title: 'Weekend brand pop-ups and showrooms',
        summary: `Retailers in ${city} look for 2–4 day ground-floor pop-ups with lighting and display tables ready on arrival.`,
        windowLabel: 'Thu–Sat · 12:00–22:00',
        actionLabel: 'Highlight pop-up readiness (demo)',
        appliedLabel: 'Scheduled in demo',
        previewNote: 'Demo pop-up readiness badge active · Daytime & evening only, no overnight stays',
        estimatedMonthlyNetSAR: null,
        permitSafeTag: 'Private showcase · GEA if public',
      },
      {
        id: 'shop-weekday-workshop',
        title: 'Weekday creative workshops',
        summary:
          'Small-group craft and design workshops favour accessible street-level storefronts during quiet weekday afternoons.',
        windowLabel: 'Mon–Wed · 15:00–20:00',
        actionLabel: 'Open weekday afternoon slots (demo)',
        appliedLabel: 'Scheduled in demo',
        previewNote: 'Demo weekday workshop window highlighted · Private bookings only',
        estimatedMonthlyNetSAR: null,
        permitSafeTag: 'Private workshop',
      },
    ],
    farm: [
      {
        id: 'farm-daytime-family',
        title: 'Daytime family gatherings (with licence check)',
        summary: `Private family and Eid gatherings in ${city} book daytime blocks when Balady and Civil Defense approvals are verified.`,
        windowLabel: 'Fri–Sat · 10:00–22:00',
        actionLabel: 'Enable daytime family slots (demo)',
        appliedLabel: 'Scheduled in demo',
        previewNote: 'Demo daytime family window highlighted · No overnight stays',
        estimatedMonthlyNetSAR: null,
        permitSafeTag: 'Private family · Licences verified first',
      },
    ],
    heritage: [
      {
        id: 'heritage-cultural-salons',
        title: 'Private cultural salons and receptions',
        summary: `Design studios and private hosts in ${city} search for heritage courtyards for daytime salons and milka receptions up to 100 guests.`,
        windowLabel: 'Thu–Sat · 15:00–22:00',
        actionLabel: 'Highlight reception hours (demo)',
        appliedLabel: 'Scheduled in demo',
        previewNote: 'Demo reception window highlighted · Daytime & evening only, no overnight stays',
        estimatedMonthlyNetSAR: null,
        permitSafeTag: 'Private gathering · Licences verified first',
      },
    ],
    'beach-house': [
      {
        id: 'beach-milka-retreat',
        title: 'Private daytime retreats and engagements',
        summary: `Corporate team retreats and private family receptions in ${city} favour waterfront spaces during Oct–Apr daytime and evening hours.`,
        windowLabel: 'Oct–Apr · 11:00–23:00',
        actionLabel: 'Enable daytime retreat blocks (demo)',
        appliedLabel: 'Scheduled in demo',
        previewNote: 'Demo daytime retreat window highlighted · No overnight stays',
        estimatedMonthlyNetSAR: null,
        permitSafeTag: 'Private gathering · No overnight stays',
      },
    ],
  }

  return {
    spaceType,
    spaceLabel: SPACE_TYPE_LABEL[spaceType],
    city,
    recommendations: recommendationsByType[spaceType],
    guardrail: {
      badge: 'Saudi GEA compliance guardrail',
      title: 'Permit-safe AI recommendations only',
      summary: `GEA Live Show and DJ permits exclude cafés (licensed restaurants and entertainment venues only), and public or ticketed events require advance GEA permits (about ${GEA_PERMIT_WORKING_DAYS} working days).`,
      details: [
        'Masa7a AI only recommends permit-safe private gatherings and B2B bookings for your space category.',
        'Daytime and evening bookings only: no overnight stays.',
        'Public or ticketed events move to the Professional track with advance permit lead-time checks.',
      ],
      disclaimer:
        'AI highlights likely demand and permit rules only and never guarantees permits. The Masa7a team confirms permits before any public event.',
    },
  }
}
