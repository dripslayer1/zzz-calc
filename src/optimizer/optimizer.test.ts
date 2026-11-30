import assert from 'node:assert/strict'
import { test } from 'node:test'
import { registry } from '../data/index.ts'
import { calcBuild, collectBuffs } from '../engine/calc.ts'
import type { AgentConfig } from '../engine/defs.ts'
import type { RotationRow } from '../engine/types.ts'
import { SLOT_MAINS, SUB_ROLL_S, SUB_STATS, type Disc, type DiscStat } from '../discs/model.ts'
import { buildModel, evaluate } from './fast.ts'
import { prepareSearch, type TeamState } from './prepare.ts'
import { scoreBuild, search, type OptDisc } from './search.ts'
import { accFrom, engineAdvanced, newAcc, screenFrom } from './stats.ts'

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
const yidhari = registry.agents.yidhari
const rotation: RotationRow[] = yidhari.defaultRotation!.map((r, i) => ({ ...r, id: String(i) }))
const state: TeamState = {
  team: [
    cfg('yidhari', { mindscape: 1, wengineId: 'grill-owisp', refinement: 5 }),
    cfg('lycaon', { mindscape: 4, wengineId: 'other', disc4: 'shockstar-disco' }),
    cfg('lucia', { wengineId: 'dreamlit-hearth', disc4: 'moonlight-lullaby', extra: { initialHp: 24000 } }),
  ],
  rotation,
  condValues: {},
  enemy: { res: 0, def: 953, stunBase: 150 },
}

test('W-Engine advanced stat text is read', () => {
  assert.deepEqual(engineAdvanced('HP 25'), { hpPct: 25 })
  assert.deepEqual(engineAdvanced('Crit Rate 24'), { critRate: 24 })
  assert.deepEqual(engineAdvanced('CRIT DMG% 48'), { critDmg: 48 })
  assert.deepEqual(engineAdvanced('Attack 25'), { atkPct: 25 })
  assert.deepEqual(engineAdvanced('Impact 18'), {})
})

test('stat screen from discs: Yidhari Sheer Force = 0.3 ATK + 0.1 HP', () => {
  const a = accFrom({ hpPct: 25, hpFlat: 2200, atkFlat: 316 })
  const s = screenFrom({ hp: 8497, atk: 859 + 624, def: 448, critRate: 19.4, critDmg: 50, element: 'Ice', sheer: { fromAtk: 0.3, fromHp: 0.1 } }, a)
  assert.equal(s.hp, 8497 * 1.25 + 2200)
  assert.equal(s.atk, 1483 + 316)
  assert.ok(Math.abs(s.sheerForce - (0.3 * s.atk + 0.1 * s.hp)) < 1e-9)
})

test('fast evaluator equals the Build Comparer for the same stat screen', () => {
  const team = state.team.map((c, i) => (i === 0 ? { ...c!, disc4: 'yunkui-tales' } : c!))
  const col = collectBuffs(team, registry)
  const model = buildModel(yidhari, team[0], rotation, col, {}, state.enemy)
  const stats = { hp: 20809, atk: 1887, critRate: 60.2, critDmg: 176.4, sheerForce: 2646, attrDmg: 30, penRatio: 0 }
  const fast = evaluate(model, stats)
  const full = calcBuild(yidhari, team[0], { id: 'b', name: 'b', stats }, rotation, col, {}, state.enemy).total
  assert.ok(Math.abs(fast - full) / full < 1e-12, `${fast} vs ${full}`)
})

// --- random inventory, checked against trying every combination ---

function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}

function randomDiscs(seed: number, sets: string[], perSetPerSlot: number): Disc[] {
  const r = rng(seed)
  const out: Disc[] = []
  let n = 0
  const mainValue: Partial<Record<DiscStat, number>> = { hp: 2200, atk: 316, def: 184, critRate: 24, critDmg: 48, hpPct: 30, atkPct: 30, defPct: 48, iceDmg: 30, penRatio: 24, anomalyProficiency: 92, anomalyMastery: 30, impactPct: 18, energyRegenPct: 60 }
  for (const set of sets)
    for (let slot = 1; slot <= 6; slot++)
      for (let k = 0; k < perSetPerSlot; k++) {
        const mains = SLOT_MAINS[slot].filter((m) => mainValue[m] !== undefined)
        const main = mains[Math.floor(r() * mains.length)]
        const pool = SUB_STATS.filter((s) => s !== main)
        const subs: DiscStat[] = []
        while (subs.length < 4) {
          const s = pool[Math.floor(r() * pool.length)]
          if (!subs.includes(s)) subs.push(s)
        }
        const rolls = [1, 1, 1, 1]
        for (let u = 0; u < 5; u++) rolls[Math.floor(r() * 4)]++
        out.push({
          id: `d${n++}`,
          set,
          slot,
          rarity: 'S',
          level: 15,
          main: { stat: main, value: mainValue[main]! },
          subs: subs.map((s, i) => ({ stat: s, value: Math.round(SUB_ROLL_S[s]! * rolls[i] * 10) / 10, rolls: rolls[i] })),
        })
      }
  return out
}

function bruteForce(input: ReturnType<typeof prepareSearch>) {
  const bySlot = [1, 2, 3, 4, 5, 6].map((s) => input.discs.filter((d) => d.slot === s))
  let best = -1
  const picks: OptDisc[] = []
  const walk = (i: number) => {
    if (i === 6) {
      const t = scoreBuild(input, picks).total
      if (t > best) best = t
      return
    }
    for (const d of bySlot[i]) {
      picks[i] = d
      walk(i + 1)
    }
  }
  walk(0)
  return best
}

const base = { hp: 8497, atk: 859, def: 448, critRate: 19.4, critDmg: 50 }

test('search finds the true best build (checked against every combination)', () => {
  for (const seed of [1, 2, 3]) {
    const discs = randomDiscs(seed, ['Yunkui Tales', 'Woodpecker Electro', 'Thorned Rose'], 3)
    const input = prepareSearch(state, discs, { fourPiece: 'auto', twoPiece: null, mains: {}, base, keep: 5 })
    const best = bruteForce(input) // 9^6 = 531,441 builds
    // Small short lists force real pruning; the default sizes must still hit the exact best.
    const tight = search({ ...input, limits: { four: 2, other: 3, two: 1 } })[0].total
    const normal = search(input)[0].total
    assert.ok(Math.abs(normal - best) / best < 1e-12, `seed ${seed}: ${normal} vs best ${best}`)
    assert.ok(tight / best > 0.99, `seed ${seed}: tight short list reached ${((tight / best) * 100).toFixed(2)}%`)
  }
})

test('set rules: 4-piece and required 2-piece are respected', () => {
  const discs = randomDiscs(7, ['Yunkui Tales', 'Woodpecker Electro', 'Hormone Punk'], 3)
  const input = prepareSearch(state, discs, { fourPiece: 'Yunkui Tales', twoPiece: 'Woodpecker Electro', mains: { 4: ['critDmg'] }, base, keep: 5 })
  const res = search(input)
  assert.ok(res.length > 0)
  const byId = new Map(discs.map((d) => [d.id, d]))
  for (const r of res) {
    const picked = r.discIds.map((id) => byId.get(id!)!)
    assert.ok(picked.filter((d) => d.set === 'Yunkui Tales').length >= 4)
    assert.ok(picked.filter((d) => d.set === 'Woodpecker Electro').length >= 2)
    assert.equal(picked[3].main.stat, 'critDmg')
    assert.equal(r.four, 'Yunkui Tales')
  }
})

test('newAcc is all zeros', () => {
  assert.ok(newAcc().every((v) => v === 0))
})

test('inner-loop maths equals the normal maths', async () => {
  const { evaluateRaw } = await import('./fast.ts')
  for (const agentId of ['yidhari', 'ellen', 'miyabi', 'burnice', 'claret']) {
    const t = [cfg(agentId, { disc4: 'woodpecker-electro' }), cfg('lycaon'), cfg('lucia')]
    const a = registry.agents[agentId]
    // Default hits plus an anomaly and a Disorder line, so every damage kind is checked.
    const rot = [
      ...a.defaultRotation!,
      { skillId: 'anomaly', multName: a.skills.find((x) => x.id === 'anomaly')!.multipliers[0].name, count: 2, stunned: true },
      { skillId: 'disorder', multName: 'after Burn', count: 1, stunned: false, seconds: 2.4 },
    ].map((r, i) => ({ ...r, id: String(i) }))
    const model = buildModel(a, t[0], rot, collectBuffs(t, registry), {}, { res: 10, def: 953, stunBase: 150 })
    const s = { hp: 18000, atk: 2900, def: 1900, ap: 310, critRate: 72, critDmg: 160, sheerForce: 0.3 * 2900 + 0.1 * 18000, attrDmg: 30, penRatio: 12, pen: 36 }
    const extra = [{ types: ['basic' as const], dmg: 15 }]
    const ref = evaluate(model, s, extra)
    const raw = evaluateRaw(model, s.hp, s.atk, s.critRate, s.critDmg, s.sheerForce, s.attrDmg, s.penRatio, s.pen, (ty) => (ty === 'basic' ? 15 : 0), s.def, s.ap)
    assert.ok(Math.abs(raw - ref) / ref < 1e-12, `${agentId}: ${raw} vs ${ref}`)
  }
})
