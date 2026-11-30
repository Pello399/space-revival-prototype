// Takes the deck screenshots at 1920x1080 (handoff: "Three to five screenshots at 1920x1080").
// Usage: npm run build && npm run preview   (in one terminal)
//        npm run screenshots               (in another)
// First run only: npx playwright install chromium
// Set BASE_URL to shoot a hosted copy, CHROME_PATH to use an installed Chrome.
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'

const BASE = process.env.BASE_URL ?? 'http://localhost:4173/'

// Edit this list as screens get built. Names match what the deck needs.
const SHOTS = [
  { name: '01-home', path: '#/' },
  { name: '02-matching-results', path: '#/matches' },
  { name: '02b-matching-results-preview', path: '#/matches', waitMs: 2800 },
  { name: '03-space-page-with-preview', path: '#/space/rakah-warehouse' },
  // The gallery switched to "Set up": the event preview with its "Concept preview, not a photo" tag.
  {
    name: '03b-space-page-gallery-set-up',
    path: '#/space/rakah-warehouse',
    prepare: async (page) => {
      await page.getByRole('heading', { name: 'From empty to event-ready' }).evaluate((el) => el.scrollIntoView({ block: 'start' }))
      await page.evaluate(() => window.scrollBy(0, -130))
      await page.getByRole('button', { name: 'Set up', exact: true }).click()
    },
  },
  { name: '04-booking-summary', path: '#/book/rakah-warehouse' },
  { name: '04b-confirmation', path: '#/confirmation' },
  { name: '05-owner-price-suggestion', path: '#/owner/price' },
  { name: '05b-owner-earnings', path: '#/owner/earnings' },
]

await mkdir('screenshots', { recursive: true })
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
// Seed the scripted demo brief (src/data/demo.ts) so Matches and the space page show real results.
const DEMO_BRIEF = { eventType: 'product-launch', guests: 80, city: 'Al Khobar', date: '2026-12-10', budgetSAR: 4000, hours: null, freeText: 'Product launch for 80 guests in Khobar, budget 4,000 SAR' }
// A sample booking (4 hours with furniture, lighting and AV) so Book and Confirmation have content.
const DEMO_DRAFT = { spaceId: 'rakah-warehouse', unit: 'hour', quantity: 4, date: '2026-12-10', addOnIds: ['furniture', 'lighting', 'av'] }
const DEMO_CONFIRMED = { ...DEMO_DRAFT, reference: 'MS7-4821', guests: 80, confirmedAt: '2026-11-30T12:00:00.000Z' }
// The example owner listing (src/data/owner.ts) so the owner screens have content; price not yet accepted.
const DEMO_LISTING = { name: 'Al Rakah warehouse', type: 'warehouse', city: 'Al Khobar', district: 'Al Rakah', sizeSqm: 420, capacity: 150, availableFor: ['product-launch', 'exhibition', 'pop-up', 'shoot'], photoCount: 0, pricePerHour: null, pricePerDay: null, blockedDates: [] }
await page.addInitScript((state) => sessionStorage.setItem('sr-journey-v1', JSON.stringify(state)), { brief: DEMO_BRIEF, draft: DEMO_DRAFT, confirmed: DEMO_CONFIRMED, listing: DEMO_LISTING })
for (const s of SHOTS) {
  await page.goto(BASE + s.path, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  if (s.prepare) await s.prepare(page)
  // Let entrance animations (~600 ms) finish; some shots wait longer (e.g. the Matches preview crossfade).
  await page.waitForTimeout(s.waitMs ?? 900)
  await page.screenshot({ path: `screenshots/${s.name}.png` })
  console.log('saved', `screenshots/${s.name}.png`)
}
await browser.close()
