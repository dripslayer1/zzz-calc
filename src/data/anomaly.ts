// Attribute Anomaly and Disorder "skills" every agent gets in the rotation list.
// Numbers: ZZZ wiki (Damage / Attribute Anomaly pages, read 2026-11-30), except
// Windswept, which is LYNED's number (not confirmed in-game).
import type { Skill } from '../engine/types.ts'

interface AnomalyInfo {
  name: string
  /** One proc / tick, in % of ATK. */
  mult: number
  /** Procs over the full 10s (1 = one-off hit). */
  procs: number
}

export const ANOMALY: Record<string, AnomalyInfo> = {
  Physical: { name: 'Assault', mult: 713, procs: 1 },
  Fire: { name: 'Burn', mult: 50, procs: 20 },
  Electric: { name: 'Shock', mult: 125, procs: 10 },
  Ice: { name: 'Shatter', mult: 500, procs: 1 },
  Ether: { name: 'Corruption', mult: 62.5, procs: 20 },
  Wind: { name: 'Windswept', mult: 1250, procs: 1 },
}

/** Disorder: 450% + floor((10 - seconds passed) * steps) * perStep, by the anomaly it replaces. */
export const DISORDER: { from: string; perStep: number; steps: number }[] = [
  { from: 'Burn', perStep: 50, steps: 2 },
  { from: 'Shock', perStep: 125, steps: 1 },
  { from: 'Corruption', perStep: 62.5, steps: 2 },
  { from: 'Freeze / Frostbite', perStep: 7.5, steps: 1 },
  { from: 'Assault / Flinch', perStep: 7.5, steps: 1 },
]

export function anomalySkills(element: string): Skill[] {
  const a = ANOMALY[element]
  const out: Skill[] = []
  if (a) {
    const multipliers =
      a.procs > 1
        ? [
            { name: `${a.name} (all ${a.procs} procs)`, base: a.mult * a.procs, growth: 0 },
            { name: `${a.name} (1 proc)`, base: a.mult, growth: 0 },
          ]
        : [{ name: a.name, base: a.mult, growth: 0 }]
    out.push({ id: 'anomaly', name: `Anomaly: ${a.name}`, group: 'basic', type: 'anomaly', multipliers })
  }
  out.push({
    id: 'disorder',
    name: 'Disorder',
    group: 'basic',
    type: 'disorder',
    multipliers: DISORDER.map((d) => ({
      name: `after ${d.from}`,
      base: 450,
      growth: 0,
      disorder: { perStep: d.perStep, steps: d.steps },
    })),
  })
  return out
}
