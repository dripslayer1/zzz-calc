// Patch 2026-12-02: Robin and Sunbringer. Texts from Prydwen (raw-data/digest/agents.txt).
// Only effects that change damage are coded.
import type { KitSpec } from './spec.ts'
import { core, fx, squadHas, up } from './spec.ts'

export const batch5: Record<string, KitSpec> = {
  robin: {
    buffs: [
      { id: 'robin.core.aria', src: 'Core Passive: Rousing Aria', name: 'Squad DMG (Harmonic Shield)', target: 'team',
        cond: up('robin.aria', 'Rousing Aria (20s after gaining Harmonic Shield)', 0.9),
        effects: (v, c) => [fx('dmg', core(c, [10, 11.7, 13.3, 15, 16.7, 18.3, 20]) * v)] },
      { id: 'robin.aa', src: 'Additional Ability', name: 'Stun agents ATK +800 (Robin Lv. 60)', target: 'team',
        needs: (c) => squadHas(c, { specialty: ['Armorer', 'Stun'] }) && c.main.specialty === 'Stun',
        effects: [fx('atkFlat', 800)], note: '80 + 12 per Robin level, max 800 (reached at level 60).' },
      { id: 'robin.m1', src: 'M1', name: 'Squad ignores 20% DEF (Accent Beat used)', target: 'team', ms: 1,
        cond: up('robin.m1', 'Robin M1 (80s after Accent Beat)', 0.8), effects: [fx('defShred', 20)] },
      { id: 'robin.m2', src: 'M2', name: 'Squad ignores 15% All-Attribute RES (after her Aftershock)', target: 'team', ms: 2,
        cond: up('robin.m2', 'Robin M2 (20s after her Aftershock)', 0.9), effects: [fx('resIgnore', 15)] },
      { id: 'robin.m4', src: 'M4', name: 'DMG +10%', target: 'self', ms: 4, effects: [fx('dmg', 10)] },
      { id: 'robin.m6', src: 'M6', name: 'Squad Sharp DMG +15% (Guardian Aria)', target: 'team', ms: 6,
        cond: up('robin.guardian', 'Guardian Aria (Backstage Concerto)', 0.8), effects: [fx('sharpDmg', 15)] },
    ],
  },

  sunbringer: {
    buffs: [
      { id: 'sunbringer.core', src: 'Core Passive: Eternal Day', name: 'CRIT Rate and ignore DEF', target: 'self',
        cond: up('sunbringer.day', 'Eternal Day (20s, renewed by EX / Gathering Blades)', 0.95),
        effects: (v, c) => [
          fx('critRate', core(c, [22, 25, 28, 31, 34, 37, 40]) * v),
          fx('defShred', core(c, [11, 12.5, 14, 15.5, 17, 18.5, 20]) * v),
        ] },
      { id: 'sunbringer.core.assist', src: 'Core Passive', name: 'Assist Follow-Up DMG +20%', target: 'self', skillTypes: ['assist'],
        effects: [fx('dmg', 20)] },
      { id: 'sunbringer.aa', src: 'Additional Ability: All Wishes United', name: 'Armorer Laceration DMG +25%', target: 'team',
        needs: (c) => squadHas(c, { specialty: ['Stun', 'Defense', 'Armorer'] }),
        needsNote: 'Additional Ability needs a Stun, Defense or Armorer teammate.',
        cond: up('sunbringer.wishes', 'All Wishes United (45s)', 0.95), effects: [fx('laceration', 25)] },
      { id: 'sunbringer.m1', src: 'M1', name: 'Ignore 15% Fire RES', target: 'self', ms: 1, onlyElement: 'Fire', effects: [fx('resIgnore', 15)] },
      { id: 'sunbringer.m4', src: 'M4', name: 'DMG +10%', target: 'self', ms: 4, effects: [fx('dmg', 10)] },
      { id: 'sunbringer.m6', src: 'M6', name: 'Ignore 15% DEF', target: 'self', ms: 6, effects: [fx('defShred', 15)] },
    ],
  },
}
