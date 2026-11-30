// Agent buffs, Alice → Harumasa. Source: Prydwen kit texts (2026-11-28).
// Only effects that change direct hit damage are coded. Anomaly / Disorder /
// Abloom damage and Daze effects are not modelled yet.
import { COND } from '../conditions.ts'
import type { KitSpec } from './spec.ts'
import { atLevel, core, fx, input, lvl, squadHas, stk, up } from './spec.ts'

const STUN_OR_SUPPORT = { specialty: ['Stun', 'Support'] } as const

export const batch1: Record<string, KitSpec> = {
  alice: {
    buffs: [
      { id: 'alice.m1', src: 'M1', name: 'Enemy DEF -20% after Assault', target: 'team', ms: 1,
        cond: up('alice.assault', 'Alice inflicted Assault (30s)', 0.7), effects: [fx('defShred', 20)] },
      { id: 'alice.m4', src: 'M4', name: 'Ignore 10% Physical RES', target: 'self', ms: 4,
        onlyElement: 'Physical', effects: [fx('resIgnore', 10)] },
      { id: 'alice.m2.assault', src: 'M2', name: 'Squad Assault DMG +15%', target: 'team', ms: 2,
        skillTypes: ['anomaly'], onlyElement: 'Physical', effects: [fx('anomalyDmg', 15)] },
      { id: 'alice.m2.disorder', src: 'M2', name: 'Disorder DMG +15% vs Physical Anomaly', target: 'team', ms: 2, skillTypes: ['disorder'],
        cond: up('alice.m2.disorder', 'Disorders that replace a Physical Anomaly', 0.5), effects: [fx('disorderDmg', 15)] },
    ],
  },

  'anby-demara-soldier-0': {
    buffs: [
      { id: 'anby0.core', src: 'Core Passive', name: 'DMG vs Silver Star', target: 'self',
        cond: up('anby0.silverStar', 'Enemy marked with Silver Star', 0.9),
        effects: (v, c) => [fx('dmg', core(c, [12.5, 14.5, 16.5, 18.8, 20.8, 23, 25]) * v)] },
      { id: 'anby0.aa.cr', src: 'Additional Ability', name: 'CRIT Rate +10%', target: 'self',
        needs: (c) => squadHas(c, STUN_OR_SUPPORT), needsNote: 'Additional Ability needs a Stun or Support teammate.',
        effects: [fx('critRate', 10)] },
      { id: 'anby0.aa.aftershock', src: 'Additional Ability', name: 'Aftershock DMG +25% vs Silver Star', target: 'team',
        skillTypes: ['aftershock'], needs: (c) => squadHas(c, STUN_OR_SUPPORT),
        cond: up('anby0.silverStar', 'Enemy marked with Silver Star', 0.9), effects: [fx('dmg', 25)] },
      { id: 'anby0.m2', src: 'M2', name: 'CRIT Rate +12%', target: 'self', ms: 2, effects: [fx('critRate', 12)] },
      { id: 'anby0.m4', src: 'M4', name: 'Ignore 12% Electric RES vs Silver Star', target: 'self', ms: 4,
        cond: up('anby0.silverStar', 'Enemy marked with Silver Star', 0.9), effects: [fx('resIgnore', 12)] },
    ],
  },

  anton: {
    buffs: [
      { id: 'anton.core.drill', src: 'Core Passive', name: 'Drill Attack DMG', target: 'self', skillTypes: ['basic', 'counter'],
        effects: (_v, c) => [fx('dmg', core(c, [20, 23.3, 26.6, 30, 33.3, 36.6, 40]))] },
      { id: 'anton.core.pile', src: 'Core Passive', name: 'Pile Driver DMG', target: 'self', skillTypes: ['special', 'ex'],
        effects: (_v, c) => [fx('dmg', core(c, [12, 14, 16, 18, 20, 22, 24]))] },
      { id: 'anton.m4', src: 'M4', name: 'Squad CRIT Rate +10% after Chain / Ultimate', target: 'team', ms: 4,
        cond: up('anton.m4', 'Anton used Chain / Ultimate in the last 12s', 0.4), effects: [fx('critRate', 10)] },
    ],
  },

  aria: {
    buffs: [
      { id: 'aria.ult', src: 'Ultimate', name: 'Squad ATK +50 (Delusion Reprise)', target: 'team',
        cond: up('aria.veil', 'Aria Ether Veil: Delusion Reprise (30s)', 0.6), effects: [fx('atkFlat', 50)] },
      { id: 'aria.m2', src: 'M2', name: 'Ignore 16% DEF', target: 'self', ms: 2, effects: [fx('defShred', 16)] },
      { id: 'aria.core.ap', src: 'Core Passive', name: 'Anomaly Proficiency', target: 'self',
        effects: (_v, c) => [fx('ap', core(c, [45, 52, 60, 67, 75, 82, 90]))] },
    ],
  },

  'astra-yao': {
    inputs: [{ key: 'atk', label: 'Astra Yao ATK (stat screen)', default: 3200, help: 'Her ATK buff is a % of this.' }],
    buffs: [
      { id: 'astra.core', src: 'Core Passive: Graceful Andante', name: 'ATK + % of Astra ATK (incoming agent)', target: 'team',
        cond: up('astra.andante', 'Astra Yao ATK buff (switch-in, 20s)', 0.9),
        effects: (v, c) => {
          const pct = core(c, [22, 24, 26, 28, 30, 32, 35]) + (c.selfConfig.mindscape >= 2 ? 19 : 0)
          const cap = 1200 + (c.selfConfig.mindscape >= 2 ? 400 : 0)
          return [fx('atkFlat', Math.min(cap, (input(c, 'atk', 3200) * pct) / 100) * v)]
        } },
      { id: 'astra.cadenza', src: 'Idyllic Cadenza', name: 'Squad DMG and CRIT DMG', target: 'team',
        cond: up('astra.cadenza', 'Astra Yao Idyllic Cadenza', 0.95),
        effects: (v, c) => [
          fx('dmg', atLevel(9, 1, lvl(c, 'special')) * v),
          fx('critDmg', atLevel(8.5, 1.5, lvl(c, 'special')) * v),
        ] },
      { id: 'astra.m1', src: 'M1', name: 'Enemy All-Attribute RES -6% x3', target: 'team', ms: 1,
        cond: up('astra.m1', 'Astra M1 RES shred (3 stacks)', 0.9), effects: [fx('resIgnore', 18)] },
    ],
  },

  banyue: {
    sheer: { fromAtk: 0.3, fromHp: 0.1 },
    buffs: [
      { id: 'banyue.core', src: 'Core Passive', name: 'Sheer Force, Fire DMG, CRIT DMG after EX / Assist', target: 'self',
        cond: up('banyue.core', 'Banyue core buff (30s after EX)', 0.95),
        effects: (v, c) => {
          const m2 = c.selfConfig.mindscape >= 2 ? 15 : 0
          return [
            fx('sheerFlat', core(c, [150, 175, 200, 225, 250, 275, 300]) * v),
            fx('dmg', (core(c, [18, 21, 24, 27, 30, 33, 36]) + m2) * v),
            fx('critDmg', (core(c, [18, 21, 24, 27, 30, 33, 36]) + m2) * v),
          ]
        } },
      { id: 'banyue.aa', src: 'Additional Ability: Vidyaraja', name: 'Fire DMG per stack', target: 'self',
        needs: (c) => squadHas(c, STUN_OR_SUPPORT), needsNote: 'Additional Ability needs a Stun or Support teammate.',
        cond: stk('banyue.vidyaraja', 'Banyue Vidyaraja stacks', 3, 2),
        effects: (n, c) => [fx('dmg', (5 + (c.selfConfig.mindscape >= 6 ? 8 : 0)) * n)] },
      { id: 'banyue.m1.res', src: 'M1', name: 'Enemy Fire RES -10% (Tremor)', target: 'team', ms: 1, onlyElement: 'Fire',
        cond: up('banyue.tremor', 'Banyue Tremor on the enemy', 0.85), effects: [fx('resIgnore', 10)] },
      { id: 'banyue.m1.sheer', src: 'M1', name: 'Sheer DMG +10% (EX / Basic finishers vs Tremor)', target: 'self', ms: 1,
        skillTypes: ['ex', 'basic'], cond: up('banyue.tremor', 'Banyue Tremor on the enemy', 0.85), effects: [fx('sheerDmg', 10)] },
      { id: 'banyue.m4', src: 'M4', name: 'Wrath EX / Toppling Mountain / Crushing Peaks DMG +30%', target: 'self', ms: 4,
        skillTypes: ['ex', 'basic'], effects: [fx('dmg', 30)] },
    ],
  },

  ben: {
    buffs: [
      { id: 'ben.aa', src: 'Additional Ability', name: 'CRIT Rate +16% while shielded', target: 'team',
        needs: (c) => squadHas(c, { sameElement: true, sameFaction: true }),
        needsNote: 'Additional Ability needs a teammate of his attribute or faction.',
        cond: up('ben.shield', 'Ben shield active', 0.8), effects: [fx('critRate', 16)] },
    ],
  },

  'billy-kid': {
    buffs: [
      { id: 'billy.core', src: 'Core Passive', name: 'DMG in Crouching Shot', target: 'self', skillTypes: ['basic'],
        cond: up('billy.crouch', 'Billy in Crouching Shot', 0.7),
        effects: (v, c) => [fx('dmg', core(c, [25, 29.1, 33.3, 37.5, 41.6, 45.8, 50]) * v)] },
      { id: 'billy.aa', src: 'Additional Ability', name: 'Ultimate DMG +50% per Chain Attack (max 2)', target: 'self',
        skillTypes: ['ult'], needs: (c) => squadHas(c, { sameElement: true, sameFaction: true }),
        cond: stk('billy.aa', 'Billy Ultimate stacks', 2, 2), effects: [fx('dmg', 50)] },
      { id: 'billy.m2', src: 'M2', name: 'Dodge Counter DMG +25%', target: 'self', ms: 2, skillTypes: ['counter'], effects: [fx('dmg', 25)] },
      { id: 'billy.m4', src: 'M4', name: 'EX CRIT Rate up to +32%', target: 'self', ms: 4, skillTypes: ['ex'],
        effects: [fx('critRate', 32)] },
      { id: 'billy.m6', src: 'M6', name: 'DMG +6% per stack', target: 'self', ms: 6,
        cond: stk('billy.m6', 'Billy M6 stacks', 5, 5), effects: [fx('dmg', 6)] },
    ],
  },

  'billy-starlight': {
    sheer: { fromAtk: 0.3, fromHp: 0.1 },
    buffs: [
      { id: 'billys.core', src: 'Core Passive', name: 'CRIT DMG after Drive Suppression', target: 'self',
        cond: up('billys.core', 'Drive Suppression buff (45s)', 0.95),
        effects: (v, c) => [fx('critDmg', core(c, [45, 53, 60, 68, 75, 83, 90]) * v)] },
      { id: 'billys.aa', src: 'Additional Ability: Starlight', name: 'Chain / Ult / EX / Full-Throttle DMG +20% per stack', target: 'self',
        skillTypes: ['chain', 'ult', 'ex', 'basic'],
        needs: (c) => squadHas(c, { specialty: ['Stun', 'Defense', 'Support'] }),
        needsNote: 'Additional Ability needs a Stun, Defense or Support teammate.',
        cond: stk('billys.starlight', 'Starlight stacks', 2, 2), effects: [fx('dmg', 20)] },
      { id: 'billys.m1', src: 'M1', name: 'Ignore 18% Physical RES after EX', target: 'self', ms: 1,
        cond: up('billys.m1', 'Billy M1 (45s after EX)', 0.95), effects: [fx('resIgnore', 18)] },
      { id: 'billys.m2', src: 'M2', name: 'Full-Throttle / Cool Wheelie / Ultimate DMG +50%', target: 'self', ms: 2,
        skillTypes: ['basic', 'ex', 'ult'], effects: [fx('dmg', 50)] },
      { id: 'billys.m4', src: 'M4', name: 'CRIT DMG +8% per stack', target: 'self', ms: 4,
        cond: stk('billys.m4', 'Billy M4 stacks', 2, 2), effects: [fx('critDmg', 8)] },
      { id: 'billys.m6', src: 'M6', name: 'Ultimate / Full-Throttle Sheer DMG +18%', target: 'self', ms: 6,
        skillTypes: ['ult', 'basic'], effects: [fx('sheerDmg', 18)] },
    ],
  },

  burnice: {
    buffs: [
      { id: 'burnice.m2', src: 'M2', name: 'PEN Ratio +4% per Thermal Penetration stack', target: 'team', ms: 2,
        cond: stk('burnice.m2', 'Thermal Penetration stacks', 5, 4), effects: [fx('penRatio', 4)] },
    ],
  },

  caesar: {
    buffs: [
      { id: 'caesar.core', src: 'Core Passive: Radiant Aegis', name: 'Shield bearer ATK +', target: 'team',
        cond: up('caesar.aegis', 'Caesar Radiant Aegis on the active agent', 0.9),
        effects: (v, c) => [
          fx('atkFlat', core(c, [40, 135, 240, 400, 650, 900, 1000]) * (c.selfConfig.mindscape >= 2 ? 1.5 : 1) * v),
        ] },
      { id: 'caesar.aa', src: 'Additional Ability', name: 'Enemy takes +25% DMG', target: 'team',
        needs: (c) => squadHas(c, { specialty: ['Stun', 'Defense'], sameFaction: true }),
        needsNote: 'Additional Ability needs a teammate with Defensive Assist or of her faction.',
        cond: up('caesar.debuff', 'Caesar debuff on the enemy (30s)', 0.9), effects: [fx('vuln', 25)] },
      { id: 'caesar.m1', src: 'M1', name: 'Enemy Attribute RES -15%', target: 'team', ms: 1,
        cond: up('caesar.m1', 'Enemy near the shield bearer', 0.8), effects: [fx('resIgnore', 15)] },
    ],
  },

  cissia: {
    inputs: [{ key: 'er', label: 'Cissia Energy Regen (stat screen)', default: 2.0, help: 'DEF ignore grows above 1.4.' }],
    buffs: [
      { id: 'cissia.core', src: 'Core Passive', name: 'Electric DMG ignores enemy DEF', target: 'team', onlyElement: 'Electric',
        cond: up('cissia.venom', 'Cissia has Venom', 0.95),
        effects: (v, c) => {
          const steps = Math.max(0, Math.floor((input(c, 'er', 2) - 1.4) / 0.12 + 1e-9))
          const base = core(c, [3, 3.5, 4, 4.5, 5, 5.5, 6]) + steps * core(c, [0.52, 0.6, 0.68, 0.76, 0.84, 0.92, 1])
          const capped = Math.min(core(c, [12.88, 14.9, 16.92, 18.94, 20.96, 22.98, 25]), base)
          return [fx('defShred', capped * (c.selfConfig.mindscape >= 1 ? 1.4 : 1) * v)]
        } },
      { id: 'cissia.aa', src: 'Additional Ability', name: 'Squad CRIT DMG +40%', target: 'team',
        needs: (c) => squadHas(c, { specialty: ['Stun'], sameElement: true }),
        needsNote: 'Additional Ability needs a Stun or Electric teammate.',
        cond: up('cissia.venom', 'Cissia has Venom', 0.95), effects: [fx('critDmg', 40)] },
      { id: 'cissia.aa.self', src: 'Additional Ability', name: 'Cissia CRIT DMG +10% more', target: 'self',
        needs: (c) => squadHas(c, { specialty: ['Stun'], sameElement: true }),
        cond: up('cissia.venom', 'Cissia has Venom', 0.95), effects: [fx('critDmg', 10)] },
      { id: 'cissia.corrode', src: 'Corrode Bone', name: 'CRIT Rate +6% per stack', target: 'self',
        cond: stk('cissia.corrode', 'Corrode Bone stacks', 3, 3), effects: [fx('critRate', 6)] },
      { id: 'cissia.ult', src: 'Ultimate', name: 'Squad CRIT DMG +5%', target: 'team',
        cond: up('cissia.ult', 'Cissia Ultimate buff', 0.3), effects: [fx('critDmg', 5)] },
      { id: 'cissia.m1', src: 'M1', name: 'Squad ignores 5% Electric RES', target: 'team', ms: 1, onlyElement: 'Electric',
        effects: [fx('resIgnore', 5)] },
      { id: 'cissia.m2', src: 'M2', name: 'Basic Attack DMG +35%', target: 'self', ms: 2, skillTypes: ['basic'], effects: [fx('dmg', 35)] },
    ],
  },

  claret: {
    // All her skill DMG is Sharp DMG (DEF-based, Laceration crits): see SHARP in data/index.ts.
    buffs: [
      { id: 'claret.core.cr', src: 'Core Passive', name: 'CRIT Rate (Crimson Inscription / Chain / Ultimate / Counter Assist)', target: 'self',
        cond: up('claret.inscription', 'Crimson Inscription or Chain / Ultimate / Counter Assist', 0.8),
        effects: (v, c) => [fx('critRate', core(c, [15, 17.5, 20, 22.5, 25, 27.5, 30]) * v)] },
      { id: 'claret.aa', src: 'Additional Ability: Remnant Edge', name: 'Laceration DMG +25% (40s after Maim)', target: 'self',
        needs: (c) => squadHas(c, { specialty: ['Stun', 'Armorer'], sameElement: true }),
        needsNote: 'Additional Ability needs a Stun or Armorer teammate, or one of her attribute.',
        cond: up('claret.remnant', 'Remnant Edge (40s after Maim)', 0.9), effects: [fx('laceration', 25)] },
      { id: 'claret.m2', src: 'M2', name: 'Ignore 18% Electric RES (Crimson Inscription / Chain / Ultimate)', target: 'self', ms: 2,
        cond: up('claret.inscription', 'Crimson Inscription or Chain / Ultimate / Counter Assist', 0.8), effects: [fx('resIgnore', 18)] },
      { id: 'claret.m4', src: 'M4', name: 'Chain Attack / Ultimate DMG +20%', target: 'self', ms: 4, skillTypes: ['chain', 'ult'],
        effects: [fx('dmg', 20)], note: 'Also the 3rd Starforging hit (not split out here).' },
    ],
  },

  corin: {
    buffs: [
      { id: 'corin.core', src: 'Core Passive', name: 'Extended slash DMG', target: 'self', skillTypes: ['basic'],
        cond: up('corin.core', 'Corin extended slash', 0.7),
        effects: (v, c) => [fx('dmg', core(c, [18.7, 21.8, 25, 28.1, 31.2, 34.3, 37.5]) * v)] },
      { id: 'corin.aa', src: 'Additional Ability', name: 'DMG +35% vs Stunned', target: 'self', onlyStunned: true,
        needs: (c) => squadHas(c, { sameElement: true, sameFaction: true }),
        needsNote: 'Additional Ability needs a teammate of her attribute or faction.', effects: [fx('dmg', 35)] },
      { id: 'corin.m1', src: 'M1', name: 'DMG +12% after Chain / Ultimate', target: 'self', ms: 1,
        cond: COND.chainOrUlt, effects: [fx('dmg', 12)] },
      { id: 'corin.m2', src: 'M2', name: 'Enemy Physical RES -10% (20 stacks)', target: 'team', ms: 2, onlyElement: 'Physical',
        cond: up('corin.m2', 'Corin M2 stacks up', 0.6), effects: [fx('resIgnore', 10)] },
    ],
  },

  dialyn: {
    buffs: [
      { id: 'dialyn.core', src: 'Core Passive: Malicious Complaint', name: 'Stun DMG Multiplier', target: 'team',
        cond: up('dialyn.complaint', 'Malicious Complaint on the stunned enemy', 1),
        effects: (v, c) => [fx('stunMult', core(c, [15, 17.5, 20, 22.5, 25, 27.5, 30]) * v)] },
      { id: 'dialyn.aa', src: 'Additional Ability: Overwhelmingly Positive', name: 'Squad DMG +40%', target: 'team',
        needs: (c) => squadHas(c, { specialty: ['Attack', 'Rupture'], sameFaction: true }),
        needsNote: 'Additional Ability needs an Attack or Rupture teammate.',
        cond: up('dialyn.positive', 'Overwhelmingly Positive', 0.9), effects: [fx('dmg', 40)] },
      { id: 'dialyn.m1', src: 'M1', name: 'Ignore 15% All-Attribute RES', target: 'team', ms: 1,
        cond: up('dialyn.positive', 'Overwhelmingly Positive', 0.9), effects: [fx('resIgnore', 15)] },
      { id: 'dialyn.m2.stun', src: 'M2', name: 'Stun DMG Multiplier +20%', target: 'team', ms: 2,
        cond: up('dialyn.complaint', 'Malicious Complaint on the stunned enemy', 1), effects: [fx('stunMult', 20)] },
      { id: 'dialyn.m2.dmg', src: 'M2', name: 'DMG +15% vs Malicious Complaint', target: 'team', ms: 2, onlyStunned: true,
        cond: up('dialyn.complaint', 'Malicious Complaint on the stunned enemy', 1), effects: [fx('dmg', 15)] },
    ],
  },

  ellen: {
    buffs: [
      { id: 'ellen.core', src: 'Core Passive', name: 'CRIT DMG on charged scissors, Flash Freeze, Chain, Ultimate', target: 'self',
        skillTypes: ['dash', 'basic', 'chain', 'ult'],
        effects: (_v, c) => [fx('critDmg', core(c, [50, 58.3, 66.6, 75, 83.3, 91.6, 100]))] },
      { id: 'ellen.aa', src: 'Additional Ability', name: 'Ice DMG +3% per stack', target: 'self', onlyElement: 'Ice',
        needs: (c) => squadHas(c, { specialty: ['Stun'], sameElement: true, sameFaction: true }),
        needsNote: 'Additional Ability needs a Stun, Ice or Victoria Housekeeping teammate.',
        cond: stk('ellen.aa', 'Ellen Rising Storm stacks', 10, 10), effects: [fx('dmg', 3)] },
      { id: 'ellen.m1', src: 'M1', name: 'CRIT Rate +2% per stack', target: 'self', ms: 1,
        cond: stk('ellen.m1', 'Ellen M1 stacks', 6, 6), effects: [fx('critRate', 2)] },
      { id: 'ellen.m2', src: 'M2', name: 'EX CRIT DMG up to +60%', target: 'self', ms: 2, skillTypes: ['ex'], effects: [fx('critDmg', 60)] },
      { id: 'ellen.m6', src: 'M6', name: 'PEN Ratio +20%', target: 'self', ms: 6,
        cond: up('ellen.m6', 'Ellen M6 PEN buff (6s)', 0.6), effects: [fx('penRatio', 20)] },
    ],
  },

  evelyn: {
    buffs: [
      { id: 'evelyn.core', src: 'Core Passive', name: 'CRIT Rate in Binding Seal', target: 'self',
        cond: up('evelyn.seal', 'Evelyn Binding Seal', 0.9),
        effects: (v, c) => [fx('critRate', core(c, [12.5, 14.6, 16.7, 18.8, 20.8, 23, 25]) * v)] },
      { id: 'evelyn.aa', src: 'Additional Ability', name: 'Chain / Ultimate DMG +30%', target: 'self', skillTypes: ['chain', 'ult'],
        needs: (c) => squadHas(c, STUN_OR_SUPPORT), needsNote: 'Additional Ability needs a Stun or Support teammate.',
        effects: [fx('dmg', 30)], note: 'At 80% CRIT Rate the Chain / Ultimate multiplier also becomes 125% (not counted).' },
      { id: 'evelyn.m1', src: 'M1', name: 'Ignore 12% DEF (Bound)', target: 'self', ms: 1,
        cond: up('evelyn.seal', 'Evelyn Binding Seal', 0.9), effects: [fx('defShred', 12)] },
      { id: 'evelyn.m2', src: 'M2', name: 'ATK +15%', target: 'self', ms: 2, effects: [fx('atkPct', 15)] },
      { id: 'evelyn.m4', src: 'M4', name: 'CRIT DMG +40% while shielded', target: 'self', ms: 4,
        cond: up('evelyn.m4', 'Evelyn M4 shield', 0.6), effects: [fx('critDmg', 40)] },
    ],
  },

  'grace-howard': {
    buffs: [
      { id: 'grace.m2', src: 'M2', name: 'Enemy Electric RES -8.5%', target: 'team', ms: 2, onlyElement: 'Electric',
        cond: up('grace.m2', 'Grace M2 debuff (8s)', 0.6), effects: [fx('resIgnore', 8.5)] },
      { id: 'grace.aa', src: 'Additional Ability', name: 'Shock DMG +18% per stack', target: 'team', skillTypes: ['anomaly'], onlyElement: 'Electric',
        needs: (c) => squadHas(c, { sameElement: true, sameFaction: true }),
        needsNote: 'Additional Ability needs a teammate of her attribute or faction.',
        cond: stk('grace.aa', 'Grace EX hits before the Shock (stacks)', 2, 2), effects: [fx('anomalyDmg', 18)] },
    ],
  },

  harumasa: {
    buffs: [
      { id: 'haru.core.cr', src: 'Core Passive', name: 'Dash Attack CRIT Rate', target: 'self', skillTypes: ['dash'],
        effects: (_v, c) => [fx('critRate', core(c, [10.6, 13, 15.4, 17.8, 20.2, 22.6, 25]))] },
      { id: 'haru.core.cd', src: 'Core Passive', name: 'Dash Attack CRIT DMG per Gleaming Edge', target: 'self', skillTypes: ['dash'],
        cond: stk('haru.edge', 'Gleaming Edge stacks', 6, 4),
        effects: (n, c) => [fx('critDmg', core(c, [6, 7, 8, 9, 10, 11, 12]) * n)] },
      { id: 'haru.aa', src: 'Additional Ability', name: 'DMG +40% vs Stunned / Anomaly enemies', target: 'self',
        needs: (c) => squadHas(c, { specialty: ['Stun', 'Anomaly'] }),
        needsNote: 'Additional Ability needs a Stun or Anomaly teammate.',
        cond: up('haru.aa', 'Enemy Stunned or under an Anomaly', 0.8), effects: [fx('dmg', 40)] },
      { id: 'haru.m2', src: 'M2', name: 'Dash Attack DMG +50% (Electro Blitz)', target: 'self', ms: 2, skillTypes: ['dash'],
        cond: up('haru.m2', 'Electro Blitz stacks left', 0.8), effects: [fx('dmg', 50)] },
      { id: 'haru.m6', src: 'M6', name: 'Ignore 15% Electric RES', target: 'self', ms: 6,
        cond: up('haru.m6', 'Harumasa M6 (12s)', 0.7), effects: [fx('resIgnore', 15)] },
    ],
  },
}
