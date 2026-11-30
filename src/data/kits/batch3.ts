// Agent buffs, Nekomata → Roxy. Source: Prydwen kit texts (2026-11-28).
import type { TeamContext } from '../../engine/defs.ts'
import type { KitSpec } from './spec.ts'
import { atLevel, core, fx, input, lvl, squadHas, stk, up } from './spec.ts'

const ms = (c: TeamContext, n: number) => c.selfConfig.mindscape >= n

export const batch3: Record<string, KitSpec> = {
  nekomata: {
    buffs: [
      { id: 'neko.core', src: 'Core Passive', name: 'DMG after Dodge Counter / Quick Assist', target: 'self',
        cond: up('neko.core', 'Nekomata core buff (40s)', 0.95),
        effects: (v, c) => [fx('dmg', core(c, [30, 35, 40, 45, 50, 55, 60]) * v)] },
      { id: 'neko.aa', src: 'Additional Ability', name: 'EX / Dodge Counter DMG +35% per stack', target: 'self',
        skillTypes: ['ex', 'counter'], needs: (c) => squadHas(c, { specialty: ['Support'], sameElement: true, sameFaction: true }),
        needsNote: 'Additional Ability needs a Support, Physical or Cunning Hares teammate.',
        cond: stk('neko.aa', 'Nekomata Catwalk stacks', 2, 2), effects: [fx('dmg', 35)] },
      { id: 'neko.m1', src: 'M1', name: 'Ignore 16% Physical RES (back attacks)', target: 'self', ms: 1,
        cond: up('neko.back', 'Hitting from behind', 0.8), effects: [fx('resIgnore', 16)] },
      { id: 'neko.m4', src: 'M4', name: 'CRIT Rate +7% per stack', target: 'self', ms: 4,
        cond: stk('neko.m4', 'Nekomata M4 stacks', 2, 2), effects: [fx('critRate', 7)] },
      { id: 'neko.m6', src: 'M6', name: 'CRIT DMG +18% per stack', target: 'self', ms: 6,
        cond: stk('neko.m6', 'Nekomata M6 stacks', 3, 3), effects: [fx('critDmg', 18)] },
    ],
  },

  'nicole-demara': {
    buffs: [
      { id: 'nicole.core', src: 'Core Passive', name: 'Enemy DEF reduced', target: 'team',
        cond: up('nicole.def', 'Nicole DEF debuff on the enemy', 0.6),
        effects: (v, c) => [fx('defShred', core(c, [20, 25, 30, 34, 36, 38, 40]) * v)] },
      { id: 'nicole.aa', src: 'Additional Ability', name: 'Ether DMG +25%', target: 'team', onlyElement: 'Ether',
        needs: (c) => squadHas(c, { sameElement: true, sameFaction: true }),
        needsNote: 'Additional Ability needs an Ether or Cunning Hares teammate.',
        cond: up('nicole.def', 'Nicole DEF debuff on the enemy', 0.6), effects: [fx('dmg', 25)] },
      { id: 'nicole.m6', src: 'M6', name: 'Squad CRIT Rate +1.5% per stack', target: 'team', ms: 6,
        cond: stk('nicole.m6', 'Nicole M6 stacks', 10, 8), effects: [fx('critRate', 1.5)] },
    ],
  },

  norma: {
    buffs: [
      { id: 'norma.aa.stun', src: 'Additional Ability: Tech Divide', name: 'Stun DMG Multiplier per stack', target: 'team',
        needs: (c) => squadHas(c, { specialty: ['Attack', 'Rupture'], sameFaction: true }),
        needsNote: 'Additional Ability needs an Attack or Rupture teammate.',
        cond: stk('norma.techDivide', 'Tech Divide stacks on the stunned enemy', 10, 10),
        effects: (n, c) => [fx('stunMult', (ms(c, 2) ? 6 : 3) * n)] },
      { id: 'norma.aa.dmg', src: 'Additional Ability: En-Nah Barrage', name: 'Squad DMG +20%', target: 'team',
        needs: (c) => squadHas(c, { specialty: ['Attack', 'Rupture'], sameFaction: true }),
        cond: up('norma.barrage', 'En-Nah Barrage active', 0.6), effects: [fx('dmg', 20)] },
      { id: 'norma.m1', src: 'M1', name: 'Enemy All-Attribute RES -15%', target: 'team', ms: 1,
        cond: up('norma.m1', 'Norma M1 debuff (15s)', 0.8), effects: [fx('resIgnore', 15)] },
    ],
  },

  'orphie-and-magus': {
    inputs: [{ key: 'er', label: 'Orphie Energy Regen (stat screen)', default: 1.8, help: 'Zeroed In ATK grows above 1.6.' }],
    buffs: [
      { id: 'orphie.core.cr', src: 'Core Passive', name: 'CRIT Rate', target: 'self',
        effects: (_v, c) => [fx('critRate', core(c, [12.5, 14.6, 16.7, 18.8, 20.8, 22.9, 25]))] },
      { id: 'orphie.core.aftershock', src: 'Core Passive', name: 'Aftershock DMG (fire blade, EX, Chain, Ultimate)', target: 'self',
        skillTypes: ['basic', 'ex', 'chain', 'ult', 'aftershock'],
        effects: (_v, c) => [fx('dmg', core(c, [42.5, 49.6, 56.7, 63.7, 70.8, 77.9, 85]))] },
      { id: 'orphie.zeroed', src: 'Core Passive: Zeroed In', name: 'Squad ATK +', target: 'team',
        cond: up('orphie.zeroed', 'Zeroed In (12s)', 0.85),
        effects: (v, c) => {
          const extra = Math.max(0, Math.floor((input(c, 'er', 1.8) - 1.6) / 0.1 + 1e-9)) * 20
          const atk = Math.min(core(c, [340, 400, 460, 520, 580, 640, 700]), core(c, [130, 155, 180, 205, 230, 255, 280]) + extra)
          return [fx('atkFlat', atk * v)]
        } },
      { id: 'orphie.aa', src: 'Additional Ability', name: 'Aftershock DMG ignores 25% DEF (Zeroed In)', target: 'team',
        skillTypes: ['aftershock'], needs: (c) => squadHas(c, { specialty: ['Stun', 'Support'] }),
        needsNote: 'Additional Ability needs a Stun or Support teammate.',
        cond: up('orphie.zeroed', 'Zeroed In (12s)', 0.85), effects: [fx('defShred', 25)] },
      { id: 'orphie.aa.self', src: 'Additional Ability', name: 'Her Aftershock skills ignore 25% DEF', target: 'self',
        skillTypes: ['basic', 'ex', 'chain', 'ult'], needs: (c) => squadHas(c, { specialty: ['Stun', 'Support'] }),
        effects: [fx('defShred', 25)] },
      { id: 'orphie.m1.res', src: 'M1', name: 'EX / Special ignore 15% Fire RES', target: 'self', ms: 1,
        skillTypes: ['ex', 'special'], effects: [fx('resIgnore', 15)] },
      { id: 'orphie.m1.dmg', src: 'M1', name: 'Zeroed In agents deal +20% DMG', target: 'team', ms: 1,
        cond: up('orphie.zeroed', 'Zeroed In (12s)', 0.85), effects: [fx('dmg', 20)] },
      { id: 'orphie.m2', src: 'M2', name: 'ATK +20% after Ultimate', target: 'self', ms: 2,
        cond: up('orphie.m2', 'Orphie M2 (45s after Ultimate)', 0.8), effects: [fx('atkPct', 20)] },
      { id: 'orphie.m4', src: 'M4', name: 'Heat Charge / Ultimate DMG +40%', target: 'self', ms: 4,
        skillTypes: ['ex', 'ult'], effects: [fx('dmg', 40)] },
    ],
  },

  'pan-yinhu': {
    inputs: [{ key: 'atk', label: 'Pan Yinhu ATK (stat screen)', default: 2500, help: 'Meridian Flow gives a % of this as Sheer Force.' }],
    buffs: [
      { id: 'pan.core', src: 'Core Passive: Meridian Flow', name: 'Sheer Force + % of Pan Yinhu ATK', target: 'team',
        cond: up('pan.meridian', 'Meridian Flow (25s after his Quick Assist)', 0.6),
        effects: (v, c) => {
          const pct = core(c, [9, 10.5, 12, 13.5, 15, 16.5, 18]) + (ms(c, 6) ? 6 : 0)
          return [fx('sheerFlat', Math.min(ms(c, 6) ? 720 : 540, (input(c, 'atk', 2500) * pct) / 100) * v)]
        } },
      { id: 'pan.aa', src: 'Additional Ability: Depleted Qi', name: 'Enemy takes +20% DMG', target: 'team',
        needs: (c) => squadHas(c, { specialty: ['Rupture'], sameFaction: true }),
        needsNote: 'Additional Ability needs a Rupture or Yunkui Summit teammate.',
        cond: up('pan.qi', 'Depleted Qi on the enemy', 0.8), effects: (v, c) => [fx('vuln', (20 + (ms(c, 1) ? 10 : 0)) * v)] },
    ],
  },

  phoenix: {
    inputs: [{ key: 'am', label: 'Phoenix Anomaly Mastery (stat screen)', default: 200, help: 'Above 155, Sear CRIT Rate +0.7% per point (max at 255).' }],
    buffs: [
      { id: 'phoenix.m2', src: 'M2', name: 'DMG +30% vs Sear', target: 'self', ms: 2, effects: [fx('dmg', 30)] },
      { id: 'phoenix.core.ap', src: 'Core Passive', name: 'Anomaly Proficiency', target: 'self',
        effects: (_v, c) => [fx('ap', core(c, [43, 50, 57, 64, 71, 78, 85]))] },
      { id: 'phoenix.core.sear', src: 'Core Passive: Sear', name: 'Anomaly DMG can crit (Sear)', target: 'team', skillTypes: ['anomaly'],
        cond: up('phoenix.sear', 'Enemy in Sear (20s after any Anomaly DMG)', 0.95),
        effects: (v, c) => {
          const cr = Math.min(100, 30 + Math.max(0, input(c, 'am', 200) - 155) * 0.7)
          const aa = squadHas(c, { specialty: ['Anomaly'], sameFaction: true }) ? 15 : 0
          const cd = core(c, [12.5, 14.6, 16.7, 18.8, 20.8, 22.9, 25]) + aa + (c.selfConfig.mindscape >= 2 ? 25 : 0)
          return [fx('anomalyCritRate', cr * v), fx('anomalyCritDmg', cd)]
        },
        note: 'Krampus Ace (+15% CRIT DMG) is counted when the squad has another Anomaly or Krampus agent.' },
      { id: 'phoenix.m6', src: 'M6', name: 'Ignore 15% All-Attribute RES', target: 'self', ms: 6, effects: [fx('resIgnore', 15)] },
    ],
  },

  piper: {
    buffs: [
      { id: 'piper.aa', src: 'Additional Ability', name: 'Squad DMG +18% at 20 Power', target: 'team',
        needs: (c) => squadHas(c, { sameElement: true, sameFaction: true }),
        needsNote: 'Additional Ability needs a Physical or Sons of Calydon teammate.',
        cond: up('piper.power', 'Piper at 20+ Power', 0.7), effects: [fx('dmg', 18)] },
    ],
  },

  promeia: {
    buffs: [
      { id: 'promeia.m2', src: 'M2', name: 'Anomaly Proficiency +40', target: 'self', ms: 2, effects: [fx('ap', 40)] },
      { id: 'promeia.m6', src: 'M6', name: 'Anomaly / Disorder DMG ignore 15% All-Attribute RES', target: 'self', ms: 6,
        skillTypes: ['anomaly', 'disorder'], effects: [fx('resIgnore', 15)] },
    ],
  },

  pulchra: {
    buffs: [
      { id: 'pulchra.aa', src: 'Additional Ability: Binding Trap', name: 'Aftershock DMG +30%', target: 'team',
        skillTypes: ['aftershock'],
        needs: (c) => squadHas(c, { specialty: ['Attack', 'Rupture'], sameFaction: true }) && !ms(c, 6),
        needsNote: 'Additional Ability needs an Attack or Rupture teammate.',
        cond: up('pulchra.trap', 'Binding Trap on the enemy (15s)', 0.9), effects: [fx('dmg', 30)] },
      { id: 'pulchra.aa.m6', src: 'Additional Ability + M6', name: 'All DMG +30% (Binding Trap)', target: 'team', ms: 6,
        needs: (c) => squadHas(c, { specialty: ['Attack', 'Rupture'], sameFaction: true }),
        cond: up('pulchra.trap', 'Binding Trap on the enemy (15s)', 0.9), effects: [fx('dmg', 30)] },
    ],
  },

  pyrois: {
    buffs: [
      { id: 'pyrois.sunflare', src: 'Core Passive: Sunflare', name: 'DMG (Lower Branch Ultimate)', target: 'self',
        cond: up('pyrois.sunflare', 'Pyrois Sunflare state', 0.9),
        effects: (v, c) => [fx('dmg', core(c, [20, 23.4, 26.8, 30.2, 33.6, 37, 40]) * v)] },
      { id: 'pyrois.mirage', src: 'Core Passive: Mirage', name: 'Ultimate CRIT DMG +40% vs Stunned', target: 'self',
        skillTypes: ['ult'], onlyStunned: true, effects: [fx('critDmg', 40)] },
      { id: 'pyrois.aa', src: 'Additional Ability', name: 'CRIT DMG +40%', target: 'self',
        needs: (c) => squadHas(c, { specialty: ['Stun', 'Support'] }), needsNote: 'Additional Ability needs a Stun or Support teammate.',
        effects: [fx('critDmg', 40)] },
      { id: 'pyrois.m1', src: 'M1', name: 'CRIT Rate +8%', target: 'self', ms: 1, effects: [fx('critRate', 8)] },
    ],
  },

  qingyi: {
    buffs: [
      { id: 'qingyi.core', src: 'Core Passive: Subjugation', name: 'Stun DMG Multiplier (20 stacks)', target: 'team',
        cond: up('qingyi.subj', 'Subjugation at 20 stacks on the stunned enemy', 1),
        effects: (v, c) => [fx('stunMult', core(c, [2, 2.4, 2.7, 3, 3.4, 3.7, 4]) * 20 * (ms(c, 2) ? 1.35 : 1) * v)] },
      { id: 'qingyi.m1', src: 'M1', name: 'Enemy DEF -15%', target: 'team', ms: 1,
        cond: up('qingyi.m1', 'Qingyi M1 debuff (15s)', 0.8), effects: [fx('defShred', 15)] },
      { id: 'qingyi.m6', src: 'M6', name: 'Enemy All-Attribute RES -20%', target: 'team', ms: 6,
        cond: up('qingyi.m6', 'Qingyi M6 debuff (15s)', 0.8), effects: [fx('resIgnore', 20)] },
    ],
  },

  remielle: {
    inputs: [{ key: 'atk', label: 'Remielle ATK (stat screen)', default: 2600, help: 'Her squad ATK buff is a % of this.' }],
    buffs: [
      { id: 'remielle.aa', src: 'Additional Ability', name: 'Squad ATK + % of Remielle ATK', target: 'team',
        needs: (c) => squadHas(c, { specialty: ['Anomaly'], sameFaction: true }),
        needsNote: 'Additional Ability needs an Anomaly teammate.',
        cond: up('remielle.aa', 'Remielle ATK buff', 0.9),
        effects: (v, c) => {
          const n = c.team.filter((a) => a.specialty === 'Anomaly').length
          const pct = n >= 3 ? 40 : n === 2 ? 12 : 6
          return [fx('atkFlat', Math.min(1600, (input(c, 'atk', 2600) * pct) / 100) * v)]
        } },
      { id: 'remielle.phase', src: 'Special Attack: Phase Flow', name: 'Squad DMG', target: 'team',
        cond: up('remielle.phase', 'Remielle Phase Flow (60s)', 0.8),
        effects: (v, c) => [fx('dmg', atLevel(1.5, 1.5, lvl(c, 'special')) * v)] },
      { id: 'remielle.phase.anomaly', src: 'Additional Ability', name: 'Other squad members: Attribute Anomaly DMG +10% (Phase Flow)', target: 'team',
        skillTypes: ['anomaly'], needs: (c) => !c.isMain && squadHas(c, { specialty: ['Anomaly'], sameFaction: true }),
        cond: up('remielle.phase', 'Remielle Phase Flow (60s)', 0.8), effects: [fx('anomalyDmg', 10)] },
      { id: 'remielle.m2', src: 'M2', name: 'Anomaly agents: Anomaly DMG ignores 15% DEF (Prismatic)', target: 'team', ms: 2,
        skillTypes: ['anomaly'], needs: (c) => c.main.specialty === 'Anomaly',
        cond: up('remielle.prismatic', 'Prismatic on the enemy (+8s after)', 0.8), effects: [fx('defShred', 15)] },
    ],
  },

  rina: {
    inputs: [{ key: 'pen', label: 'Rina PEN Ratio % (stat screen)', default: 32, help: 'Squad PEN Ratio = 25% of this + 12%.' }],
    buffs: [
      { id: 'rina.core', src: 'Core Passive', name: 'Squad PEN Ratio', target: 'team',
        cond: up('rina.out', 'Drusilla / Anastella deployed', 0.85),
        effects: (v, c) => {
          const val = Math.min(30, 0.25 * input(c, 'pen', 32) + core(c, [6, 7.5, 9, 10.2, 10.8, 11.4, 12]))
          return [fx('penRatio', val * (ms(c, 1) ? 1.3 : 1) * v)]
        } },
      { id: 'rina.aa', src: 'Additional Ability', name: 'Electric DMG +10% (Shocked enemies)', target: 'team', onlyElement: 'Electric',
        needs: (c) => squadHas(c, { sameElement: true, sameFaction: true }),
        needsNote: 'Additional Ability needs an Electric or Victoria Housekeeping teammate.',
        cond: up('rina.shock', 'A Shocked enemy on the field', 0.7), effects: [fx('dmg', 10)] },
      { id: 'rina.m6', src: 'M6', name: 'Squad Electric DMG +15%', target: 'team', ms: 6, onlyElement: 'Electric',
        cond: up('rina.m6', 'Rina M6 (8s after EX / Chain / Ult)', 0.6), effects: [fx('dmg', 15)] },
    ],
  },

  roxy: {
    inputs: [{ key: 'cr', label: 'Roxy CRIT Rate % (stat screen)', default: 70, help: 'Her CRIT DMG buff is 0.4% per 1% of this.' }],
    buffs: [
      { id: 'roxy.core', src: 'Core Passive', name: 'CRIT DMG for the Contamination attribute and Wind', target: 'team',
        cond: up('roxy.contam', "Contamination / Cleanse of the main DPS's attribute", 0.7),
        effects: (v, c) => [fx('critDmg', Math.min(core(c, [22, 25, 28, 31, 34, 37, 40]), 0.4 * input(c, 'cr', 70)) * v)] },
      { id: 'roxy.aa.stun', src: 'Additional Ability', name: 'Stun DMG Multiplier +30%', target: 'team',
        needs: (c) => squadHas(c, { specialty: ['Attack', 'Rupture', 'Armorer'] }),
        needsNote: 'Additional Ability needs an Attack, Rupture or Armorer teammate.', effects: [fx('stunMult', 30)] },
      { id: 'roxy.aa.vuln', src: 'Additional Ability', name: 'Enemy takes +8% DMG (Windswept)', target: 'team',
        needs: (c) => squadHas(c, { specialty: ['Attack', 'Rupture', 'Armorer'] }),
        cond: up('roxy.windswept', 'Enemy Windswept', 0.6), effects: [fx('vuln', 8)] },
      { id: 'roxy.m1', src: 'M1', name: 'Enemy All-Attribute RES -15%', target: 'team', ms: 1,
        cond: up('roxy.m1', 'Roxy M1 debuff (50s)', 0.9), effects: [fx('resIgnore', 15)] },
      { id: 'roxy.m2', src: 'M2', name: 'Stun DMG Multiplier +30%', target: 'team', ms: 2, effects: [fx('stunMult', 30)] },
    ],
  },
}
