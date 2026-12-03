// Offline rehearsal for the expo: walks both journeys and the assistant end to end with every
// request to another host blocked, and fails if anything tries to reach the internet.
// Usage: npm run build && npm run preview   (in one terminal)
//        npm run rehearse                   (in another; CHROME_PATH to use an installed Chrome)
// Still do one real run on the demo laptop with Wi-Fi off.
import { chromium } from 'playwright'

const BASE = process.env.BASE_URL ?? 'http://localhost:4173/'
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } })
const blocked = []
await ctx.route('**/*', (route) => {
  const u = new URL(route.request().url())
  if (u.hostname === 'localhost' || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue()
  blocked.push(u.href)
  return route.abort()
})
const p = await ctx.newPage()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
const failed = []
p.on('requestfailed', (r) => new URL(r.url()).hostname === 'localhost' && failed.push(r.url()))
const step = (s) => console.log('✓', s)

// Renter journey
await p.goto(BASE + '?off=1#/', { waitUntil: 'networkidle' })
await p.getByRole('link', { name: 'Describe your event' }).first().click()
await p.getByRole('button', { name: 'Rather type it in one sentence?' }).click()
await p.getByLabel('Your event in one sentence').fill('Product launch for 80 guests in Khobar, budget 4,000 SAR')
await p.getByRole('button', { name: /Find my spaces/ }).click()
await p.getByRole('heading', { level: 1, name: 'The Rakah Warehouse' }).waitFor()
step('Describe → Matches: ' + (await p.locator('h1').first().textContent()))
await p.waitForTimeout(2500)
await p.getByRole('button', { name: 'Book this space' }).click()
await p.getByRole('button', { name: 'No, private', exact: true }).click()
await p.getByRole('button', { name: 'No tickets', exact: true }).click()
await p.getByLabel('Date').fill('2026-12-10')
await p.getByRole('checkbox', { name: /furniture/i }).check().catch(() => {})
await p.getByRole('button', { name: 'Continue to PDPL consent' }).click()
await p.getByRole('checkbox', { name: /PDPL/ }).check()
await p.getByRole('button', { name: 'Continue to sign in' }).click()
await p.getByRole('button', { name: 'Simulate Nafath approval' }).click()
await p.getByRole('checkbox', { name: /18 years or older/i }).check()
await p.getByRole('checkbox', { name: /private gathering/i }).check()
await p.getByRole('button', { name: 'Continue to house rules' }).click()
await p.getByRole('button', { name: 'Tick all rules (demo)' }).click()
await p.getByRole('button', { name: 'Continue to payment' }).click()
await p.getByRole('radio', { name: /mada/i }).waitFor()
await p.getByRole('button', { name: 'Continue to waiver & OTP' }).click()
await p.getByRole('button', { name: 'Accept all clauses (demo)' }).click()
await p.getByRole('button', { name: 'Send demo OTP' }).click()
await p.getByLabel('4-digit demo OTP code').fill('4821')
await p.getByRole('button', { name: 'Verify OTP & sign waiver' }).click()
await p.getByText(/^MS7-\d{4}$/).first().waitFor()
await p.getByRole('img', { name: /Demo QR access pass/i }).waitFor()
await p.getByText(/I am the Masa7a AI assistant/i).waitFor()
await p.getByRole('button', { name: 'Attach example check-out photos' }).click()
await p.getByText(/Deposit hold released \(demo\)/i).waitFor()
step('Book (6 steps) → Confirmation (QR pass + AI greeting + check-out): ' + (await p.locator('h1').first().textContent()))
await p.goto(BASE + '?off=1#/space/beach-villa', { waitUntil: 'networkidle' })
await p.getByRole('button', { name: 'Pool party' }).click()
const img = await p.locator('img[src*="pool-party"]').evaluate((i) => i.complete && i.naturalWidth > 0)
step('Space page gallery preview image loaded: ' + img)

// Owner journey
await p.goto(BASE + '?off=1#/owner/list', { waitUntil: 'networkidle' })
await p.getByRole('button', { name: 'Fill in an example' }).click()
await p.getByRole('checkbox').check()
await p.getByRole('button', { name: 'Get my suggested price' }).click()
await p.getByRole('heading', { level: 1, name: 'Your suggested price' }).waitFor()
step('List → Price')
await p.getByRole('button', { name: /Use (this|my) price/ }).click()
await p.getByRole('button', { name: /Monday 7 December: open/ }).click()
step('Price → Availability: closed 7 Dec')
await p.getByRole('button', { name: 'See my earnings' }).click()
step('Availability → Earnings: ' + (await p.getByText(/^SAR [\d,]+$/).last().textContent()))

// Assistant
await p.goto(BASE + '?off=1#/assistant', { waitUntil: 'networkidle' })
await p.getByRole('button', { name: 'هل المكان مرخص؟' }).click()
await p.waitForTimeout(1200)
step('Assistant Arabic reply: ' + ((await p.locator('[lang="ar"]').last().textContent()) ?? '').slice(0, 40))

const fonts = await p.evaluate(async () => { await document.fonts.ready; return [document.fonts.check('700 20px Lexend'), document.fonts.check('400 16px Inter')] })
console.log('fonts Lexend/Inter loaded:', fonts)
console.log('blocked external requests:', blocked.length ? blocked : 'none')
console.log('failed local requests:', failed.length ? failed : 'none')
console.log('page errors:', errors.length ? errors : 'none')
await b.close()
const ok = blocked.length === 0 && failed.length === 0 && errors.length === 0 && fonts.every(Boolean) && img
console.log(ok ? 'REHEARSAL PASSED: works offline' : 'REHEARSAL FAILED')
process.exit(ok ? 0 : 1)
