// Reads text from a screenshot in the browser (tesseract.js, files served from /ocr/).
import { createWorker, type Worker } from 'tesseract.js'

/** Part of the image to read, as fractions of width / height (0..1). */
export interface Region {
  x: number
  y: number
  w: number
  h: number
  /** Set when the user chose to read the whole image (no automatic panel position). */
  whole?: boolean
}

/** Default: automatic (the ZZZ panel on 16:9 screens, else the whole image). */
export const FULL: Region = { x: 0, y: 0, w: 1, h: 1 }
export const WHOLE: Region = { ...FULL, whole: true }

/**
 * Where the disc details panel sits on a full 16:9 ZZZ screen (measured on a real
 * 2560x1440 recording; the game UI scales with the screen).
 */
export const ZZZ_PANEL_16_9: Region = { x: 0.7325, y: 0.24, w: 0.2225, h: 0.471 }

export const isAuto = (r: Region) => !r.whole && r.x === 0 && r.y === 0 && r.w === 1 && r.h === 1

/** The area actually read for an image of this size. */
export function effectiveRegion(r: Region, width: number, height: number): Region {
  if (r.whole) return FULL
  if (!isAuto(r)) return r
  return Math.abs(width / height - 16 / 9) < 0.02 ? ZZZ_PANEL_16_9 : FULL
}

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
  return readFrame(img, img.naturalWidth, img.naturalHeight, effectiveRegion(region, img.naturalWidth, img.naturalHeight))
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

/**
 * Second, zoomed read of just the disc name at the top of the panel, used when
 * the "[N]" slot number was not read the first time.
 */
export async function readTitle(src: CanvasImageSource, width: number, height: number, region: Region): Promise<string> {
  const top: Region = { x: region.x, y: region.y, w: region.w * 0.66, h: region.h * 0.2 }
  const canvas = prepare(src, width, height, top)
  const worker = await getWorker()
  const { data } = await worker.recognize(canvas)
  return data.text
}
