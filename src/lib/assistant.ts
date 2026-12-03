import { COORDINATOR_GUEST_THRESHOLD, RENTER_SERVICE_FEE_RATE, SAMPLE_COORDINATOR, SPACE_TYPE_LABEL, VAT_RATE } from '../config/business'
import { SPACES } from '../data/spaces'
import { EMPTY_BRIEF } from './journey'
import { matchSpaces, parseBrief } from './match'
import { PERMIT_DISCLAIMER } from './permits'
import { formatSAR } from './pricing'

/**
 * WhatsApp assistant (supporting feature, alpha version): a SCRIPTED mock, no AI. Keyword
 * rules pick one of a few prepared replies, in Arabic when the message is in Arabic.
 * Guardrails: it never gives final permit advice (the team confirms permits), it hands
 * larger bookings and anything it can't answer to a human coordinator, and every space
 * it shows is an example.
 */

export type Lang = 'en' | 'ar'

export interface AssistantReply {
  lang: Lang
  /** Paragraphs of the reply. */
  text: string[]
  /** Example spaces to show as small cards (always labelled as examples in the UI). */
  spaces?: { id: string; name: string; detail: string }[]
  /** True when the chat is passed to a person (SAMPLE_COORDINATOR). */
  handoff?: boolean
  /** An in-app link to offer, e.g. to start a booking. */
  link?: { to: string; label: string }
}

export const QUICK_REPLIES: string[] = [
  'Spaces in Khobar this weekend?',
  'How much does it cost?',
  'Is the space licensed?',
  'Event for 150 guests',
  'هل المكان مرخص؟',
  'أماكن في الدمام',
]

export const isArabic = (text: string) => /[؀-ۿ]/.test(text)

const has = (re: RegExp, text: string) => re.test(text)
const PERMIT = /permit|licen[cs]e|licensed|legal|approv|مرخص|ترخيص|تصريح|تصاريح|رخصة/i
const PRICE = /price|cost|how much|rate|cheap|budget|سعر|اسعار|أسعار|كم|تكلفة/i
const HUMAN = /human|person|someone|agent|call me|coordinator|talk to|موظف|شخص|اتصل|منسق/i
const SPACES_Q = /space|venue|place|warehouse|rooftop|villa|office|shop|farm|istiraha|available|weekend|مكان|أماكن|اماكن|مساحة|مساحات|متاح/i
const BOOK = /\bbook|reserve|احجز|حجز/i
const GREETING = /^\s*(hi|hello|hey|salam|good (morning|evening)|السلام|مرحبا|هلا|أهلا|اهلا)/i

/** The first message in the chat. */
export function welcome(lang: Lang = 'en'): AssistantReply {
  return lang === 'ar'
    ? { lang, text: ['أهلاً، أنا مساعد Masa7a بالذكاء الاصطناعي. في هذه النسخة التجريبية ردودي جاهزة مسبقاً.', 'أقدر أعرض لك مساحات نموذجية، وأشرح الأسعار وخطوات التصاريح المحتملة، أو أحوّلك لمنسق من الفريق.'] }
    : {
        lang,
        text: [
          "Hi, I'm Masa7a's AI assistant. In this demo my replies are scripted, not live.",
          'I can show example spaces, explain prices and likely permit steps, or pass you to a coordinator.',
        ],
      }
}

function handoff(lang: Lang, guests: number | null): AssistantReply {
  const c = SAMPLE_COORDINATOR
  if (lang === 'ar') {
    return {
      lang,
      handoff: true,
      text: [
        guests ? `فعالية لـ ${guests} ضيف تحتاج منسقاً من فريقنا يتابعها معك.` : 'سأحوّلك الآن لمنسق من فريقنا.',
        `${c.name} سيتواصل معك هنا على واتساب (${c.hours}).`,
      ],
    }
  }
  return {
    lang,
    handoff: true,
    text: [
      guests ? `An event for ${guests} guests gets a named coordinator from our team, so I'm passing you to a person.` : "I'll pass you to a person on our team.",
      `${c.name} will reply here on WhatsApp (${c.hours}).`,
    ],
  }
}

function permits(lang: Lang): AssistantReply {
  if (lang === 'ar') {
    return {
      lang,
      text: [
        'فريقنا يفحص كل مساحة قبل نشرها: الملكية والتراخيص والسلامة. لا نعرض إلا المساحات التي تحققنا من رخصة البلدية وموافقة الدفاع المدني الخاصة بها.',
        'الخطوات المحتملة لفعاليتك: تصريح من الهيئة العامة للترفيه إذا كانت عامة أو بتذاكر (حوالي 30 يوم عمل)، وخطة سلامة عبر وزارة الداخلية.',
        'هذه خطوات محتملة فقط وليست استشارة نهائية. فريق Masa7a يؤكد التصاريح لفعاليتك.',
      ],
    }
  }
  return {
    lang,
    text: [
      'Our team checks every space before it goes live: ownership, licences and safety. We only list spaces whose municipal licence and Civil Defense approval we have checked.',
      'Likely steps for your event: a General Entertainment Authority permit if it is public or ticketed (about 30 working days, applied for by a registered organiser) and a safety plan through the Ministry of Interior. Private events not open to the public usually need no GEA permit.',
      PERMIT_DISCLAIMER,
    ],
  }
}

function prices(lang: Lang): AssistantReply {
  const hourly = SPACES.map((s) => s.pricePerHour)
  const from = formatSAR(Math.min(...hourly))
  const to = formatSAR(Math.max(...hourly))
  const fee = Math.round(RENTER_SERVICE_FEE_RATE * 100)
  const vat = Math.round(VAT_RATE * 100)
  if (lang === 'ar') {
    return {
      lang,
      text: [
        `المساحات النموذجية من ${from} إلى ${to} للساعة، أو بسعر يومي أوفر لليوم الكامل.`,
        `الأثاث والإضاءة والصوتيات والتنظيف والأمن إضافات اختيارية، مع رسوم خدمة ${fee}٪ ويضاف ${vat}٪ ضريبة القيمة المضافة على رسوم الخدمة. الأسعار أمثلة للتجربة.`,
      ],
      link: { to: '/find', label: 'اعرض المساحات المناسبة' },
    }
  }
  return {
    lang,
    text: [
      `Example spaces run from ${from} to ${to} an hour, or a day rate that is cheaper for a full day.`,
      `Furniture, lighting, AV, cleaning and security are optional add-ons, with a ${fee}% service fee and ${vat}% VAT on the service fee. Prices are examples for the demo.`,
    ],
    link: { to: '/find', label: 'Find spaces for my event' },
  }
}

function spaces(lang: Lang, message: string): AssistantReply {
  const brief = { ...EMPTY_BRIEF, freeText: message }
  const top = matchSpaces(brief).slice(0, 3)
  const city = parseBrief(message).city
  const cards = top.map((m) => ({
    id: m.space.id,
    name: m.space.name,
    detail: `${SPACE_TYPE_LABEL[m.space.type]} · ${m.space.city} · up to ${m.space.capacity} guests · from ${formatSAR(m.space.pricePerHour)}/hour`,
  }))
  if (lang === 'ar') {
    return {
      lang,
      text: [
        city ? `هذه بعض المساحات النموذجية القريبة من ${city === 'Al Khobar' ? 'الخبر' : city === 'Dammam' ? 'الدمام' : 'الظهران'}:` : 'هذه بعض المساحات النموذجية:',
        'لا أستطيع رؤية الحجوزات الفعلية في هذه النسخة التجريبية؛ المنسق يؤكد التواريخ المتاحة.',
      ],
      spaces: cards,
      link: { to: '/find', label: 'صف فعاليتك' },
    }
  }
  return {
    lang,
    text: [
      city ? `A few example spaces in or near ${city.replace('Al ', '')}:` : 'A few example spaces:',
      "I can't see live availability in this demo; a coordinator confirms open dates before you book.",
    ],
    spaces: cards,
    link: { to: '/find', label: 'Describe your event' },
  }
}

function fallback(lang: Lang): AssistantReply {
  return lang === 'ar'
    ? { lang, text: ['أنا نسخة تجريبية بردود جاهزة، فأعرف أشياء محدودة: المساحات، والأسعار، وخطوات التصاريح.', 'اكتب "موظف" لأحوّلك لمنسق من الفريق.'] }
    : { lang, text: ["I'm a scripted demo, so I only know a few things: spaces, prices and likely permit steps.", 'Type "person" and I\'ll pass you to a coordinator.'] }
}

/** Picks the scripted reply for a message. Order matters: big events and people first, permits before prices. */
export function assistantReply(message: string): AssistantReply {
  const lang: Lang = isArabic(message) ? 'ar' : 'en'
  const guests = parseBrief(message).guests
  if (guests !== null && guests >= COORDINATOR_GUEST_THRESHOLD) return handoff(lang, guests)
  if (has(HUMAN, message)) return handoff(lang, null)
  if (has(PERMIT, message)) return permits(lang)
  if (has(PRICE, message)) return prices(lang)
  if (has(SPACES_Q, message) || parseBrief(message).city) return spaces(lang, message)
  if (has(BOOK, message)) return { ...prices(lang), text: prices(lang).text.slice(0, 1) }
  if (has(GREETING, message)) return welcome(lang)
  return fallback(lang)
}
