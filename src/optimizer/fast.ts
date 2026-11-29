// A plain-data copy of "this team + this rotation" so damage for any stat screen
// can be computed quickly (and inside a Web Worker). Uses the engine's own
// hitDamage, so the numbers are identical to the Build Comparer.
import { hitDamage, multiplierAt, totalsFor, type Collected, type CondValues, type StatTotals } from '../engine/calc.ts'
import type { AgentConfig, AgentDef } from '../engine/defs.ts'
import type { Enemy, RotationRow, SkillType, StatScreen } from '../engine/types.ts'

export interface FastRow {
  mult: number
  count: number
  stunned: boolean
  type: SkillType
  t: StatTotals
}

export interface FastModel {
  sheer?: { fromAtk: number; fromHp: number }
  enemy: Enemy
  rows: FastRow[]
}

export function buildModel(
  agent: AgentDef,
  cfg: AgentConfig,
  rotation: RotationRow[],
  col: Collected,
  values: CondValues,
  enemy: Enemy,
): FastModel {
  const rows: FastRow[] = []
  for (const r of rotation) {
    if (r.count <= 0) continue
    const m = multiplierAt(agent, cfg, r.skillId, r.multName)
    if (!m) continue
    rows.push({
      mult: m.value,
      count: r.count,
      stunned: r.stunned,
      type: m.type,
      t: totalsFor(col, values, m.type, agent.element, r.stunned),
    })
  }
  return { sheer: agent.sheer, enemy, rows }
}

/**
 * Same maths as `evaluate` (engine hitDamage), written out without creating any
 * objects, for the optimizer's inner loop. `extraFor(type)` gives 2-piece skill DMG.
 * A test checks it matches `evaluate` exactly.
 */
export function evaluateRaw(
  model: FastModel,
  hp0: number,
  atk0: number,
  cr0: number,
  cd0: number,
  sheer0: number,
  attrDmg: number,
  penRatio: number,
  pen: number,
  extraFor?: (type: SkillType) => number,
): number {
  const sh = model.sheer
  const e = model.enemy
  let total = 0
  for (const r of model.rows) {
    const t = r.t
    const hp = hp0 * (1 + t.hpPct / 100) + t.hpFlat
    const cr = cr0 + t.critRate
    const crc = cr < 0 ? 0 : cr > 100 ? 100 : cr
    const atk = atk0 * (1 + t.atkPct / 100) + t.atkFlat + t.atkPerCritRate * crc
    const scaling = sh ? sheer0 + sh.fromAtk * (atk - atk0) + sh.fromHp * (hp - hp0) + t.sheerFlat : atk
    const dmg = attrDmg + t.dmg + (extraFor ? extraFor(r.type) : 0)
    let defZone = 1
    if (!sh) {
      const eff = Math.max(0, e.def * (1 - t.defShred / 100) * (1 - (t.penRatio + penRatio) / 100) - pen)
      defZone = 794 / (794 + eff)
    }
    total +=
      r.count *
      (r.mult / 100) *
      scaling *
      (1 + dmg / 100) *
      (sh ? 1 + t.sheerDmg / 100 : 1) *
      (1 + (crc / 100) * ((cd0 + t.critDmg) / 100)) *
      (1 - (e.res - t.resIgnore) / 100) *
      defZone *
      (1 + t.vuln / 100) *
      (r.stunned ? (e.stunBase + t.stunMult) / 100 : 1)
  }
  return total
}

/** Extra DMG% for some skill types (e.g. Dawn's Bloom 2-piece: Basic Attack DMG +15%). */
export type SkillDmg = { types: SkillType[]; dmg: number }[]

export function evaluate(model: FastModel, s: StatScreen, extra?: SkillDmg): number {
  let total = 0
  for (const r of model.rows) {
    let t = r.t
    if (extra?.length) {
      const add = extra.reduce((a, e) => a + (e.types.includes(r.type) ? e.dmg : 0), 0)
      if (add) t = { ...t, dmg: t.dmg + add }
    }
    total += r.count * hitDamage(model.sheer, s, t, r.mult, model.enemy, r.stunned)
  }
  return total
}
