// Run with: npm test   (node runs TypeScript directly)
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { registry } from '../data/index.ts'
import { darkbreakerSheer } from '../data/agents/lucia.ts'
import type { AgentConfig } from './defs.ts'
import { calcBuild, collectBuffs, rankBuilds, totalsFor } from './calc.ts'
import type { Build, RotationRow } from './types.ts'

const levels = { basic: 12, dodge: 12, assist: 12, special: 12, chain: 12 }
const cfg = (agentId: string, over: Partial<AgentConfig> = {}): AgentConfig => ({
  agentId,
  mindscape: 0,
  coreLevel: 7,
  skillLevels: { ...levels },
  wengineId: null,
  refinement: 1,
  disc4: null,
  disc2: null,
  extra: {},
  ...over,
})

// The exact team from the Discord question.
const team = [
  cfg('yidhari', { mindscape: 1, wengineId: 'grill-o-wisp', refinement: 5, disc4: 'yunkui-tales' }),
  cfg('lycaon', { mindscape: 4, wengineId: 'other', disc4: 'shockstar-disco' }),
  cfg('lucia', {
    wengineId: 'dreamlit-hearth',
    disc4: 'moonlight-lullaby',
    extra: { initialHp: 24000 },
  }),
]

const builds: Build[] = [
  { id: 'b1', name: 'Build 1', stats: { hp: 20809, atk: 1887, critRate: 60.2, critDmg: 176.4, sheerForce: 2646, attrDmg: 0, penRatio: 0 } },
  { id: 'b2', name: 'Build 2', stats: { hp: 20044, atk: 1887, critRate: 62.6, critDmg: 181.2, sheerForce: 2570, attrDmg: 0, penRatio: 0 } },
  { id: 'b3', name: 'Build 3', stats: { hp: 20156, atk: 1837, critRate: 57.8, critDmg: 195.6, sheerForce: 2566, attrDmg: 0, penRatio: 0 } },
]

const allOn = (col: ReturnType<typeof collectBuffs>) =>
  Object.fromEntries(col.conditions.map((c) => [c.id, c.kind === 'uptime' ? 1 : (c.max ?? 1)]))

test('Darkbreaker Sheer Force caps at 900 at 24,000 HP', () => {
  assert.equal(darkbreakerSheer(24000), 900)
  assert.equal(darkbreakerSheer(0), 12)
  assert.ok(darkbreakerSheer(30000) === 900)
})

test('team gives +60% CRIT DMG and +36% CRIT Rate with everything up', () => {
  const col = collectBuffs(team, registry)
  const t = totalsFor(col, allOn(col), 'basic', 'Ice')
  assert.equal(t.critDmg, 60) // Yidhari AA 30 + Lucia AA 30
  assert.equal(t.critRate, 36) // Grill R5 24 + Yunkui 12
  assert.equal(t.sheerFlat, 900)
  assert.equal(t.hpPct, 20) // Ether Veil 5 (not stacked twice) + Dreamlit 15
  assert.equal(t.resIgnore, 45) // Lycaon 25 + Yidhari M1 20 (basic)
  assert.equal(t.stunMult, 35)
})

test('one hit matches the hand formula', () => {
  const col = collectBuffs(team, registry)
  const vals = allOn(col)
  const rot: RotationRow[] = [
    { id: 'r', skillId: 'glacial-crush', multName: 'Glacial Crush', count: 1, stunned: false },
  ]
  const enemy = { res: 0, def: 953, stunBase: 150 }
  const r = calcBuild(registry.agents.yidhari, team[0], builds[0], rot, col, vals, enemy)
  const s = builds[0].stats
  const hp = s.hp * 1.2
  const sheer = s.sheerForce + 0.1 * (hp - s.hp) + 900
  const mult = (1007.6 + 91.6 * 11) / 100
  const dmg = 1 + (100 + 10 + 25 + 18) / 100 // core 100, nursery 10, dreamlit 25, moonlight 18
  const sheerZone = 1.1 // Yunkui 3 stacks
  const cr = Math.min(1, (60.2 + 36) / 100)
  const crit = 1 + cr * ((176.4 + 60) / 100)
  const res = 1 + 0.45
  const expected = mult * sheer * dmg * sheerZone * crit * res
  assert.ok(Math.abs(r.total - expected) / expected < 1e-9, `${r.total} vs ${expected}`)
})

test('build 3 wins for this team (default rotation and uptimes)', () => {
  const col = collectBuffs(team, registry)
  const agent = registry.agents.yidhari
  const rot = agent.defaultRotation!.map((r, i) => ({ ...r, id: String(i) }))
  const ranked = rankBuilds(agent, team[0], builds, rot, col, {}, { res: 0, def: 953, stunBase: 150 })
  console.log(ranked.map((r) => `${r.build.name}: ${Math.round(r.total)}`).join(' | '))
  assert.equal(ranked[0].build.id, 'b3')
})
