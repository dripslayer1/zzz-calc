// One disc from one image / video frame: OCR, parse, and a zoomed second look
// at the name when the slot number was missed.
import { SLOT_MAINS, STAT_LABEL } from './model.ts'
import { readFrame, readTitle, type Region } from './ocr.ts'
import { findSlot, parseDiscText, type ParseResult } from './parse.ts'

export interface ReadResult extends ParseResult {
  text: string
  preview: string
}

export async function readDisc(src: CanvasImageSource, width: number, height: number, region: Region): Promise<ReadResult> {
  const { text, preview } = await readFrame(src, width, height, region)
  const res = parseDiscText(text)
  if (res.slotFrom === 'none' && res.disc.main.value > 0) {
    const slot = findSlot(await readTitle(src, width, height, region))
    if (slot) {
      res.disc.slot = slot
      res.slotFrom = 'name'
      res.warnings = res.warnings.filter((w) => !w.startsWith('Slot number'))
      if (!SLOT_MAINS[slot].includes(res.disc.main.stat))
        res.warnings.push(`Main stat ${STAT_LABEL[res.disc.main.stat]} is not possible on slot ${slot}; check it.`)
    }
  }
  return { ...res, text, preview }
}
