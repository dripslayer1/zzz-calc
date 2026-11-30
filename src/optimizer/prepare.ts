// Turns the app state (team, rotation, uptimes, enemy) and the saved discs into
// plain data for the search worker. Runs on the main thread because the agent
// kits are functions.
import { registry } from '../data/index.ts'
import { fightSetup } from '../fight.ts'
import { collectBuffs, type CondValues } from '../engine/calc.ts'
import type { AgentConfig } from '../engine/defs.ts'
import type { Enemy, RotationRow } from '../engine/types.ts'
import type { Disc, DiscStat } from '../discs/model.ts'
import { buildModel, type FastModel } from './fast.ts'
import type { OptDisc, SearchInput } from './search.ts'
import { setId } from './sets.ts'
import { accFrom, discAcc, engineAdvanced, type ScreenBase } from './stats.ts'

export interface TeamState {
  team: (AgentConfig | null)[]
  rotation: RotationRow[]
  condValues: CondValues
  enemy: Enemy
  fight?: { id: string; option: string | null } | null
}

export interface OptimizerOptions {
  /** 'auto' = try every set you have on 4+ slots, plus no 4-piece. Otherwise one set name ('' = none). */
  fourPiece: 'auto' | string
  twoPiece: string | null
  mains: Partial<Record<number, DiscStat[]>>
  /** Agent base stats (level 60, incl. core passive bonuses); taken from the data when known. */
  base: { hp: number; atk: number; def: number; critRate: number; critDmg: number; ap?: number }
  keep: number
}

export function teamWithFour(state: TeamState, setName: string): AgentConfig[] {
  const id = setName ? setId(setName) : null
  return state.team
    .filter((c): c is AgentConfig => !!c)
    .map((c, i) => (i === 0 ? { ...c, disc4: id && registry.discs[id] ? id : null } : c))
}

export function prepareSearch(state: TeamState, discs: Disc[], opt: OptimizerOptions): SearchInput {
  const cfg = state.team[0]!
  const agent = registry.agents[cfg.agentId]
  const engine = cfg.wengineId ? registry.wengines[cfg.wengineId] : undefined
  // Armorer W-Engines have a base DEF instead of a base ATK.
  const engineDef = engine?.specialty === 'Armorer'
  const base: ScreenBase = {
    hp: opt.base.hp,
    atk: opt.base.atk + (engine && !engineDef ? engine.baseAtk : 0),
    def: opt.base.def + (engine && engineDef ? engine.baseAtk : 0),
    critRate: opt.base.critRate,
    critDmg: opt.base.critDmg,
    ap: opt.base.ap ?? agent.base.ap ?? 0,
    element: agent.element,
    sheer: agent.sheer,
    critDmgToRate: agent.sharp?.critDmgToRate,
  }
  const optDiscs: OptDisc[] = discs.map((d) => ({ id: d.id, set: d.set, slot: d.slot, main: d.main.stat, acc: discAcc(d) }))

  // One model per possible active 4-piece set, so the search can switch them.
  const models: Record<string, FastModel> = {}
  const fs = fightSetup(state)
  const makeModel = (set: string) => {
    const col = collectBuffs(teamWithFour(state, set), registry, fs.extra)
    models[set] = buildModel(agent, { ...cfg, disc4: set ? setId(set) : null }, state.rotation, col, state.condValues, fs.enemy)
  }
  makeModel('')
  const sets = [...new Set(discs.map((d) => d.set))]
  for (const s of sets) makeModel(s)

  const allowed = (d: Disc) => !opt.mains[d.slot]?.length || opt.mains[d.slot]!.includes(d.main.stat)
  const fullSets = sets.filter((s) => new Set(discs.filter((d) => d.set === s && allowed(d)).map((d) => d.slot)).size >= 4)
  const fourPiece = opt.fourPiece === 'auto' ? [...fullSets, ''] : [opt.fourPiece]

  return {
    discs: optDiscs,
    base,
    engineAcc: accFrom(engine ? engineAdvanced(engine.advancedStat) : {}),
    models,
    fourPiece,
    twoPiece: opt.twoPiece,
    mains: opt.mains,
    keep: opt.keep,
  }
}
