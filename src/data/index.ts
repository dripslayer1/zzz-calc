import type { Registry } from '../engine/calc.ts'
import { lucia } from './agents/lucia.ts'
import { lycaon } from './agents/lycaon.ts'
import { yidhari } from './agents/yidhari.ts'
import { discs } from './discs.ts'
import { wengines } from './wengines.ts'

export const registry: Registry = {
  agents: Object.fromEntries([yidhari, lucia, lycaon].map((a) => [a.id, a])),
  wengines,
  discs,
}

/** Agents that can be the main DPS (have skill data). */
export const mainAgents = Object.values(registry.agents).filter((a) => a.skills.length > 0)
