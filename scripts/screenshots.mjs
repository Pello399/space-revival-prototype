// Takes the deck screenshots at 1920x1080 (handoff: "Three to five screenshots at 1920x1080").
// Usage: npm run build && npm run preview   (in one terminal)
//        npm run screenshots               (in another)
// First run only: npx playwright install chromium
// Set BASE_URL to shoot a hosted copy, CHROME_PATH to use an installed Chrome.
import { mkdir, readdir, unlink } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'

const BASE = process.env.BASE_URL ?? 'http://localhost:4173/'

async function advanceBookToStep5(page) {
  await page.getByRole('button', { name: 'No, private', exact: true }).click()
  await page.getByRole('button', { name: 'No tickets', exact: true }).click()
  await page.getByRole('button', { name: 'Continue to PDPL consent' }).click()
  await page.getByRole('checkbox', { name: /PDPL/ }).check()
  await page.getByRole('button', { name: 'Continue to sign in' }).click()
  await page.getByRole('button', { name: 'Simulate Nafath approval' }).click()
  await page.getByRole('checkbox', { name: /18 years or older/i }).check()
  await page.getByRole('checkbox', { name: /private gathering/i }).check()
  await page.getByRole('button', { name: 'Continue to house rules' }).click()
  await page.getByRole('button', { name: 'Tick all rules (demo)' }).click()
  await page.getByRole('button', { name: 'Continue to payment' }).click()
}

// Names cover all 5 required 1920x1080 deck shots + supporting screens.
const SHOTS = [
  { name: '01-home', path: '#/' },
  { name: '02-matching-results', path: '#/matches' },
  { name: '02b-matching-results-preview', path: '#/matches', waitMs: 2800 },
  { name: '03-space-page-with-preview', path: '#/space/rakah-warehouse' },
  {
    name: '03b-space-page-gallery-set-up',
    path: '#/space/rakah-warehouse',
    prepare: async (page) => {
      await page.getByRole('heading', { name: 'From empty to event-ready' }).evaluate((el) => el.scrollIntoView({ block: 'start' }))
      await page.evaluate(() => window.scrollBy(0, -110))
      await page.getByRole('button', { name: 'Set up', exact: true }).click()
    },
  },
  { name: '04-booking-summary', path: '#/book/rakah-warehouse' },
  {
    name: '04-payment-summary',
    path: '#/book/rakah-warehouse',
    prepare: async (page) => {
      await advanceBookToStep5(page)
      await page.getByText('Payment breakdown').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    },
  },
  {
    name: '04b-waiver-otp',
    path: '#/book/rakah-warehouse',
    prepare: async (page) => {
      await advanceBookToStep5(page)
      await page.getByRole('button', { name: 'Continue to waiver & OTP' }).click()
      await page.getByRole('button', { name: 'Accept all clauses (demo)' }).click()
      await page.getByRole('button', { name: 'Send demo OTP' }).click()
      await page.getByLabel('4-digit demo OTP code').fill('4821')
      await page.getByLabel('4-digit demo OTP code').evaluate((el) => el.scrollIntoView({ block: 'end' }))
      await page.evaluate(() => window.scrollBy(0, 90))
    },
  },
  { name: '04c-confirmation', path: '#/confirmation' },
  { name: '05-owner-price-suggestion', path: '#/owner/price' },
  { name: '05b-owner-earnings', path: '#/owner/earnings' },
  { name: '05c-owner-live', path: '#/owner/live' },
]

await mkdir('screenshots', { recursive: true })
for (const file of await readdir('screenshots')) {
  if (file.endsWith('.png')) await unlink(path.join('screenshots', file))
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })

const DEMO_BRIEF = {
  eventType: 'product-launch',
  guests: 80,
  city: 'Al Khobar',
  date: '2026-12-10',
  budgetSAR: 4000,
  hours: null,
  freeText: 'Product launch for 80 guests in Khobar, budget 4,000 SAR',
  filters: [],
}
const DEMO_DRAFT = {
  spaceId: 'rakah-warehouse',
  unit: 'hour',
  quantity: 4,
  date: '2026-12-10',
  addOnIds: ['furniture', 'lighting', 'av'],
  track: 'personal',
  isPublic: null,
  isTicketed: null,
  guests: 80,
  pdplConsent: false,
  nafathVerified: false,
  company: null,
  paymentMethod: 'mada',
  signatoryName: '',
  signatoryTitle: '',
  waiverSignedAt: null,
}
const DEMO_CONFIRMED = {
  ...DEMO_DRAFT,
  isPublic: false,
  isTicketed: false,
  pdplConsent: true,
  nafathVerified: true,
  signatoryName: 'Sara Al-Qahtani',
  signatoryTitle: 'Individual renter',
  waiverSignedAt: '2026-11-30T12:00:00.000Z',
  reference: 'MS7-4821',
  confirmedAt: '2026-11-30T12:00:00.000Z',
}
const DEMO_LISTING = {
  name: 'Al Rakah warehouse',
  type: 'warehouse',
  city: 'Al Khobar',
  district: 'Al Rakah',
  sizeSqm: 420,
  capacity: 150,
  availableFor: ['product-launch', 'exhibition', 'pop-up', 'shoot'],
  photoCount: 0,
  ownerType: 'individual',
  pdplConsent: true,
  nafathVerified: true,
  company: null,
  rightToRentType: 'sak',
  docs: {
    sak: 'sak-title-deed-7421-demo.pdf',
    balady: 'balady-municipal-licence-demo.pdf',
    civilDefense: 'civil-defense-approval-demo.pdf',
  },
  visitDate: '2026-12-06',
  visitSlot: 'Morning (09:00 – 12:00)',
  houseRulesConfirmed: true,
  pricePerHour: null,
  pricePerDay: null,
  blockedDates: [],
  iban: 'SA03 8000 0000 6080 1016 7519',
  accountHolder: 'Khalid Al-Dossary',
  vatNumber: '310123456700003',
  agreementSignedAt: '2026-11-30T12:00:00.000Z',
  regaAdLicence: '7200 4821',
  publishedAt: '2026-11-30T12:00:00.000Z',
}

await page.addInitScript(
  (state) => sessionStorage.setItem('sr-journey-v1', JSON.stringify(state)),
  { brief: DEMO_BRIEF, draft: DEMO_DRAFT, confirmed: DEMO_CONFIRMED, listing: DEMO_LISTING },
)

for (const s of SHOTS) {
  await page.goto(`${BASE}?off=1&shot=${encodeURIComponent(s.name)}${s.path}`, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  if (s.prepare) await s.prepare(page)
  await page.waitForTimeout(s.waitMs ?? 900)
  await page.screenshot({ path: `screenshots/${s.name}.png` })
  console.log('saved', `screenshots/${s.name}.png`)
}
await browser.close()
