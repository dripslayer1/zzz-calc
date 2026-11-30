// Core types for the damage engine. Data files (agents, W-Engines, disc sets)
// describe buffs with these types; the engine never knows about a specific
// character.

export type Element = 'Ice' | 'Fire' | 'Electric' | 'Ether' | 'Physical' | 'Wind' | 'Lumiflux' | (string & {})
export type Specialty = 'Attack' | 'Stun' | 'Anomaly' | 'Support' | 'Defense' | 'Rupture' | 'Armorer'

/** What kind of attack a hit is. Buffs like "Basic Attack DMG +20%" filter on this. */
export type SkillType =
  | 'basic'
  | 'dash'
  | 'counter'
  | 'special'
  | 'ex'
  | 'chain'
  | 'ult'
  | 'assist'
  | 'aftershock'
  | 'other'
  /** Attribute Anomaly DMG (Assault, Burn, Shock, Shatter, Corruption, Windswept). */
  | 'anomaly'
  /** Disorder DMG. */
  | 'disorder'

/** Skill level groups as shown in game (M3 / M5 add +2 to all of them). */
export type SkillGroup = 'basic' | 'dodge' | 'assist' | 'special' | 'chain'

/**
 * Every stat a buff can change.
 * - hpPct / atkPct: in-combat % buffs, multiplied on the stat-screen (initial) value.
 * - critRate / critDmg / dmg / sheerDmg / ... are in percent points (15 = 15%).
 */
export type StatKey =
  | 'hpPct'
  | 'hpFlat'
  | 'atkPct'
  | 'atkFlat'
  | 'sheerFlat'
  | 'critRate'
  | 'critDmg'
  | 'dmg'
  | 'sheerDmg'
  | 'resIgnore'
  | 'defShred'
  | 'penRatio'
  | 'vuln'
  | 'stunMult'
  /** ATK gained per 1% CRIT Rate (in combat, up to 100%). */
  | 'atkPerCritRate'
  | 'defPct'
  | 'defFlat'
  /** Anomaly Proficiency (flat, in combat). */
  | 'ap'
  /** Attribute Anomaly DMG % (its own multiplier zone; not Disorder). */
  | 'anomalyDmg'
  /** Disorder DMG % (the same zone, for Disorder hits). */
  | 'disorderDmg'
  /** Laceration DMG % (Armorer Sharp DMG crits). */
  | 'laceration'
  /** Sharp DMG % (its own multiplier, like Sheer DMG). */
  | 'sharpDmg'
  /** Anomaly crits (Jane's Assault, Phoenix's Sear): CRIT Rate %, CRIT DMG %, CRIT Rate % per AP. */
  | 'anomalyCritRate'
  | 'anomalyCritDmg'
  | 'anomalyCritPerAp'

export interface Effect {
  stat: StatKey
  value: number
}

/** Who a buff lands on. 'self' buffs from a teammate do nothing for the main DPS. */
export type BuffTarget = 'self' | 'team'

export interface Condition {
  id: string
  label: string
  /** uptime: 0..1 share of the rotation the buff is up. stacks: 0..max. */
  kind: 'uptime' | 'stacks'
  max?: number
  default: number
  help?: string
}

export interface Buff {
  id: string
  source: string
  name: string
  target: BuffTarget
  /** Only hits of these types get it (empty / missing = all hits). */
  skillTypes?: SkillType[]
  /** Only hits of this element get it. */
  onlyElement?: Element
  /** Hits of this element do NOT get it. */
  exceptElement?: Element
  /** Only hits on a Stunned enemy get it. */
  onlyStunned?: boolean
  /** Condition id; its value scales the buff (uptime share or stack count). */
  condition?: string
  /**
   * Effects at full strength. If `condition` is an uptime, values are
   * multiplied by the uptime. For stacks, pass a function of the stack count.
   */
  effects: Effect[] | ((conditionValue: number) => Effect[])
  note?: string
}

export interface Multiplier {
  /** e.g. "Level-3 Charged Attack" */
  name: string
  /** % at skill level 1 */
  base: number
  /** % added per level */
  growth: number
  /**
   * Disorder only: the multiplier depends on the seconds since the old anomaly
   * was applied: base + floor((10 - seconds) * steps) * perStep.
   */
  disorder?: { perStep: number; steps: number }
}

export interface Skill {
  id: string
  name: string
  group: SkillGroup
  /** Default skill type for its hits (a multiplier can override). */
  type: SkillType
  multipliers: (Multiplier & { type?: SkillType })[]
}

export interface StatScreen {
  hp: number
  atk: number
  critRate: number
  critDmg: number
  /** Sheer Force exactly as shown on the stat screen (Rupture agents). */
  sheerForce: number
  /** Attribute DMG% from disc 5 etc. (not on the stat overview). */
  attrDmg: number
  penRatio: number
  /** Flat PEN (disc substats). */
  pen?: number
  /** Anomaly Proficiency (Anomaly / Disorder DMG). */
  ap?: number
  /** DEF (Armorer Sharp DMG scales on it). */
  def?: number
}

export interface Build {
  id: string
  name: string
  stats: StatScreen
}

/** One line of the rotation: a hit (skill + multiplier) done `count` times. */
export interface RotationRow {
  id: string
  skillId: string
  multName: string
  count: number
  stunned: boolean
  /** Disorder lines: seconds since the old anomaly was applied (0-10). */
  seconds?: number
}

export interface Enemy {
  /** Enemy RES to the hit's element in % (0 normal, -20 weak, 20 resist). */
  res: number
  /** Enemy DEF (only used for non-Rupture damage). */
  def: number
  /** Base stun multiplier in % (most enemies 150). */
  stunBase: number
}

/** What a buff source (agent kit, W-Engine, disc set) hands to the engine. */
export interface BuffBundle {
  buffs: Buff[]
  conditions: Condition[]
  /** Short notes shown to the user (e.g. "Additional Ability is off: needs a Stun teammate"). */
  notes?: string[]
}
