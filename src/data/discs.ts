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
  // ---- Remaining sets (so every set in the game is known) ----
  {
    id: 'chaotic-metal',
    name: 'Chaotic Metal',
    twoPiece: 'Ether DMG +10%',
    fourPiece: 'CRIT DMG +20%; +5.5% more per stack (max 6) for 8s when the squad triggers Corruption additional DMG.',
    fourBuffs: () => {
      const st = stacks('chaotic.stacks', 'Chaotic Metal Corruption stacks', 6, 0)
      return {
        conditions: [st],
        buffs: [
          { id: 'chaotic', source: 'Chaotic Metal 4pc', name: 'CRIT DMG +20%', target: 'self', effects: [{ stat: 'critDmg', value: 20 }] },
          { id: 'chaotic.stacks', source: 'Chaotic Metal 4pc', name: 'CRIT DMG +5.5% per stack', target: 'self', condition: st.id, effects: [{ stat: 'critDmg', value: 5.5 }] },
        ],
      }
    },
  },
  {
    id: 'the-sky-ablaze',
    name: 'The Sky Ablaze',
    twoPiece: 'Ether DMG +10%',
    fourPiece: 'Ether agents: CRIT DMG +30%. EX Special or Ultimate: ATK +10% for 30s.',
    fourBuffs: (ctx) => ({
      conditions: [COND.afterEx],
      buffs: [
        ...(ctx.self.element === 'Ether'
          ? [{ id: 'skyablaze.cd', source: 'The Sky Ablaze 4pc', name: 'CRIT DMG +30% (Ether agent)', target: 'self' as const, effects: [{ stat: 'critDmg' as const, value: 30 }] }]
          : []),
        { id: 'skyablaze.atk', source: 'The Sky Ablaze 4pc', name: 'ATK +10% after EX / Ultimate', target: 'self', condition: COND.afterEx.id, effects: [{ stat: 'atkPct', value: 10 }] },
      ],
    }),
  },
  {
    id: 'thorned-rose',
    name: 'Thorned Rose',
    twoPiece: 'DEF +16%',
    fourPiece: 'DMG +15%. CRIT Rate +8% / +16% when initial DEF is at least 1,000 / 1,800.',
    fourBuffs: () => {
      const def = { id: 'thorned.def', label: 'Thorned Rose: initial DEF ≥ 1,000 (half) / ≥ 1,800 (full)', kind: 'uptime' as const, default: 0 }
      return {
        conditions: [def],
        buffs: [
          { id: 'thorned', source: 'Thorned Rose 4pc', name: 'DMG +15%', target: 'self', effects: [{ stat: 'dmg', value: 15 }] },
          { id: 'thorned.cr', source: 'Thorned Rose 4pc', name: 'CRIT Rate up to +16% (DEF)', target: 'self', condition: def.id, effects: [{ stat: 'critRate', value: 16 }] },
        ],
      }
    },
  },
  {
    id: 'thunder-metal',
    name: 'Thunder Metal',
    twoPiece: 'Electric DMG +10%',
    fourPiece: 'While an enemy is Shocked: ATK +28%.',
    fourBuffs: () => {
      const shock = { id: 'shocked', label: 'An enemy is Shocked', kind: 'uptime' as const, default: 0.5 }
      return {
        conditions: [shock],
        buffs: [{ id: 'thunder', source: 'Thunder Metal 4pc', name: 'ATK +28% (Shocked enemy)', target: 'self', condition: shock.id, effects: [{ stat: 'atkPct', value: 28 }] }],
      }
    },
  },
  {
    id: 'shining-aria',
    name: 'Shining Aria',
    twoPiece: 'Ether DMG +10%',
    fourPiece: 'Basic Attack hits: Anomaly Proficiency +36. While an enemy is Stunned: DMG +25% for 18s.',
    fourBuffs: () => {
      const st = { id: 'aria.stun', label: 'Shining Aria: an enemy was Stunned in the last 18s', kind: 'uptime' as const, default: 0.6 }
      const ap = { id: 'aria.ap', label: 'Shining Aria: a Basic Attack hit in the last 8s', kind: 'uptime' as const, default: 0.8 }
      return {
        conditions: [st, ap],
        buffs: [
          { id: 'shiningaria', source: 'Shining Aria 4pc', name: 'DMG +25% (after a Stun)', target: 'self', condition: st.id, effects: [{ stat: 'dmg', value: 25 }] },
          { id: 'shiningaria.ap', source: 'Shining Aria 4pc', name: 'Anomaly Proficiency +36 (after a Basic Attack)', target: 'self', condition: ap.id, effects: [{ stat: 'ap', value: 36 }] },
        ],
      }
    },
  },
  {
    id: 'phaethons-melody',
    name: "Phaethon's Melody",
    twoPiece: 'Anomaly Mastery +8%',
    fourPiece: 'Any squad EX Special: Anomaly Proficiency +45; if another agent used it, Ether DMG +25%.',
    fourBuffs: () => {
      const st = { id: 'phaethon', label: "Phaethon's Melody: a teammate used an EX Special (8s)", kind: 'uptime' as const, default: 0.5 }
      const ap = { id: 'phaethon.ap', label: "Phaethon's Melody: any squad EX Special in the last 8s", kind: 'uptime' as const, default: 0.8 }
      return {
        conditions: [st, ap],
        buffs: [
          { id: 'phaethon', source: "Phaethon's Melody 4pc", name: 'Ether DMG +25%', target: 'self', onlyElement: 'Ether', condition: st.id, effects: [{ stat: 'dmg', value: 25 }] },
          { id: 'phaethon.ap', source: "Phaethon's Melody 4pc", name: 'Anomaly Proficiency +45 (any squad EX Special, 8s)', target: 'self', condition: ap.id, effects: [{ stat: 'ap', value: 45 }] },
        ],
      }
    },
  },
  {
    id: 'chaos-jazz',
    name: 'Chaos Jazz',
    twoPiece: 'Anomaly Proficiency +30',
    fourPiece: 'Fire and Electric DMG +15%. Off-field EX Special / Assist DMG +20%.',
    fourBuffs: () => ({
      conditions: [],
      buffs: [
        { id: 'chaosjazz.fire', source: 'Chaos Jazz 4pc', name: 'Fire DMG +15%', target: 'self', onlyElement: 'Fire', effects: [{ stat: 'dmg', value: 15 }] },
        { id: 'chaosjazz.elec', source: 'Chaos Jazz 4pc', name: 'Electric DMG +15%', target: 'self', onlyElement: 'Electric', effects: [{ stat: 'dmg', value: 15 }] },
      ],
    }),
  },
  {
    id: 'astral-voice',
    name: 'Astral Voice',
    twoPiece: 'ATK +10%',
    fourPiece: 'Quick Assist entries give the squad Astral stacks (max 3): the agent entering by Quick Assist deals +8% DMG per stack.',
    fourBuffs: () => {
      const st = stacks('astral.stacks', 'Astral Voice stacks (on Quick Assist entries)', 3, 0)
      return {
        conditions: [st],
        buffs: [{ id: 'astral', source: 'Astral Voice 4pc', name: 'DMG +8% per stack (Quick Assist entry)', target: 'team', condition: st.id, effects: [{ stat: 'dmg', value: 8 }] }],
      }
    },
  },
  {
    id: 'bunny-in-wonderland',
    name: 'Bunny in Wonderland',
    twoPiece: 'HP +10%',
    fourPiece: 'Defense wearer: EX Special or a Defensive / Evasive Assist gives the squad DMG +6% per stack (max 3).',
    fourBuffs: (ctx) =>
      ctx.self.specialty === 'Defense'
        ? (() => {
            const st = stacks('bunny.stacks', 'Bunny in Wonderland stacks', 3, 3)
            return {
              conditions: [st],
              buffs: [{ id: 'bunny', source: 'Bunny in Wonderland 4pc', name: 'Squad DMG +6% per stack', target: 'team' as const, condition: st.id, effects: [{ stat: 'dmg' as const, value: 6 }] }],
            }
          })()
        : { buffs: [], conditions: [], notes: ['Bunny in Wonderland 4pc only works on a Defense agent.'] },
  },
  {
    id: 'feathered-fate',
    name: 'Feathered Fate',
    twoPiece: 'Anomaly Proficiency +30',
    fourPiece: 'On entering the field: Anomaly Proficiency +50; Lumiflux agents also Attribute Anomaly DMG +15% (15s, kept off-field).',
    fourBuffs: () => {
      const st = { id: 'feathered', label: 'Feathered Fate buff (15s after entering the field)', kind: 'uptime' as const, default: 0.9 }
      return {
        conditions: [st],
        buffs: [
          { id: 'feathered.ap', source: 'Feathered Fate 4pc', name: 'Anomaly Proficiency +50', target: 'self', condition: st.id, effects: [{ stat: 'ap', value: 50 }] },
          { id: 'feathered.lumi', source: 'Feathered Fate 4pc', name: 'Lumiflux Attribute Anomaly DMG +15%', target: 'self', onlyElement: 'Lumiflux', skillTypes: ['anomaly'], condition: st.id, effects: [{ stat: 'anomalyDmg', value: 15 }] },
        ],
      }
    },
  },
  { id: 'freedom-blues', name: 'Freedom Blues', twoPiece: 'Anomaly Proficiency +30', fourPiece: 'Lowers enemy Anomaly Buildup RES (not modelled).' },
  {
    id: 'notes-from-the-chained',
    name: 'Notes From the Chained',
    twoPiece: 'Ice DMG +10%',
    fourPiece: 'After Abloom: Anomaly Proficiency +48 (30s). After a Freeze: Attribute Anomaly DMG and Disorder DMG +16% (30s).',
    fourBuffs: () => {
      const ab = { id: 'notes.abloom', label: 'Notes From the Chained: triggered Abloom (30s)', kind: 'uptime' as const, default: 0.5 }
      const fr = { id: 'notes.freeze', label: 'Notes From the Chained: triggered a Freeze (30s)', kind: 'uptime' as const, default: 0.8 }
      return {
        conditions: [ab, fr],
        buffs: [
          { id: 'notes.ap', source: 'Notes From the Chained 4pc', name: 'Anomaly Proficiency +48 (after Abloom)', target: 'self', condition: ab.id, effects: [{ stat: 'ap', value: 48 }] },
          { id: 'notes.dmg', source: 'Notes From the Chained 4pc', name: 'Anomaly / Disorder DMG +16% (after Freeze)', target: 'self', skillTypes: ['anomaly', 'disorder'], condition: fr.id,
            effects: [{ stat: 'anomalyDmg', value: 16 }, { stat: 'disorderDmg', value: 16 }] },
        ],
      }
    },
  },
  { id: 'soul-rock', name: 'Soul Rock', twoPiece: 'DEF +16%', fourPiece: 'Less damage taken (no damage buff).' },
  {
    id: 'wuthering-salon',
    name: 'Wuthering Salon',
    twoPiece: 'Wind DMG +10%',
    fourPiece: 'EX Special: Anomaly Proficiency +25 per stack (max 2, 40s). After triggering Windswept: DMG +18% (40s).',
    fourBuffs: () => {
      const st = { id: 'salon.stacks', label: 'Wuthering Salon AP stacks', kind: 'stacks' as const, max: 2, default: 2 }
      const ws = { id: 'salon.windswept', label: 'Wuthering Salon: triggered Windswept (40s)', kind: 'uptime' as const, default: 0.8 }
      return {
        conditions: [st, ws],
        buffs: [
          { id: 'salon.ap', source: 'Wuthering Salon 4pc', name: 'Anomaly Proficiency +25 per stack', target: 'self', condition: st.id, effects: [{ stat: 'ap', value: 25 }] },
          { id: 'salon.dmg', source: 'Wuthering Salon 4pc', name: 'DMG +18% (after Windswept)', target: 'self', condition: ws.id, effects: [{ stat: 'dmg', value: 18 }] },
        ],
      }
    },
  },
]

export const discs: Record<string, DiscSetDef> = Object.fromEntries(list.map((d) => [d.id, d]))
