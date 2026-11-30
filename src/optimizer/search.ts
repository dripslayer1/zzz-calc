// Finds the best 6-disc combinations for one agent + team + rotation.
// Pure data in, pure data out, so it runs in a Web Worker.
//
// Trying every combination is impossible (80 discs per slot = 2.6e11), so:
// 1. measure how much each stat adds to rotation damage at a realistic build;
// 2. score every disc with those values and keep a short list per slot
//    (best of the 4-piece set being tried, best of everything else, best of the
//    sets whose 2-piece bonus is worth most);
// 3. compute every valid combination of the short list with the exact damage maths;
// 4. repeat once from the best build found.
import type { SkillType, StatScreen } from '../engine/types.ts'
import type { DiscStat } from '../discs/model.ts'
import { evaluate, evaluateRaw, type FastModel, type SkillDmg } from './fast.ts'
import { TWO_PIECE } from './sets.ts'
import { ELEMENT_KEY, KEYS, KEY_INDEX, accFrom, newAcc, screenFrom, type Acc, type ScreenBase } from './stats.ts'

export interface OptDisc {
  id: string
  set: string
  slot: number
  main: DiscStat
  acc: Acc
}

export interface SearchInput {
  discs: OptDisc[]
  base: ScreenBase
  /** W-Engine advanced stat (e.g. HP 25%) as an Acc. */
  engineAcc: Acc
  /** Fast model per active 4-piece set name; '' = no 4-piece effect. */
  models: Record<string, FastModel>
  /** 4-piece sets to try ('' = no 4-piece). */
  fourPiece: string[]
  /** Required 2-piece set, or null for "any". */
  twoPiece: string | null
  /** Allowed main stats on slots 4 / 5 / 6 (missing or empty = any). */
  mains: Partial<Record<number, DiscStat[]>>
  /** Number of results to return. */
  keep: number
  /** Short-list sizes per slot (defaults 4 / 7 / 2); tests use smaller ones. */
  limits?: { four?: number; other?: number; two?: number }
}

export interface SearchResult {
  total: number
  discIds: (string | null)[]
  four: string
  twos: string[]
  screen: StatScreen
}

const FLAT: Partial<Record<string, number>> = { hpFlat: 100, atkFlat: 20, defFlat: 20, pen: 5 }
const PER_SLOT_FOUR = 4
const PER_SLOT_OTHER = 7
const PER_SLOT_TWO = 2
const TWO_SETS = 3

/** The 4-piece set active for these set counts (4+ of one set), or ''. */
const activeFour = (counts: Map<string, number>, models: Record<string, FastModel>) => {
  for (const [set, n] of counts) if (n >= 4 && models[set]) return set
  return ''
}

function twoPieceFor(counts: Map<string, number>, acc: Acc): { extra: SkillDmg; twos: string[] } {
  const extra: SkillDmg = []
  const twos: string[] = []
  for (const [set, n] of counts) {
    if (n < 2) continue
    twos.push(set)
    const tp = TWO_PIECE[set]
    if (!tp) continue
    if (tp.stats) for (const [k, v] of Object.entries(tp.stats)) acc[KEY_INDEX[k as keyof typeof KEY_INDEX]] += v ?? 0
    if (tp.skillDmg) extra.push(tp.skillDmg)
  }
  return { extra, twos }
}

/** Damage for a full set of discs (exact). */
export function scoreBuild(input: SearchInput, picks: (OptDisc | null)[]) {
  const acc = Float64Array.from(input.engineAcc)
  const counts = new Map<string, number>()
  for (const d of picks) {
    if (!d) continue
    for (let i = 0; i < acc.length; i++) acc[i] += d.acc[i]
    counts.set(d.set, (counts.get(d.set) ?? 0) + 1)
  }
  const { extra, twos } = twoPieceFor(counts, acc)
  const four = activeFour(counts, input.models)
  const screen = screenFrom(input.base, acc)
  const total = evaluate(input.models[four] ?? input.models[''], screen, extra)
  return { total, screen, four, twos, acc }
}

/** How much one unit of each stat adds at `ref` (finite differences). */
function weights(input: SearchInput, model: FastModel, ref: Acc): Float64Array {
  const f = (a: Acc) => evaluate(model, screenFrom(input.base, a))
  const f0 = f(ref)
  const w = new Float64Array(KEYS.length)
  KEYS.forEach((k, i) => {
    const d = FLAT[k] ?? 1
    const a = Float64Array.from(ref)
    a[i] += d
    w[i] = (f(a) - f0) / d
  })
  return w
}

const dot = (w: Float64Array, a: Acc) => {
  let s = 0
  for (let i = 0; i < w.length; i++) s += w[i] * a[i]
  return s
}

/** A typical finished build, used to measure stat values before any build is known. */
function startRef(input: SearchInput): Acc {
  const a = Float64Array.from(input.engineAcc)
  const typical = accFrom({ hpFlat: 2200, atkFlat: 316, defFlat: 184, critRate: 35, critDmg: 70, hpPct: 25, atkPct: 25 })
  for (let i = 0; i < a.length; i++) a[i] += typical[i]
  return a
}

export function search(input: SearchInput, onProgress?: (done: number, total: number) => void): SearchResult[] {
  const bySlot: OptDisc[][] = [1, 2, 3, 4, 5, 6].map((slot) =>
    input.discs.filter((d) => d.slot === slot && (!input.mains[slot]?.length || input.mains[slot]!.includes(d.main))),
  )
  const sets = [...new Set(input.discs.map((d) => d.set))]
  const fours = input.fourPiece
  const steps = fours.length * 2
  let done = 0

  // Fast lookups for the inner loop.
  const setIdx = new Map(sets.map((s, i) => [s, i]))
  const discSet = new Map(input.discs.map((d) => [d.id, setIdx.get(d.set)!]))
  const twoAcc = sets.map((s) => (TWO_PIECE[s]?.stats ? accFrom(TWO_PIECE[s].stats!) : null))
  const twoSkill = sets.map((s) => TWO_PIECE[s]?.skillDmg ?? null)
  const fourModel = sets.map((s) => input.models[s] ?? null)
  const none = input.models['']
  const twoReq = input.twoPiece ? (setIdx.get(input.twoPiece) ?? -1) : -1
  const I = KEY_INDEX
  const b = input.base
  const elKey = ELEMENT_KEY[b.element]
  const elI = elKey ? I[elKey] : -1
  const cap = Math.max(1, input.keep) * 3
  const top: SearchResult[] = []
  const seen = new Set<string>()

  const keep = (picks: (OptDisc | null)[]) => {
    const key = picks.map((p) => p?.id ?? '-').join('|')
    if (seen.has(key)) return
    seen.add(key)
    const r = scoreBuild(input, picks)
    top.push({ total: r.total, discIds: picks.map((p) => p?.id ?? null), four: r.four, twos: r.twos, screen: r.screen })
    top.sort((x, y) => y.total - x.total)
    if (top.length > cap) top.length = cap
  }

  for (const four of fours) {
    const model = input.models[four] ?? none
    const fourI = four ? (setIdx.get(four) ?? -1) : -1
    let ref = startRef(input)
    for (let pass = 0; pass < 2; pass++) {
      const w = weights(input, model, ref)
      const score = new Map(input.discs.map((d) => [d.id, dot(w, d.acc)]))
      const best = (list: OptDisc[], n: number) => [...list].sort((a, c) => score.get(c.id)! - score.get(a.id)!).slice(0, n)
      // Sets whose 2-piece bonus is worth most for this agent (plus the required one).
      const twoValue = (set: string) => {
        const tp = TWO_PIECE[set]
        let v = tp?.stats ? dot(w, accFrom(tp.stats)) : 0
        if (tp?.skillDmg) v += evaluate(model, screenFrom(b, ref), [tp.skillDmg]) - evaluate(model, screenFrom(b, ref))
        return v
      }
      const twoSets = sets
        .filter((s) => s !== four)
        .sort((x, y) => twoValue(y) - twoValue(x))
        .slice(0, TWO_SETS)
      if (input.twoPiece && input.twoPiece !== four && !twoSets.includes(input.twoPiece)) twoSets.push(input.twoPiece)

      const L = input.limits ?? {}
      const cands = bySlot.map((pool) => {
        const pick = new Set<OptDisc>()
        if (four) for (const d of best(pool.filter((d) => d.set === four), L.four ?? PER_SLOT_FOUR)) pick.add(d)
        for (const d of best(pool.filter((d) => d.set !== four), L.other ?? PER_SLOT_OTHER)) pick.add(d)
        for (const s of twoSets) for (const d of best(pool.filter((d) => d.set === s), L.two ?? PER_SLOT_TWO)) pick.add(d)
        const list: (OptDisc | null)[] = [...pick]
        return list.length ? list : [null]
      })

      // Every valid combination of the short list, with running totals (no objects per build).
      const picks: (OptDisc | null)[] = [null, null, null, null, null, null]
      const acc = Float64Array.from(input.engineAcc)
      const tmp = new Float64Array(acc.length)
      const counts = new Int8Array(sets.length)
      const applied = new Int32Array(sets.length)
      let stamp = 0
      let bestTotal = -1
      let bestAcc: Acc | null = null
      const extras: number[] = []
      const extraFor = (type: SkillType) => {
        let s = 0
        for (const si of extras) if (twoSkill[si]!.types.includes(type)) s += twoSkill[si]!.dmg
        return s
      }
      const leaf = () => {
        if (twoReq >= 0 && twoReq !== fourI && counts[twoReq] < 2) return
        tmp.set(acc)
        stamp++
        extras.length = 0
        let active: FastModel | null = null
        for (const p of picks) {
          if (!p) continue
          const si = discSet.get(p.id)!
          if (applied[si] === stamp) continue
          applied[si] = stamp
          const n = counts[si]
          if (n >= 2) {
            const ta = twoAcc[si]
            if (ta) for (let i = 0; i < tmp.length; i++) tmp[i] += ta[i]
            if (twoSkill[si]) extras.push(si)
          }
          if (n >= 4 && fourModel[si]) active = fourModel[si]
        }
        const hp = b.hp * (1 + tmp[I.hpPct] / 100) + tmp[I.hpFlat]
        const atk = b.atk * (1 + tmp[I.atkPct] / 100) + tmp[I.atkFlat]
        const total = evaluateRaw(
          active ?? none,
          hp,
          atk,
          b.critRate + tmp[I.critRate] + (b.critDmgToRate ?? 0) * tmp[I.critDmg],
          b.critDmg + tmp[I.critDmg],
          b.sheer ? b.sheer.fromAtk * atk + b.sheer.fromHp * hp : 0,
          elI >= 0 ? tmp[elI] : 0,
          tmp[I.penRatio],
          tmp[I.pen],
          extras.length ? extraFor : undefined,
          b.def * (1 + tmp[I.defPct] / 100) + tmp[I.defFlat],
          b.ap + tmp[I.ap],
        )
        if (total > bestTotal) {
          bestTotal = total
          bestAcc = Float64Array.from(tmp)
        }
        if (top.length < cap || total > top[top.length - 1].total) keep(picks)
      }
      const walk = (slot: number, fourCount: number, twoCount: number) => {
        const left = 6 - slot
        if (fourI >= 0 && fourCount + left < 4) return
        if (twoReq >= 0 && twoReq !== fourI && twoCount + left < 2) return
        if (slot === 6) return leaf()
        for (const d of cands[slot]) {
          picks[slot] = d
          if (d) {
            const da = d.acc
            for (let i = 0; i < acc.length; i++) acc[i] += da[i]
            const si = discSet.get(d.id)!
            counts[si]++
            walk(slot + 1, fourCount + (si === fourI ? 1 : 0), twoCount + (si === twoReq ? 1 : 0))
            counts[si]--
            for (let i = 0; i < acc.length; i++) acc[i] -= da[i]
          } else walk(slot + 1, fourCount, twoCount)
        }
        picks[slot] = null
      }
      walk(0, 0, 0)
      done++
      onProgress?.(done, steps)
      if (!bestAcc) break
      // Measure stat values again around the best build found.
      ref = bestAcc
    }
  }
  return top
    .filter((r) => !input.twoPiece || r.twos.includes(input.twoPiece))
    .slice(0, input.keep)
}

export { newAcc }
