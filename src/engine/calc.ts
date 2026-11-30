import type { AgentConfig, AgentDef, DiscSetDef, TeamContext, WEngineDef } from './defs.ts'
import { effectiveSkillLevel } from './defs.ts'
import type {
  Buff,
  BuffBundle,
  Build,
  Condition,
  Effect,
  Enemy,
  RotationRow,
  SkillType,
  StatKey,
  StatScreen,
} from './types.ts'

export interface Registry {
  agents: Record<string, AgentDef>
  wengines: Record<string, WEngineDef>
  discs: Record<string, DiscSetDef>
}

export interface CollectedBuff extends Buff {
  /** Agent the buff comes from. */
  from: string
}

export interface Collected {
  buffs: CollectedBuff[]
  conditions: Condition[]
  notes: string[]
}

/** Level 60 attacker level factor used in the DEF formula. */
const LEVEL_FACTOR = 794

/** Gather every buff the team gives the main DPS (team[0]). */
/** Buffs that come from outside the team (e.g. the chosen boss / Shiyu room). */
export interface ExtraBundle {
  from: string
  bundle: BuffBundle
}

export function collectBuffs(team: AgentConfig[], reg: Registry, extra: ExtraBundle[] = []): Collected {
  const agents = team.map((c) => reg.agents[c.agentId]).filter(Boolean)
  const main = agents[0]
  const buffs: CollectedBuff[] = []
  const conditions: Condition[] = []
  const notes: string[] = []
  const seenBuff = new Set<string>()
  const seenCond = new Set<string>()

  team.forEach((cfg, i) => {
    const self = reg.agents[cfg.agentId]
    if (!self || !main) return
    const ctx: TeamContext = { self, selfConfig: cfg, isMain: i === 0, main, team: agents }
    const bundles = [self.kit(ctx)]
    const w = cfg.wengineId ? reg.wengines[cfg.wengineId] : undefined
    if (w) bundles.push(w.buffs(cfg.refinement, ctx))
    const d4 = cfg.disc4 ? reg.discs[cfg.disc4] : undefined
    if (d4?.fourBuffs) bundles.push(d4.fourBuffs(ctx))

    for (const b of bundles) {
      for (const buff of b.buffs) {
        if (i !== 0 && buff.target === 'self') continue
        // "Passive effects of the same name do not stack": same id = keep the first.
        if (seenBuff.has(buff.id)) continue
        seenBuff.add(buff.id)
        buffs.push({ ...buff, from: self.name })
      }
      for (const c of b.conditions) {
        if (seenCond.has(c.id)) continue
        seenCond.add(c.id)
        conditions.push(c)
      }
      for (const n of b.notes ?? []) notes.push(`${self.name}: ${n}`)
    }
  })

  for (const { from, bundle } of extra) {
    for (const buff of bundle.buffs) {
      if (seenBuff.has(buff.id)) continue
      seenBuff.add(buff.id)
      buffs.push({ ...buff, from })
    }
    for (const c of bundle.conditions) {
      if (seenCond.has(c.id)) continue
      seenCond.add(c.id)
      conditions.push(c)
    }
    for (const n of bundle.notes ?? []) notes.push(`${from}: ${n}`)
  }

  // Drop conditions no kept buff uses (e.g. a teammate's self-only buff).
  const used = new Set(buffs.map((b) => b.condition).filter(Boolean))
  return { buffs, conditions: conditions.filter((c) => used.has(c.id)), notes }
}

export type CondValues = Record<string, number>

export function conditionValue(c: Condition | undefined, values: CondValues): number {
  if (!c) return 1
  return values[c.id] ?? c.default
}

/** Effects of one buff at the current condition values. */
export function buffEffects(buff: Buff, conds: Condition[], values: CondValues): Effect[] {
  const cond = buff.condition ? conds.find((c) => c.id === buff.condition) : undefined
  const v = buff.condition ? conditionValue(cond, values) : 1
  if (typeof buff.effects === 'function') return buff.effects(v)
  return buff.effects.map((e) => ({ stat: e.stat, value: e.value * v }))
}

function applies(buff: Buff, type: SkillType | null, element: string, stunned: boolean): boolean {
  if (buff.onlyStunned && !stunned) return false
  if (buff.skillTypes?.length) {
    if (!type || !buff.skillTypes.includes(type)) return false
  }
  if (buff.onlyElement && buff.onlyElement !== element) return false
  if (buff.exceptElement && buff.exceptElement === element) return false
  return true
}

export type StatTotals = Record<StatKey, number>

const emptyTotals = (): StatTotals => ({
  hpPct: 0,
  hpFlat: 0,
  atkPct: 0,
  atkFlat: 0,
  sheerFlat: 0,
  critRate: 0,
  critDmg: 0,
  dmg: 0,
  sheerDmg: 0,
  resIgnore: 0,
  defShred: 0,
  penRatio: 0,
  vuln: 0,
  stunMult: 0,
  atkPerCritRate: 0,
  defPct: 0,
  defFlat: 0,
  ap: 0,
  anomalyDmg: 0,
  disorderDmg: 0,
  laceration: 0,
  sharpDmg: 0,
  anomalyCritRate: 0,
  anomalyCritDmg: 0,
  anomalyCritPerAp: 0,
})

/** Sum of buff effects that land on a hit of `type` (null = only buffs with no skill filter). */
export function totalsFor(
  col: Collected,
  values: CondValues,
  type: SkillType | null,
  element: string,
  stunned = false,
): StatTotals {
  const t = emptyTotals()
  for (const b of col.buffs) {
    if (!applies(b, type, element, stunned)) continue
    for (const e of buffEffects(b, col.conditions, values)) t[e.stat] += e.value
  }
  return t
}

export interface CombatStats {
  hp: number
  atk: number
  def: number
  ap: number
  sheerForce: number
  critRate: number
  critDmg: number
  dmg: number
  sheerDmg: number
}

type Sheer = AgentDef['sheer']

export function combatStats(agent: AgentDef | { sheer?: Sheer }, build: Build | { stats: StatScreen }, t: StatTotals): CombatStats {
  return combatFromScreen(agent.sheer, build.stats, t)
}

/** In-combat stats from a stat screen and buff totals (pure: also used by the optimizer worker). */
export function combatFromScreen(sheer: Sheer, s: StatScreen, t: StatTotals): CombatStats {
  const hp = s.hp * (1 + t.hpPct / 100) + t.hpFlat
  const critRate = s.critRate + t.critRate
  const atk =
    s.atk * (1 + t.atkPct / 100) + t.atkFlat + t.atkPerCritRate * Math.min(Math.max(critRate, 0), 100)
  const sheerForce = sheer
    ? s.sheerForce + sheer.fromAtk * (atk - s.atk) + sheer.fromHp * (hp - s.hp) + t.sheerFlat
    : 0
  return {
    hp,
    atk,
    def: (s.def ?? 0) * (1 + t.defPct / 100) + t.defFlat,
    ap: (s.ap ?? 0) + t.ap,
    sheerForce,
    critRate,
    critDmg: s.critDmg + t.critDmg,
    dmg: s.attrDmg + t.dmg,
    sheerDmg: t.sheerDmg,
  }
}

/** What kind of damage an agent's skills deal. */
export interface DmgProfile {
  sheer?: Sheer
  sharp?: AgentDef['sharp']
}

export const profileOf = (agent: AgentDef): DmgProfile => ({ sheer: agent.sheer, sharp: agent.sharp })

/** Anomaly Level Multiplier at level 60: 1 + (60 - 1) / 59. */
export const ANOMALY_LEVEL_MULT = 2

export const isAnomaly = (type: SkillType) => type === 'anomaly' || type === 'disorder'

/** Anomaly DMG normally can't crit; some kits let it (CRIT Rate capped at 100%). */
export const anomalyCritZone = (t: StatTotals, ap: number) => {
  if (!t.anomalyCritDmg) return 1
  const cr = Math.min(Math.max(t.anomalyCritRate + t.anomalyCritPerAp * ap, 0), 100) / 100
  return 1 + cr * (t.anomalyCritDmg / 100)
}

/**
 * Laceration (Armorer Sharp DMG): a crit uses the Laceration DMG Bonus instead of
 * CRIT DMG; CRIT Rate above 100% rolls a second Laceration that applies it again.
 * Expected value with CRIT Rate `cr` (0..2) and bonus `lac` (both as fractions).
 */
export const lacerationZone = (cr: number, lac: number) =>
  (1 + Math.min(cr, 1) * lac) * (1 + Math.min(Math.max(cr - 1, 0), 1) * lac)

/**
 * Expected damage of one hit. Pure (numbers only), so the optimizer worker runs
 * the exact same maths as the comparer.
 * - Standard: multiplier x ATK, crit, DEF.
 * - Sheer (Rupture skills): multiplier x Sheer Force, Sheer DMG zone, no DEF.
 * - Sharp (Armorer skills): multiplier x DEF, Laceration instead of CRIT DMG, Sharp DMG zone, DEF.
 * - Anomaly / Disorder: multiplier x ATK x Anomaly Proficiency / 100 x level 2,
 *   Anomaly / Disorder DMG zone, no crit, DEF (for every agent, Rupture too).
 */
export function hitDamage(
  p: DmgProfile,
  type: SkillType,
  s: StatScreen,
  t: StatTotals,
  multiplier: number,
  enemy: Enemy,
  stunned: boolean,
): number {
  const cs = combatFromScreen(p.sheer, s, t)
  const anomaly = isAnomaly(type)
  const dmgZone = 1 + cs.dmg / 100
  const resZone = 1 - (enemy.res - t.resIgnore) / 100
  const vulnZone = 1 + t.vuln / 100
  const stunZone = stunned ? (enemy.stunBase + t.stunMult) / 100 : 1
  let defZone = 1
  if (anomaly || !p.sheer) {
    const eff = Math.max(
      0,
      enemy.def * (1 - t.defShred / 100) * (1 - (t.penRatio + s.penRatio) / 100) - (s.pen ?? 0),
    )
    defZone = LEVEL_FACTOR / (LEVEL_FACTOR + eff)
  }
  const common = dmgZone * resZone * defZone * vulnZone * stunZone

  if (anomaly) {
    const bonus = type === 'disorder' ? t.disorderDmg : t.anomalyDmg
    return (
      (multiplier / 100) * cs.atk * (cs.ap / 100) * ANOMALY_LEVEL_MULT * (1 + bonus / 100) * anomalyCritZone(t, cs.ap) * common
    )
  }
  if (p.sharp) {
    const cr = Math.min(Math.max(cs.critRate, 0), 200) / 100
    const lac = (p.sharp.laceration + t.laceration) / 100
    return (multiplier / 100) * cs.def * lacerationZone(cr, lac) * (1 + t.sharpDmg / 100) * common
  }
  const scaling = p.sheer ? cs.sheerForce : cs.atk
  const sheerZone = p.sheer ? 1 + cs.sheerDmg / 100 : 1
  const cr = Math.min(Math.max(cs.critRate, 0), 100) / 100
  const critZone = 1 + cr * (cs.critDmg / 100)
  return (multiplier / 100) * scaling * sheerZone * critZone * common
}

export interface HitResult {
  rowId: string
  label: string
  type: SkillType
  multiplier: number
  perHit: number
  total: number
}

export interface BuildResult {
  build: Build
  total: number
  hits: HitResult[]
  /** In-combat stats for a plain hit (buffs with no skill filter). */
  summary: CombatStats
}

export const DEFAULT_DISORDER_SECONDS = 3

/** Disorder multiplier: base + floor((10 - seconds) * steps) * perStep (seconds 0..10). */
export const disorderValue = (base: number, d: { perStep: number; steps: number }, seconds: number) =>
  base + Math.floor((10 - Math.min(Math.max(seconds, 0), 10)) * d.steps + 1e-9) * d.perStep

export function multiplierAt(
  agent: AgentDef,
  cfg: AgentConfig,
  skillId: string,
  multName: string,
  seconds = DEFAULT_DISORDER_SECONDS,
) {
  const skill = agent.skills.find((s) => s.id === skillId)
  const m = skill?.multipliers.find((x) => x.name === multName)
  if (!skill || !m) return null
  const level = effectiveSkillLevel(cfg, skill.group)
  const value = m.disorder ? disorderValue(m.base, m.disorder, seconds) : m.base + m.growth * (level - 1)
  return { skill, mult: m, value, type: m.type ?? skill.type }
}



export function calcBuild(
  agent: AgentDef,
  cfg: AgentConfig,
  build: Build,
  rotation: RotationRow[],
  col: Collected,
  values: CondValues,
  enemy: Enemy,
): BuildResult {
  const hits: HitResult[] = []
  const cache = new Map<string, StatTotals>()
  const totalsOf = (type: SkillType, stunned: boolean) => {
    const key = `${type}:${stunned}`
    if (!cache.has(key)) cache.set(key, totalsFor(col, values, type, agent.element, stunned))
    return cache.get(key)!
  }

  for (const row of rotation) {
    if (row.count <= 0) continue
    const m = multiplierAt(agent, cfg, row.skillId, row.multName, row.seconds)
    if (!m) continue
    const t = totalsOf(m.type, row.stunned)
    const perHit = hitDamage(profileOf(agent), m.type, build.stats, t, m.value, enemy, row.stunned)
    hits.push({
      rowId: row.id,
      label: `${m.skill.name} — ${m.mult.name || 'hit'}`,
      type: m.type,
      multiplier: m.value,
      perHit,
      total: perHit * row.count,
    })
  }

  const total = hits.reduce((a, h) => a + h.total, 0)
  const summary = combatStats(agent, build, totalsFor(col, values, null, agent.element))
  return { build, total, hits, summary }
}

export function rankBuilds(
  agent: AgentDef,
  cfg: AgentConfig,
  builds: Build[],
  rotation: RotationRow[],
  col: Collected,
  values: CondValues,
  enemy: Enemy,
): BuildResult[] {
  return builds
    .map((b) => calcBuild(agent, cfg, b, rotation, col, values, enemy))
    .sort((a, b) => b.total - a.total)
}

export interface Robustness {
  scenarios: number
  /** How many scenarios each build wins, by build id. */
  wins: Record<string, number>
  /** Scenarios where the base winner loses, with the new winner. */
  flips: { label: string; winner: string }[]
}

/**
 * Re-rank under changed assumptions: every condition at its min and max, every
 * rotation line doubled / removed, all hits in or out of stun. Shows whether the
 * winner depends on guesses.
 */
export function robustness(
  agent: AgentDef,
  cfg: AgentConfig,
  builds: Build[],
  rotation: RotationRow[],
  col: Collected,
  values: CondValues,
  enemy: Enemy,
): Robustness {
  const winnerOf = (rot: RotationRow[], vals: CondValues) =>
    rankBuilds(agent, cfg, builds, rot, col, vals, enemy)[0]?.build
  const base = winnerOf(rotation, values)
  const wins: Record<string, number> = {}
  const flips: { label: string; winner: string }[] = []
  let scenarios = 0
  const run = (label: string, rot: RotationRow[], vals: CondValues) => {
    const w = winnerOf(rot, vals)
    if (!w) return
    scenarios++
    wins[w.id] = (wins[w.id] ?? 0) + 1
    if (base && w.id !== base.id) flips.push({ label, winner: w.name })
  }

  run('Your settings', rotation, values)
  for (const c of col.conditions) {
    const max = c.kind === 'uptime' ? 1 : (c.max ?? 1)
    run(`${c.label}: off`, rotation, { ...values, [c.id]: 0 })
    run(`${c.label}: ${c.kind === 'uptime' ? '100%' : `${max} stacks`}`, rotation, {
      ...values,
      [c.id]: max,
    })
  }
  for (const row of rotation) {
    if (row.count <= 0) continue
    const name = row.multName || row.skillId
    run(`${name} ×2`, rotation.map((r) => (r.id === row.id ? { ...r, count: r.count * 2 } : r)), values)
    run(`no ${name}`, rotation.map((r) => (r.id === row.id ? { ...r, count: 0 } : r)), values)
  }
  run('nothing in stun', rotation.map((r) => ({ ...r, stunned: false })), values)
  run('everything in stun', rotation.map((r) => ({ ...r, stunned: true })), values)
  return { scenarios, wins, flips }
}
