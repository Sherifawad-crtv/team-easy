import jsQR from 'jsqr'
import { describe, expect, it } from 'vitest'
import { qrMatrix } from './qr'

/** Draws the matrix the way a screen does (with the four-square border) so a real decoder can read it. */
function pixels(m: boolean[][], scale = 6, quiet = 4) {
  const n = m.length + quiet * 2
  const w = n * scale
  const data = new Uint8ClampedArray(w * w * 4).fill(255)
  m.forEach((row, y) => row.forEach((dark, x) => {
    if (!dark) return
    for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
      const i = (((y + quiet) * scale + dy) * w + (x + quiet) * scale + dx) * 4
      data[i] = data[i + 1] = data[i + 2] = 0
    }
  }))
  return { data, w }
}

describe('qr code', () => {
  it('is square and made of true and false squares', () => {
    const m = qrMatrix('https://example.test/get?invite=abc')
    expect(m.length).toBeGreaterThanOrEqual(21)
    expect(m.every((r) => r.length === m.length)).toBe(true)
  })

  it('can be read back by a real QR decoder', () => {
    for (const text of ['https://teameasy.example/get?invite=1k9x', 'Join me: https://teameasy.example/get?invite=zz42a8q']) {
      const { data, w } = pixels(qrMatrix(text))
      expect(jsQR(data, w, w)?.data).toBe(text)
    }
  })

  it('makes a bigger code for longer text', () => {
    expect(qrMatrix('https://example.test/' + 'a'.repeat(80)).length).toBeGreaterThan(qrMatrix('https://example.test/a').length)
  })
})
