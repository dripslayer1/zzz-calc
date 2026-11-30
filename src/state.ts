import { useEffect, useState } from 'react'
import { registry } from './data/index.ts'
import type { CondValues } from './engine/calc.ts'
import type { AgentConfig } from './engine/defs.ts'
import type { Build, Enemy, RotationRow } from './engine/types.ts'

export interface AppState {
  version: 1
  team: [AgentConfig, AgentConfig | null, AgentConfig | null]
  builds: Build[]
  rotation: RotationRow[]
  condValues: CondValues
  enemy: Enemy
  /** Chosen endgame fight (Deadly Assault boss / Shiyu room) and Deadly Assault buff. */
  fight?: { id: string; option: string | null } | null
}

let counter = 0
export const newId = (p = 'id') => `${p}-${Date.now().toString(36)}-${(counter++).toString(36)}`

const levels = { basic: 12, dodge: 12, assist: 12, special: 12, chain: 12 }

export function agentConfig(agentId: string, over: Partial<AgentConfig> = {}): AgentConfig {
  const a = registry.agents[agentId]
  const extra = Object.fromEntries((a?.inputs ?? []).map((i) => [i.key, i.default]))
  return {
    agentId,
    mindscape: 0,
    coreLevel: 7,
    skillLevels: { ...levels },
    wengineId: a?.signatureWengine ?? 'other',
    refinement: 1,
    disc4: null,
    disc2: null,
    extra,
    ...over,
  }
}

export function defaultRotation(agentId: string): RotationRow[] {
  return (registry.agents[agentId]?.defaultRotation ?? []).map((r) => ({ ...r, id: newId('row') }))
}

export const emptyBuild = (name: string): Build => ({
  id: newId('build'),
  name,
  stats: { hp: 0, atk: 0, critRate: 0, critDmg: 0, sheerForce: 0, attrDmg: 0, penRatio: 0 },
})

// First visit: a common team and one empty build to fill in from the stat screen.
export function defaultState(): AppState {
  return {
    version: 1,
    team: [
      agentConfig('yidhari', {
        mindscape: 1,
        wengineId: 'grill-owisp',
        refinement: 5,
        disc4: 'yunkui-tales',
      }),
      agentConfig('lycaon', { mindscape: 4, wengineId: 'other', disc4: 'shockstar-disco' }),
      agentConfig('lucia', { wengineId: 'dreamlit-hearth', disc4: 'moonlight-lullaby' }),
    ],
    builds: [emptyBuild('Current build')],
    rotation: defaultRotation('yidhari'),
    condValues: {},
    enemy: { res: 0, def: 953, stunBase: 150 },
  }
}

const KEY = 'zzz-calc:v1'

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaultState()
    const s = JSON.parse(raw) as AppState
    if (s.version !== 1 || !registry.agents[s.team?.[0]?.agentId]) return defaultState()
    // Drop agents / W-Engines that no longer exist (renamed in a data update).
    const RENAMED: Record<string, string> = { 'grill-o-wisp': 'grill-owisp' }
    s.team = s.team.map((c) => {
      if (!c || !registry.agents[c.agentId]) return c && null
      const w = c.wengineId ? (RENAMED[c.wengineId] ?? c.wengineId) : null
      return { ...c, wengineId: w && registry.wengines[w] ? w : 'other' }
    }) as AppState['team']
    if (!s.team[0]) return defaultState()
    // Remove the old example builds (Yidhari numbers from v0.1–v0.6) if they were never edited.
    const EXAMPLE = [20809, 20044, 20156]
    const isExample = (b: Build) => b.name.startsWith('Build ') && EXAMPLE.includes(b.stats.hp)
    if (s.builds.some(isExample)) {
      s.builds = s.builds.filter((b) => !isExample(b))
      if (!s.builds.length) s.builds = [emptyBuild('Current build')]
    }
    return s
  } catch {
    return defaultState()
  }
}

export function usePersistentState() {
  const [state, setState] = useState<AppState>(load)
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state))
  }, [state])
  return [state, setState] as const
}
