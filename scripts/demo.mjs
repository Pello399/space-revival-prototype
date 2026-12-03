// Offline Expo LAN demo server: serves built dist/ on 0.0.0.0 and prints a scannable QR code
// for the LAN URL so visitors on a phone hotspot can open the prototype offline.
// Usage: npm run build && npm run demo
//        node scripts/demo.mjs --check   (prints URL & terminal QR and exits 0)
import { existsSync, readFileSync, statSync } from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { encodeQrMatrix, renderSvgQr, renderTerminalQr } from './lib/qr.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DIST = path.join(ROOT, 'dist')
const PORT = Number(process.env.PORT ?? 4173)
const CHECK_ONLY = process.argv.includes('--check')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}

function detectLanIp() {
  const nets = os.networkInterfaces()
  const candidates = []
  for (const [name, addrs] of Object.entries(nets)) {
    for (const addr of addrs ?? []) {
      if (addr.family !== 'IPv4' || addr.internal) continue
      const ip = addr.address
      const lower = name.toLowerCase()
      let score = 0
      if (/wi-?fi|wlan|hotspot|wireless/.test(lower)) score += 4
      if (ip.startsWith('192.168.')) score += 3
      else if (ip.startsWith('172.')) score += 2
      else if (ip.startsWith('10.')) score += 1
      if (/vethernet|wsl|docker|virtual|loopback/.test(lower)) score -= 5
      candidates.push({ ip, name, score })
    }
  }
  candidates.sort((a, b) => b.score - a.score)
  return candidates[0]?.ip ?? '127.0.0.1'
}

const lanIp = detectLanIp()
const localUrl = `http://localhost:${PORT}/`
const lanUrl = `http://${lanIp}:${PORT}/`
const boothQrUrl = `http://localhost:${PORT}/expo-qr`
const matrix = encodeQrMatrix(lanUrl)

console.log('')
console.log('  masa7a · Offline Expo LAN Demo')
console.log('  ──────────────────────────────────────────')
console.log(`  Local:    ${localUrl}`)
console.log(`  Expo LAN: ${lanUrl}`)
console.log(`  Booth QR: ${boothQrUrl}`)
console.log('')
console.log(renderTerminalQr(matrix))
console.log('')
console.log('  Scan this QR code with a phone on the same Wi-Fi or hotspot.')
console.log('')

if (CHECK_ONLY) {
  process.exit(0)
}

if (!existsSync(path.join(DIST, 'index.html'))) {
  console.error('dist/index.html not found. Run "npm run build" first.')
  process.exit(1)
}

function boothQrHtml() {
  const svg = renderSvgQr(matrix)
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>masa7a · Expo QR</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #F5F7FC; color: #0B1240; font-family: system-ui, -apple-system, sans-serif; padding: 24px; }
    .card { max-width: 440px; width: 100%; background: #FFFFFF; border: 1px solid #E3E7F2; border-radius: 16px; padding: 32px; text-align: center; box-shadow: 0 2px 10px rgba(11,18,64,0.06); }
    .eyebrow { font-size: 12px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: #5A6488; margin: 0 0 8px; }
    h1 { margin: 0 0 8px; font-size: 28px; letter-spacing: -0.02em; }
    .url { font-family: ui-monospace, monospace; font-size: 15px; background: #F5F7FC; border: 1px solid #E3E7F2; border-radius: 12px; padding: 10px 14px; word-break: break-all; margin: 16px 0; }
    .qr { display: inline-block; padding: 16px; border: 1px solid #E3E7F2; border-radius: 16px; background: #FFFFFF; margin: 12px 0; }
    .note { font-size: 14px; color: #5A6488; margin: 12px 0 0; }
    .open { display: inline-block; margin-top: 18px; padding: 12px 24px; border-radius: 999px; background: linear-gradient(135deg, #953EFD, #3E1DFE); color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 15px; }
  </style>
</head>
<body>
  <main class="card">
    <p class="eyebrow">BUS 200 · Offline Expo Demo</p>
    <h1>Open masa7a on your phone</h1>
    <div class="qr">${svg}</div>
    <p class="url">${lanUrl}</p>
    <p class="note">Connect your phone to the same Wi-Fi or laptop hotspot and scan to try the offline prototype.</p>
    <a class="open" href="/">Open prototype here</a>
  </main>
</body>
</html>`
}

const server = http.createServer((req, res) => {
  const reqPath = (req.url ?? '/').split('?')[0]
  if (reqPath === '/expo-qr') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(boothQrHtml())
    return
  }

  const safePath = path.normalize(decodeURIComponent(reqPath)).replace(/^(\.\.[/\\])+/, '')
  let filePath = path.join(DIST, safePath === '/' ? 'index.html' : safePath)
  if (!filePath.startsWith(DIST) || !existsSync(filePath) || statSync(filePath).isDirectory()) {
    filePath = path.join(DIST, 'index.html')
  }
  const ext = path.extname(filePath).toLowerCase()
  res.writeHead(200, {
    'Content-Type': MIME[ext] ?? 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
  })
  res.end(readFileSync(filePath))
})

server.listen(PORT, '0.0.0.0')
