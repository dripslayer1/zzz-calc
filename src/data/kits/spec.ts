import type { AgentInput, TeamContext } from '../../engine/defs.ts'
import { effectiveSkillLevel } from '../../engine/defs.ts'
import type { BuffBundle, Condition, Effect, Element, SkillType, Specialty } from '../../engine/types.ts'

/**
 * Compact way to write an agent's buffs. Each entry becomes an engine Buff
 * when its Mindscape / squad requirement is met.
 */
export interface KitBuff {
  /** Unique id. The same id from two agents means "does not stack". */
  id: string
  src: string
  name: string
  target: 'self' | 'team'
  /** Full-strength effects; or a function of the condition value and context. */
  effects: Effect[] | ((v: number, ctx: TeamContext) => Effect[])
  cond?: Condition
  /** Minimum Mindscape. */
  ms?: number
  skillTypes?: SkillType[]
  onlyElement?: Element
  exceptElement?: Element
  onlyStunned?: boolean
  /** Requirement such as an Additional Ability's squad condition. */
  needs?: (ctx: TeamContext) => boolean
  /** Shown when `needs` fails. */
  needsNote?: string
  note?: string
}

export interface KitSpec {
  buffs: KitBuff[]
  inputs?: AgentInput[]
  /** Rupture: Sheer Force from ATK / HP. */
  sheer?: { fromAtk: number; fromHp: number }
}

export function kitFromSpec(spec: KitSpec) {
  return (ctx: TeamContext): BuffBundle => {
    const notes: string[] = []
    const conditions: Condition[] = []
    const buffs = []
    for (const b of spec.buffs) {
      if (b.ms && ctx.selfConfig.mindscape < b.ms) continue
      if (b.needs && !b.needs(ctx)) {
        if (b.needsNote && (ctx.isMain || b.target === 'team')) notes.push(b.needsNote)
        continue
      }
      if (b.cond && !conditions.some((c) => c.id === b.cond!.id)) conditions.push(b.cond)
      const fx = b.effects
      buffs.push({
        id: b.id,
        source: b.src,
        name: b.name,
        target: b.target,
        skillTypes: b.skillTypes,
        onlyElement: b.onlyElement,
        exceptElement: b.exceptElement,
        onlyStunned: b.onlyStunned,
        condition: b.cond?.id,
        effects: typeof fx === 'function' ? (v: number) => fx(v, ctx) : fx,
        note: b.note,
      })
    }
    return { buffs, conditions, notes: [...new Set(notes)] }
  }
}

/* ---- helpers ---- */

export const up = (id: string, label: string, def = 0.8, help?: string): Condition => ({
  id,
  label,
  kind: 'uptime',
  default: def,
  help,
})

export const stk = (id: string, label: string, max: number, def = max): Condition => ({
  id,
  label,
  kind: 'stacks',
  max,
  default: def,
})

export const fx = (stat: Effect['stat'], value: number): Effect => ({ stat, value })

/** Another squad member matches (Additional Ability conditions). */
export function squadHas(
  ctx: TeamContext,
  opts: { specialty?: readonly Specialty[]; sameElement?: boolean; sameFaction?: boolean; element?: readonly Element[]; faction?: readonly string[] },
) {
  return ctx.team.some(
    (a) =>
      a.id !== ctx.self.id &&
      ((opts.specialty?.includes(a.specialty) ?? false) ||
        (opts.sameElement ? a.element === ctx.self.element : false) ||
        (opts.sameFaction ? a.faction === ctx.self.faction : false) ||
        (opts.element?.includes(a.element) ?? false) ||
        (opts.faction?.includes(a.faction) ?? false)),
  )
}

/** Value from a 7-step core passive list (core level 1..7). */
export const core = (ctx: TeamContext, values: number[]) =>
  values[Math.min(Math.max(ctx.selfConfig.coreLevel, 1), values.length) - 1]

/** An agent's own skill level for a group, including M3 / M5 bonuses. */
export const lvl = (ctx: TeamContext, group: 'basic' | 'dodge' | 'assist' | 'special' | 'chain') =>
  effectiveSkillLevel(ctx.selfConfig, group)

/** base + growth per level (skill tables). */
export const atLevel = (base: number, growth: number, level: number) => base + growth * (level - 1)

/** Number input for an agent (e.g. their ATK for an ATK-scaling team buff). */
export const input = (ctx: TeamContext, key: string, def: number) => ctx.selfConfig.extra[key] ?? def
