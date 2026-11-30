import assert from 'node:assert/strict'
import { test } from 'node:test'
import { registry } from './data/index.ts'
import { FIGHTS } from './data/fights.ts'
import { collectBuffs, totalsFor } from './engine/calc.ts'
import type { AgentConfig } from './engine/defs.ts'
import { fightSetup } from './fight.ts'

const cfg = (agentId: string): AgentConfig => ({
  agentId,
  mindscape: 0,
  coreLevel: 7,
  skillLevels: { basic: 12, dodge: 12, assist: 12, special: 12, chain: 12 },
  wengineId: null,
  refinement: 1,
  disc4: null,
  disc2: null,
  extra: {},
})
const enemy = { res: 0, def: 953, stunBase: 150 }

const totals = (main: string, fightId: string, option: string | null, type: 'basic' | 'ex' = 'ex') => {
  const team = [cfg(main), cfg('lycaon'), cfg('lucia')]
  const fs = fightSetup({ team, enemy, fight: { id: fightId, option } })
  const col = collectBuffs(team, registry, fs.extra)
  const el = registry.agents[main].element
  return { fs, t: totalsFor(col, {}, type, el), col }
}

test('weakness / resistance sets the enemy RES', () => {
  assert.equal(totals('yidhari', 'da-infernal-revenant', null).fs.enemy.res, -20) // Ice is weak
  assert.equal(totals('yidhari', 'da-kusarikku', null).fs.enemy.res, 20) // Ice is resisted
  assert.equal(totals('ellen', 'shiyu-f5-room2', null).fs.enemy.res, 0)
})

test('boss mechanic and Deadly Assault buff are added', () => {
  // Infernal Revenant Overheat: +25% CRIT DMG per stack, 2 stacks by default.
  const yid = totals('yidhari', 'da-infernal-revenant', 'sweeping-frost')
  const base = collectBuffs([cfg('yidhari'), cfg('lycaon'), cfg('lucia')], registry)
  const plain = totalsFor(base, {}, 'ex', 'Ice')
  assert.equal(yid.t.critDmg - plain.critDmg, 50)
  // Sweeping Frost: Wind only and Attack-only parts do nothing for Yidhari (Ice Rupture).
  assert.equal(yid.t.dmg - plain.dmg, 0)

  // Severian (Wind Attack) vs Girtablullu with Sweeping Frost, on a Basic Attack.
  const sev = totals('severian', 'da-girtablullu', 'sweeping-frost', 'basic')
  const sevBase = totalsFor(collectBuffs([cfg('severian'), cfg('lycaon'), cfg('lucia')], registry), {}, 'basic', 'Wind')
  assert.equal(sev.t.dmg - sevBase.dmg, 30 + 50) // Wind DMG +30%, Basic Attack +50%
  assert.equal(sev.t.resIgnore - sevBase.resIgnore, 30)
  assert.ok(Math.abs(sev.t.critDmg - sevBase.critDmg - (40 + 120 * 0.4)) < 1e-9) // Attack CD +40, Dissonant 40% up
  assert.equal(sev.fs.enemy.res, -20) // Wind is weak
})

test('every fight works with every buff choice', () => {
  for (const f of FIGHTS)
    for (const opt of [null, ...(f.options?.map((o) => o.id) ?? [])]) {
      const { t } = totals('ellen', f.id, opt)
      for (const v of Object.values(t)) assert.ok(Number.isFinite(v), `${f.id} ${opt}`)
    }
})
