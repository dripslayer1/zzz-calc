// Agent buffs, Hugo → Nangong Yu. Source: Prydwen kit texts (2026-11-28).
import type { TeamContext } from '../../engine/defs.ts'
import type { KitSpec } from './spec.ts'
import { core, fx, input, squadHas, stk, up } from './spec.ts'

const others = (c: TeamContext) => c.team.filter((a) => a.id !== c.self.id)

export const batch2: Record<string, KitSpec> = {
  hugo: {
    buffs: [
      { id: 'hugo.core.reverb', src: 'Core Passive: Dark Abyss Reverb', name: 'CRIT Rate +12%, CRIT DMG +25%', target: 'self',
        cond: up('hugo.reverb', 'Hugo Dark Abyss Reverb', 0.8), effects: [fx('critRate', 12), fx('critDmg', 25)] },
      { id: 'hugo.core.atk', src: 'Core Passive', name: 'ATK + per Stun teammate', target: 'self',
        effects: (_v, c) => {
          const n = Math.min(2, others(c).filter((a) => a.specialty === 'Stun').length)
          const one = core(c, [25, 50, 80, 120, 180, 270, 300])
          const two = core(c, [75, 150, 240, 360, 540, 810, 900])
          return [fx('atkFlat', n === 0 ? 0 : n === 1 ? one : two)]
        } },
      { id: 'hugo.aa.chain', src: 'Additional Ability', name: 'Chain Attack DMG +15%', target: 'self', skillTypes: ['chain'],
        needs: (c) => squadHas(c, { specialty: ['Stun'], sameElement: true }),
        needsNote: 'Additional Ability needs a Stun or Ice teammate.', effects: [fx('dmg', 15)] },
      { id: 'hugo.aa.totalize', src: 'Additional Ability', name: 'Totalize DMG +40% (EX / Ult on Stunned)', target: 'self',
        skillTypes: ['ex', 'ult'], onlyStunned: true,
        needs: (c) => squadHas(c, { specialty: ['Stun'], sameElement: true }), effects: [fx('dmg', 40)],
        note: 'The Totalize multiplier bonus itself depends on remaining Stun time and is not counted.' },
      { id: 'hugo.m1', src: 'M1', name: 'Totalize CRIT Rate +12%, CRIT DMG +30%', target: 'self', ms: 1,
        skillTypes: ['ex', 'ult'], onlyStunned: true, effects: [fx('critRate', 12), fx('critDmg', 30)] },
      { id: 'hugo.m2', src: 'M2', name: 'Totalize ignores 15% DEF', target: 'self', ms: 2,
        skillTypes: ['ex', 'ult'], onlyStunned: true, effects: [fx('defShred', 15)] },
      { id: 'hugo.m4', src: 'M4', name: 'Ignore 12% Ice RES', target: 'self', ms: 4,
        cond: up('hugo.m4', 'Hugo M4 (15s after Charged Shot)', 0.8), effects: [fx('resIgnore', 12)] },
      { id: 'hugo.m6', src: 'M6', name: 'Totalize DMG +60%', target: 'self', ms: 6,
        skillTypes: ['ex', 'ult'], onlyStunned: true, effects: [fx('dmg', 60)] },
    ],
  },

  'jane-doe': {
    buffs: [
      { id: 'jane.m2', src: 'M2', name: 'Ignore 15% DEF (Gnawed)', target: 'self', ms: 2, effects: [fx('defShred', 15)] },
      { id: 'jane.m2.assault', src: 'M2', name: 'Squad Assault ignores 15% DEF (Gnawed)', target: 'team', ms: 2,
        skillTypes: ['anomaly'], onlyElement: 'Physical', needs: (c) => !c.isMain, effects: [fx('defShred', 15)] },
      { id: 'jane.core.crit', src: 'Core Passive', name: 'Assault can crit (Gnawed): CRIT Rate + 0.16% per AP, CRIT DMG 50%', target: 'self',
        skillTypes: ['anomaly'], onlyElement: 'Physical',
        effects: (_v, c) => [
          fx('anomalyCritRate', core(c, [20, 25, 28, 31, 34, 37, 40])),
          fx('anomalyCritPerAp', core(c, [0.1, 0.11, 0.12, 0.13, 0.14, 0.15, 0.16])),
          fx('anomalyCritDmg', 50 + (c.selfConfig.mindscape >= 2 ? 50 : 0)),
        ] },
      { id: 'jane.m4', src: 'M4', name: 'Squad Attribute Anomaly DMG +18%', target: 'team', ms: 4, skillTypes: ['anomaly'],
        cond: up('jane.m4', 'Jane M4 (15s after Assault / Disorder)', 0.8), effects: [fx('anomalyDmg', 18)] },
    ],
  },

  'ju-fufu': {
    inputs: [{ key: 'atk', label: 'Ju Fufu ATK (stat screen)', default: 3000, help: 'Above 2,800 ATK her CRIT DMG buff grows.' }],
    buffs: [
      { id: 'jufufu.roar.cd', src: "Core Passive: Tiger's Roar", name: 'Squad CRIT DMG', target: 'team',
        cond: up('jufufu.roar', "Tiger's Roar (30s)", 0.9),
        effects: (v, c) => {
          const extra = Math.min(30, Math.max(0, Math.floor((input(c, 'atk', 3000) - 2800) / 100)) * 5)
          return [fx('critDmg', (core(c, [10, 11.7, 13.3, 15, 16.7, 18.3, 20]) + extra + (c.selfConfig.mindscape >= 2 ? 22 : 0)) * v)]
        } },
      { id: 'jufufu.roar.chain', src: "Core Passive: Tiger's Roar", name: 'Chain / Ultimate DMG', target: 'team',
        skillTypes: ['chain', 'ult'], cond: up('jufufu.roar', "Tiger's Roar (30s)", 0.9),
        effects: (v, c) => [fx('dmg', core(c, [20, 23.3, 26.7, 30, 33.3, 36.7, 40]) * v)] },
      { id: 'jufufu.m1', src: 'M1', name: 'Stun DMG Multiplier +35%', target: 'team', ms: 1,
        cond: up('jufufu.m1', 'Ju Fufu Chain Attack hit the stunned enemy', 0.9), effects: [fx('stunMult', 35)] },
      { id: 'jufufu.aa.stun', src: 'Additional Ability (Dec 2026 update)', name: 'Stun DMG Multiplier +20% (Tiger\'s Roar hits)', target: 'team',
        needs: (c) => squadHas(c, { specialty: ['Attack', 'Rupture'] }),
        needsNote: 'Additional Ability needs an Attack or Rupture teammate.',
        cond: up('jufufu.roar', "Tiger's Roar (30s)", 0.9), effects: [fx('stunMult', 20)] },
    ],
  },

  koleda: {
    buffs: [
      { id: 'koleda.aa', src: 'Additional Ability', name: 'Chain Attack DMG +35% per stack vs Stunned', target: 'team',
        skillTypes: ['chain'], onlyStunned: true,
        needs: (c) => squadHas(c, { specialty: ['Rupture', 'Armorer'], sameElement: true, sameFaction: true }),
        needsNote: 'Additional Ability needs a Rupture, Armorer, Fire or Belobog teammate.',
        cond: stk('koleda.aa', 'Koleda Chain Attack debuff stacks', 2, 2), effects: [fx('dmg', 35)] },
    ],
  },

  lighter: {
    inputs: [{ key: 'impact', label: 'Lighter Impact (stat screen)', default: 200, help: 'Elation grows above 170 Impact.' }],
    buffs: [
      { id: 'lighter.core.ice', src: 'Core Passive: Morale Burst', name: 'Enemy Ice RES -15%', target: 'team', onlyElement: 'Ice',
        cond: up('lighter.shred', 'Lighter RES shred (30s)', 0.85),
        effects: (v, c) => [fx('resIgnore', (15 + (c.selfConfig.mindscape >= 1 ? 10 : 0)) * v)] },
      { id: 'lighter.core.fire', src: 'Core Passive: Morale Burst', name: 'Enemy Fire RES -15%', target: 'team', onlyElement: 'Fire',
        cond: up('lighter.shred', 'Lighter RES shred (30s)', 0.85),
        effects: (v, c) => [fx('resIgnore', (15 + (c.selfConfig.mindscape >= 1 ? 10 : 0)) * v)] },
      ...(['Ice', 'Fire'] as const).map((el) => ({
        id: `lighter.elation.${el}`, src: 'Additional Ability: Elation', name: `${el} DMG per Elation stack`, target: 'team' as const,
        onlyElement: el,
        needs: (c: TeamContext) => squadHas(c, { specialty: ['Attack'], sameFaction: true }),
        needsNote: 'Additional Ability needs an Attack or Sons of Calydon teammate.',
        cond: stk('lighter.elation', 'Elation stacks', 20, 20),
        effects: (n: number, c: TeamContext) => {
          const per = 1.25 + 0.25 * Math.max(0, Math.floor((input(c, 'impact', 200) - 170) / 10))
          const mult = c.selfConfig.mindscape >= 2 ? 1.2 : 1
          return [fx('dmg', Math.min(75 * mult, per * n * mult))]
        },
      })),
      { id: 'lighter.m2', src: 'M2', name: 'Stun DMG Multiplier +25% (Collapse)', target: 'team', ms: 2,
        effects: [fx('stunMult', 25)] },
    ],
  },

  lucy: {
    buffs: [
      { id: 'lucy.m4', src: 'M4', name: 'CRIT DMG +10% while Cheer On!', target: 'team', ms: 4,
        cond: up('lucy.cheer', 'Lucy Cheer On!', 0.6), effects: [fx('critDmg', 10)] },
    ],
  },

  manato: {
    sheer: { fromAtk: 0.3, fromHp: 0.1 },
    buffs: [
      { id: 'manato.core', src: 'Core Passive: Molten Edge', name: 'CRIT Rate +10%, Fire DMG', target: 'self',
        cond: up('manato.molten', 'Manato in Molten Edge', 0.7),
        effects: (v, c) => [fx('critRate', 10 * v), fx('dmg', core(c, [10, 11.7, 13.3, 15, 16.7, 18.3, 20]) * v)] },
      { id: 'manato.core.cd', src: 'Core Passive', name: 'HP-consuming slashes CRIT DMG', target: 'self',
        skillTypes: ['basic', 'assist'], cond: up('manato.molten', 'Manato in Molten Edge', 0.7),
        effects: (v, c) => [fx('critDmg', core(c, [25, 29.2, 33.3, 37.5, 41.7, 45.8, 50]) * v)] },
      { id: 'manato.m1', src: 'M1', name: 'Basic / Assist Fire DMG up to +20%', target: 'self', ms: 1,
        skillTypes: ['basic', 'assist'], effects: [fx('dmg', 20)] },
      { id: 'manato.m2', src: 'M2', name: 'Ignore 8% Fire RES', target: 'self', ms: 2,
        cond: up('manato.molten', 'Manato in Molten Edge', 0.7), effects: [fx('resIgnore', 8)] },
      { id: 'manato.m4', src: 'M4', name: 'Max HP +8%', target: 'self', ms: 4, effects: [fx('hpPct', 8)] },
      { id: 'manato.m6', src: 'M6', name: 'Fire DMG +3% per stack', target: 'self', ms: 6,
        cond: stk('manato.m6', 'Manato M6 stacks', 5, 5), effects: [fx('dmg', 3)] },
    ],
  },

  miyabi: {
    buffs: [
      { id: 'miyabi.aa', src: 'Additional Ability', name: 'Shimotsuki DMG +60%', target: 'self', skillTypes: ['basic'],
        needs: (c) => squadHas(c, { specialty: ['Support'], sameFaction: true }),
        needsNote: 'Additional Ability needs a Support or Section 6 teammate.', effects: [fx('dmg', 60)] },
      { id: 'miyabi.ult', src: 'Ultimate', name: 'Ice DMG +30%', target: 'self',
        cond: up('miyabi.ult', 'Miyabi Ultimate buff (12s)', 0.4), effects: [fx('dmg', 30)] },
      { id: 'miyabi.m1', src: 'M1', name: 'Shimotsuki ignores up to 36% DEF', target: 'self', ms: 1, skillTypes: ['basic'],
        effects: [fx('defShred', 36)] },
      { id: 'miyabi.m2', src: 'M2', name: 'CRIT Rate +15%; Kazahana / Dodge Counter DMG +30%', target: 'self', ms: 2,
        effects: [fx('critRate', 15)] },
      { id: 'miyabi.m6', src: 'M6', name: 'Shimotsuki DMG +30%', target: 'self', ms: 6, skillTypes: ['basic'], effects: [fx('dmg', 30)] },
    ],
  },

  'nangong-yu': {
    buffs: [
      { id: 'nangong.core.dmg', src: 'Core Passive', name: 'Squad DMG', target: 'team',
        cond: up('nangong.dmg', 'Nangong Yu squad DMG buff (30s)', 0.95),
        effects: (v, c) => [fx('dmg', core(c, [13, 15, 17, 19, 21, 23, 25]) * v)] },
      { id: 'nangong.misstep', src: 'Core Passive: Misstep', name: 'Stun DMG Multiplier', target: 'team',
        cond: up('nangong.misstep', 'Misstep on the stunned enemy', 1),
        effects: (v, c) => [fx('stunMult', (30 + (c.selfConfig.mindscape >= 2 ? 30 : 0)) * v)] },
      { id: 'delusion.atk', src: 'Ultimate (Ether Veil: Delusion Reprise)', name: 'Squad ATK +50', target: 'team',
        cond: up('delusion.veil', 'Ether Veil: Delusion Reprise (30s)', 0.6), effects: [fx('atkFlat', 50)] },
      { id: 'nangong.m1', src: 'M1', name: 'Enemy All-Attribute RES -18%', target: 'team', ms: 1,
        cond: up('nangong.m1', 'Nangong Yu M1 debuff (40s)', 0.95), effects: [fx('resIgnore', 18)] },
      { id: 'nangong.core.ap', src: 'Core Passive', name: 'Anomaly Proficiency', target: 'self',
        effects: (_v, c) => [fx('ap', core(c, [60, 70, 80, 90, 100, 110, 120]) + (c.selfConfig.mindscape >= 4 ? 40 : 0))] },
    ],
  },
}
