// Reads every disc from a screen recording of the user clicking through their
// Drive Disc inventory. The video is stepped through frame by frame; the disc
// panel is only read (OCR) when it has changed and then held still, so one
// read happens per disc instead of per frame.
import { sameDisc, type Disc } from './model.ts'
import { readFrame, type Region } from './ocr.ts'
import { parseDiscText } from './parse.ts'

/** Seconds between sampled frames (15 per second). */
const STEP = 1 / 15
/** Width the reading area is compared at (text must stay legible enough to see one digit change). */
const SIG_WIDTH = 640
/** A pixel "changed" when its brightness moved more than this (ignores video compression noise). */
const PIXEL_DELTA = 28
/** At most this many changed pixels between two frames = the panel is holding still. */
const STILL = 6
/** At least this many changed pixels since the last read = a different disc is showing. */
const CHANGED = 20

export interface VideoDisc {
  disc: Omit<Disc, 'id'>
  warnings: string[]
  text: string
  preview: string
  /** Seconds into the video. */
  time: number
}

export interface VideoProgress {
  time: number
  duration: number
  found: number
  skippedSaved: number
}

function once(el: HTMLMediaElement, event: string) {
  return new Promise<void>((resolve, reject) => {
    const ok = () => {
      el.removeEventListener('error', bad)
      resolve()
    }
    const bad = () => {
      el.removeEventListener(event, ok)
      reject(new Error('This video format cannot be played in the browser. MP4 (H.264) or WebM work.'))
    }
    el.addEventListener(event, ok, { once: true })
    el.addEventListener('error', bad, { once: true })
  })
}

export async function openVideo(file: Blob) {
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  video.src = URL.createObjectURL(file)
  await once(video, 'loadeddata')
  // Some recordings (e.g. browser-made WebM) report no duration until the end is reached.
  if (!Number.isFinite(video.duration)) {
    video.currentTime = 1e7
    await once(video, 'seeked')
    video.currentTime = 0
    await once(video, 'seeked')
  }
  return video
}

export async function seek(video: HTMLVideoElement, t: number) {
  if (Math.abs(video.currentTime - t) < 1e-3) return
  const done = once(video, 'seeked')
  video.currentTime = t
  await done
}

/** A frame as an image (for the reading-area picker). */
export async function frameImage(video: HTMLVideoElement, t: number): Promise<HTMLImageElement> {
  await seek(video, Math.min(t, Math.max(0, video.duration - 0.05)))
  const c = document.createElement('canvas')
  c.width = video.videoWidth
  c.height = video.videoHeight
  c.getContext('2d')!.drawImage(video, 0, 0)
  const img = new Image()
  img.src = c.toDataURL('image/jpeg', 0.9)
  await img.decode()
  return img
}

/** Grayscale copy of the reading area, for spotting changes cheaply. */
function signature(video: HTMLVideoElement, region: Region, canvas: HTMLCanvasElement) {
  const sw = region.w * video.videoWidth
  const sh = region.h * video.videoHeight
  const W = Math.round(Math.min(SIG_WIDTH, sw))
  const H = Math.max(8, Math.round((W * sh) / Math.max(1, sw)))
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(video, region.x * video.videoWidth, region.y * video.videoHeight, sw, sh, 0, 0, W, H)
  const px = ctx.getImageData(0, 0, W, H).data
  const out = new Uint8Array(W * H)
  for (let i = 0, j = 0; i < px.length; i += 4, j++) out[j] = (px[i] + px[i + 1] + px[i + 2]) / 3
  return out
}

/** Number of pixels that clearly changed. */
function changed(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return Infinity
  let n = 0
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > PIXEL_DELTA) n++
  return n
}

export async function scanVideo(
  video: HTMLVideoElement,
  region: Region,
  saved: Omit<Disc, 'id'>[],
  onDisc: (d: VideoDisc) => void,
  onProgress: (p: VideoProgress) => void,
  signal: AbortSignal,
) {
  const sigCanvas = document.createElement('canvas')
  const found: Omit<Disc, 'id'>[] = []
  let skippedSaved = 0
  let prev: Uint8Array | null = null
  let lastRead: Uint8Array | null = null
  const duration = video.duration
  for (let t = 0; t <= duration; t += STEP) {
    if (signal.aborted) break
    await seek(video, Math.min(t, duration - 0.01))
    const sig = signature(video, region, sigCanvas)
    const still = prev !== null && changed(sig, prev) <= STILL
    const isNew = lastRead === null || changed(sig, lastRead) >= CHANGED
    prev = sig
    if (still && isNew) {
      lastRead = sig
      const { text, preview } = await readFrame(video, video.videoWidth, video.videoHeight, region)
      const { disc, warnings } = parseDiscText(text)
      // Frames that are not a disc panel (menus, transitions) have neither a set nor stats.
      const looksLikeDisc = !!disc.set && disc.main.value > 0
      if (looksLikeDisc && !found.some((f) => sameDisc(f, disc))) {
        if (saved.some((s) => sameDisc(s, disc))) skippedSaved++
        else {
          found.push(disc)
          onDisc({ disc, warnings, text, preview, time: t })
        }
      }
    }
    onProgress({ time: t, duration, found: found.length, skippedSaved })
  }
  onProgress({ time: duration, duration, found: found.length, skippedSaved })
  return { found: found.length, skippedSaved }
}
