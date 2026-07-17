import zlib from 'zlib'
import fs from 'fs'

function crc32(buf) {
  let c
  const table = crc32.table || (crc32.table = (() => {
    const t = []
    for (let n = 0; n < 256; n++) {
      c = n
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      t[n] = c
    }
    return t
  })())
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const crcInput = Buffer.concat([typeBuf, data])
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(crcInput), 0)
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

/** Gera um PNG simples: fundo de uma cor + retângulo interno de outra cor (simula uma "logo"). */
function makeLogo(width, height, bg, fg) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

  const ihdrData = Buffer.alloc(13)
  ihdrData.writeUInt32BE(width, 0)
  ihdrData.writeUInt32BE(height, 4)
  ihdrData[8] = 8 // bit depth
  ihdrData[9] = 2 // color type: RGB
  ihdrData[10] = 0
  ihdrData[11] = 0
  ihdrData[12] = 0
  const ihdr = chunk('IHDR', ihdrData)

  const marginX = Math.floor(width * 0.15)
  const marginY = Math.floor(height * 0.15)
  const raw = Buffer.alloc((width * 3 + 1) * height)
  let pos = 0
  for (let y = 0; y < height; y++) {
    raw[pos++] = 0 // filter: none
    for (let x = 0; x < width; x++) {
      const inner = x >= marginX && x < width - marginX && y >= marginY && y < height - marginY
      const color = inner ? fg : bg
      raw[pos++] = color[0]
      raw[pos++] = color[1]
      raw[pos++] = color[2]
    }
  }
  const idat = chunk('IDAT', zlib.deflateSync(raw))
  const iend = chunk('IEND', Buffer.alloc(0))

  return Buffer.concat([sig, ihdr, idat, iend])
}

// Logo bem larga/horizontal (ex: wordmark tipo "EvoluiGente")
fs.writeFileSync('scripts/test-logo-wide.png', makeLogo(600, 120, [255, 255, 255], [29, 78, 143]))

// Logo mais quadrada (ex: brasão/ícone)
fs.writeFileSync('scripts/test-logo-square.png', makeLogo(300, 280, [255, 255, 255], [217, 119, 6]))

console.log('Logos de teste geradas em scripts/test-logo-wide.png e scripts/test-logo-square.png')
