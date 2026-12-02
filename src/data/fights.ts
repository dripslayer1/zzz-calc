// Current endgame fights: Deadly Assault bosses and Shiyu Defense Critical Node
// (Frontier 5) rooms, with their buffs and weaknesses.
// Source: Game8 Deadly Assault + Critical Node guides, read 2026-11-30 (re-checked 2026-12-02).
// Update every reset (Deadly Assault every other Friday, Shiyu on the 1st / 16th).
import type { AgentDef } from '../engine/defs.ts'
import type { Buff, Condition, Element, Specialty } from '../engine/types.ts'
import { COND } from './conditions.ts'

export interface FightOption {
  id: string
  name: string
  text: string
  buffs: (main: AgentDef) => Buff[]
  conditions?: Condition[]
}

export interface Fight {
  id: string
  mode: 'Deadly Assault' | 'Shiyu Defense'
  name: string
  where: string
  until: string
  weak: Element[]
  resist: Element[]
  /** Enemy mechanics that change damage. */
  buffs: (main: AgentDef) => Buff[]
  conditions?: Condition[]
  /** Pick-one buffs (Deadly Assault). */
  options?: FightOption[]
  /** Mechanics the calculator does not model. */
  notes: string[]
}

const up = (id: string, label: string, def: number): Condition => ({ id, label, kind: 'uptime', default: def })
const stk = (id: string, label: string, max: number, def: number): Condition => ({ id, label, kind: 'stacks', max, default: def })

const forSpecialty = (main: AgentDef, s: Specialty, buffs: Buff[]) => (main.specialty === s ? buffs : [])

/** Deadly Assault: pick one of three buffs before the fight. */
const DA_BUFFS: FightOption[] = [
  {
    id: 'sweeping-frost',
    name: 'Sweeping Frost',
    text: "Wind DMG +30% and ignore 30% Wind RES. Attack agents: CRIT DMG +40%, Basic Attack DMG +50%.",
    buffs: (main) => [
      { id: 'da.frost.wind', source: 'Sweeping Frost', name: 'Wind DMG +30%', target: 'team', onlyElement: 'Wind', effects: [{ stat: 'dmg', value: 30 }] },
      { id: 'da.frost.res', source: 'Sweeping Frost', name: 'Ignore 30% Wind RES', target: 'team', onlyElement: 'Wind', effects: [{ stat: 'resIgnore', value: 30 }] },
      ...forSpecialty(main, 'Attack', [
        { id: 'da.frost.cd', source: 'Sweeping Frost', name: 'Attack agent CRIT DMG +40%', target: 'team', effects: [{ stat: 'critDmg', value: 40 }] },
        { id: 'da.frost.basic', source: 'Sweeping Frost', name: 'Attack agent Basic Attack DMG +50%', target: 'team', skillTypes: ['basic'], effects: [{ stat: 'dmg', value: 50 }] },
      ]),
    ],
  },
  {
    id: 'surging-thunder',
    name: 'Surging Thunder',
    text: 'DEF +10%, Sharp DMG +15%. After EX Special, Special or Ultimate: Electric and Wind DMG +20% for 15s.',
    conditions: [up('da.thunder', 'Surging Thunder: EX / Special / Ultimate in the last 15s', 0.85)],
    buffs: () => [
      { id: 'da.thunder.def', source: 'Surging Thunder', name: 'DEF +10%', target: 'team', effects: [{ stat: 'defPct', value: 10 }] },
      { id: 'da.thunder.sharp', source: 'Surging Thunder', name: 'Sharp DMG +15%', target: 'team', effects: [{ stat: 'sharpDmg', value: 15 }] },
      { id: 'da.thunder.elec', source: 'Surging Thunder', name: 'Electric DMG +20% after EX / Special / Ult', target: 'team', onlyElement: 'Electric', condition: 'da.thunder', effects: [{ stat: 'dmg', value: 20 }] },
      { id: 'da.thunder.wind', source: 'Surging Thunder', name: 'Wind DMG +20% after EX / Special / Ult', target: 'team', onlyElement: 'Wind', condition: 'da.thunder', effects: [{ stat: 'dmg', value: 20 }] },
    ],
  },
  {
    id: 'spirit-zenith',
    name: 'Spirit Zenith',
    text: 'Anomaly agents ATK +10%, Fire / Wind Anomaly Buildup +10%. Anomaly crits: squad Energy, Anomaly DMG +20%.',
    conditions: [up('da.zenith.crit', 'Spirit Zenith: an Anomaly crit happened recently (needs Jane or Phoenix)', 0)],
    buffs: (main) =>
      forSpecialty(main, 'Anomaly', [
        { id: 'da.zenith.atk', source: 'Spirit Zenith', name: 'Anomaly agent ATK +10%', target: 'team', effects: [{ stat: 'atkPct', value: 10 }] },
        { id: 'da.zenith.anomaly', source: 'Spirit Zenith', name: 'Anomaly DMG +20% after an Anomaly crit', target: 'team', skillTypes: ['anomaly'], condition: 'da.zenith.crit',
          effects: [{ stat: 'anomalyDmg', value: 20 }] },
      ]),
  },
]

const DA_UNTIL = 'Nov 20 – Dec 7, 2026'
const SHIYU_UNTIL = 'until Dec 11, 2026'

export const FIGHTS: Fight[] = [
  {
    id: 'da-infernal-revenant',
    mode: 'Deadly Assault',
    name: 'Infernal Revenant',
    where: 'Boss 1',
    until: DA_UNTIL,
    weak: ['Wind', 'Ice'],
    resist: ['Physical'],
    conditions: [
      stk('fight.overheat', 'Overheat stacks on the boss (Chain Parry / Defensive Assists)', 3, 2),
      up('fight.infernal', 'Boss in its Infernal state (takes 30% less Anomaly DMG)', 0.5),
    ],
    buffs: () => [
      { id: 'fight.overheat', source: 'Overheat', name: 'Squad CRIT DMG +25% per stack', target: 'team', condition: 'fight.overheat', effects: [{ stat: 'critDmg', value: 25 }] },
      { id: 'fight.infernal', source: 'Infernal state', name: 'Attribute Anomaly DMG taken -30%', target: 'team', skillTypes: ['anomaly'], condition: 'fight.infernal', effects: [{ stat: 'vuln', value: -30 }] },
    ],
    options: DA_BUFFS,
    notes: [],
  },
  {
    id: 'da-kusarikku',
    mode: 'Deadly Assault',
    name: 'Kusarikku',
    where: 'Boss 2 · Armorer stage',
    until: DA_UNTIL,
    weak: ['Fire', 'Electric'],
    resist: ['Ice'],
    conditions: [stk('fight.exposed', 'Exposed stacks on Kusarikku (Defensive Assist vs Rift Assault: 1, Stun: 2)', 4, 2)],
    buffs: () => [
      { id: 'fight.kusarikku.anomaly', source: 'Kusarikku', name: 'Attribute Anomaly DMG taken -40%', target: 'team', skillTypes: ['anomaly'], effects: [{ stat: 'vuln', value: -40 }] },
      { id: 'fight.exposed', source: 'Exposed', name: 'Laceration DMG taken +10% per stack', target: 'team', condition: 'fight.exposed', effects: [{ stat: 'laceration', value: 10 }] },
    ],
    options: DA_BUFFS,
    notes: ['Exposed is counted as extra Laceration DMG bonus.'],
  },
  {
    id: 'da-scorched-horizon',
    mode: 'Deadly Assault',
    name: 'Phaethon of the Scorched Horizon',
    where: 'Boss 3 · Anomaly stage',
    until: DA_UNTIL,
    weak: ['Ice', 'Wind'],
    resist: ['Physical'],
    conditions: [stk('fight.intoflames', 'Into Flames stacks left on the boss (each Anomaly removes one)', 5, 1)],
    buffs: () => [
      { id: 'fight.intoflames', source: 'Into Flames', name: 'CRIT DMG taken −25% per stack', target: 'team', condition: 'fight.intoflames', effects: [{ stat: 'critDmg', value: -25 }] },
    ],
    options: DA_BUFFS,
    notes: ['Into Flames also raises the boss\'s own DMG; Abloom DMG taken rises as stacks are removed (Abloom not modelled).'],
  },
  {
    id: 'da-girtablullu',
    mode: 'Deadly Assault',
    name: 'Integrated Girtablullu',
    where: 'Adversity Mode',
    until: DA_UNTIL,
    weak: ['Wind', 'Fire'],
    resist: [],
    conditions: [
      up('fight.dissonant', 'Boss in the Dissonant state (10s after 10 Dissonance)', 0.4),
      up('fight.girta.ap', 'Squad inflicted an Attribute Anomaly in the last 10s', 0.8),
    ],
    buffs: () => [
      { id: 'fight.dissonant', source: 'Dissonant state', name: 'CRIT DMG +120% against the boss', target: 'team', condition: 'fight.dissonant', effects: [{ stat: 'critDmg', value: 120 }] },
      { id: 'fight.girta.ap', source: 'Integrated Girtablullu', name: 'Squad Anomaly Proficiency +20 (after inflicting an Anomaly)', target: 'team', condition: 'fight.girta.ap', effects: [{ stat: 'ap', value: 20 }] },
      { id: 'fight.dissonant.anomaly', source: 'Dissonant state', name: 'Anomaly DMG taken +20%', target: 'team', skillTypes: ['anomaly'], condition: 'fight.dissonant', effects: [{ stat: 'vuln', value: 20 }] },
      { id: 'fight.dissonant.sharp', source: 'Dissonant state', name: 'Sharp DMG +65%, Laceration DMG +25%', target: 'team', condition: 'fight.dissonant',
        effects: [{ stat: 'sharpDmg', value: 65 }, { stat: 'laceration', value: 25 }] },
    ],
    options: DA_BUFFS,
    notes: [],
  },
  {
    id: 'shiyu-f5-room1',
    mode: 'Shiyu Defense',
    name: 'Airspace Sentinel',
    where: 'Critical Node · Frontier 5 · Room 1',
    until: SHIYU_UNTIL,
    weak: ['Ice', 'Wind'],
    resist: [],
    conditions: [up('fight.shiyu.ex', 'Used an EX Special in the last 15s', 0.85)],
    buffs: (main) => [
      ...forSpecialty(main, 'Attack', [
        { id: 'shiyu.r1.wind', source: 'Room 1 effect', name: 'Attack agent Wind DMG +30%', target: 'team', onlyElement: 'Wind', effects: [{ stat: 'dmg', value: 30 }] },
        { id: 'shiyu.r1.cd', source: 'Room 1 effect', name: 'Attack agent CRIT DMG +40%', target: 'team', effects: [{ stat: 'critDmg', value: 40 }] },
      ]),
      { id: 'shiyu.r1.res', source: 'Room 1 effect', name: 'Ignore 20% Wind RES after EX Special', target: 'team', onlyElement: 'Wind', condition: 'fight.shiyu.ex', effects: [{ stat: 'resIgnore', value: 20 }] },
    ],
    notes: ['Also: Miasmic Frenzied Maniac, Miasmic Trinox. Weaknesses are the stage\'s recommended attributes.'],
  },
  {
    id: 'shiyu-f5-room2',
    mode: 'Shiyu Defense',
    name: 'Mushussu',
    where: 'Critical Node · Frontier 5 · Room 2',
    until: SHIYU_UNTIL,
    weak: ['Physical', 'Fire'],
    resist: [],
    buffs: (main) => [
      ...forSpecialty(main, 'Armorer', [
        { id: 'shiyu.r2.armorer', source: 'Room 2 effect', name: 'Armorer DEF +15%, Sharp DMG +15%', target: 'team', effects: [{ stat: 'defPct', value: 15 }, { stat: 'sharpDmg', value: 15 }] },
      ]),
      { id: 'shiyu.r2.fire', source: 'Room 2 effect', name: 'Ignore 10% Fire RES', target: 'team', onlyElement: 'Fire', effects: [{ stat: 'resIgnore', value: 10 }] },
      { id: 'shiyu.r2.elec', source: 'Room 2 effect', name: 'Ignore 10% Electric RES', target: 'team', onlyElement: 'Electric', effects: [{ stat: 'resIgnore', value: 10 }] },
    ],
    notes: ['Also: Miasmic Defector. Weaknesses are the recommended attributes.'],
  },
  {
    id: 'shiyu-f5-room3',
    mode: 'Shiyu Defense',
    name: 'Haytor',
    where: 'Critical Node · Frontier 5 · Room 3',
    until: SHIYU_UNTIL,
    weak: ['Fire', 'Ice'],
    resist: [],
    conditions: [COND.etherVeil],
    buffs: () => [
      { id: 'shiyu.r3.atk', source: 'Room 3 effect', name: 'ATK +15% in Ether Veil', target: 'team', condition: COND.etherVeil.id, effects: [{ stat: 'atkPct', value: 15 }] },
      { id: 'shiyu.r3.res', source: 'Room 3 effect', name: 'Ignore 20% Ether RES in Ether Veil', target: 'team', onlyElement: 'Ether', condition: COND.etherVeil.id, effects: [{ stat: 'resIgnore', value: 20 }] },
      { id: 'shiyu.r3.ap', source: 'Room 3 effect', name: 'Anomaly Proficiency +30', target: 'team', effects: [{ stat: 'ap', value: 30 }] },
    ],
    notes: ['Also: Vicious Striker, Greedy Ranger, Ruthless Fiend. Weaknesses are the recommended attributes.'],
  },
]

export const FIGHT_BY_ID = Object.fromEntries(FIGHTS.map((f) => [f.id, f]))

/** Buffs and conditions for the chosen fight (and Deadly Assault buff choice) for this main DPS. */
export function fightBundle(fightId: string | null | undefined, optionId: string | null | undefined, main: AgentDef) {
  const f = fightId ? FIGHT_BY_ID[fightId] : undefined
  if (!f) return null
  const opt = f.options?.find((o) => o.id === optionId)
  const buffs = [...f.buffs(main), ...(opt ? opt.buffs(main) : [])]
  const conditions = [...(f.conditions ?? []), ...(opt?.conditions ?? [])]
  return { fight: f, option: opt, bundle: { buffs, conditions, notes: f.notes } }
}

/** Enemy RES to the main DPS's element: weakness −20%, resistance +20%. */
export function fightRes(f: Fight, element: string) {
  if (f.weak.includes(element)) return -20
  if (f.resist.includes(element)) return 20
  return 0
}
