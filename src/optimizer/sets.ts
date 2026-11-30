// 2-piece bonuses for every disc set (they go on the stat screen), and the link
// from a set name in the inventory to its 4-piece buffs in the data registry.
import type { SkillType } from '../engine/types.ts'

/** Stat-screen stats the optimizer adds up. % values are percent points. */
export type ScreenKey =
  | 'hpPct'
  | 'hpFlat'
  | 'atkPct'
  | 'atkFlat'
  | 'defPct'
  | 'defFlat'
  | 'critRate'
  | 'critDmg'
  | 'penRatio'
  | 'pen'
  | 'physicalDmg'
  | 'fireDmg'
  | 'iceDmg'
  | 'electricDmg'
  | 'etherDmg'
  | 'windDmg'
  /** Anomaly Proficiency (flat). */
  | 'ap'

export interface TwoPiece {
  stats?: Partial<Record<ScreenKey, number>>
  /** 2-pieces that are a damage bonus for some skill types (not a stat-screen stat). */
  skillDmg?: { types: SkillType[]; dmg: number }
}

/** Source: Prydwen Drive Disk Sets page (2026-11-28). Non-damage 2-pieces are listed empty. */
export const TWO_PIECE: Record<string, TwoPiece> = {
  'Astral Voice': { stats: { atkPct: 10 } },
  'Branch & Blade Song': { stats: { critDmg: 16 } },
  'Bunny in Wonderland': { stats: { hpPct: 10 } },
  'Chaos Jazz': { stats: { ap: 30 } },
  'Chaotic Metal': { stats: { etherDmg: 10 } },
  "Dawn's Bloom": { skillDmg: { types: ['basic'], dmg: 15 } },
  'Fanged Metal': { stats: { physicalDmg: 10 } },
  'Feathered Fate': { stats: { ap: 30 } },
  'Freedom Blues': { stats: { ap: 30 } },
  'Hormone Punk': { stats: { atkPct: 10 } },
  'Inferno Metal': { stats: { fireDmg: 10 } },
  'King of the Summit': {},
  'Moonlight Lullaby': {},
  'Notes From the Chained': { stats: { iceDmg: 10 } },
  "Phaethon's Melody": {},
  'Polar Metal': { stats: { iceDmg: 10 } },
  'Proto Punk': {},
  'Puffer Electro': { stats: { penRatio: 8 } },
  'Shadow Harmony': { skillDmg: { types: ['aftershock', 'dash'], dmg: 15 } },
  'Shining Aria': { stats: { etherDmg: 10 } },
  'Shockstar Disco': {},
  'Soul Rock': { stats: { defPct: 16 } },
  'Swing Jazz': {},
  'The Sky Ablaze': { stats: { etherDmg: 10 } },
  'Thorned Rose': { stats: { defPct: 16 } },
  'Thunder Metal': { stats: { electricDmg: 10 } },
  'White Water Ballad': { stats: { physicalDmg: 10 } },
  'Woodpecker Electro': { stats: { critRate: 8 } },
  'Wuthering Salon': { stats: { windDmg: 10 } },
  'Yunkui Tales': { stats: { hpPct: 10 } },
}

/** Disc set name → id used by the data registry (e.g. "Branch & Blade Song" → "branch-blade-song"). */
export const setId = (name: string) =>
  name
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
