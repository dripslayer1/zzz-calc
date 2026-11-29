// Speed check: npm run bench (480 random discs, 10 sets, every 4-piece tried).
import { registry } from '../src/data/index.ts'
import type { AgentConfig } from '../src/engine/defs.ts'
import { SLOT_MAINS, SUB_ROLL_S, SUB_STATS, type Disc, type DiscStat } from '../src/discs/model.ts'
import { prepareSearch } from '../src/optimizer/prepare.ts'
import { search } from '../src/optimizer/search.ts'

const cfg = (agentId: string, over: Partial<AgentConfig> = {}): AgentConfig => ({
  agentId, mindscape: 0, coreLevel: 7, skillLevels: { basic: 12, dodge: 12, assist: 12, special: 12, chain: 12 },
  wengineId: null, refinement: 1, disc4: null, disc2: null, extra: {}, ...over,
})
let seed = 42
const r = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32)
const sets = ['Yunkui Tales', 'Woodpecker Electro', 'Thorned Rose', 'Hormone Punk', 'Branch & Blade Song', 'Polar Metal', 'Puffer Electro', 'Swing Jazz', 'Moonlight Lullaby', 'Shockstar Disco']
const mainValue: Partial<Record<DiscStat, number>> = { hp: 2200, atk: 316, def: 184, critRate: 24, critDmg: 48, hpPct: 30, atkPct: 30, defPct: 48, iceDmg: 30, penRatio: 24, anomalyProficiency: 92, anomalyMastery: 30, impactPct: 18, energyRegenPct: 60 }
const discs: Disc[] = []
for (const set of sets) for (let slot = 1; slot <= 6; slot++) for (let k = 0; k < 8; k++) {
  const mains = SLOT_MAINS[slot].filter((m) => mainValue[m] !== undefined)
  const main = mains[Math.floor(r() * mains.length)]
  const pool = SUB_STATS.filter((s) => s !== main)
  const subs: DiscStat[] = []
  while (subs.length < 4) { const s = pool[Math.floor(r() * pool.length)]; if (!subs.includes(s)) subs.push(s) }
  const rolls = [1, 1, 1, 1]; for (let u = 0; u < 5; u++) rolls[Math.floor(r() * 4)]++
  discs.push({ id: `d${discs.length}`, set, slot, rarity: 'S', level: 15, main: { stat: main, value: mainValue[main]! },
    subs: subs.map((s, i) => ({ stat: s, value: Math.round(SUB_ROLL_S[s]! * rolls[i] * 10) / 10, rolls: rolls[i] })) })
}
const state = {
  team: [cfg('yidhari', { mindscape: 1, wengineId: 'grill-owisp', refinement: 5 }), cfg('lycaon', { mindscape: 4, wengineId: 'other' }), cfg('lucia', { wengineId: 'dreamlit-hearth', disc4: 'moonlight-lullaby' })],
  rotation: registry.agents.yidhari.defaultRotation!.map((x, i) => ({ ...x, id: String(i) })),
  condValues: {}, enemy: { res: 0, def: 953, stunBase: 150 },
}
let t = performance.now()
const input = prepareSearch(state, discs, { fourPiece: 'auto', twoPiece: null, mains: {}, base: { hp: 8497, atk: 859, def: 448, critRate: 19.4, critDmg: 50 }, keep: 5 })
const prep = performance.now() - t
t = performance.now()
const res = search(input)
const secs = (performance.now() - t) / 1000
console.log(`${discs.length} discs, ${input.fourPiece.length} 4-piece options: prepare ${prep.toFixed(0)} ms, search ${secs.toFixed(1)} s`)
const byId = new Map(discs.map((d) => [d.id, d]))
for (const x of res.slice(0, 3)) console.log(Math.round(x.total), x.four || 'no 4pc', x.twos.join('+'), x.discIds.map((id) => byId.get(id!)!.main.stat).join(','))
