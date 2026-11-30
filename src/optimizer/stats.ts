// Stat screen from agent base stats + W-Engine + 6 discs + 2-piece bonuses.
// Pure (numbers only) so it also runs in the optimizer worker.
import type { StatScreen } from '../engine/types.ts'
import type { Disc, DiscStat } from '../discs/model.ts'
import type { ScreenKey } from './sets.ts'

export const KEYS: ScreenKey[] = [
  'hpPct',
  'hpFlat',
  'atkPct',
  'atkFlat',
  'defPct',
  'defFlat',
  'critRate',
  'critDmg',
  'penRatio',
  'pen',
  'physicalDmg',
  'fireDmg',
  'iceDmg',
  'electricDmg',
  'etherDmg',
  'windDmg',
  'ap',
]
export const KEY_INDEX = Object.fromEntries(KEYS.map((k, i) => [k, i])) as Record<ScreenKey, number>

/** Summed stat bonuses, one slot per key in KEYS order. */
export type Acc = Float64Array
export const newAcc = () => new Float64Array(KEYS.length)

const DISC_TO_KEY: Partial<Record<DiscStat, ScreenKey>> = {
  hp: 'hpFlat',
  hpPct: 'hpPct',
  atk: 'atkFlat',
  atkPct: 'atkPct',
  def: 'defFlat',
  defPct: 'defPct',
  critRate: 'critRate',
  critDmg: 'critDmg',
  pen: 'pen',
  penRatio: 'penRatio',
  physicalDmg: 'physicalDmg',
  fireDmg: 'fireDmg',
  iceDmg: 'iceDmg',
  electricDmg: 'electricDmg',
  etherDmg: 'etherDmg',
  windDmg: 'windDmg',
  anomalyProficiency: 'ap',
}

/** A disc's main + sub stats as an Acc (stats the damage maths does not use are left out). */
export function discAcc(d: Pick<Disc, 'main' | 'subs'>): Acc {
  const a = newAcc()
  for (const l of [d.main, ...d.subs]) {
    const k = DISC_TO_KEY[l.stat]
    if (k) a[KEY_INDEX[k]] += l.value
  }
  return a
}

export const ELEMENT_KEY: Record<string, ScreenKey | undefined> = {
  Physical: 'physicalDmg',
  Fire: 'fireDmg',
  Ice: 'iceDmg',
  Electric: 'electricDmg',
  Ether: 'etherDmg',
  Wind: 'windDmg',
}

export interface ScreenBase {
  hp: number
  /** Agent base ATK + W-Engine base ATK. */
  atk: number
  def: number
  critRate: number
  critDmg: number
  /** Agent base Anomaly Proficiency. */
  ap: number
  element: string
  sheer?: { fromAtk: number; fromHp: number }
  /** Armorer: initial CRIT Rate per 1% CRIT DMG from gear (the base value already includes it). */
  critDmgToRate?: number
}

/** Stat screen numbers, the same as the in-game agent stat page. */
export function screenFrom(base: ScreenBase, a: Acc): StatScreen {
  const g = (k: ScreenKey) => a[KEY_INDEX[k]]
  const hp = base.hp * (1 + g('hpPct') / 100) + g('hpFlat')
  const atk = base.atk * (1 + g('atkPct') / 100) + g('atkFlat')
  const el = ELEMENT_KEY[base.element]
  return {
    hp,
    atk,
    def: base.def * (1 + g('defPct') / 100) + g('defFlat'),
    ap: base.ap + g('ap'),
    critRate: base.critRate + g('critRate') + (base.critDmgToRate ?? 0) * g('critDmg'),
    critDmg: base.critDmg + g('critDmg'),
    sheerForce: base.sheer ? base.sheer.fromAtk * atk + base.sheer.fromHp * hp : 0,
    attrDmg: el ? g(el) : 0,
    penRatio: g('penRatio'),
    pen: g('pen'),
  }
}

/** W-Engine advanced stat text ("HP 25", "Crit Rate 24", "Attack 25", …) → stat bonus. */
export function engineAdvanced(text: string): Partial<Record<ScreenKey, number>> {
  const m = text.match(/^(.*?)\s*([\d.]+)$/)
  if (!m) return {}
  const name = m[1].toLowerCase().replace('%', '').trim()
  const v = parseFloat(m[2])
  if (name === 'hp') return { hpPct: v }
  if (name === 'attack' || name === 'atk') return { atkPct: v }
  if (name === 'defense' || name === 'def') return { defPct: v }
  if (name === 'crit rate') return { critRate: v }
  if (name === 'crit damage' || name === 'crit dmg') return { critDmg: v }
  if (name === 'pen ratio') return { penRatio: v }
  if (name === 'anomaly proficiency') return { ap: v }
  return {} // Impact, Energy Regen, Anomaly Mastery: not used by the damage maths
}

export function accFrom(p: Partial<Record<ScreenKey, number>>): Acc {
  const a = newAcc()
  for (const [k, v] of Object.entries(p)) a[KEY_INDEX[k as ScreenKey]] += v ?? 0
  return a
}
