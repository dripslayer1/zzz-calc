// Agent buffs, Seed → Zhu Yuan. Source: Prydwen kit texts (2026-11-28).
// Yidhari, Lucia and Lycaon live in ../agents/ (hand-written, with full skills).
import type { TeamContext } from '../../engine/defs.ts'
import { COND } from '../conditions.ts'
import type { KitSpec } from './spec.ts'
import { core, fx, input, squadHas, stk, up } from './spec.ts'

const ms = (c: TeamContext, n: number) => c.selfConfig.mindscape >= n
const others = (c: TeamContext) => c.team.filter((a) => a.id !== c.self.id)

export const batch4: Record<string, KitSpec> = {
  seed: {
    buffs: [
      { id: 'seed.core', src: 'Core Passive: Onslaught / Direct Strike', name: 'ATK and CRIT DMG (Seed and her Vanguard)', target: 'team',
        needs: (c) => (c.isMain ? squadHas(c, { specialty: ['Attack'] }) : c.main.specialty === 'Attack'),
        needsNote: 'Seed needs another Attack agent as her Vanguard.',
        cond: up('seed.onslaught', 'Onslaught / Direct Strike (40s)', 0.9),
        effects: (v, c) => [
          fx('atkFlat', core(c, [100, 225, 350, 475, 600, 725, 1000]) * v),
          fx('critDmg', core(c, [15, 17.5, 20, 22.5, 25, 27.5, 30]) * v),
        ] },
      { id: 'seed.besiege', src: 'Core Passive: Besiege', name: 'DMG (both buffs up)', target: 'team',
        needs: (c) => (c.isMain ? squadHas(c, { specialty: ['Attack'] }) : c.main.specialty === 'Attack'),
        cond: up('seed.besiege', 'Besiege (both Onslaught and Direct Strike)', 0.85),
        effects: (v, c) => [fx('dmg', core(c, [12.5, 14.6, 16.7, 18.8, 20.8, 22.9, 25]) * v)] },
      { id: 'seed.aa', src: 'Additional Ability', name: 'Falling Petals / Ultimate DMG +30%, ignore 25% Electric RES', target: 'self',
        skillTypes: ['basic', 'ult'], needs: (c) => squadHas(c, { specialty: ['Attack'] }),
        effects: [fx('dmg', 30), fx('resIgnore', 25)] },
      { id: 'seed.m2', src: 'M2', name: 'Besiege agents ignore 20% DEF', target: 'team', ms: 2,
        needs: (c) => (c.isMain ? squadHas(c, { specialty: ['Attack'] }) : c.main.specialty === 'Attack'),
        cond: up('seed.besiege', 'Besiege (both Onslaught and Direct Strike)', 0.85), effects: [fx('defShred', 20)] },
      { id: 'seed.m4', src: 'M4', name: 'Ultimate DMG +20%', target: 'self', ms: 4, skillTypes: ['ult'], effects: [fx('dmg', 20)] },
      { id: 'seed.m6', src: 'M6', name: 'CRIT DMG +50%', target: 'self', ms: 6, effects: [fx('critDmg', 50)] },
    ],
  },

  seth: {
    buffs: [
      { id: 'seth.core.ap', src: 'Core Passive: Shield of Firm Resolve', name: 'Anomaly Proficiency while shielded', target: 'team',
        cond: up('seth.shield', 'Shield of Firm Resolve (25s, +10s at M1)', 0.7),
        effects: (v, c) => [fx('ap', core(c, [50, 62, 75, 85, 90, 95, 100]) * v)] },
    ],
  },

  severian: {
    buffs: [
      { id: 'severian.core', src: 'Core Passive', name: 'CRIT DMG and DMG', target: 'self',
        effects: (_v, c) => {
          const wind = others(c).some((a) => a.element === 'Wind')
          return [
            fx('critDmg', core(c, [30, 35, 40, 45, 50, 55, 60])),
            fx('dmg', core(c, [12.5, 14.6, 16.7, 18.8, 20.8, 22.9, 25]) + (wind ? core(c, [15, 17.5, 20, 22.5, 25, 27.5, 30]) : 0)),
          ]
        } },
      { id: 'severian.aa', src: 'Additional Ability', name: 'ATK +8.5 per 1% CRIT Rate', target: 'self',
        needs: (c) => squadHas(c, { specialty: ['Support', 'Stun'], sameFaction: true }),
        needsNote: 'Additional Ability needs a Support or Stun teammate.', effects: [fx('atkPerCritRate', 8.5)] },
      { id: 'severian.m1', src: 'M1', name: 'Ignore 15% Wind RES', target: 'self', ms: 1, effects: [fx('resIgnore', 15)] },
      { id: 'severian.m2', src: 'M2', name: 'PEN Ratio +20%', target: 'self', ms: 2,
        cond: up('severian.m2', 'Severian M2 (25s after Perfect Dodge)', 0.8), effects: [fx('penRatio', 20)] },
      { id: 'severian.m4', src: 'M4', name: 'ATK +10% after switching in', target: 'self', ms: 4,
        cond: up('severian.m4', 'Severian M4 (30s)', 0.8), effects: [fx('atkPct', 10)] },
    ],
  },

  sigrid: {
    buffs: [
      { id: 'sigrid.core.cr', src: 'Core Passive: Aerial Patrol Spear', name: 'CRIT Rate', target: 'self',
        cond: up('sigrid.patrol', 'Aerial Patrol Spear', 0.9),
        effects: (v, c) => [fx('critRate', core(c, [33, 39, 44, 50, 55, 61, 66]) * v)] },
      { id: 'sigrid.core.stun', src: 'Core Passive', name: 'Stun DMG Multiplier +20% (her hits)', target: 'self',
        cond: up('sigrid.patrol', 'Aerial Patrol Spear', 0.9), effects: [fx('stunMult', 20)] },
      { id: 'sigrid.aa.atk', src: 'Additional Ability', name: 'ATK +840', target: 'self',
        needs: (c) => squadHas(c, { specialty: ['Support', 'Stun'] }), needsNote: 'Additional Ability needs a Support or Stun teammate.',
        effects: [fx('atkFlat', 840)] },
      { id: 'sigrid.aa.dmg', src: 'Additional Ability', name: 'DMG +15% vs Contamination', target: 'self',
        needs: (c) => squadHas(c, { specialty: ['Support', 'Stun'] }),
        cond: up('sigrid.contam', 'Enemy in Contamination', 0.5), effects: [fx('dmg', 15)] },
      { id: 'sigrid.tempered', src: 'Chain Attack: Tempered', name: 'Converging Spear DMG +20%', target: 'self', skillTypes: ['basic'],
        cond: up('sigrid.tempered', 'Tempered (50s after Chain Attack)', 0.9), effects: [fx('dmg', 20)] },
      { id: 'sigrid.m1', src: 'M1', name: 'ATK +25%', target: 'self', ms: 1, effects: [fx('atkPct', 25)] },
      { id: 'sigrid.m2', src: 'M2', name: 'PEN Ratio +24% (spear attacks)', target: 'self', ms: 2, effects: [fx('penRatio', 24)] },
      { id: 'sigrid.m4', src: 'M4', name: 'DMG +18%', target: 'self', ms: 4,
        cond: up('sigrid.patrol', 'Aerial Patrol Spear', 0.9), effects: [fx('dmg', 18)] },
    ],
  },

  'soldier-11': {
    buffs: [
      { id: 's11.core', src: 'Core Passive: Fire Suppression', name: 'Basic / Dash DMG', target: 'self', skillTypes: ['basic', 'dash'],
        cond: up('s11.fs', 'Fire Suppression active', 0.9),
        effects: (v, c) => [fx('dmg', core(c, [35, 40.8, 46.6, 52.5, 58.3, 64.1, 70]) * v)] },
      { id: 's11.aa', src: 'Additional Ability', name: 'Fire DMG +10%', target: 'self',
        needs: (c) => squadHas(c, { sameElement: true, sameFaction: true }),
        needsNote: 'Additional Ability needs a Fire or OBOLS teammate.', effects: [fx('dmg', 10)] },
      { id: 's11.aa.stun', src: 'Additional Ability', name: 'Fire DMG +22.5% more vs Stunned', target: 'self', onlyStunned: true,
        needs: (c) => squadHas(c, { sameElement: true, sameFaction: true }), effects: [fx('dmg', 22.5)] },
      { id: 's11.m2', src: 'M2', name: 'Basic / Dash / Counter DMG +3% per stack', target: 'self', ms: 2,
        skillTypes: ['basic', 'dash', 'counter'], cond: stk('s11.m2', 'Soldier 11 M2 stacks', 12, 12), effects: [fx('dmg', 3)] },
      { id: 's11.m6', src: 'M6', name: 'Ignore 25% Fire RES (Charge)', target: 'self', ms: 6,
        cond: up('s11.m6', 'Soldier 11 M6 Charge stacks left', 0.7), effects: [fx('resIgnore', 25)] },
    ],
  },

  soukaku: {
    inputs: [{ key: 'atk', label: 'Soukaku ATK (stat screen)', default: 2400, help: 'Fly the Flag gives up to 40% of this (max 1,000).' }],
    buffs: [
      { id: 'soukaku.core', src: 'Core Passive: Fly the Flag', name: 'ATK + (passed on Quick Assist / Chain)', target: 'team',
        cond: up('soukaku.flag', 'Fly the Flag buff (22s, Vortex consumed)', 0.85),
        effects: (v, c) => [fx('atkFlat', Math.min(1000, (input(c, 'atk', 2400) * core(c, [10, 12.5, 15, 17, 18, 19, 20]) * 2) / 100) * v)] },
      { id: 'soukaku.aa', src: 'Additional Ability', name: 'Squad Ice DMG +20%', target: 'team', onlyElement: 'Ice',
        needs: (c) => squadHas(c, { sameElement: true, sameFaction: true }),
        needsNote: 'Additional Ability needs an Ice or Section 6 teammate.',
        cond: up('soukaku.flag', 'Fly the Flag buff (22s, Vortex consumed)', 0.85), effects: [fx('dmg', 20)] },
      { id: 'soukaku.m4', src: 'M4', name: 'Enemy Ice RES -10%', target: 'team', ms: 4, onlyElement: 'Ice',
        cond: up('soukaku.m4', 'Soukaku M4 debuff (8s)', 0.4), effects: [fx('resIgnore', 10)] },
    ],
  },

  sunna: {
    inputs: [{ key: 'atk', label: 'Sunna ATK (stat screen)', default: 3500, help: 'Buff is 30% of this, max 1,050.' }],
    buffs: [
      { id: 'sunna.core', src: 'Core Passive: Angelic Chord-ination', name: 'ATK + 30% of Sunna ATK', target: 'team',
        cond: up('sunna.chord', 'Angelic Chord-ination', 0.9),
        effects: (v, c) => [fx('atkFlat', Math.min(core(c, [525, 615, 705, 795, 885, 975, 1050]), 0.3 * input(c, 'atk', 3500)) * v)] },
      { id: 'sunna.aa', src: 'Additional Ability', name: 'Stun DMG Multiplier +30%', target: 'team',
        needs: (c) => squadHas(c, { specialty: ['Attack'], sameFaction: true }),
        needsNote: 'Additional Ability needs an Attack or Angels of Delusion teammate.',
        cond: up('delusion.veil', 'Ether Veil: Delusion Reprise (30s)', 0.6), effects: [fx('stunMult', 30)] },
      { id: 'delusion.atk', src: 'EX Special (Ether Veil: Delusion Reprise)', name: 'Squad ATK +50', target: 'team',
        cond: up('delusion.veil', 'Ether Veil: Delusion Reprise (30s)', 0.6), effects: [fx('atkFlat', 50)] },
      { id: 'sunna.m1', src: 'M1', name: 'Enemy DEF -7% x3', target: 'team', ms: 1,
        cond: up('sunna.m1', "Cat's Gaze DEF debuff (3 stacks)", 0.7), effects: [fx('defShred', 21)] },
      { id: 'sunna.m2', src: 'M2', name: 'Squad ATK +10% in any Ether Veil', target: 'team', ms: 2,
        cond: up('sunna.veil', 'Sunna inside an Ether Veil', 0.8), effects: [fx('atkPct', 10)] },
      { id: 'sunna.m4', src: 'M4', name: 'Squad DMG +18% after Ultimate', target: 'team', ms: 4,
        cond: up('sunna.m4', 'Sunna M4 (60s after Ultimate)', 0.7), effects: [fx('dmg', 18)] },
    ],
  },

  trigger: {
    buffs: [
      { id: 'trigger.core', src: 'Core Passive', name: 'Stun DMG Multiplier', target: 'team',
        cond: up('trigger.gaze', 'Trigger Aftershock debuff (5s)', 0.95),
        effects: (v, c) => [fx('stunMult', (core(c, [20, 22.5, 25, 27.5, 30, 32.5, 35]) + (ms(c, 1) ? 20 : 0)) * v)] },
      { id: 'trigger.m2', src: 'M2', name: "Squad CRIT DMG +6% per Hunter's Gaze", target: 'team', ms: 2,
        cond: stk('trigger.m2', "Hunter's Gaze stacks", 4, 4), effects: [fx('critDmg', 6)] },
    ],
  },

  'ukinami-yuzuha': {
    inputs: [
      { key: 'atk', label: 'Yuzuha ATK (stat screen)', default: 3000, help: 'Tanuki Wish ATK is 40% of this, max 1,200.' },
      { key: 'am', label: 'Yuzuha Anomaly Mastery (stat screen)', default: 200, help: 'Anomaly / Disorder DMG +0.2% per point over 100 (max 20%).' },
    ],
    buffs: [
      { id: 'yuzuha.wish', src: 'Core Passive: Tanuki Wish', name: 'ATK + 40% of Yuzuha ATK, DMG +15%', target: 'team',
        cond: up('yuzuha.wish', 'Tanuki Wish (40s)', 0.95),
        effects: (v, c) => [
          fx('atkFlat', Math.min(core(c, [600, 700, 800, 900, 1000, 1100, 1200]), 0.4 * input(c, 'atk', 3000)) * v),
          fx('dmg', 15 * v),
        ] },
      { id: 'yuzuha.m1', src: 'M1', name: 'Enemy All-Attribute RES -10% (Sweet Scare)', target: 'team', ms: 1,
        cond: up('yuzuha.m1', 'Sweet Scare on the enemy', 0.6), effects: [fx('resIgnore', 10)] },
      { id: 'yuzuha.m2', src: 'M2', name: 'Squad DMG +15%', target: 'team', ms: 2,
        cond: up('yuzuha.wish', 'Tanuki Wish (40s)', 0.95), effects: [fx('dmg', 15)] },
      { id: 'yuzuha.aa', src: 'Additional Ability', name: 'Attribute Anomaly / Disorder DMG (Anomaly Mastery over 100)', target: 'team',
        skillTypes: ['anomaly', 'disorder'], needs: (c) => squadHas(c, { specialty: ['Anomaly'], sameFaction: true }),
        needsNote: 'Additional Ability needs an Anomaly or Spook Shack teammate.',
        effects: (_v, c) => {
          const v = Math.min(20, Math.max(0, input(c, 'am', 200) - 100) * 0.2) * (c.selfConfig.mindscape >= 1 ? 1.3 : 1)
          return [fx('anomalyDmg', v), fx('disorderDmg', v)]
        } },
    ],
  },

  velina: {
    inputs: [{ key: 'er', label: 'Velina Energy Regen (stat screen)', default: 2.0 }],
    buffs: [
      { id: 'velina.core', src: 'Core Passive', name: 'DMG from Energy Regen above 1.2', target: 'self',
        effects: (_v, c) => [fx('dmg', Math.min(35, Math.max(0, (input(c, 'er', 2) - 1.2) * 100) * 0.21))] },
      { id: 'velina.m4', src: 'M4', name: 'ATK +15% after EX', target: 'self', ms: 4,
        cond: up('velina.m4', 'Velina M4 (40s after EX)', 0.9), effects: [fx('atkPct', 15)] },
      { id: 'velina.aa', src: 'Additional Ability', name: 'Windswept DMG +10% (+15% at M2)', target: 'self', skillTypes: ['anomaly'], onlyElement: 'Wind',
        needs: (c) => squadHas(c, { specialty: ['Anomaly'], sameElement: true }),
        needsNote: 'Additional Ability needs an Anomaly or Wind teammate.',
        effects: (_v, c) => [fx('anomalyDmg', 10 + (c.selfConfig.mindscape >= 2 ? 15 : 0))] },
      { id: 'velina.m1', src: 'M1', name: 'Squad Windswept ignores 20% Wind RES', target: 'team', ms: 1, skillTypes: ['anomaly'], onlyElement: 'Wind',
        effects: [fx('resIgnore', 20)] },
    ],
  },

  vivian: {
    buffs: [
      { id: 'vivian.m2', src: 'M2', name: 'Ignore 15% All-Attribute RES', target: 'self', ms: 2, effects: [fx('resIgnore', 15)] },
      { id: 'vivian.m4', src: 'M4', name: 'ATK +12%', target: 'self', ms: 4,
        cond: up('vivian.m4', 'Vivian M4 (12s)', 0.7), effects: [fx('atkPct', 12)] },
      { id: 'vivian.m6', src: 'M6', name: 'Ether DMG +40%', target: 'self', ms: 6, effects: [fx('dmg', 40)] },
      { id: 'vivian.aa', src: 'Additional Ability', name: 'Squad Corruption DMG +12%', target: 'team', skillTypes: ['anomaly'], onlyElement: 'Ether',
        needs: (c) => squadHas(c, { specialty: ['Anomaly'], sameElement: true }),
        needsNote: 'Additional Ability needs an Anomaly or Ether teammate.', effects: [fx('anomalyDmg', 12)],
        note: 'Also Disorder DMG +12% when the Disorder replaces Corruption (not split out).' },
      { id: 'vivian.potential', src: 'Potential: Ballad of Stars and Moonlight', name: 'Squad DMG +7% per Featherbloom (max 3)', target: 'team',
        cond: stk('vivian.potential', 'Vivian Potential stacks (only if you unlocked her Potential)', 3, 0), effects: [fx('dmg', 7)] },
      { id: 'vivian.m1', src: 'M1', name: 'Anomaly / Disorder DMG taken +16% (Prophecy)', target: 'team', ms: 1, skillTypes: ['anomaly', 'disorder'],
        cond: up('vivian.prophecy', "Vivian's Prophecy on the enemy", 0.8), effects: [fx('vuln', 16)] },
    ],
  },

  yanagi: {
    buffs: [
      { id: 'yanagi.core', src: 'Core Passive', name: 'Electric DMG vs target after EX', target: 'self',
        cond: up('yanagi.core', 'Yanagi EX debuff (15s)', 0.8),
        effects: (v, c) => [fx('dmg', core(c, [10, 11.6, 13.3, 15, 16.6, 18.3, 20]) * v)] },
      { id: 'yanagi.stance', src: 'Basic Attack: Stance', name: 'Electric DMG +10% / PEN Ratio +10% (stance)', target: 'self',
        effects: [fx('dmg', 5), fx('penRatio', 5)], note: 'Half of each stance buff, as she swaps stances.' },
      { id: 'yanagi.m4', src: 'M4', name: 'PEN Ratio +16% vs Exposed', target: 'team', ms: 4,
        cond: up('yanagi.m4', 'Exposed on the enemy (15s)', 0.7), effects: [fx('penRatio', 16)] },
      { id: 'yanagi.m6', src: 'M6', name: 'EX DMG +20%', target: 'self', ms: 6, skillTypes: ['ex'], effects: [fx('dmg', 20)] },
      { id: 'yanagi.m1', src: 'M1', name: 'Anomaly Proficiency +80 (Clarity)', target: 'self', ms: 1,
        cond: up('yanagi.m1', 'Clarity (15s after any squad Anomaly)', 0.9), effects: [fx('ap', 80)] },
    ],
  },

  'ye-shunguang': {
    buffs: [
      { id: 'ye.unity', src: 'Core Passive: Unity', name: 'CRIT Rate and DMG', target: 'self',
        effects: (_v, c) => [
          fx('critRate', core(c, [15, 17.5, 20, 22.5, 25, 27.5, 30])),
          fx('dmg', core(c, [10, 12.5, 15, 17.5, 20, 22.5, 25]) + (ms(c, 1) ? 10 : 0)),
        ],
        note: 'Honed Edge DMG and Veil Vulnerability are not modelled.' },
      { id: 'ye.m1', src: 'M1', name: 'Ignore 20% DEF', target: 'self', ms: 1, effects: [fx('defShred', 20)] },
      { id: 'ye.m2', src: 'M2', name: 'EX / Ultimate ignore 40% DEF', target: 'self', ms: 2, skillTypes: ['ex', 'ult'],
        effects: [fx('defShred', 40)] },
    ],
  },

  yixuan: {
    sheer: { fromAtk: 0.3, fromHp: 0.1 },
    buffs: [
      { id: 'yixuan.core', src: 'Core Passive', name: 'Auric Array / EX / Assist / Chain / Ultimate DMG', target: 'self',
        skillTypes: ['basic', 'ex', 'assist', 'chain', 'ult'],
        effects: (_v, c) => [fx('dmg', core(c, [30, 35, 40, 45, 50, 55, 60]))] },
      { id: 'yixuan.aa.ex', src: 'Additional Ability', name: 'EX DMG +30% vs Stunned', target: 'self', skillTypes: ['ex'], onlyStunned: true,
        needs: (c) => squadHas(c, { specialty: ['Stun', 'Support', 'Defense'] }),
        needsNote: 'Additional Ability needs a Stun, Support or Defense teammate.', effects: [fx('dmg', 30)] },
      { id: 'yixuan.aa.cd', src: 'Additional Ability: Meditation', name: 'CRIT DMG +40% after Ultimate', target: 'self',
        needs: (c) => squadHas(c, { specialty: ['Stun', 'Support', 'Defense'] }),
        cond: up('yixuan.meditation', 'Yixuan Meditation (15s after Ultimate)', 0.5), effects: [fx('critDmg', 40)] },
      { id: 'yixuan.m1', src: 'M1', name: 'CRIT Rate +10%', target: 'self', ms: 1, effects: [fx('critRate', 10)] },
      { id: 'yixuan.m2', src: 'M2', name: 'EX / Ultimate ignore 15% Ether RES', target: 'self', ms: 2, skillTypes: ['ex', 'ult'],
        effects: [fx('resIgnore', 15)] },
      { id: 'yixuan.m4', src: 'M4', name: 'EX DMG +30% (Tranquillity)', target: 'self', ms: 4, skillTypes: ['ex'],
        cond: up('yixuan.m4', 'Tranquillity stack ready', 0.6), effects: [fx('dmg', 30)] },
      { id: 'yixuan.m6', src: 'M6', name: 'Sheer DMG +20% (Meditation)', target: 'self', ms: 6,
        cond: up('yixuan.meditation', 'Yixuan Meditation (15s after Ultimate)', 0.5), effects: [fx('sheerDmg', 20)] },
    ],
  },

  zhao: {
    inputs: [{ key: 'hp', label: 'Zhao HP (stat screen)', default: 25000, help: 'Her squad DMG buff grows above 15,000 HP.' }],
    buffs: [
      { id: 'etherVeil.hp', src: 'Ether Veil: Wellspring', name: 'Max HP +5% (squad)', target: 'team',
        cond: COND.etherVeil, effects: [fx('hpPct', 5)] },
      { id: 'zhao.core.atk', src: 'Core Passive', name: 'Squad ATK + (Ether Veil activation, 50s)', target: 'team',
        cond: up('zhao.atk', 'Zhao ATK buff (50s)', 0.95),
        effects: (v, c) => [fx('atkFlat', core(c, [100, 250, 400, 550, 700, 850, 1000]) * v)] },
      { id: 'zhao.aa', src: 'Additional Ability', name: 'Squad DMG in Ether Veil', target: 'team',
        needs: (c) => squadHas(c, { specialty: ['Attack', 'Anomaly', 'Support'] }),
        needsNote: 'Additional Ability needs an Attack, Anomaly or Support teammate.', cond: COND.etherVeil,
        effects: (v, c) => [fx('dmg', Math.min(40, 10 + Math.max(0, Math.floor((input(c, 'hp', 25000) - 15000) / 400))) * v)] },
      { id: 'zhao.m1', src: 'M1', name: 'Squad ignores 15% All-Attribute RES', target: 'team', ms: 1,
        cond: up('zhao.m1', 'Zhao M1 (50s after switching out)', 0.9), effects: [fx('resIgnore', 15)] },
      { id: 'zhao.m2', src: 'M2', name: 'Other squad members ATK +15%', target: 'team', ms: 2,
        cond: up('zhao.m2', 'Zhao M2 (50s after she heals)', 0.8), effects: [fx('atkPct', 15)] },
    ],
  },

  'zhu-yuan': {
    buffs: [
      { id: 'zhu.core', src: 'Core Passive', name: 'Enhanced Shotshell DMG', target: 'self', skillTypes: ['basic', 'dash'],
        effects: (_v, c) => [fx('dmg', core(c, [20, 23.3, 26.6, 30, 33.3, 36.6, 40]))] },
      { id: 'zhu.core.stun', src: 'Core Passive', name: 'Enhanced Shotshell DMG more vs Stunned', target: 'self',
        skillTypes: ['basic', 'dash'], onlyStunned: true,
        effects: (_v, c) => [fx('dmg', core(c, [20, 23.3, 26.6, 30, 33.3, 36.6, 40]))] },
      { id: 'zhu.aa', src: 'Additional Ability', name: 'CRIT Rate +30% after EX / Chain / Ultimate', target: 'self',
        needs: (c) => squadHas(c, { specialty: ['Support'], sameFaction: true }),
        needsNote: 'Additional Ability needs a Support or N.E.P.S. teammate.',
        cond: up('zhu.aa', 'Zhu Yuan CRIT buff (10s)', 0.8), effects: [fx('critRate', 30)] },
      { id: 'zhu.m2', src: 'M2', name: 'Basic / Dash DMG taken +10% x5', target: 'self', ms: 2, skillTypes: ['basic', 'dash'],
        effects: [fx('vuln', 50)] },
      { id: 'zhu.m4', src: 'M4', name: 'Basic / Dash ignore 25% Ether RES', target: 'self', ms: 4, skillTypes: ['basic', 'dash'],
        effects: [fx('resIgnore', 25)] },
    ],
  },
}
