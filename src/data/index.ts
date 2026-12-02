import type { Registry } from '../engine/calc.ts'
import type { AgentDef, WEngineDef } from '../engine/defs.ts'
import type { RotationRow, Skill, Specialty } from '../engine/types.ts'
import { lucia } from './agents/lucia.ts'
import { lycaon } from './agents/lycaon.ts'
import { yidhari } from './agents/yidhari.ts'
import { anomalySkills } from './anomaly.ts'
import { discs } from './discs.ts'
import generatedAgents from './generated/agents.json' with { type: 'json' }
import generatedWengines from './generated/wengines.json' with { type: 'json' }
import { batch1 } from './kits/batch1.ts'
import { batch2 } from './kits/batch2.ts'
import { batch3 } from './kits/batch3.ts'
import { batch4 } from './kits/batch4.ts'
import { batch5 } from './kits/batch5.ts'
import { kitFromSpec, type KitSpec } from './kits/spec.ts'
import { wengineBuffs } from './wengine-buffs.ts'
import { handWrittenWengines } from './wengines.ts'

interface GenAgent {
  id: string
  name: string
  rarity: 'S' | 'A'
  element: string
  specialty: string
  faction: string
  base: AgentDef['base'] | null
  skills: Skill[]
}

const kits: Record<string, KitSpec> = { ...batch1, ...batch2, ...batch3, ...batch4, ...batch5 }

/** Hand-written agents (full skills, tested) replace the generated entry. */
const handWritten: Record<string, AgentDef> = { yidhari, lucia, lycaon }

/**
 * A starting rotation built from the skill table: the strongest hit of each
 * kind. Users are expected to adjust it.
 */
export function autoRotation(skills: Skill[]): Omit<RotationRow, 'id'>[] {
  const best = (types: string[], n = 1) =>
    skills
      .flatMap((s) => s.multipliers.map((m) => ({ s, m, type: m.type ?? s.type })))
      .filter((x) => types.includes(x.type))
      .sort((a, b) => b.m.base + b.m.growth * 11 - (a.m.base + a.m.growth * 11))
      .slice(0, n)
  const rows: Omit<RotationRow, 'id'>[] = []
  const add = (types: string[], n: number, count: number, stunned: boolean) =>
    best(types, n).forEach((x) => rows.push({ skillId: x.s.id, multName: x.m.name, count, stunned }))
  add(['basic'], 2, 3, false)
  add(['ex'], 1, 2, false)
  add(['ex'], 1, 2, true)
  add(['counter'], 1, 1, false)
  add(['chain'], 1, 2, true)
  add(['ult'], 1, 1, true)
  return rows
}

const MAIN_NOTES: Partial<Record<Specialty, string>> = {
  Anomaly:
    'Anomaly and Disorder hits are in the rotation list (set how many you trigger). Not modelled: Abloom, Polarity Disorder, Vortex, anomaly crits (Jane, Phoenix) and Lumiflux anomalies.',
  Armorer:
    'Sharp DMG: scales on DEF, crits use Laceration. The 175% base Laceration DMG Bonus is from LYNED (not confirmed in-game). Maim and Gash are not modelled.',
  Support: 'Support agents rarely carry the damage; results only count their own hits.',
  Stun: 'Stun agents rarely carry the damage; results only count their own hits.',
  Defense: 'Defense agents rarely carry the damage; results only count their own hits.',
}

/** Sharp DMG (Armorer). Laceration base and CRIT DMG → CRIT Rate rate from Claret's kit / LYNED. */
const SHARP: Record<string, AgentDef['sharp']> = {
  claret: { laceration: 175, critDmgToRate: 0.35 },
  // Same base as Claret assumed (not confirmed); her kit states the 0.35 CRIT DMG → CRIT Rate rule.
  sunbringer: { laceration: 175, critDmgToRate: 0.35 },
}

/** Starting rotation for an Anomaly main: their direct hits plus 2 anomalies. */
function withAnomaly(rows: Omit<RotationRow, 'id'>[], skills: Skill[], specialty: Specialty) {
  const an = skills.find((s) => s.id === 'anomaly')
  if (specialty !== 'Anomaly' || !an) return rows
  return [...rows, { skillId: 'anomaly', multName: an.multipliers[0].name, count: 2, stunned: false }]
}

function fromGenerated(g: GenAgent): AgentDef {
  const spec = kits[g.id] ?? { buffs: [] }
  const specialty = g.specialty as Specialty
  const sheer = specialty === 'Rupture' ? (spec.sheer ?? { fromAtk: 0.3, fromHp: 0 }) : undefined
  const skills = [...g.skills, ...anomalySkills(g.element)]
  return {
    id: g.id,
    name: g.name,
    rarity: g.rarity,
    element: g.element,
    specialty,
    faction: g.faction,
    base: g.base ?? { hp: 0, atk: 0, def: 0, critRate: 5, critDmg: 50 },
    sheer,
    sharp: SHARP[g.id],
    skills,
    inputs: spec.inputs,
    kit: kitFromSpec(spec),
    defaultRotation: withAnomaly(autoRotation(g.skills), skills, specialty),
    mainNote: MAIN_NOTES[specialty],
    source: `https://www.prydwen.gg/zenless/characters/${g.id}`,
  }
}

const agentList: AgentDef[] = (generatedAgents as GenAgent[]).map((g) => {
  const hand = handWritten[g.id]
  if (!hand) return fromGenerated(g)
  const skills = [...(hand.skills.length ? hand.skills : g.skills), ...anomalySkills(hand.element)]
  return {
    ...hand,
    base: { ...hand.base, ap: hand.base.ap ?? g.base?.ap },
    skills,
    defaultRotation: hand.defaultRotation ?? autoRotation(skills),
    mainNote: MAIN_NOTES[hand.specialty],
  }
})

interface GenEngine {
  id: string
  name: string
  rarity: 'S' | 'A' | 'B'
  specialty: string
  element: string | null
  baseAtk: number
  advancedStat: string
  passive: string
}

const engineList: WEngineDef[] = (generatedWengines as GenEngine[]).map((e) => {
  const hand = handWrittenWengines[e.id]
  const coded = hand?.buffs ?? wengineBuffs[e.id]
  return {
    id: e.id,
    name: e.name,
    rarity: e.rarity,
    specialty: e.specialty as Specialty,
    baseAtk: e.baseAtk,
    advancedStat: e.advancedStat,
    passive: e.passive,
    coded: !!coded,
    buffs: coded ?? (() => ({ buffs: [], conditions: [] })),
  }
})
engineList.push(handWrittenWengines.other)

export const registry: Registry = {
  agents: Object.fromEntries(agentList.map((a) => [a.id, a])),
  wengines: Object.fromEntries(engineList.map((w) => [w.id, w])),
  discs,
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name)

/** Every agent with skill data can be the main DPS. */
export const mainAgents = agentList.filter((a) => a.skills.length > 0).sort(byName)
export const allAgents = [...agentList].sort(byName)
export const allEngines = [...engineList].sort(byName)
