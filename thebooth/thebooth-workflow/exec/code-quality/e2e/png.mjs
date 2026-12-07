// 최소 PNG 디코더(의존성 없음): Playwright 스크린샷(8비트 RGB/RGBA, 비인터레이스)만 다룬다.
import { inflateSync } from 'node:zlib'

export function decodePng(buffer) {
  if (buffer.readUInt32BE(0) !== 0x89504e47) throw new Error('PNG가 아닙니다')
  let offset = 8; let width = 0; let height = 0; let colorType = 0; const chunks = []
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset); const type = buffer.toString('ascii', offset + 4, offset + 8)
    const data = buffer.subarray(offset + 8, offset + 8 + length)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4); colorType = data[9]
      if (data[8] !== 8 || data[12] !== 0 || (colorType !== 2 && colorType !== 6)) throw new Error(`지원하지 않는 PNG 형식(bitDepth ${data[8]}, colorType ${colorType}, interlace ${data[12]})`)
    } else if (type === 'IDAT') chunks.push(data)
    else if (type === 'IEND') break
    offset += 12 + length
  }
  const channels = colorType === 6 ? 4 : 3; const stride = width * channels
  const raw = inflateSync(Buffer.concat(chunks)); const out = Buffer.alloc(width * height * 4)
  let previous = Buffer.alloc(stride); const line = Buffer.alloc(stride)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]; const source = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? line[x - channels] : 0; const b = previous[x]; const c = x >= channels ? previous[x - channels] : 0
      let value = source[x]
      if (filter === 1) value += a
      else if (filter === 2) value += b
      else if (filter === 3) value += (a + b) >> 1
      else if (filter === 4) { const p = a + b - c; const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c); value += pa <= pb && pa <= pc ? a : pb <= pc ? b : c }
      line[x] = value & 0xff
    }
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4; const i = x * channels
      out[o] = line[i]; out[o + 1] = line[i + 1]; out[o + 2] = line[i + 2]; out[o + 3] = channels === 4 ? line[i + 3] : 255
    }
    previous = Buffer.from(line)
  }
  return { width, height, data: out }
}

/** 다른 픽셀 수(채널 차이가 threshold를 넘는 픽셀)와 차이 영역 상자 */
export function diffPng(a, b, threshold = 0) {
  const left = decodePng(a); const right = decodePng(b)
  if (left.width !== right.width || left.height !== right.height) return { sizeMismatch: `${left.width}x${left.height} vs ${right.width}x${right.height}`, diffPixels: null }
  let count = 0; let x0 = Infinity; let y0 = Infinity; let x1 = -1; let y1 = -1
  for (let y = 0; y < left.height; y++) for (let x = 0; x < left.width; x++) {
    const o = (y * left.width + x) * 4
    if (Math.abs(left.data[o] - right.data[o]) > threshold || Math.abs(left.data[o + 1] - right.data[o + 1]) > threshold || Math.abs(left.data[o + 2] - right.data[o + 2]) > threshold || Math.abs(left.data[o + 3] - right.data[o + 3]) > threshold) {
      count++; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y
    }
  }
  return { diffPixels: count, total: left.width * left.height, box: count ? [x0, y0, x1, y1] : null }
}
