import { COORDINATOR_GUEST_THRESHOLD, RENTER_SERVICE_FEE_RATE, SAMPLE_COORDINATOR, SPACE_TYPE_LABEL, VAT_RATE } from '../config/business'
import { getSpace, SPACES } from '../data/spaces'
import type { Space } from '../data/types'
import { EMPTY_BRIEF } from './journey'
import { matchSpaces, parseBrief } from './match'
import { PERMIT_DISCLAIMER } from './permits'
import { formatSAR } from './pricing'

/**
 * WhatsApp assistant (AI feature, alpha version): 100% deterministic offline scripted rules.
 * Can also offer in-app demo actions (startBooking, setDate, askOwner) that only run on tap.
 * Guardrails: AI disclosure in welcome, never gives final permit advice, hands 80+ guests or
 * requests for a person to a coordinator, zero exclamation marks.
 */

export type Lang = 'en' | 'ar'

export type AssistantRule =
  | 'welcome'
  | 'handoff-guests'
  | 'handoff-person'
  | 'ask-owner'
  | 'change-date'
  | 'start-booking'
  | 'permits'
  | 'prices'
  | 'spaces'
  | 'fallback'

export type AssistantAction =
  | { kind: 'startBooking'; spaceId: string; date: string | null; label: string }
  | { kind: 'setDate'; date: string; label: string }
  | { kind: 'askOwner'; spaceId: string; request: string; label: string }

export interface AssistantReply {
  lang: Lang
  text: string[]
  spaces?: { id: string; name: string; detail: string }[]
  handoff?: boolean
  link?: { to: string; label: string }
  action?: AssistantAction
  followUps?: string[]
  rule: AssistantRule
  matched?: string
}

export interface AssistantContext {
  today?: Date
  draftSpaceId?: string | null
  lastSpaceId?: string | null
}

export const DEMO_SPACE_ID = 'rakah-warehouse'

export const QUICK_REPLIES: string[] = [
  'Spaces in Khobar this weekend?',
  'Book the Rakah Warehouse on Thursday',
  'Move my booking to Friday',
  'Ask the owner for early set-up',
  'Is the space licensed?',
  'How much does it cost?',
  'Event for 150 guests',
  'هل المكان مرخص؟',
  'أماكن في الدمام',
]

export const isArabic = (text: string) => /[؀-ۿ]/.test(text)

const PERMIT = /permit|licen[cs]e|licensed|legal|approv|مرخص|ترخيص|تصريح|تصاريح|رخصة/i
const PRICE = /price|cost|how much|\brates?\b|cheap|budget|سعر|اسعار|أسعار|كم|تكلفة/i
const HUMAN = /human|person|someone|agent|call me|coordinator|talk to|موظف|شخص|اتصل|منسق/i
const SPACES_Q = /space|venue|place|warehouse|rooftop|villa|office|shop|farm|istiraha|available|weekend|مكان|أماكن|اماكن|مساحة|مساحات|متاح/i
const BOOK = /\bbook|reserve|احجز|حجز/i
const OWNER = /\bowner\b|early (?:set[\s-]?up|access)|set[\s-]?up early|المالك|صاحب المكان/i
const DATE_CHANGE = /\b(?:move|change|switch|reschedule|shift)\b|غيّ?ر|انقل|أجل|اجل|بدل/i
const GREETING = /^\s*(hi|hello|hey|salam|good (morning|evening)|السلام|مرحبا|هلا|أهلا|اهلا)/i

function firstMatch(re: RegExp, text: string): string | undefined {
  const m = re.exec(text)
  if (!m) return undefined
  let start = m.index
  let end = m.index + m[0].length
  const word = /[\p{L}\p{N}'-]/u
  while (start > 0 && word.test(text[start - 1])) start--
  while (end < text.length && word.test(text[end])) end++
  return text.slice(start, end).trim()
}

const WEEKDAYS: [RegExp, number][] = [
  [/\bsun(?:day)?\b|الأحد|الاحد/i, 0],
  [/\bmon(?:day)?\b|الاثنين|الإثنين/i, 1],
  [/\btue(?:s|sday)?\b|الثلاثاء/i, 2],
  [/\bwed(?:nesday)?\b|الأربعاء|الاربعاء/i, 3],
  [/\bthu(?:rs|rsday)?\b|الخميس/i, 4],
  [/\bfri(?:day)?\b|الجمعة/i, 5],
  [/\bsat(?:urday)?\b|السبت/i, 6],
]
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

const pad = (n: number) => String(n).padStart(2, '0')
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

export function parseDay(text: string, today: Date = new Date()): string | null {
  if (/\btomorrow\b|بكرة|بكره|غدا|غداً/i.test(text)) return isoDay(addDays(today, 1))
  const dm = text.match(/\b(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i)
  if (dm) {
    const day = Number(dm[1])
    const month = MONTHS.indexOf(dm[2].toLowerCase())
    let d = new Date(today.getFullYear(), month, day)
    if (d.getMonth() !== month) return null
    if (d < addDays(today, 0)) d = new Date(today.getFullYear() + 1, month, day)
    return isoDay(d)
  }
  const wd = WEEKDAYS.find(([re]) => re.test(text))
  if (wd) {
    const diff = (wd[1] - today.getDay() + 7) % 7 || 7
    return isoDay(addDays(today, diff))
  }
  return null
}

export function formatDay(iso: string, lang: Lang = 'en'): string {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

const NAME_STOP = new Set(['the', 'second', 'view', 'house', 'studio', 'street', 'corner', 'floor', 'road', 'half', 'moon', 'prince', 'king', 'fahd'])

function nameWords(space: Space): string[] {
  return space.name
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !NAME_STOP.has(w))
}

export function spaceNamedIn(text: string): Space | undefined {
  const t = text.toLowerCase()
  return SPACES.find((s) => nameWords(s).some((w) => new RegExp(`\\b${w}\\b`).test(t)))
}

export function welcome(lang: Lang = 'en'): AssistantReply {
  return lang === 'ar'
    ? {
        lang,
        rule: 'welcome',
        text: [
          'أهلاً، أنا مساعد Masa7a بالذكاء الاصطناعي. في هذه النسخة التجريبية ردودي جاهزة مسبقاً.',
          'أقدر أعرض لك مساحات نموذجية، وأشرح الأسعار وخطوات التصاريح المحتملة، أو أبدأ حجزاً تجريبياً وأحوّلك لمنسق من الفريق.',
        ],
      }
    : {
        lang,
        rule: 'welcome',
        text: [
          "Hi, I'm Masa7a's AI assistant. In this demo my replies are scripted offline, not live.",
          'I can show example spaces, explain prices and likely permit steps, or start a booking, move its date, or message an owner for you.',
        ],
        followUps: ['Spaces in Khobar this weekend?', 'Book the Rakah Warehouse on Thursday', 'Is the space licensed?'],
      }
}

function handoff(lang: Lang, guests: number | null, matched?: string): AssistantReply {
  const c = SAMPLE_COORDINATOR
  const rule: AssistantRule = guests ? 'handoff-guests' : 'handoff-person'
  if (lang === 'ar') {
    return {
      lang,
      rule,
      matched,
      handoff: true,
      text: [
        guests ? `فعالية لـ ${guests} ضيف تحتاج منسقاً من فريقنا يتابعها معك.` : 'سأحوّلك الآن لمنسق من فريقنا.',
        `${c.name} سيتواصل معك هنا (${c.hours}).`,
      ],
    }
  }
  return {
    lang,
    rule,
    matched,
    handoff: true,
    text: [
      guests ? `An event for ${guests} guests gets a named coordinator from our team, so I'm passing you to a person.` : "I'll pass you to a person on our team.",
      `${c.name} will reply here (${c.hours}).`,
    ],
  }
}

function permits(lang: Lang, matched?: string): AssistantReply {
  if (lang === 'ar') {
    return {
      lang,
      rule: 'permits',
      matched,
      text: [
        'فريقنا يفحص كل مساحة قبل نشرها: الملكية والتراخيص والسلامة. لا نعرض إلا المساحات التي تحققنا من رخصة البلدية وموافقة الدفاع المدني الخاصة بها.',
        'الخطوات المحتملة لفعاليتك: تصريح من الهيئة العامة للترفيه إذا كانت عامة أو بتذاكر (حوالي 30 يوم عمل)، وخطة سلامة عبر وزارة الداخلية.',
        'هذه خطوات محتملة فقط وليست استشارة نهائية. فريق Masa7a يؤكد التصاريح لفعاليتك.',
      ],
    }
  }
  return {
    lang,
    rule: 'permits',
    matched,
    text: [
      'Our team checks every space before it goes live: ownership, licences and safety. Only spaces with a checked municipal licence and Civil Defense approval are listed.',
      'Likely steps for your event: a General Entertainment Authority permit if it is public or ticketed (about 30 working days, applied for by a registered organiser) and a safety plan through the Ministry of Interior. Private events not open to the public usually need no GEA permit.',
      PERMIT_DISCLAIMER,
    ],
    followUps: ['How much does it cost?', 'Book the Rakah Warehouse on Thursday'],
  }
}

function prices(lang: Lang, matched?: string): AssistantReply {
  const hourly = SPACES.map((s) => s.pricePerHour)
  const from = formatSAR(Math.min(...hourly))
  const to = formatSAR(Math.max(...hourly))
  const fee = Math.round(RENTER_SERVICE_FEE_RATE * 100)
  const vat = Math.round(VAT_RATE * 100)
  if (lang === 'ar') {
    return {
      lang,
      rule: 'prices',
      matched,
      text: [
        `المساحات النموذجية من ${from} إلى ${to} للساعة، أو بسعر يومي أوفر لليوم الكامل.`,
        `الأثاث والإضاءة والصوتيات والتنظيف والأمن إضافات اختيارية، مع رسوم خدمة ${fee}٪ ويضاف ${vat}٪ ضريبة القيمة المضافة على رسوم الخدمة. الأسعار أمثلة للتجربة.`,
      ],
      link: { to: '/find', label: 'اعرض المساحات المناسبة' },
    }
  }
  return {
    lang,
    rule: 'prices',
    matched,
    text: [
      `Example spaces run from ${from} to ${to} an hour, or a day rate that is cheaper for a full day.`,
      `Furniture, lighting, AV, cleaning and security are optional add-ons, with a ${fee}% service fee and ${vat}% VAT on the service fee. All prices are examples.`,
    ],
    link: { to: '/find', label: 'Find spaces for my event' },
    followUps: ['Spaces in Khobar this weekend?', 'Is the space licensed?'],
  }
}

export function cardFor(space: Space) {
  return {
    id: space.id,
    name: space.name,
    detail: `${SPACE_TYPE_LABEL[space.type]} · ${space.city} · up to ${space.capacity} guests · from ${formatSAR(space.pricePerHour)}/hour`,
  }
}

function spaces(lang: Lang, message: string, matched?: string): AssistantReply {
  const brief = { ...EMPTY_BRIEF, freeText: message }
  const top = matchSpaces(brief).slice(0, 3)
  const city = parseBrief(message).city
  const cards = top.map((m) => cardFor(m.space))
  if (lang === 'ar') {
    return {
      lang,
      rule: 'spaces',
      matched,
      text: [
        city ? `هذه مساحات نموذجية تناسب طلبك في ${city === 'Al Khobar' ? 'الخبر' : city === 'Dammam' ? 'الدمام' : 'الظهران'}:` : 'هذه مساحات نموذجية متاحة للتجربة:',
        'لا تظهر الحجوزات الفعلية في هذه النسخة التجريبية؛ المنسق يؤكد التواريخ المتاحة.',
      ],
      spaces: cards,
      link: { to: '/find', label: 'صف فعاليتك' },
    }
  }
  return {
    lang,
    rule: 'spaces',
    matched,
    text: [
      city ? `Here are ${cards.length} example spaces in or near ${city.replace('Al ', '')}:` : `Here are ${cards.length} example spaces:`,
      'Live availability is not shown in this demo; a coordinator confirms open dates before you book.',
    ],
    spaces: cards,
    link: { to: '/find', label: 'Describe your event' },
    followUps: ['Book the Rakah Warehouse on Thursday', 'How much does it cost?'],
  }
}

function startBooking(lang: Lang, space: Space, date: string | null, matched?: string): AssistantReply {
  const when = date ? formatDay(date, lang) : null
  if (lang === 'ar') {
    return {
      lang,
      rule: 'start-booking',
      matched,
      text: [
        when ? `جاهز لبدء حجز ${space.name} يوم ${when}.` : `جاهز لبدء حجز ${space.name}.`,
        'تختار الوقت والمدة وتوقّع بنفسك في شاشة الحجز. لا يتم الدفع من المحادثة.',
      ],
      spaces: [cardFor(space)],
      action: { kind: 'startBooking', spaceId: space.id, date, label: 'ابدأ الحجز (تجريبي)' },
    }
  }
  return {
    lang,
    rule: 'start-booking',
    matched,
    text: [
      when ? `Ready to start a booking at ${space.name} for ${when}.` : `Ready to start a booking at ${space.name}.`,
      'You pick the hours, add-ons and sign on the booking screen yourself. Nothing is charged in chat.',
    ],
    spaces: [cardFor(space)],
    action: { kind: 'startBooking', spaceId: space.id, date, label: when ? `Start booking for ${when} (demo)` : 'Start booking (demo)' },
  }
}

function changeDate(lang: Lang, date: string | null, ctx: AssistantContext, matched?: string): AssistantReply {
  const draftSpace = ctx.draftSpaceId ? getSpace(ctx.draftSpaceId) : undefined
  if (!date) {
    return lang === 'ar'
      ? { lang, rule: 'change-date', matched, text: ['أي يوم تريد؟ اكتب مثلاً "الجمعة" أو "10 Dec".'] }
      : { lang, rule: 'change-date', matched, text: ['Which day would you like? Try "Friday" or "10 Dec".'], followUps: ['Move my booking to Friday'] }
  }
  const when = formatDay(date, lang)
  if (!draftSpace) {
    const space = getSpace(ctx.lastSpaceId ?? '') ?? getSpace(DEMO_SPACE_ID)!
    const reply = startBooking(lang, space, date, matched)
    return {
      ...reply,
      rule: 'change-date',
      text: [lang === 'ar' ? 'لا يوجد حجز قيد الإعداد بعد.' : 'There is no booking draft open yet.', ...reply.text],
    }
  }
  if (lang === 'ar') {
    return {
      lang,
      rule: 'change-date',
      matched,
      text: [`نقل حجز ${draftSpace.name} إلى ${when}؟`, 'المنسق يؤكد التوفر قبل الحجز.'],
      action: { kind: 'setDate', date, label: `غيّر التاريخ إلى ${when} (تجريبي)` },
    }
  }
  return {
    lang,
    rule: 'change-date',
    matched,
    text: [`Move your ${draftSpace.name} booking to ${when}?`, 'A coordinator confirms availability before you book.'],
    action: { kind: 'setDate', date, label: `Change date to ${when} (demo)` },
    followUps: ['Ask the owner for early set-up'],
  }
}

function askOwner(lang: Lang, ctx: AssistantContext, message: string, matched?: string): AssistantReply {
  const space = spaceNamedIn(message) ?? getSpace(ctx.draftSpaceId ?? '') ?? getSpace(ctx.lastSpaceId ?? '') ?? getSpace(DEMO_SPACE_ID)!
  const early = /early|set[\s-]?up|تجهيز|مبكر/i.test(message)
  const request = early ? 'Set-up access 1 hour early' : 'A question about the space'
  if (lang === 'ar') {
    return {
      lang,
      rule: 'ask-owner',
      matched,
      text: [`يمكن إرسال طلبك التجريبي إلى مالك ${space.name}.`, 'سيظهر إشعار تجريبي عند رد المالك.'],
      action: { kind: 'askOwner', spaceId: space.id, request: early ? 'التجهيز قبل ساعة' : 'سؤال عن المكان', label: 'أرسل الطلب للمالك (تجريبي)' },
    }
  }
  return {
    lang,
    rule: 'ask-owner',
    matched,
    text: [
      `This can go to the example owner of ${space.name}: "${request}".`,
      'A simulated owner reply banner will appear once sent.',
    ],
    action: { kind: 'askOwner', spaceId: space.id, request, label: 'Send request to owner (demo)' },
  }
}

function fallback(lang: Lang): AssistantReply {
  return lang === 'ar'
    ? {
        lang,
        rule: 'fallback',
        text: [
          'هذه نسخة تجريبية بردود جاهزة، فأعرف أسئلة محدودة فقط: المساحات، والأسعار، وخطوات التصاريح، وبدء الحجز.',
          'اكتب "موظف" للتحويل إلى منسق من الفريق.',
        ],
      }
    : {
        lang,
        rule: 'fallback',
        text: [
          'This is a scripted demo, so I only know a few topics: example spaces, prices, likely permit steps, and starting or adjusting a demo booking.',
          'Type "person" to reach a coordinator.',
        ],
        followUps: ['Spaces in Khobar this weekend?', 'Is the space licensed?'],
      }
}

export function assistantReply(message: string, ctx: AssistantContext = {}): AssistantReply {
  const lang: Lang = isArabic(message) ? 'ar' : 'en'
  const today = ctx.today ?? new Date()
  const guests = parseBrief(message).guests
  if (guests !== null && guests >= COORDINATOR_GUEST_THRESHOLD) return handoff(lang, guests, `${guests} guests`)
  const human = firstMatch(HUMAN, message)
  if (human) return handoff(lang, null, human)
  const owner = firstMatch(OWNER, message)
  if (owner) return askOwner(lang, ctx, message, owner)
  const day = parseDay(message, today)
  const move = firstMatch(DATE_CHANGE, message)
  if (move) return changeDate(lang, day, ctx, move)
  const book = firstMatch(BOOK, message)
  const named = spaceNamedIn(message)
  if (book && (named || day)) return startBooking(lang, named ?? getSpace(ctx.lastSpaceId ?? '') ?? getSpace(DEMO_SPACE_ID)!, day, book)
  const permit = firstMatch(PERMIT, message)
  if (permit) return permits(lang, permit)
  const price = firstMatch(PRICE, message)
  if (price) return prices(lang, price)
  const spaceWord = firstMatch(SPACES_Q, message) ?? parseBrief(message).city ?? undefined
  if (spaceWord) return spaces(lang, message, spaceWord)
  if (book) {
    const p = prices(lang, book)
    return { ...p, text: p.text.slice(0, 1) }
  }
  if (GREETING.test(message)) return welcome(lang)
  return fallback(lang)
}

export const RULE_LABEL: Record<AssistantRule, string> = {
  welcome: 'Greeting & AI disclosure',
  'handoff-guests': `Events of ${COORDINATOR_GUEST_THRESHOLD}+ guests go to a person`,
  'handoff-person': 'Asked for a person',
  'ask-owner': 'Demo request for the owner',
  'change-date': 'Demo booking date change',
  'start-booking': 'Demo booking start',
  permits: 'Permit or licence guidance (not final advice)',
  prices: 'Pricing and fee breakdown',
  spaces: 'Example space search',
  fallback: 'No scripted rule matched',
}
