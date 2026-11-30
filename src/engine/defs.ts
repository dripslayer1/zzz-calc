import type {
  BuffBundle,
  Element,
  RotationRow,
  Skill,
  SkillGroup,
  Specialty,
} from './types.ts'

/** Settings the user picks for one agent in the team. */
export interface AgentConfig {
  agentId: string
  mindscape: number
  /** Core skill level 1..7 (7 = F). */
  coreLevel: number
  /** Skill levels before Mindscape bonuses (1..12). */
  skillLevels: Record<SkillGroup, number>
  wengineId: string | null
  refinement: number
  disc4: string | null
  disc2: string | null
  /** Agent-specific inputs, e.g. Lucia's initial HP. */
  extra: Record<string, number>
}

/** What a kit / W-Engine / disc set can see when deciding its buffs. */
export interface TeamContext {
  /** The agent who owns this kit / wears this W-Engine or disc set. */
  self: AgentDef
  selfConfig: AgentConfig
  /** True if `self` is the main DPS we are calculating. */
  isMain: boolean
  main: AgentDef
  team: AgentDef[]
}

export interface AgentInput {
  key: string
  label: string
  default: number
  help?: string
}

export interface AgentDef {
  id: string
  name: string
  rarity: 'S' | 'A'
  element: Element
  specialty: Specialty
  faction: string
  /** Level 60 stats incl. core passive bonuses, no gear. */
  base: { hp: number; atk: number; def: number; critRate: number; critDmg: number; ap?: number }
  /** For Rupture agents: Sheer Force = atk * fromAtk + hp * fromHp. */
  sheer?: { fromAtk: number; fromHp: number }
  /**
   * For Armorer agents: all their skill DMG is Sharp DMG (scales on DEF; crits use
   * the Laceration DMG Bonus instead of CRIT DMG). `critDmgToRate`: initial CRIT
   * Rate gained per 1% initial CRIT DMG.
   */
  sharp?: { laceration: number; critDmgToRate: number }
  skills: Skill[]
  inputs?: AgentInput[]
  /** Buffs from the kit (core passive, additional ability, skills, mindscapes). */
  kit: (ctx: TeamContext) => BuffBundle
  defaultRotation?: Omit<RotationRow, 'id'>[]
  /** Shown when this agent is picked as main DPS (e.g. damage types not modelled). */
  mainNote?: string
  signatureWengine?: string
  source: string
}

export interface WEngineDef {
  id: string
  name: string
  rarity: 'S' | 'A' | 'B'
  specialty: Specialty
  baseAtk: number
  advancedStat: string
  passive: string
  /** False when the passive is not modelled (no direct-damage effect, or not coded yet). */
  coded?: boolean
  buffs: (refinement: number, ctx: TeamContext) => BuffBundle
}

export interface DiscSetDef {
  id: string
  name: string
  twoPiece: string
  fourPiece: string
  /** 2-piece bonuses are already on the stat screen, so only the 4-piece needs buffs. */
  fourBuffs?: (ctx: TeamContext) => BuffBundle
}

/** Pick the value for a refinement (1..5) from a 5-entry list. */
export const byRefine = (refinement: number, values: number[]) =>
  values[Math.min(Math.max(refinement, 1), values.length) - 1]

/** Skill level after Mindscape 3 / 5 bonuses. */
export const effectiveSkillLevel = (cfg: AgentConfig, group: SkillGroup) =>
  cfg.skillLevels[group] + (cfg.mindscape >= 3 ? 2 : 0) + (cfg.mindscape >= 5 ? 2 : 0)

export const hasSpecialty = (team: AgentDef[], self: AgentDef, specs: Specialty[]) =>
  team.some((a) => a.id !== self.id && specs.includes(a.specialty))
