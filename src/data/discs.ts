import type { DiscSetDef } from '../engine/defs.ts'
import { COND, stacks } from './conditions.ts'

// Source: Prydwen Drive Disk Sets page, read 2026-11-28.
// 2-piece bonuses are always on the stat screen, so only 4-piece effects are coded.
const list: DiscSetDef[] = [
  {
    id: 'yunkui-tales',
    name: 'Yunkui Tales',
    twoPiece: 'HP +10%',
    fourPiece:
      'EX Special, Chain Attack or Ultimate: CRIT Rate +4% (max 3 stacks, 15s). At 3 stacks, Sheer DMG +10%.',
    fourBuffs: () => {
      const st = stacks('yunkui.stacks', 'Yunkui Tales stacks', 3, 3)
      return {
        conditions: [st],
        buffs: [
          {
            id: 'yunkui',
            source: 'Yunkui Tales 4pc',
            name: 'CRIT Rate +4% per stack, Sheer DMG +10% at 3',
            target: 'self',
            condition: st.id,
            effects: (n) => [
              { stat: 'critRate', value: 4 * n },
              { stat: 'sheerDmg', value: n >= 3 ? 10 : 0 },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'woodpecker-electro',
    name: 'Woodpecker Electro',
    twoPiece: 'CRIT Rate +8%',
    fourPiece:
      'A crit with a Basic Attack, Dodge Counter or EX Special gives ATK +9% for 6s (each skill type counted separately).',
    fourBuffs: () => {
      const st = stacks('woodpecker.stacks', 'Woodpecker Electro ATK stacks (average)', 3, 2)
      return {
        conditions: [st],
        buffs: [
          {
            id: 'woodpecker',
            source: 'Woodpecker Electro 4pc',
            name: 'ATK +9% per stack',
            target: 'self',
            condition: st.id,
            effects: [{ stat: 'atkPct', value: 9 }],
          },
        ],
      }
    },
  },
  {
    id: 'branch-blade-song',
    name: 'Branch & Blade Song',
    twoPiece: 'CRIT DMG +16%',
    fourPiece:
      'Anomaly Mastery ≥ 115: CRIT DMG +30%. When the squad applies Freeze or Shatter: CRIT Rate +12% for 15s.',
    fourBuffs: () => {
      const am = {
        id: 'bnb.am115',
        label: 'Branch & Blade: Anomaly Mastery ≥ 115',
        kind: 'uptime' as const,
        default: 0,
      }
      return {
        conditions: [am, COND.freeze],
        buffs: [
          {
            id: 'bnb.cd',
            source: 'Branch & Blade Song 4pc',
            name: 'CRIT DMG +30% (Anomaly Mastery ≥ 115)',
            target: 'self',
            condition: am.id,
            effects: [{ stat: 'critDmg', value: 30 }],
          },
          {
            id: 'bnb.cr',
            source: 'Branch & Blade Song 4pc',
            name: 'CRIT Rate +12% after Freeze / Shatter',
            target: 'self',
            condition: COND.freeze.id,
            effects: [{ stat: 'critRate', value: 12 }],
          },
        ],
      }
    },
  },
  {
    id: 'white-water-ballad',
    name: 'White Water Ballad',
    twoPiece: 'Physical DMG +10%',
    fourPiece:
      'Inside any Ether Veil: CRIT Rate +10%. Attack agents also get CRIT Rate +10% and ATK +10% for 30s when activating / extending an Ether Veil.',
    fourBuffs: (ctx) => ({
      conditions: [COND.etherVeil],
      buffs: [
        {
          id: 'wwb.cr',
          source: 'White Water Ballad 4pc',
          name: 'CRIT Rate +10% in Ether Veil',
          target: 'self',
          condition: COND.etherVeil.id,
          effects: [{ stat: 'critRate', value: 10 }],
        },
        ...(ctx.self.specialty === 'Attack'
          ? [
              {
                id: 'wwb.attack',
                source: 'White Water Ballad 4pc',
                name: 'Attack agent: CRIT Rate +10%, ATK +10%',
                target: 'self' as const,
                condition: COND.etherVeil.id,
                effects: [
                  { stat: 'critRate' as const, value: 10 },
                  { stat: 'atkPct' as const, value: 10 },
                ],
              },
            ]
          : []),
      ],
    }),
  },
  {
    id: 'polar-metal',
    name: 'Polar Metal',
    twoPiece: 'Ice DMG +10%',
    fourPiece: 'Basic Attack and Dash Attack DMG +20%; +20% more for 12s after Freeze / Shatter.',
    fourBuffs: () => ({
      conditions: [COND.freeze],
      buffs: [
        {
          id: 'polar',
          source: 'Polar Metal 4pc',
          name: 'Basic / Dash DMG +20%',
          target: 'self',
          skillTypes: ['basic', 'dash'],
          effects: [{ stat: 'dmg', value: 20 }],
        },
        {
          id: 'polar.freeze',
          source: 'Polar Metal 4pc',
          name: 'Basic / Dash DMG +20% more after Freeze / Shatter',
          target: 'self',
          skillTypes: ['basic', 'dash'],
          condition: COND.freeze.id,
          effects: [{ stat: 'dmg', value: 20 }],
        },
      ],
    }),
  },
  {
    id: 'puffer-electro',
    name: 'Puffer Electro',
    twoPiece: 'PEN Ratio +8%',
    fourPiece: 'Ultimate DMG +20%. Using an Ultimate: ATK +15% for 12s.',
    fourBuffs: () => ({
      conditions: [COND.afterUlt],
      buffs: [
        {
          id: 'puffer.ult',
          source: 'Puffer Electro 4pc',
          name: 'Ultimate DMG +20%',
          target: 'self',
          skillTypes: ['ult'],
          effects: [{ stat: 'dmg', value: 20 }],
        },
        {
          id: 'puffer.atk',
          source: 'Puffer Electro 4pc',
          name: 'ATK +15% after Ultimate',
          target: 'self',
          condition: COND.afterUlt.id,
          effects: [{ stat: 'atkPct', value: 15 }],
        },
      ],
    }),
  },
  {
    id: 'hormone-punk',
    name: 'Hormone Punk',
    twoPiece: 'ATK +10%',
    fourPiece: 'Entering combat or switching in: ATK +25% for 10s (once every 20s).',
    fourBuffs: () => ({
      conditions: [COND.switchedIn],
      buffs: [
        {
          id: 'hormone',
          source: 'Hormone Punk 4pc',
          name: 'ATK +25% after switching in',
          target: 'self',
          condition: COND.switchedIn.id,
          effects: [{ stat: 'atkPct', value: 25 }],
        },
      ],
    }),
  },
  {
    id: 'shadow-harmony',
    name: 'Shadow Harmony',
    twoPiece: 'Aftershock and Dash Attack DMG +15%',
    fourPiece:
      'Aftershock / Dash Attack hits of your attribute give 1 stack (max 3, 15s): ATK +4% and CRIT Rate +4% each.',
    fourBuffs: () => {
      const st = stacks('shadow.stacks', 'Shadow Harmony stacks', 3, 3)
      return {
        conditions: [st],
        buffs: [
          {
            id: 'shadow',
            source: 'Shadow Harmony 4pc',
            name: 'ATK +4% and CRIT Rate +4% per stack',
            target: 'self',
            condition: st.id,
            effects: [
              { stat: 'atkPct', value: 4 },
              { stat: 'critRate', value: 4 },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'inferno-metal',
    name: 'Inferno Metal',
    twoPiece: 'Fire DMG +10%',
    fourPiece: 'Hitting a Burning enemy: CRIT Rate +28% for 8s.',
    fourBuffs: () => ({
      conditions: [COND.burning],
      buffs: [
        {
          id: 'inferno',
          source: 'Inferno Metal 4pc',
          name: 'CRIT Rate +28% vs Burning',
          target: 'self',
          condition: COND.burning.id,
          effects: [{ stat: 'critRate', value: 28 }],
        },
      ],
    }),
  },
  {
    id: 'fanged-metal',
    name: 'Fanged Metal',
    twoPiece: 'Physical DMG +10%',
    fourPiece: 'When the squad inflicts Assault: DMG +35% to that target for 12s.',
    fourBuffs: () => ({
      conditions: [COND.assault],
      buffs: [
        {
          id: 'fanged',
          source: 'Fanged Metal 4pc',
          name: 'DMG +35% after Assault',
          target: 'self',
          condition: COND.assault.id,
          effects: [{ stat: 'dmg', value: 35 }],
        },
      ],
    }),
  },
  {
    id: 'dawns-bloom',
    name: "Dawn's Bloom",
    twoPiece: 'Basic Attack DMG +15%',
    fourPiece:
      'Basic Attack DMG +20%. Attack agents: +20% more for 25s after EX Special or Ultimate.',
    fourBuffs: (ctx) => ({
      conditions: ctx.self.specialty === 'Attack' ? [COND.afterEx] : [],
      buffs: [
        {
          id: 'dawn',
          source: "Dawn's Bloom 4pc",
          name: 'Basic Attack DMG +20%',
          target: 'self',
          skillTypes: ['basic'],
          effects: [{ stat: 'dmg', value: 20 }],
        },
        ...(ctx.self.specialty === 'Attack'
          ? [
              {
                id: 'dawn.attack',
                source: "Dawn's Bloom 4pc",
                name: 'Basic Attack DMG +20% more',
                target: 'self' as const,
                skillTypes: ['basic' as const],
                condition: COND.afterEx.id,
                effects: [{ stat: 'dmg' as const, value: 20 }],
              },
            ]
          : []),
      ],
    }),
  },
  // ---- Team sets (worn by teammates) ----
  {
    id: 'moonlight-lullaby',
    name: 'Moonlight Lullaby',
    twoPiece: 'Energy Regen +20%',
    fourPiece: 'Support wearer uses EX Special or Ultimate: squad DMG +18% for 25s.',
    fourBuffs: (ctx) =>
      ctx.self.specialty === 'Support'
        ? {
            conditions: [COND.supportEx],
            buffs: [
              {
                id: 'moonlight',
                source: 'Moonlight Lullaby 4pc',
                name: 'Squad DMG +18%',
                target: 'team',
                condition: COND.supportEx.id,
                effects: [{ stat: 'dmg', value: 18 }],
              },
            ],
          }
        : { buffs: [], conditions: [], notes: ['Moonlight Lullaby 4pc only works on a Support.'] },
  },
  {
    id: 'king-of-the-summit',
    name: 'King of the Summit',
    twoPiece: 'Daze +6%',
    fourPiece:
      'Stun wearer uses EX Special or Chain Attack: squad CRIT DMG +15% for 15s, +15% more if the wearer has ≥ 50% CRIT Rate.',
    fourBuffs: (ctx) => {
      if (ctx.self.specialty !== 'Stun')
        return { buffs: [], conditions: [], notes: ['King of the Summit 4pc only works on a Stun.'] }
      const cr50 = {
        id: 'kots.cr50',
        label: 'King of the Summit wearer has ≥ 50% CRIT Rate',
        kind: 'uptime' as const,
        default: 0,
      }
      return {
        conditions: [COND.stunnerEx, cr50],
        buffs: [
          {
            id: 'kots',
            source: 'King of the Summit 4pc',
            name: 'Squad CRIT DMG +15%',
            target: 'team',
            condition: COND.stunnerEx.id,
            effects: [{ stat: 'critDmg', value: 15 }],
          },
          {
            id: 'kots.cr50buff',
            source: 'King of the Summit 4pc',
            name: 'Squad CRIT DMG +15% more (wearer CRIT Rate ≥ 50%)',
            target: 'team',
            condition: cr50.id,
            effects: [{ stat: 'critDmg', value: 15 }],
          },
        ],
      }
    },
  },
  {
    id: 'swing-jazz',
    name: 'Swing Jazz',
    twoPiece: 'Energy Regen +20%',
    fourPiece: 'Chain Attack or Ultimate: squad DMG +15% for 12s.',
    fourBuffs: () => ({
      conditions: [COND.chainOrUlt],
      buffs: [
        {
          id: 'swingJazz',
          source: 'Swing Jazz 4pc',
          name: 'Squad DMG +15%',
          target: 'team',
          condition: COND.chainOrUlt.id,
          effects: [{ stat: 'dmg', value: 15 }],
        },
      ],
    }),
  },
  {
    id: 'proto-punk',
    name: 'Proto Punk',
    twoPiece: 'Shield +15%',
    fourPiece: 'Defensive or Evasive Assist: squad DMG +15% for 10s.',
    fourBuffs: () => ({
      conditions: [COND.defensiveAssist],
      buffs: [
        {
          id: 'protoPunk',
          source: 'Proto Punk 4pc',
          name: 'Squad DMG +15%',
          target: 'team',
          condition: COND.defensiveAssist.id,
          effects: [{ stat: 'dmg', value: 15 }],
        },
      ],
    }),
  },
  {
    id: 'shockstar-disco',
    name: 'Shockstar Disco',
    twoPiece: 'Impact +6%',
    fourPiece: 'More Daze from Basic Attacks, Dash Attacks and Dodge Counters (no damage buff).',
  },
]

export const discs: Record<string, DiscSetDef> = Object.fromEntries(list.map((d) => [d.id, d]))
