import type { AgentDef } from '../../engine/defs.ts'
import type { Buff } from '../../engine/types.ts'
import { COND } from '../conditions.ts'

// Source: Prydwen Lycaon page (kit), read 2026-11-28.
// Mindscapes 1-6 only change Lycaon's own Daze / Energy / shield / damage.
export const lycaon: AgentDef = {
  id: 'lycaon',
  name: 'Lycaon',
  rarity: 'S',
  element: 'Ice',
  specialty: 'Stun',
  faction: 'Victoria Housekeeping Co.',
  base: { hp: 8416, atk: 728, def: 606, critRate: 5, critDmg: 50 },
  source: 'https://www.prydwen.gg/zenless/characters/lycaon',
  skills: [],
  kit: (ctx) => {
    const buffs: Buff[] = [
      {
        id: 'lycaon.core.iceRes',
        source: 'Core Passive: Metallic Paws',
        name: 'Enemy Ice RES -25%',
        target: 'team',
        onlyElement: 'Ice',
        condition: COND.lycaonShred.id,
        effects: [{ stat: 'resIgnore', value: 25 }],
      },
      {
        id: 'lycaon.core.otherAttr',
        source: 'Core Passive: Metallic Paws',
        name: 'Enemy takes +30% DMG from non-Ice attributes',
        target: 'team',
        exceptElement: 'Ice',
        condition: COND.lycaonShred.id,
        effects: [{ stat: 'vuln', value: 30 }],
      },
    ]
    const notes: string[] = []
    const others = ctx.team.filter((a) => a.id !== ctx.self.id)
    const active = others.some(
      (a) =>
        a.specialty === 'Anomaly' || a.element === ctx.self.element || a.faction === ctx.self.faction,
    )
    if (active) {
      buffs.push({
        id: 'lycaon.aa.stun',
        source: 'Additional Ability: Elegant Predator',
        name: 'Stun DMG Multiplier +35%',
        target: 'team',
        effects: [{ stat: 'stunMult', value: 35 }],
      })
    } else {
      notes.push('Additional Ability is off: needs an Anomaly, Ice or Victoria Housekeeping teammate.')
    }
    return { buffs, conditions: [COND.lycaonShred], notes }
  },
}
