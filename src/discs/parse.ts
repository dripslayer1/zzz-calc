// Turns OCR text of a Drive Disc details screen into a Disc. OCR is messy, so
// everything is matched loosely and every guess is reported as a warning for
// the review step.
import {
  DISC_SETS,
  IS_PERCENT,
  MAX_LEVEL,
  PERCENT_TWIN,
  SLOT_MAINS,
  STAT_LABEL,
  SUB_ROLL_S,
  SUB_STATS,
  type Disc,
  type DiscStat,
  type StatLine,
} from './model.ts'

export interface ParseResult {
  disc: Omit<Disc, 'id'>
  warnings: string[]
  /** Where the slot number came from: the "[N]" after the name, the main stat, or not found. */
  slotFrom: 'name' | 'main' | 'none'
}

/** Stat names as the game writes them (longest first so "CRIT DMG" wins over "DMG"). */
const NAMES: [RegExp, DiscStat][] = [
  [/anomaly\s*prof/i, 'anomalyProficiency'],
  [/anomaly\s*mast/i, 'anomalyMastery'],
  [/energy\s*regen/i, 'energyRegenPct'],
  [/crit\s*rate/i, 'critRate'],
  [/crit\s*dmg/i, 'critDmg'],
  [/pen\s*ratio/i, 'penRatio'],
  [/physical\s*dmg/i, 'physicalDmg'],
  [/fire\s*dmg/i, 'fireDmg'],
  [/ice\s*dmg/i, 'iceDmg'],
  [/electric\s*dmg/i, 'electricDmg'],
  [/ether\s*dmg/i, 'etherDmg'],
  [/wind\s*dmg/i, 'windDmg'],
  [/impact/i, 'impactPct'],
  [/\bpen\b/i, 'pen'],
  [/\bhp\b/i, 'hp'],
  [/\batk\b/i, 'atk'],
  [/\bdef\b/i, 'def'],
]

/** Fix common OCR slips inside numbers ("1O.8" → "10.8", "2,2OO" → "2,200"). */
function cleanNumbers(line: string) {
  let prev = ''
  let out = line
  // Repeat so runs like "2OO" become "200".
  while (out !== prev) {
    prev = out
    out = out.replace(/(?<=[\d,.])[Oo]|[Oo](?=[\d,.])/g, '0').replace(/(?<=\d)[lI|]|[lI|](?=\d)/g, '1')
  }
  return out
}

function levenshtein(a: string, b: string) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return dp[a.length][b.length]
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z&]/g, '')

export interface SetHit {
  set: string
  score: number
  /** Lines the name was found on (long names wrap onto a second line in game). */
  lines: number[]
}

/** Best-matching disc set name in the text, with a 0..1 confidence. */
export function findSet(lines: string[]): SetHit | null {
  let best: SetHit | null = null
  const tryText = (raw: string, at: number[]) => {
    const line = norm(raw.replace(/\[.*?\]/g, ''))
    if (line.length < 4) return
    for (const set of DISC_SETS) {
      const target = norm(set)
      // Compare against the part of the line with the same length (names share a line with "[1]" and art noise).
      let score = 0
      if (line.includes(target)) score = 1
      else {
        // Windows a little shorter / longer than the name, so stray letters from the disc
        // art inside the name ("Moonlight RN Lullaby") only cost what they add.
        for (let len = target.length - 2; len <= target.length + 3; len++) {
          for (let start = 0; start + Math.min(len, line.length) <= line.length; start++) {
            const part = line.slice(start, start + len)
            score = Math.max(score, 1 - levenshtein(part, target) / target.length)
          }
        }
      }
      // Prefer the single line on a tie.
      if (!best || score > best.score + 1e-9) best = { set, score, lines: at }
    }
  }
  // Only the top of the panel holds the name; stop at the level / stat headers.
  const top = lines.findIndex((l) => /lv\.?\s*\d|main\s*stat/i.test(l))
  const end = top >= 0 ? top : lines.length
  for (let i = 0; i < end; i++) {
    tryText(lines[i], [i])
    if (i + 1 < end) tryText(`${lines[i]} ${lines[i + 1]}`, [i, i + 1])
  }
  if (!best) lines.forEach((l, i) => tryText(l, [i]))
  return best
}

/** Main stats that only exist on one slot, so the slot is certain from them. */
export function slotFromMain(stat: DiscStat): number {
  const slots = Object.entries(SLOT_MAINS)
    .filter(([, m]) => m.includes(stat))
    .map(([s]) => +s)
  return slots.length === 1 ? slots[0] : 0
}

/** "[3]" (or "(3]", "|3]" … as OCR reads brackets) in a piece of text. */
export function findSlot(text: string): number {
  const m = cleanNumbers(text).match(/[[(|{]\s*([1-6])\s*[\])|}]/)
  return m ? parseInt(m[1], 10) : 0
}

/** Reads "<stat name> [+N] <value>[%]" from one line. */
export function parseStatLine(raw: string): StatLine | null {
  // "#1" is a common misread of the orange "+1".
  const line = cleanNumbers(raw).replace(/#\s*(\d)/g, '+$1')
  const hit = NAMES.find(([re]) => re.test(line))
  if (!hit) return null
  let stat = hit[1]
  const after = line.slice(line.search(hit[0]))
  // Value = last number on the line; "+N" right after the name = extra rolls.
  const nums = [...after.matchAll(/(\+?)(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(%?)/g)]
  if (!nums.length) return null
  const last = nums[nums.length - 1]
  const value = parseFloat(last[2].replace(/,/g, ''))
  const percent = last[3] === '%'
  const rollTok = nums.find((n) => n[1] === '+' && n !== last)
  if (percent && PERCENT_TWIN[stat]) stat = PERCENT_TWIN[stat]!
  if (!percent && IS_PERCENT(stat) && !['impactPct', 'energyRegenPct', 'anomalyMastery'].includes(stat)) {
    // A percent stat without "%" is usually OCR dropping the sign; keep the stat, value is still right.
  }
  const out: StatLine = { stat, value }
  if (rollTok) out.rolls = 1 + parseInt(rollTok[2], 10)
  return out
}

export function parseDiscText(text: string): ParseResult {
  const warnings: string[] = []
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  // Set and slot.
  const setHit = findSet(lines)
  let set = setHit?.set ?? ''
  if (!setHit || setHit.score < 0.6) {
    warnings.push('Could not read the disc set name.')
    set = setHit && setHit.score >= 0.4 ? setHit.set : ''
  } else if (setHit.score < 0.85) warnings.push(`Set name was unclear; guessed ${setHit.set}.`)
  let slot = 0
  let slotFrom: ParseResult['slotFrom'] = 'none'
  const nameText = setHit ? setHit.lines.map((i) => lines[i]).join(' ') : ''
  slot = findSlot(nameText) || findSlot(text.replace(/\d+\s*\/\s*\d+/g, ''))
  if (slot) slotFrom = 'name'

  // Level and rarity.
  let level = 15
  let rarity: Disc['rarity'] = 'S'
  const lv = cleanNumbers(text).match(/Lv\.?\s*(\d{1,2})\s*\/\s*(\d{1,2})/i)
  if (lv) {
    level = parseInt(lv[1], 10)
    const max = parseInt(lv[2], 10)
    rarity = max === 12 ? 'A' : max === 9 ? 'B' : 'S'
  } else warnings.push('Level not found; assumed 15/15 (S-rank).')

  // Stats: after "Main Stat" / "Sub-Stats" headers if present, otherwise in order.
  const mainIdx = lines.findIndex((l) => /main\s*stat/i.test(l))
  const subIdx = lines.findIndex((l) => /sub[\s-]*stat/i.test(l))
  const statLines: { line: number; s: StatLine }[] = []
  lines.forEach((l, i) => {
    if (setHit && setHit.lines.includes(i)) return
    if (/main\s*stat|sub[\s-]*stat|^lv\.?/i.test(l)) return
    const s = parseStatLine(l)
    if (s) statLines.push({ line: i, s })
  })
  let main: StatLine | undefined
  let subs: StatLine[] = []
  if (mainIdx >= 0) {
    main = statLines.find((x) => x.line > mainIdx && (subIdx < 0 || x.line < subIdx))?.s
    subs = statLines.filter((x) => (subIdx >= 0 ? x.line > subIdx : x.line > mainIdx && x.s !== main)).map((x) => x.s)
  } else {
    main = statLines[0]?.s
    subs = statLines.slice(1).map((x) => x.s)
  }
  if (main) delete main.rolls
  subs = subs.filter((s) => SUB_STATS.includes(s.stat)).slice(0, 4)

  // Slot from the main stat when the "[N]" was not readable. Certain when that main
  // stat exists on one slot only (HP flat → 1, DEF flat → 3, Fire DMG → 5 …).
  if (main) {
    const only = slotFromMain(main.stat)
    if (!slot && only) {
      slot = only
      slotFrom = 'main'
    }
    // A bracket number that disagrees with the main stat is caught by the check below.
  }
  if (!slot) {
    const options = main ? Object.entries(SLOT_MAINS).filter(([, m]) => m.includes(main!.stat)).map(([s]) => s) : []
    warnings.push(options.length ? `Slot number not read (could be ${options.join(' / ')}).` : 'Slot number not found.')
  }
  if (!main) warnings.push('Main stat not found.')
  else if (slot && !SLOT_MAINS[slot].includes(main.stat))
    warnings.push(`Main stat ${main.stat} is not possible on slot ${slot}; check it.`)

  // Substat values are whole multiples of one roll (S-rank). An impossible value is
  // usually an OCR slip: a lost decimal point ("72" for 7.2) or an extra digit
  // ("71.2" for 7.2, seen in real recordings). Try those and keep the one that
  // matches the "+N" shown in game (no "+N" = 1 roll).
  if (rarity === 'S') {
    for (const s of subs) {
      const roll = SUB_ROLL_S[s.stat]
      if (!roll) continue
      const rollsFor = (v: number) => {
        const k = v / roll
        const r = Math.round(k)
        return r >= 1 && r <= 6 && Math.abs(k - r) < 0.03 ? r : 0
      }
      if (!rollsFor(s.value)) {
        const str = String(s.value)
        const cands = new Set<number>([Math.round(s.value) / 10])
        for (let i = 0; i < str.length; i++) {
          if (!/\d/.test(str[i])) continue
          const c = parseFloat(str.slice(0, i) + str.slice(i + 1))
          if (Number.isFinite(c)) cands.add(c)
        }
        if (!str.includes('.') && str.length >= 2) cands.add(parseFloat(`${str.slice(0, -1)}.${str.slice(-1)}`))
        const fits = [...cands].filter((c) => rollsFor(c))
        const expected = s.rolls ?? 1
        const match = fits.find((c) => rollsFor(c) === expected)
        const pick = match ?? (fits.length === 1 ? fits[0] : undefined)
        if (pick !== undefined) {
          if (match === undefined) warnings.push(`Corrected ${STAT_LABEL[s.stat]} ${s.value} to ${pick}; check it.`)
          s.value = pick
        }
      }
      const k = rollsFor(s.value)
      if (k) s.rolls = k
      else warnings.push(`${STAT_LABEL[s.stat]} ${s.value} is not a normal substat value; check it.`)
    }
  }

  const expectedSubs = Math.min(4, rarity === 'S' ? 4 : 3)
  if (subs.length < expectedSubs && level >= 12) warnings.push(`Only ${subs.length} substats read.`)
  if (subs.some((s) => s.rolls === undefined)) {
    for (const s of subs) if (s.rolls === undefined) s.rolls = 1
  }
  if (level > MAX_LEVEL[rarity]) warnings.push('Level is higher than the max for this rarity.')

  return {
    disc: {
      set,
      slot,
      rarity,
      level,
      main: main ?? { stat: SLOT_MAINS[slot || 1][0], value: 0 },
      subs,
    },
    warnings,
    slotFrom,
  }
}
