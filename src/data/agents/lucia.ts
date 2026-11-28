import type { AgentDef } from '../../engine/defs.ts'
import { effectiveSkillLevel, hasSpecialty } from '../../engine/defs.ts'
import type { Buff } from '../../engine/types.ts'
import { COND } from '../conditions.ts'

// Source: Prydwen Lucia page (kit + skill tables), read 2026-11-28.
// Darkbreaker: 12 Sheer Force + X per 200 initial Max HP, capped at 24,000 HP.
// X and the cap grow with her EX Special level (skill table: 5.2 + 0.2 / level, cap 636 + 24 / level);
// at level 12 that is 7.4 per 200 HP, max 900.
export const darkbreakerSheer = (initialHp: number, exLevel = 12) =>
  Math.min(
    636 + 24 * (exLevel - 1),
    12 + (5.2 + 0.2 * (exLevel - 1)) * Math.floor(Math.min(Math.max(0, initialHp), 24000) / 200),
  )

const NURSERY = [10, 11.7, 13.3, 15, 16.7, 18.3, 20]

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
    const exLevel = effectiveSkillLevel(cfg, 'special')
    const nursery = NURSERY[Math.min(Math.max(cfg.coreLevel, 1), 7) - 1]
    const sheer = darkbreakerSheer(hp, exLevel)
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
        name: `DMG +${nursery}%`,
        target: 'team',
        condition: COND.luciaNursery.id,
        effects: [{ stat: 'dmg', value: nursery }],
      },
      {
        id: 'lucia.darkbreaker',
        source: 'EX Special: Darkbreaker',
        name: `Sheer Force +${Math.round(sheer)} (from ${hp} HP)`,
        target: 'team',
        condition: COND.luciaDarkbreaker.id,
        effects: [{ stat: 'sheerFlat', value: sheer }],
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
