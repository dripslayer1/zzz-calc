// Applies the chosen fight to a setup: extra buffs and the enemy's RES / DEF.
import { registry } from './data/index.ts'
import { fightBundle, fightRes } from './data/fights.ts'
import type { ExtraBundle } from './engine/calc.ts'
import type { AgentConfig } from './engine/defs.ts'
import type { Enemy } from './engine/types.ts'

export function fightSetup(state: { team: (AgentConfig | null)[]; enemy: Enemy; fight?: { id: string; option: string | null } | null }) {
  const main = registry.agents[state.team[0]!.agentId]
  const fb = state.fight ? fightBundle(state.fight.id, state.fight.option, main) : null
  if (!fb) return { extra: [] as ExtraBundle[], enemy: state.enemy, fight: null }
  const label = fb.option ? `${fb.fight.name} · ${fb.option.name}` : fb.fight.name
  return {
    extra: [{ from: label, bundle: fb.bundle }] as ExtraBundle[],
    enemy: { ...state.enemy, res: fightRes(fb.fight, main.element) },
    fight: fb,
  }
}
