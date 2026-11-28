import type { Condition } from '../engine/types.ts'

// Shared conditions. Buffs from different sources that depend on the same
// situation (e.g. "inside Ether Veil") point at the same id, so one slider
// controls all of them.
export const COND = {
  lowHp: {
    id: 'lowHp',
    label: 'Main DPS HP at or below 50%',
    kind: 'uptime',
    default: 0.85,
    help: 'Yidhari drains her own HP while charging, so this is up most of the fight.',
  },
  hpDropped: {
    id: 'hpDropped',
    label: 'HP dropped in the last 5s',
    kind: 'uptime',
    default: 0.9,
    help: 'Grill O\'Wisp. Charging drains HP, so it is up for nearly every big hit.',
  },
  etherVeil: {
    id: 'etherVeil',
    label: 'Inside Ether Veil: Wellspring',
    kind: 'uptime',
    default: 0.95,
  },
  yidhariErudition: {
    id: 'yidhariErudition',
    label: 'Yidhari Erudition (M6, 30s after Ether Veil)',
    kind: 'uptime',
    default: 0.8,
  },
  luciaDarkbreaker: {
    id: 'luciaDarkbreaker',
    label: 'Darkbreaker (Lucia used a Harmony in the last 20s)',
    kind: 'uptime',
    default: 0.95,
  },
  luciaNursery: {
    id: 'luciaNursery',
    label: "Dreamer's Nursery Rhyme (Lucia, 12s)",
    kind: 'uptime',
    default: 0.9,
  },
  lycaonShred: {
    id: 'lycaonShred',
    label: 'Lycaon Ice RES shred on the enemy (30s)',
    kind: 'uptime',
    default: 0.9,
  },
  enemyLowHp: {
    id: 'enemyLowHp',
    label: 'Enemy HP below 50%',
    kind: 'uptime',
    default: 0.5,
  },
  afterEx: {
    id: 'afterEx',
    label: 'Used an EX Special in the last 12s',
    kind: 'uptime',
    default: 0.7,
  },
  afterUlt: {
    id: 'afterUlt',
    label: 'Used an Ultimate in the last 12s',
    kind: 'uptime',
    default: 0.3,
  },
  switchedIn: {
    id: 'switchedIn',
    label: 'Switched in within the last 10s',
    kind: 'uptime',
    default: 0.3,
  },
  freeze: {
    id: 'freeze',
    label: 'Squad applied Freeze / Shatter recently',
    kind: 'uptime',
    default: 0,
  },
  burning: { id: 'burning', label: 'Enemy is Burning', kind: 'uptime', default: 0 },
  assault: { id: 'assault', label: 'Squad inflicted Assault (12s)', kind: 'uptime', default: 0 },
  defensiveAssist: {
    id: 'defensiveAssist',
    label: 'Defensive / Evasive Assist in the last 10s',
    kind: 'uptime',
    default: 0.4,
  },
  chainOrUlt: {
    id: 'chainOrUlt',
    label: 'Chain Attack or Ultimate in the last 12s',
    kind: 'uptime',
    default: 0.5,
  },
  stunnerEx: {
    id: 'stunnerEx',
    label: 'Stun teammate used EX / Chain in the last 15s',
    kind: 'uptime',
    default: 0.9,
  },
  supportEx: {
    id: 'supportEx',
    label: 'Support teammate used EX / Ultimate in the last 25s',
    kind: 'uptime',
    default: 0.95,
  },
} satisfies Record<string, Condition>

export const stacks = (id: string, label: string, max: number, def: number): Condition => ({
  id,
  label,
  kind: 'stacks',
  max,
  default: def,
})
