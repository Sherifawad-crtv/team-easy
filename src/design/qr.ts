import qrcode from 'qrcode-generator'

/**
 * The dark and light squares of a QR code for `value`, row by row. Medium error correction, so a
 * code that is a little dirty or small on screen still scans. Throws if the text is too long.
 */
export function qrMatrix(value: string): boolean[][] {
  const qr = qrcode(0, 'M')
  qr.addData(value)
  qr.make()
  const n = qr.getModuleCount()
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)))
}
