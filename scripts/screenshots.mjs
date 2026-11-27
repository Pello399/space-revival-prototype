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
  { name: '03-space-page-with-preview', path: '#/space/rakah-warehouse' },
  { name: '04-booking-summary', path: '#/book/rakah-warehouse' },
  { name: '05-owner-price-suggestion', path: '#/owner/price' },
]

await mkdir('screenshots', { recursive: true })
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
for (const s of SHOTS) {
  await page.goto(BASE + s.path, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `screenshots/${s.name}.png` })
  console.log('saved', `screenshots/${s.name}.png`)
}
await browser.close()
