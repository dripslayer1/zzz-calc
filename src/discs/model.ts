// Drive Disc data model: what the scanner reads and the inventory stores.

export type DiscStat =
  | 'hp'
  | 'hpPct'
  | 'atk'
  | 'atkPct'
  | 'def'
  | 'defPct'
  | 'critRate'
  | 'critDmg'
  | 'pen'
  | 'penRatio'
  | 'anomalyProficiency'
  | 'anomalyMastery'
  | 'impactPct'
  | 'energyRegenPct'
  | 'physicalDmg'
  | 'fireDmg'
  | 'iceDmg'
  | 'electricDmg'
  | 'etherDmg'
  | 'windDmg'

export interface StatLine {
  stat: DiscStat
  value: number
  /** Substats only: number of rolls (1 + the "+N" shown in game). */
  rolls?: number
}

export interface Disc {
  id: string
  set: string
  slot: number
  rarity: 'S' | 'A' | 'B'
  level: number
  main: StatLine
  subs: StatLine[]
}

export const STAT_LABEL: Record<DiscStat, string> = {
  hp: 'HP',
  hpPct: 'HP%',
  atk: 'ATK',
  atkPct: 'ATK%',
  def: 'DEF',
  defPct: 'DEF%',
  critRate: 'CRIT Rate',
  critDmg: 'CRIT DMG',
  pen: 'PEN',
  penRatio: 'PEN Ratio',
  anomalyProficiency: 'Anomaly Proficiency',
  anomalyMastery: 'Anomaly Mastery%',
  impactPct: 'Impact%',
  energyRegenPct: 'Energy Regen%',
  physicalDmg: 'Physical DMG%',
  fireDmg: 'Fire DMG%',
  iceDmg: 'Ice DMG%',
  electricDmg: 'Electric DMG%',
  etherDmg: 'Ether DMG%',
  windDmg: 'Wind DMG%',
}

/** Stats a percent value belongs to when the game shows the same name for flat and %. */
export const PERCENT_TWIN: Partial<Record<DiscStat, DiscStat>> = {
  hp: 'hpPct',
  atk: 'atkPct',
  def: 'defPct',
}

export const IS_PERCENT = (s: DiscStat) =>
  !['hp', 'atk', 'def', 'pen', 'anomalyProficiency'].includes(s)

const ELEMENT_DMG: DiscStat[] = ['physicalDmg', 'fireDmg', 'iceDmg', 'electricDmg', 'etherDmg', 'windDmg']

/** Main stats each slot can roll. */
export const SLOT_MAINS: Record<number, DiscStat[]> = {
  1: ['hp'],
  2: ['atk'],
  3: ['def'],
  4: ['hpPct', 'atkPct', 'defPct', 'critRate', 'critDmg', 'anomalyProficiency'],
  5: ['hpPct', 'atkPct', 'defPct', 'penRatio', ...ELEMENT_DMG],
  6: ['hpPct', 'atkPct', 'defPct', 'anomalyMastery', 'impactPct', 'energyRegenPct'],
}

export const SUB_STATS: DiscStat[] = [
  'hp',
  'hpPct',
  'atk',
  'atkPct',
  'def',
  'defPct',
  'critRate',
  'critDmg',
  'pen',
  'anomalyProficiency',
]

/** Value of one substat roll on an S-rank disc. */
export const SUB_ROLL_S: Partial<Record<DiscStat, number>> = {
  hp: 112,
  hpPct: 3,
  atk: 19,
  atkPct: 3,
  def: 15,
  defPct: 4.8,
  critRate: 2.4,
  critDmg: 4.8,
  pen: 9,
  anomalyProficiency: 9,
}

/** Max level by rarity. */
export const MAX_LEVEL = { S: 15, A: 12, B: 9 } as const

export const DISC_SETS = [
  'Astral Voice',
  'Branch & Blade Song',
  'Bunny in Wonderland',
  'Chaos Jazz',
  'Chaotic Metal',
  "Dawn's Bloom",
  'Fanged Metal',
  'Feathered Fate',
  'Freedom Blues',
  'Hormone Punk',
  'Inferno Metal',
  'King of the Summit',
  'Moonlight Lullaby',
  'Notes From the Chained',
  "Phaethon's Melody",
  'Polar Metal',
  'Proto Punk',
  'Puffer Electro',
  'Shadow Harmony',
  'Shining Aria',
  'Shockstar Disco',
  'Soul Rock',
  'Swing Jazz',
  'The Sky Ablaze',
  'Thorned Rose',
  'Thunder Metal',
  'White Water Ballad',
  'Woodpecker Electro',
  'Wuthering Salon',
  'Yunkui Tales',
] as const

export const formatStat = (l: StatLine) =>
  `${STAT_LABEL[l.stat].replace('%', '')} ${IS_PERCENT(l.stat) ? `${l.value}%` : l.value.toLocaleString('en-US')}`

/** Same set, slot, main and substats (ignoring id) = probably the same disc scanned twice. */
export const sameDisc = (a: Omit<Disc, 'id'>, b: Omit<Disc, 'id'>) =>
  a.set === b.set &&
  a.slot === b.slot &&
  a.level === b.level &&
  a.main.stat === b.main.stat &&
  a.main.value === b.main.value &&
  a.subs.length === b.subs.length &&
  a.subs.every((s, i) => s.stat === b.subs[i].stat && s.value === b.subs[i].value)
