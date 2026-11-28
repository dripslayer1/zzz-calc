import type { AgentDef } from '../../engine/defs.ts'
import { hasSpecialty } from '../../engine/defs.ts'
import type { Buff } from '../../engine/types.ts'
import { COND } from '../conditions.ts'

// Source: Prydwen Lucia page (kit + review notes), read 2026-11-28.
// Darkbreaker: 12 Sheer Force + 7.4 per 200 initial Max HP, capped at 900 (24,000 HP).
export const darkbreakerSheer = (initialHp: number) =>
  Math.min(900, 12 + 7.4 * Math.floor(Math.max(0, initialHp) / 200))

export const lucia: AgentDef = {
  id: 'lucia',
  name: 'Lucia',
  rarity: 'S',
  element: 'Ether',
  specialty: 'Support',
  faction: 'Spook Shack',
  base: { hp: 8477, atk: 758, def: 594, critRate: 5, critDmg: 50 },
  signatureWengine: 'dreamlit-hearth',
  source: 'https://www.prydwen.gg/zenless/characters/lucia',
  skills: [],
  inputs: [
    {
      key: 'initialHp',
      label: 'Lucia HP (stat screen)',
      default: 22000,
      help: 'Darkbreaker Sheer Force grows with it, max 900 at 24,000 HP.',
    },
  ],
  kit: (ctx) => {
    const cfg = ctx.selfConfig
    const hp = cfg.extra.initialHp ?? 22000
    const buffs: Buff[] = [
      {
        id: 'etherVeil.hp',
        source: 'Core Passive: Lost Nocturne',
        name: 'Max HP +5% (Ether Veil: Wellspring)',
        target: 'team',
        condition: COND.etherVeil.id,
        effects: [{ stat: 'hpPct', value: 5 }],
      },
      {
        id: 'lucia.nursery',
        source: "Core Passive: Dreamer's Nursery Rhyme",
        name: 'DMG +10%',
        target: 'team',
        condition: COND.luciaNursery.id,
        effects: [{ stat: 'dmg', value: 10 }],
      },
      {
        id: 'lucia.darkbreaker',
        source: 'EX Special: Darkbreaker',
        name: `Sheer Force +${Math.round(darkbreakerSheer(hp))} (from ${hp} HP)`,
        target: 'team',
        condition: COND.luciaDarkbreaker.id,
        effects: [{ stat: 'sheerFlat', value: darkbreakerSheer(hp) }],
      },
    ]
    const notes: string[] = []
    if (hasSpecialty(ctx.team, ctx.self, ['Rupture', 'Stun'])) {
      buffs.push({
        id: 'lucia.aa.critDmg',
        source: 'Additional Ability: Ballad of the Long Night',
        name: 'CRIT DMG +30% (Darkbreaker)',
        target: 'team',
        condition: COND.luciaDarkbreaker.id,
        effects: [{ stat: 'critDmg', value: 30 }],
      })
    } else {
      notes.push('Additional Ability is off: needs a Rupture or Stun teammate.')
    }
    if (cfg.mindscape >= 1) {
      buffs.push({
        id: 'lucia.m1',
        source: 'M1',
        name: 'Ignore 18% All-Attribute RES (Nursery Rhyme)',
        target: 'team',
        condition: COND.luciaNursery.id,
        effects: [{ stat: 'resIgnore', value: 18 }],
        note: 'Read as: hits during Nursery Rhyme ignore 18% RES.',
      })
    }
    if (cfg.mindscape >= 2) {
      buffs.push({
        id: 'lucia.m2',
        source: 'M2',
        name: 'Sheer DMG +15% (Darkbreaker in Ether Veil)',
        target: 'team',
        condition: COND.luciaDarkbreaker.id,
        effects: [{ stat: 'sheerDmg', value: 15 }],
      })
    }
    return {
      buffs,
      conditions: [COND.etherVeil, COND.luciaNursery, COND.luciaDarkbreaker],
      notes,
    }
  },
}
