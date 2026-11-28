import type { WEngineDef } from '../engine/defs.ts'
import { byRefine } from '../engine/defs.ts'
import { COND, stacks } from './conditions.ts'

// Source: Prydwen W-Engines page, read 2026-11-28.
// Only passives are coded: base ATK and the advanced stat are already on the
// stat screen.
const list: WEngineDef[] = [
  {
    id: 'krakens-cradle',
    name: "Kraken's Cradle",
    rarity: 'S',
    specialty: 'Rupture',
    baseAtk: 713,
    advancedStat: 'HP 30%',
    passive:
      "When HP decreases, Ice Sheer DMG +6/7/8/9/10%, up to 3 stacks, 25s each. At HP ≤ 50%, CRIT Rate +20/23/26/29/32%.",
    buffs: (r) => {
      const st = stacks('kraken.stacks', "Kraken's Cradle stacks", 3, 3)
      return {
        conditions: [st, COND.lowHp],
        buffs: [
          {
            id: 'kraken.sheer',
            source: "Kraken's Cradle",
            name: `Ice Sheer DMG +${byRefine(r, [6, 7, 8, 9, 10])}% per stack`,
            target: 'self',
            onlyElement: 'Ice',
            condition: st.id,
            effects: [{ stat: 'sheerDmg', value: byRefine(r, [6, 7, 8, 9, 10]) }],
          },
          {
            id: 'kraken.cr',
            source: "Kraken's Cradle",
            name: `CRIT Rate +${byRefine(r, [20, 23, 26, 29, 32])}% at HP ≤ 50%`,
            target: 'self',
            condition: COND.lowHp.id,
            effects: [{ stat: 'critRate', value: byRefine(r, [20, 23, 26, 29, 32]) }],
          },
        ],
      }
    },
  },
  {
    id: 'grill-owisp',
    name: "Grill O'Wisp",
    rarity: 'A',
    specialty: 'Rupture',
    baseAtk: 624,
    advancedStat: 'HP 25%',
    passive:
      'Fire DMG +15/17.25/19.5/21.75/24%. When HP decreases, CRIT Rate +15/17.25/19.5/21.75/24% for 5s.',
    buffs: (r) => {
      const v = byRefine(r, [15, 17.25, 19.5, 21.75, 24])
      return {
        conditions: [COND.hpDropped],
        buffs: [
          {
            id: 'grill.fire',
            source: "Grill O'Wisp",
            name: `Fire DMG +${v}%`,
            target: 'self',
            onlyElement: 'Fire',
            effects: [{ stat: 'dmg', value: v }],
          },
          {
            id: 'grill.cr',
            source: "Grill O'Wisp",
            name: `CRIT Rate +${v}% after HP drops`,
            target: 'self',
            condition: COND.hpDropped.id,
            effects: [{ stat: 'critRate', value: v }],
          },
        ],
      }
    },
  },
  {
    id: 'cauldron-of-clarity',
    name: 'Cauldron of Clarity',
    rarity: 'A',
    specialty: 'Rupture',
    baseAtk: 594,
    advancedStat: 'HP 25%',
    passive:
      'EX Special gives 1 stack (max 3, 20s): DMG +4/4.6/5.2/5.8/6.4% each. At 3 stacks, CRIT Rate +6.5/7.5/8.5/9.4/10.4%.',
    buffs: (r) => {
      const st = stacks('cauldron.stacks', 'Cauldron of Clarity stacks', 3, 3)
      const dmg = byRefine(r, [4, 4.6, 5.2, 5.8, 6.4])
      const cr = byRefine(r, [6.5, 7.5, 8.5, 9.4, 10.4])
      return {
        conditions: [st],
        buffs: [
          {
            id: 'cauldron',
            source: 'Cauldron of Clarity',
            name: `DMG +${dmg}% per stack, CRIT Rate +${cr}% at 3`,
            target: 'self',
            condition: st.id,
            effects: (n) => [
              { stat: 'dmg', value: dmg * n },
              { stat: 'critRate', value: n >= 3 ? cr : 0 },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'puzzle-sphere',
    name: 'Puzzle Sphere',
    rarity: 'A',
    specialty: 'Rupture',
    baseAtk: 594,
    advancedStat: 'ATK 25%',
    passive:
      'After an EX Special, CRIT DMG +16/18.4/20.8/23.2/25.6% for 12s. EX Special DMG +20/23/26/29/32% if the target is below 50% HP.',
    buffs: (r) => ({
      conditions: [COND.afterEx, COND.enemyLowHp],
      buffs: [
        {
          id: 'puzzle.cd',
          source: 'Puzzle Sphere',
          name: `CRIT DMG +${byRefine(r, [16, 18.4, 20.8, 23.2, 25.6])}% after EX`,
          target: 'self',
          condition: COND.afterEx.id,
          effects: [{ stat: 'critDmg', value: byRefine(r, [16, 18.4, 20.8, 23.2, 25.6]) }],
        },
        {
          id: 'puzzle.ex',
          source: 'Puzzle Sphere',
          name: `EX Special DMG +${byRefine(r, [20, 23, 26, 29, 32])}% (enemy < 50% HP)`,
          target: 'self',
          skillTypes: ['ex'],
          condition: COND.enemyLowHp.id,
          effects: [{ stat: 'dmg', value: byRefine(r, [20, 23, 26, 29, 32]) }],
        },
      ],
    }),
  },
  {
    id: 'radiowave-journey',
    name: 'Radiowave Journey',
    rarity: 'A',
    specialty: 'Rupture',
    baseAtk: 594,
    advancedStat: 'HP 25%',
    passive:
      'Chain Attack or Ultimate gives 1 stack (max 3, 12s each): Sheer Force +80/92/104/116/128.',
    buffs: (r) => {
      const st = stacks('radiowave.stacks', 'Radiowave Journey stacks (average)', 3, 1)
      return {
        conditions: [st],
        buffs: [
          {
            id: 'radiowave',
            source: 'Radiowave Journey',
            name: `Sheer Force +${byRefine(r, [80, 92, 104, 116, 128])} per stack`,
            target: 'self',
            condition: st.id,
            effects: [{ stat: 'sheerFlat', value: byRefine(r, [80, 92, 104, 116, 128]) }],
          },
        ],
      }
    },
  },
  {
    id: 'dreamlit-hearth',
    name: 'Dreamlit Hearth',
    rarity: 'S',
    specialty: 'Support',
    baseAtk: 713,
    advancedStat: 'HP 30%',
    passive:
      'Activating or extending Ether Veil: squad DMG +25/28.8/32.5/36.3/40% and Max HP +15/17.3/19.5/21.8/24% for 45s.',
    buffs: (r) => ({
      conditions: [COND.etherVeil],
      buffs: [
        {
          id: 'dreamlit.dmg',
          source: 'Dreamlit Hearth',
          name: `Squad DMG +${byRefine(r, [25, 28.8, 32.5, 36.3, 40])}%`,
          target: 'team',
          condition: COND.etherVeil.id,
          effects: [{ stat: 'dmg', value: byRefine(r, [25, 28.8, 32.5, 36.3, 40]) }],
        },
        {
          id: 'dreamlit.hp',
          source: 'Dreamlit Hearth',
          name: `Squad Max HP +${byRefine(r, [15, 17.3, 19.5, 21.8, 24])}%`,
          target: 'team',
          condition: COND.etherVeil.id,
          effects: [{ stat: 'hpPct', value: byRefine(r, [15, 17.3, 19.5, 21.8, 24]) }],
        },
      ],
    }),
  },
  {
    id: 'other',
    name: 'Other (no team buffs)',
    rarity: 'A',
    specialty: 'Stun',
    baseAtk: 0,
    advancedStat: '-',
    passive: 'A W-Engine whose passive does not change the main DPS damage.',
    buffs: () => ({ buffs: [], conditions: [] }),
  },
]

export const handWrittenWengines: Record<string, WEngineDef> = Object.fromEntries(list.map((w) => [w.id, w]))
