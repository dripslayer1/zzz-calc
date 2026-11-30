// Hand-checked numbers for Anomaly, Disorder and Sharp DMG.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { registry } from '../data/index.ts'
import { screenFrom } from '../optimizer/stats.ts'
import { accFrom } from '../optimizer/stats.ts'
import { disorderValue, hitDamage, lacerationZone, multiplierAt, totalsFor } from './calc.ts'
import type { AgentConfig } from './defs.ts'
import type { StatScreen } from './types.ts'

const none = { buffs: [], conditions: [], notes: [] }
const enemy = { res: 0, def: 953, stunBase: 150 }
const DEF_ZONE = 794 / (794 + 953)
const screen: StatScreen = { hp: 15000, atk: 3000, def: 2000, ap: 200, critRate: 150, critDmg: 100, sheerForce: 0, attrDmg: 30, penRatio: 0 }
const t0 = totalsFor(none, {}, null, 'Fire')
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
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) / b < 1e-12, `${a} vs ${b}`)

test('anomaly multipliers match the wiki table', () => {
  const m = (agent: string, name: string) => multiplierAt(registry.agents[agent], cfg(agent), 'anomaly', name)!.value
  assert.equal(m('burnice', 'Burn (all 20 procs)'), 1000) // 50% x 20
  assert.equal(m('burnice', 'Burn (1 proc)'), 50)
  assert.equal(m('yanagi', 'Shock (all 10 procs)'), 1250) // 125% x 10
  assert.equal(m('vivian', 'Corruption (all 20 procs)'), 1250) // 62.5% x 20
  assert.equal(m('miyabi', 'Shatter'), 500)
  assert.equal(m('jane-doe', 'Assault'), 713)
})

test('Disorder multiplier by time passed', () => {
  const d = (from: string, sec: number) =>
    multiplierAt(registry.agents.burnice, cfg('burnice'), 'disorder', `after ${from}`, sec)!.value
  assert.equal(d('Shock', 3), 450 + 7 * 125) // 1325
  assert.equal(d('Burn', 2.4), 450 + 15 * 50) // floor(7.6 * 2) = 15
  assert.equal(d('Corruption', 0), 450 + 20 * 62.5)
  assert.equal(d('Freeze / Frostbite', 0), 450 + 10 * 7.5)
  assert.equal(d('Assault / Flinch', 9.5), 450) // floor(0.5) = 0
  assert.equal(disorderValue(450, { perStep: 125, steps: 1 }, 12), 450) // past 10s: clamp
})

test('Anomaly DMG = mult x ATK x AP/100 x 2 x DMG% x DEF x RES, no crit', () => {
  const burn = hitDamage({}, 'anomaly', screen, t0, 1000, enemy, false)
  close(burn, 10 * 3000 * 2 * 2 * 1.3 * DEF_ZONE)
  // CRIT does nothing.
  assert.equal(hitDamage({}, 'anomaly', { ...screen, critRate: 0 }, t0, 1000, enemy, false), burn)
  // Anomaly DMG% is its own multiplier; Disorder uses Disorder DMG% instead.
  const t = { ...t0, anomalyDmg: 20, disorderDmg: 50, ap: 40 }
  close(hitDamage({}, 'anomaly', screen, t, 1000, enemy, false), 10 * 3000 * 2.4 * 2 * 1.3 * 1.2 * DEF_ZONE)
  close(hitDamage({}, 'disorder', screen, t, 1325, enemy, true), 13.25 * 3000 * 2.4 * 2 * 1.3 * 1.5 * DEF_ZONE * 1.5)
  // A Rupture agent's anomaly still uses ATK and DEF.
  close(hitDamage({ sheer: { fromAtk: 0.3, fromHp: 0.1 } }, 'anomaly', screen, t0, 500, enemy, false), 5 * 3000 * 2 * 2 * 1.3 * DEF_ZONE)
})

test('Sharp DMG = mult x DEF x Laceration (crit, then excess crit), Sharp DMG zone', () => {
  // 150% CRIT Rate: always crits (x2.75) and 50% chance of a second Laceration (x1.875 on average).
  assert.equal(lacerationZone(1.5, 1.75), 2.75 * 1.875)
  assert.equal(lacerationZone(0.6, 1.75), 1 + 0.6 * 1.75)
  assert.equal(lacerationZone(2.5, 1.75), 2.75 * 2.75) // capped at 200%
  const sharp = { laceration: 175, critDmgToRate: 0.35 }
  const t = { ...t0, laceration: 25, sharpDmg: 15 }
  close(hitDamage({ sharp }, 'ex', screen, t, 100, enemy, false), 1 * 2000 * (3 * (1 + 0.5 * 2)) * 1.15 * 1.3 * DEF_ZONE)
  // CRIT DMG does nothing for Sharp.
  assert.equal(hitDamage({ sharp }, 'ex', { ...screen, critDmg: 300 }, t, 100, enemy, false), hitDamage({ sharp }, 'ex', screen, t, 100, enemy, false))
})

test('Claret in the comparer and optimizer: DEF-based, gear CRIT DMG turns into CRIT Rate', () => {
  const c = registry.agents.claret
  assert.ok(c.sharp)
  const s = screenFrom({ hp: 5651, atk: 626, def: 441 + 431, critRate: 33.8, critDmg: 50, ap: 79, element: 'Electric', critDmgToRate: 0.35 }, accFrom({ critDmg: 20, defPct: 48 }))
  close(s.critRate, 33.8 + 0.35 * 20)
  close(s.def!, 872 * 1.48)
  assert.equal(s.ap, 79)
})

test('kit numbers: Jane Assault crits, Phoenix Sear crits, Velina Windswept bonus', async () => {
  const { collectBuffs } = await import('./calc.ts')
  const solo = (id: string, mates: string[] = []) => collectBuffs([cfg(id), ...mates.map(cfg)], registry)
  // Jane (core F): Assault CRIT Rate 40% + 0.16% per AP, CRIT DMG 50%. At 200 AP: 72% -> x1.36.
  const tj = totalsFor(solo('jane-doe'), {}, 'anomaly', 'Physical')
  close(hitDamage({}, 'anomaly', screen, tj, 713, enemy, false), 7.13 * 3000 * 2 * 2 * 1.3 * (1 + 0.72 * 0.5) * DEF_ZONE)
  // ...but not on her normal hits.
  assert.equal(totalsFor(solo('jane-doe'), {}, 'basic', 'Physical').anomalyCritDmg, 0)
  // Phoenix (core F, Anomaly Mastery 200, Sear up 95%): CRIT Rate (30 + 45 x 0.7) x 0.95, CRIT DMG 25% (+15% with an Anomaly teammate).
  const tp = totalsFor(solo('phoenix'), {}, 'anomaly', 'Fire')
  close(tp.anomalyCritRate, 61.5 * 0.95)
  assert.equal(tp.anomalyCritDmg, 25)
  assert.equal(totalsFor(solo('phoenix', ['jane-doe']), {}, 'anomaly', 'Fire').anomalyCritDmg, 40)
  // Velina with an Anomaly teammate: Windswept DMG +10%.
  assert.equal(totalsFor(solo('velina', ['jane-doe']), {}, 'anomaly', 'Wind').anomalyDmg, 10)
  assert.equal(totalsFor(solo('velina'), {}, 'anomaly', 'Wind').anomalyDmg, 0)
})
