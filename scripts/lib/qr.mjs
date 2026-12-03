/**
 * Zero-dependency ISO/IEC 18004 QR code encoder (Byte mode, ECC Level M, Versions 1–6)
 * for offline Expo LAN URLs. Supports terminal half-block output and inline SVG output.
 */

// Version 1..6 (index 1..6) for Error Correction Level M:
// [totalDataCodewords, ecCodewordsPerBlock, numBlocksGroup1, dataCodewordsGroup1]
const VERSION_M = [
  null,
  { totalData: 16, ecPerBlock: 10, blocks: 1, dataPerBlock: 16, align: [] },
  { totalData: 28, ecPerBlock: 16, blocks: 1, dataPerBlock: 28, align: [6, 18] },
  { totalData: 44, ecPerBlock: 26, blocks: 1, dataPerBlock: 44, align: [6, 22] },
  { totalData: 64, ecPerBlock: 18, blocks: 2, dataPerBlock: 32, align: [6, 26] },
  { totalData: 86, ecPerBlock: 24, blocks: 2, dataPerBlock: 43, align: [6, 30] },
  { totalData: 108, ecPerBlock: 16, blocks: 4, dataPerBlock: 27, align: [6, 34] },
]

// GF(256) log/exp tables with primitive polynomial 0x11d (285)
const EXP = new Uint8Array(512)
const LOG = new Uint8Array(256)
{
  let x = 1
  for (let i = 0; i < 255; i++) {
    EXP[i] = x
    LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]
}

const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]])

function rsGeneratorPoly(degree) {
  let poly = [1]
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0)
    const factor = EXP[i]
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j]
      next[j + 1] ^= gfMul(poly[j], factor)
    }
    poly = next
  }
  return poly
}

function rsRemainder(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount)
  const buf = new Array(data.length + ecCount).fill(0)
  for (let i = 0; i < data.length; i++) buf[i] = data[i]
  for (let i = 0; i < data.length; i++) {
    const coef = buf[i]
    if (coef === 0) continue
    for (let j = 0; j < gen.length; j++) {
      buf[i + j] ^= gfMul(gen[j], coef)
    }
  }
  return buf.slice(data.length)
}

function pickVersion(byteLen) {
  for (let v = 1; v < VERSION_M.length; v++) {
    const info = VERSION_M[v]
    // Byte mode header: 4 bits mode + 8 bits length + 8*byteLen bits + 4 bits terminator
    const capacityBytes = info.totalData - 2
    if (byteLen <= capacityBytes) return v
  }
  throw new Error(`QR payload too long (${byteLen} bytes, max 106 for V6-M)`)
}

function buildCodewords(bytes, version) {
  const info = VERSION_M[version]
  const bits = []
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1)
  }

  // Mode 0100 (Byte), 8-bit character count (for versions 1..9)
  pushBits(0b0100, 4)
  pushBits(bytes.length, 8)
  for (const b of bytes) pushBits(b, 8)

  const maxBits = info.totalData * 8
  const termLen = Math.min(4, maxBits - bits.length)
  pushBits(0, termLen)
  while (bits.length % 8 !== 0) bits.push(0)

  const data = []
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j]
    data.push(val)
  }
  let padToggle = 0
  while (data.length < info.totalData) {
    data.push(padToggle === 0 ? 0xec : 0x11)
    padToggle ^= 1
  }

  const dataBlocks = []
  const ecBlocks = []
  for (let b = 0; b < info.blocks; b++) {
    const start = b * info.dataPerBlock
    const slice = data.slice(start, start + info.dataPerBlock)
    dataBlocks.push(slice)
    ecBlocks.push(rsRemainder(slice, info.ecPerBlock))
  }

  const out = []
  for (let i = 0; i < info.dataPerBlock; i++) {
    for (let b = 0; b < info.blocks; b++) out.push(dataBlocks[b][i])
  }
  for (let i = 0; i < info.ecPerBlock; i++) {
    for (let b = 0; b < info.blocks; b++) out.push(ecBlocks[b][i])
  }
  return out
}

function createMatrix(version) {
  const size = version * 4 + 17
  const grid = Array.from({ length: size }, () => Array(size).fill(null))
  const reserved = Array.from({ length: size }, () => Array(size).fill(false))

  const setFixed = (r, c, dark) => {
    grid[r][c] = dark
    reserved[r][c] = true
  }

  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr
        const c = c0 + dc
        if (r < 0 || r >= size || c < 0 || c >= size) continue
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6
        const dark =
          inOuter &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4))
        setFixed(r, c, dark)
      }
    }
  }

  drawFinder(0, 0)
  drawFinder(0, size - 7)
  drawFinder(size - 7, 0)

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFixed(6, i, i % 2 === 0)
    setFixed(i, 6, i % 2 === 0)
  }

  // Alignment patterns
  const align = VERSION_M[version].align
  for (const r0 of align) {
    for (const c0 of align) {
      if (reserved[r0][c0]) continue
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) === 2 || (dr === 0 && dc === 0)
          setFixed(r0 + dr, c0 + dc, dark)
        }
      }
    }
  }

  // Dark module
  setFixed(size - 8, 8, true)

  // Reserve format info zones
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = true
      reserved[i][8] = true
    }
  }
  for (let i = size - 8; i < size; i++) {
    reserved[8][i] = true
    reserved[i][8] = true
  }

  return { size, grid, reserved }
}

function placeData(size, grid, reserved, codewords) {
  const bits = []
  for (const cw of codewords) {
    for (let i = 7; i >= 0; i--) bits.push((cw >>> i) & 1)
  }
  let idx = 0
  let up = true
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--
    for (let step = 0; step < size; step++) {
      const r = up ? size - 1 - step : step
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc
        if (reserved[r][c]) continue
        grid[r][c] = idx < bits.length ? bits[idx++] === 1 : false
      }
    }
    up = !up
  }
}

const MASK_FN = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
]

function formatBits(maskId) {
  // ECC Level M = 00
  const data = (0b00 << 3) | maskId
  let rem = data << 10
  const poly = 0b10100110111
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) rem ^= poly << (i - 10)
  }
  return ((data << 10) | rem) ^ 0b101010000010010
}

function applyMaskAndFormat(size, baseGrid, reserved, maskId) {
  const m = baseGrid.map((row, r) =>
    row.map((cell, c) => (reserved[r][c] ? Boolean(cell) : Boolean(cell) !== MASK_FN[maskId](r, c))),
  )
  const fmt = formatBits(maskId)
  const bit = (i) => ((fmt >>> i) & 1) === 1

  const coordsA = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ]
  const coordsB = [
    [size - 1, 8], [size - 2, 8], [size - 3, 8], [size - 4, 8], [size - 5, 8], [size - 6, 8], [size - 7, 8],
    [8, size - 8], [8, size - 7], [8, size - 6], [8, size - 5], [8, size - 4], [8, size - 3], [8, size - 2], [8, size - 1],
  ]
  for (let i = 0; i < 15; i++) {
    const val = bit(14 - i)
    const [ra, ca] = coordsA[i]
    const [rb, cb] = coordsB[i]
    m[ra][ca] = val
    m[rb][cb] = val
  }
  return m
}

function penaltyScore(matrix) {
  const n = matrix.length
  let score = 0
  // Horizontal & vertical runs
  for (let i = 0; i < n; i++) {
    let rRun = 1
    let cRun = 1
    for (let j = 1; j < n; j++) {
      if (matrix[i][j] === matrix[i][j - 1]) rRun++
      else {
        if (rRun >= 5) score += rRun - 2
        rRun = 1
      }
      if (matrix[j][i] === matrix[j - 1][i]) cRun++
      else {
        if (cRun >= 5) score += cRun - 2
        cRun = 1
      }
    }
    if (rRun >= 5) score += rRun - 2
    if (cRun >= 5) score += cRun - 2
  }
  // 2x2 blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = matrix[r][c]
      if (v === matrix[r][c + 1] && v === matrix[r + 1][c] && v === matrix[r + 1][c + 1]) score += 3
    }
  }
  return score
}

export function encodeQrMatrix(text) {
  const bytes = Buffer.from(text, 'utf8')
  const version = pickVersion(bytes.length)
  const codewords = buildCodewords(bytes, version)
  const { size, grid, reserved } = createMatrix(version)
  placeData(size, grid, reserved, codewords)

  let best = null
  let bestScore = Infinity
  for (let maskId = 0; maskId < 8; maskId++) {
    const candidate = applyMaskAndFormat(size, grid, reserved, maskId)
    const s = penaltyScore(candidate)
    if (s < bestScore) {
      bestScore = s
      best = candidate
    }
  }
  return best
}

/**
 * Renders a QR matrix into compact UTF-8 half-block characters with white quiet zone
 * (inverted for dark terminals vs light: uses black modules on white background via ANSI or clean blocks).
 */
export function renderTerminalQr(matrix, quiet = 2) {
  const n = matrix.length
  const total = n + quiet * 2
  const isDark = (r, c) => {
    const mr = r - quiet
    const mc = c - quiet
    if (mr < 0 || mr >= n || mc < 0 || mc >= n) return false
    return matrix[mr][mc]
  }

  const lines = []
  for (let r = 0; r < total; r += 2) {
    let line = ''
    for (let c = 0; c < total; c++) {
      const top = isDark(r, c)
      const bot = r + 1 < total ? isDark(r + 1, c) : false
      // Inverted so dark QR modules appear crisp in standard dark terminals (█ = light quiet zone)
      if (!top && !bot) line += '█'
      else if (!top && bot) line += '▀'
      else if (top && !bot) line += '▄'
      else line += ' '
    }
    lines.push(line)
  }
  return lines.join('\n')
}

export function renderSvgQr(matrix, quiet = 2) {
  const n = matrix.length
  const view = n + quiet * 2
  const rects = []
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1"/>`)
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${view} ${view}" width="280" height="280" shape-rendering="crispEdges" role="img" aria-label="Masa7a Expo LAN QR code"><rect width="${view}" height="${view}" fill="#FFFFFF"/><g fill="#0B1240">${rects.join('')}</g></svg>`
}
