import type { AgentDef } from '../../engine/defs.ts'
import { hasSpecialty } from '../../engine/defs.ts'
import type { Buff, Condition } from '../../engine/types.ts'
import { COND } from '../conditions.ts'

// Source: Prydwen Yidhari page (kit + multipliers), read 2026-11-28.
const CORE_DMG = [50, 58, 66, 74, 82, 90, 100]

export const yidhari: AgentDef = {
  id: 'yidhari',
  name: 'Yidhari',
  rarity: 'S',
  element: 'Ice',
  specialty: 'Rupture',
  faction: 'Spook Shack',
  base: { hp: 8497, atk: 859, def: 448, critRate: 19.4, critDmg: 50 },
  // Rupture: 0.3 x ATK. Core Passive: +0.1 Sheer Force per 1 Max HP.
  sheer: { fromAtk: 0.3, fromHp: 0.1 },
  signatureWengine: 'krakens-cradle',
  source: 'https://www.prydwen.gg/zenless/characters/yidhari',
  skills: [
    {
      id: 'crushing-strike',
      name: 'Basic Attack: Crushing Strike',
      group: 'basic',
      type: 'basic',
      multipliers: [
        { name: '1st-Hit', base: 60.7, growth: 5.6 },
        { name: '2nd-Hit', base: 86, growth: 7.9 },
        { name: '3rd-Hit', base: 207.8, growth: 18.9 },
      ],
    },
    {
      id: 'frostbite-embrace',
      name: 'Basic Attack: Frostbite Embrace',
      group: 'basic',
      type: 'basic',
      multipliers: [
        { name: 'Level-1 Charged Attack', base: 161.4, growth: 14.7 },
        { name: 'Level-2 Charged Attack', base: 254.1, growth: 23.1 },
        { name: 'Level-3 Charged Attack', base: 345.9, growth: 31.5 },
        { name: 'Level-3 Charged Spin DMG', base: 235.8, growth: 21.5 },
      ],
    },
    {
      id: 'frosts-crushing-weight',
      name: "Frost's Crushing Weight",
      group: 'basic',
      type: 'basic',
      multipliers: [{ name: 'Tentacle counter', base: 48.7, growth: 4.5 }],
    },
    {
      id: 'cease-thoughts',
      name: 'Special Attack: Cease Thoughts',
      group: 'special',
      type: 'special',
      multipliers: [{ name: 'Hit', base: 39.6, growth: 3.6 }],
    },
    {
      id: 'frost-coil',
      name: 'EX Special Attack: Frost Coil',
      group: 'special',
      type: 'ex',
      multipliers: [{ name: 'Hit', base: 510.2, growth: 46.4 }],
    },
    {
      id: 'surging-cold',
      name: 'Special Attack: Surging Cold, Crushing Pursuit',
      group: 'special',
      type: 'special',
      multipliers: [{ name: 'Hit', base: 83.7, growth: 7.7 }],
    },
    {
      id: 'glacial-crush',
      name: 'EX Special Attack: Glacial Crush',
      group: 'special',
      type: 'ex',
      multipliers: [
        { name: 'Glacial Crush', base: 1007.6, growth: 91.6 },
        // Additional Ability tentacle: counts as an EX Special Attack.
        { name: 'Icy Tentacle', base: 79.2, growth: 7.2 },
      ],
    },
    {
      id: 'dash',
      name: 'Dash Attack: Frostbloom Impact',
      group: 'dodge',
      type: 'dash',
      multipliers: [{ name: 'Hit', base: 70.5, growth: 6.5 }],
    },
    {
      id: 'counter',
      name: 'Dodge Counter: Icehaul Reverb',
      group: 'dodge',
      type: 'counter',
      multipliers: [{ name: 'Hit', base: 185.3, growth: 16.9 }],
    },
    {
      id: 'chain',
      name: 'Chain Attack: Frostbound Oath',
      group: 'chain',
      type: 'chain',
      multipliers: [{ name: 'Hit', base: 572.7, growth: 52.1 }],
    },
    {
      id: 'ether-veil',
      name: 'Ether Veil: Wellspring',
      group: 'chain',
      type: 'other',
      multipliers: [{ name: 'Activation hit', base: 629.9, growth: 57.3 }],
    },
    {
      id: 'ultimate',
      name: 'Ultimate: Final Act - Crossing the River of Regret',
      group: 'chain',
      type: 'ult',
      multipliers: [{ name: 'Hit', base: 1522.1, growth: 138.4 }],
    },
    {
      id: 'quick-assist',
      name: 'Quick Assist: Frostshock Reinforcement',
      group: 'assist',
      type: 'assist',
      multipliers: [{ name: 'Hit', base: 82.2, growth: 7.5 }],
    },
    {
      id: 'assist-follow-up',
      name: 'Assist Follow-Up: Glacial Onslaught',
      group: 'assist',
      type: 'assist',
      multipliers: [{ name: 'Hit', base: 313.4, growth: 28.5 }],
    },
  ],
  // A starting guess for one stun cycle. Users can edit it.
  defaultRotation: [
    { skillId: 'frostbite-embrace', multName: 'Level-3 Charged Attack', count: 3, stunned: false },
    { skillId: 'frostbite-embrace', multName: 'Level-3 Charged Attack', count: 2, stunned: true },
    { skillId: 'frostbite-embrace', multName: 'Level-3 Charged Spin DMG', count: 3, stunned: false },
    { skillId: 'crushing-strike', multName: '3rd-Hit', count: 2, stunned: false },
    { skillId: 'surging-cold', multName: 'Hit', count: 2, stunned: false },
    { skillId: 'glacial-crush', multName: 'Glacial Crush', count: 1, stunned: false },
    { skillId: 'glacial-crush', multName: 'Glacial Crush', count: 2, stunned: true },
    { skillId: 'glacial-crush', multName: 'Icy Tentacle', count: 2, stunned: true },
    { skillId: 'chain', multName: 'Hit', count: 2, stunned: true },
    { skillId: 'ultimate', multName: 'Hit', count: 1, stunned: true },
    { skillId: 'ether-veil', multName: 'Activation hit', count: 1, stunned: false },
  ],
  kit: (ctx) => {
    const { selfConfig: cfg } = ctx
    const buffs: Buff[] = []
    const conditions: Condition[] = [COND.lowHp, COND.etherVeil]
    const notes: string[] = []

    buffs.push({
      id: 'yidhari.core.dmg',
      source: 'Core Passive: Dreamscape Collection',
      name: `DMG +${CORE_DMG[cfg.coreLevel - 1]}% (max at HP ≤ 50%)`,
      target: 'self',
      condition: COND.lowHp.id,
      effects: [{ stat: 'dmg', value: CORE_DMG[cfg.coreLevel - 1] ?? 50 }],
      note: 'Grows as HP drops; counted at full value while HP ≤ 50%.',
    })

    if (hasSpecialty(ctx.team, ctx.self, ['Stun', 'Support'])) {
      buffs.push({
        id: 'yidhari.aa.critDmg',
        source: 'Additional Ability: Narrative Completion',
        name: 'CRIT DMG +30% while HP ≤ 50%',
        target: 'self',
        condition: COND.lowHp.id,
        effects: [{ stat: 'critDmg', value: 30 }],
      })
    } else {
      notes.push('Additional Ability is off: needs a Stun or Support teammate.')
    }

    buffs.push({
      id: 'etherVeil.hp',
      source: 'Ether Veil: Wellspring',
      name: 'Max HP +5% (squad)',
      target: 'team',
      condition: COND.etherVeil.id,
      effects: [{ stat: 'hpPct', value: 5 }],
    })

    if (cfg.mindscape >= 1) {
      buffs.push({
        id: 'yidhari.m1',
        source: 'M1',
        name: 'Basic Attacks and EX Specials ignore 20% Ice RES',
        target: 'self',
        skillTypes: ['basic', 'ex'],
        effects: [{ stat: 'resIgnore', value: 20 }],
      })
    }
    if (cfg.mindscape >= 2) {
      buffs.push({
        id: 'yidhari.m2',
        source: 'M2',
        name: 'CRIT DMG +40%',
        target: 'self',
        effects: [{ stat: 'critDmg', value: 40 }],
      })
    }
    if (cfg.mindscape >= 4) {
      buffs.push({
        id: 'yidhari.m4',
        source: 'M4',
        name: 'Max HP +5% in Ether Veil',
        target: 'self',
        condition: COND.etherVeil.id,
        effects: [{ stat: 'hpPct', value: 5 }],
      })
    }
    if (cfg.mindscape >= 6) {
      conditions.push(COND.yidhariErudition)
      buffs.push({
        id: 'yidhari.m6',
        source: 'M6',
        name: 'Sheer DMG +25% (Erudition)',
        target: 'self',
        condition: COND.yidhariErudition.id,
        effects: [{ stat: 'sheerDmg', value: 25 }],
      })
    }
    return { buffs, conditions, notes }
  },
}
