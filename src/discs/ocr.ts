// Reads text from a screenshot in the browser (tesseract.js, files served from /ocr/).
import { createWorker, type Worker } from 'tesseract.js'

/** Part of the image to read, as fractions of width / height (0..1). */
export interface Region {
  x: number
  y: number
  w: number
  h: number
}

export const FULL: Region = { x: 0, y: 0, w: 1, h: 1 }

let workerPromise: Promise<Worker> | null = null

function getWorker() {
  if (!workerPromise) {
    const base = new URL('ocr/', document.baseURI).href
    workerPromise = createWorker('eng', 1, {
      workerPath: `${base}worker.min.js`,
      corePath: base,
      langPath: base,
      gzip: true,
    })
  }
  return workerPromise
}

export function loadImage(src: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not open the image'))
    img.src = URL.createObjectURL(src)
  })
}

/**
 * Crop, scale up and clean the image for OCR: grayscale, white text on dark
 * becomes dark text on white, and contrast is stretched.
 */
export function prepare(src: CanvasImageSource, width: number, height: number, region: Region): HTMLCanvasElement {
  const sx = Math.round(region.x * width)
  const sy = Math.round(region.y * height)
  const sw = Math.max(1, Math.round(region.w * width))
  const sh = Math.max(1, Math.round(region.h * height))
  const scale = sw < 1200 ? Math.min(3, 1200 / sw) : 1
  const c = document.createElement('canvas')
  c.width = Math.round(sw * scale)
  c.height = Math.round(sh * scale)
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height)
  const data = ctx.getImageData(0, 0, c.width, c.height)
  const px = data.data
  let sum = 0
  const gray = new Float32Array(px.length / 4)
  for (let i = 0, j = 0; i < px.length; i += 4, j++) {
    // Max channel keeps coloured text (yellow / orange stat names) bright.
    const g = Math.max(px[i], px[i + 1], px[i + 2])
    gray[j] = g
    sum += g
  }
  const dark = sum / gray.length < 128
  let lo = 255
  let hi = 0
  for (const g of gray) {
    lo = Math.min(lo, g)
    hi = Math.max(hi, g)
  }
  const span = Math.max(1, hi - lo)
  for (let i = 0, j = 0; i < px.length; i += 4, j++) {
    let v = ((gray[j] - lo) / span) * 255
    if (dark) v = 255 - v
    px[i] = px[i + 1] = px[i + 2] = v
    px[i + 3] = 255
  }
  ctx.putImageData(data, 0, 0)
  return c
}

export function readText(img: HTMLImageElement, region: Region) {
  return readFrame(img, img.naturalWidth, img.naturalHeight, region)
}

/** OCR any drawable source (image, video frame, canvas). */
export async function readFrame(
  src: CanvasImageSource,
  width: number,
  height: number,
  region: Region,
): Promise<{ text: string; preview: string }> {
  const canvas = prepare(src, width, height, region)
  const worker = await getWorker()
  const { data } = await worker.recognize(canvas)
  return { text: data.text, preview: canvas.toDataURL('image/png') }
}
