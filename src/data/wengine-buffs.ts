// W-Engine passives that change damage (direct hits, Anomaly / Disorder, Sharp). Source: Prydwen W-Engines page (2026-11-28).
// Values are listed per refinement (R1..R5). Passives that only change Daze, Energy,
// Anomaly buildup or defence are left out. Unconditional passive stats (e.g. "CRIT Rate
// +20%") are counted here, because the stat screen does not include W-Engine passives.
import type { TeamContext } from '../engine/defs.ts'
import { byRefine } from '../engine/defs.ts'
import type { Buff, BuffBundle, Condition, Element, SkillType, StatKey } from '../engine/types.ts'
import { COND } from './conditions.ts'

type V = number | number[]
interface P {
  /** Short label. */
  n: string
  t?: 'self' | 'team'
  fx: [StatKey, V][]
  cond?: Condition
  st?: SkillType[]
  el?: Element
  /** Only counts when the equipper has this element (e.g. "Fire DMG" passives that also need Fire hits). */
  needEl?: Element
}

const up = (id: string, label: string, def: number): Condition => ({ id, label, kind: 'uptime', default: def })
const stk = (id: string, label: string, max: number, def = max): Condition => ({
  id,
  label,
  kind: 'stacks',
  max,
  default: def,
})

const val = (v: V, r: number) => (Array.isArray(v) ? byRefine(r, v) : v)

function bundle(engineId: string, engineName: string, parts: P[]) {
  return (r: number, ctx: TeamContext): BuffBundle => {
    const buffs: Buff[] = []
    const conditions: Condition[] = []
    parts.forEach((p, i) => {
      if (p.needEl && ctx.self.element !== p.needEl) return
      if (p.cond && !conditions.some((c) => c.id === p.cond!.id)) conditions.push(p.cond)
      const effects = p.fx.map(([stat, v]) => ({ stat, value: val(v, r) }))
      buffs.push({
        id: `${engineId}.${i}${p.t === 'team' ? '' : `.${ctx.self.id}`}`,
        source: engineName,
        name: `${p.n} (${effects.map((e) => `${e.value}`).join(' / ')})`,
        target: p.t ?? 'self',
        skillTypes: p.st,
        onlyElement: p.el,
        condition: p.cond?.id,
        effects,
      })
    })
    return { buffs, conditions }
  }
}

const S: Record<string, [string, P[]]> = {
  // ---------- Attack ----------
  'bellicose-blaze': ['Bellicose Blaze', [
    { n: 'CRIT Rate', fx: [['critRate', [20, 23, 26, 29, 32]]] },
    { n: 'Ignore DEF per stack (Fire Aftershock)', fx: [['defShred', [15, 17.2, 19.5, 21.7, 24]]],
      cond: stk('bellicose.stacks', 'Bellicose Blaze stacks', 2) },
  ]],
  'cannon-rotor': ['Cannon Rotor', [{ n: 'ATK %', fx: [['atkPct', [7.5, 8.6, 9.7, 10.8, 12]]] }]],
  'cloudcleave-radiance': ['Cloudcleave Radiance', [
    { n: 'Ignore Physical RES', fx: [['resIgnore', [20, 22, 24, 26, 28]]], el: 'Physical' },
    { n: 'DMG and CRIT DMG after activating an Ether Veil', fx: [['dmg', [25, 28.7, 32.5, 36.2, 40]], ['critDmg', [25, 28.7, 32.5, 36.2, 40]]],
      cond: up('cloudcleave', 'Cloudcleave buff (40s after Ether Veil)', 0.85) },
  ]],
  'cordis-germina': ['Cordis Germina', [
    { n: 'CRIT Rate', fx: [['critRate', [15, 17, 19, 21, 23]]] },
    { n: 'Electric DMG per stack', fx: [['dmg', [12.5, 14.5, 16.5, 18.5, 20]]], el: 'Electric', cond: stk('cordis.stacks', 'Cordis Germina stacks', 2) },
    { n: 'Basic / Ultimate ignore DEF at 2 stacks', fx: [['defShred', [20, 23, 26, 29, 32]]], st: ['basic', 'ult'],
      cond: up('cordis.two', 'Cordis Germina at 2 stacks', 0.9) },
  ]],
  'deep-sea-visitor': ['Deep Sea Visitor', [
    { n: 'Ice DMG', fx: [['dmg', [25, 31.5, 38, 44.5, 50]]], el: 'Ice' },
    { n: 'CRIT Rate after a Basic Attack hit', fx: [['critRate', [10, 12.5, 15, 17.5, 20]]], cond: up('dsv.basic', 'Deep Sea Visitor basic buff (8s)', 0.8) },
    { n: 'CRIT Rate after an Ice Dash Attack', fx: [['critRate', [10, 12.5, 15, 17.5, 20]]], cond: up('dsv.dash', 'Deep Sea Visitor dash buff (15s)', 0.6) },
  ]],
  'drill-rig-red-axis': ['Drill Rig - Red Axis', [
    { n: 'Basic / Dash Electric DMG', fx: [['dmg', [50, 57.5, 65, 72.5, 80]]], st: ['basic', 'dash'], el: 'Electric',
      cond: up('drillrig', 'Drill Rig buff (10s after EX / Chain)', 0.5) },
  ]],
  'gilded-blossom': ['Gilded Blossom', [
    { n: 'ATK %', fx: [['atkPct', [6, 6.9, 7.8, 8.7, 9.6]]] },
    { n: 'EX Special DMG', fx: [['dmg', [15, 17.2, 19.5, 21.8, 24]]], st: ['ex'] },
  ]],
  'heartstring-nocturne': ['Heartstring Nocturne', [
    { n: 'CRIT DMG', fx: [['critDmg', [50, 57.5, 65, 72.5, 80]]] },
    { n: 'Chain / Ultimate ignore Fire RES per stack', fx: [['resIgnore', [12.5, 14.5, 16.5, 18.5, 20]]], st: ['chain', 'ult'], el: 'Fire',
      cond: stk('heartstring.stacks', 'Heartstring stacks', 2) },
  ]],
  housekeeper: ['Housekeeper', [
    { n: 'Physical DMG per stack', fx: [['dmg', [3, 3.5, 4, 4.4, 4.8]]], el: 'Physical', cond: stk('housekeeper.stacks', 'Housekeeper stacks', 15, 10) },
  ]],
  'incarcerating-grip': ['Incarcerating Grip', [
    { n: 'CRIT Rate', fx: [['critRate', [20, 23, 26, 29, 32]]] },
    { n: 'ATK % and ignore Wind RES after a Basic Attack', fx: [['atkPct', [10, 11.5, 13, 14.5, 16]], ['resIgnore', [15, 17.3, 19.5, 21.8, 24]]],
      cond: up('grip', 'Incarcerating Grip buff (16s)', 0.9) },
  ]],
  'knight-s-extolment': ['Knight\'s Extolment', [
    { n: 'CRIT DMG per Battle Edge stack', fx: [['critDmg', [32, 36.8, 41.6, 46.4, 51.2]]], cond: stk('knight.stacks', 'Battle Edge stacks', 2) },
    { n: 'Ignore Ice RES at 2 stacks', fx: [['resIgnore', [20, 23, 26, 29, 32]]], el: 'Ice', cond: up('knight.two', 'Battle Edge at 2 stacks', 0.9) },
  ]],
  'marcato-desire': ['Marcato Desire', [
    { n: 'ATK % after EX / Chain', fx: [['atkPct', [6, 6.9, 7.8, 8.7, 9.6]]], cond: up('marcato', 'Marcato Desire buff (8s)', 0.7) },
  ]],
  'myriad-eclipse': ['Myriad Eclipse', [
    { n: 'CRIT DMG', fx: [['critDmg', [45, 51.75, 58.5, 65.25, 72]]] },
    { n: 'Ignore DEF (Absolute Zero)', fx: [['defShred', [25, 28.75, 32.5, 36.25, 40]]], cond: up('myriad', 'Absolute Zero Death Sentence (3s)', 0.6) },
  ]],
  'riot-suppressor-mark-vi': ['Riot Suppressor Mark VI', [
    { n: 'CRIT Rate', fx: [['critRate', 15]] },
    { n: 'Ether Basic Attack DMG (Charge)', fx: [['dmg', 35]], st: ['basic'], el: 'Ether', cond: up('riot', 'Riot Suppressor Charge left', 0.7) },
  ]],
  'serpentine-seeker': ['Serpentine Seeker', [
    { n: 'CRIT Rate', fx: [['critRate', [25, 28.8, 32.5, 36.3, 40]]] },
    { n: 'Electric DMG ignores DEF', fx: [['defShred', [28, 31.5, 35, 38.5, 42]]], el: 'Electric', cond: up('serpentine', 'Serpentine Seeker buff', 0.9) },
  ]],
  'severed-innocence': ['Severed Innocence', [
    { n: 'CRIT DMG', fx: [['critDmg', [30, 34.5, 39, 43.5, 48]]] },
    { n: 'CRIT DMG per stack', fx: [['critDmg', [10, 11.5, 13, 14.5, 16]]], cond: stk('severed.stacks', 'Severed Innocence stacks', 3) },
    { n: 'Electric DMG at 3 stacks', fx: [['dmg', [20, 23, 26, 29, 32]]], el: 'Electric', cond: up('severed.three', 'Severed Innocence at 3 stacks', 0.9) },
  ]],
  'sol-exuvia': ['Sol Exuvia', [
    { n: 'CRIT Rate', fx: [['critRate', 20]] },
    { n: 'Ignore Ether RES (Eclipse, Pyrois)', fx: [['resIgnore', [16, 17.5, 19, 20.5, 22]]], el: 'Ether', cond: up('sol.eclipse', 'Eclipse (Pyrois)', 0.95) },
  ]],
  'starlight-engine': ['Starlight Engine', [
    { n: 'ATK % after Dodge Counter / Quick Assist', fx: [['atkPct', [12, 13.8, 15.6, 17.4, 19.2]]], cond: up('starlight', 'Starlight Engine buff (12s)', 0.6) },
  ]],
  'starlight-engine-replica': ['Starlight Engine Replica', [
    { n: 'Physical DMG (6m+ hits)', fx: [['dmg', [36, 41, 46.5, 52, 57.5]]], el: 'Physical', cond: up('starlight.replica', 'Starlight Replica buff (8s)', 0.5) },
  ]],
  'steel-cushion': ['Steel Cushion', [
    { n: 'Physical DMG', fx: [['dmg', [20, 25, 30, 35, 40]]], el: 'Physical' },
    { n: 'DMG from behind', fx: [['dmg', [25, 31.5, 38, 44, 50]]], cond: up('steel.behind', 'Hitting from behind', 0.8) },
  ]],
  'street-superstar': ['Street Superstar', [
    { n: 'Ultimate DMG per Charge', fx: [['dmg', [15, 17.2, 19.5, 21.7, 24]]], st: ['ult'], cond: stk('superstar.stacks', 'Street Superstar Charge', 3) },
  ]],
  'the-brimstone': ['The Brimstone', [
    { n: 'ATK % per stack', fx: [['atkPct', [3.5, 4.4, 5.2, 6, 7]]], cond: stk('brimstone.stacks', 'Brimstone stacks', 8) },
  ]],
  'zanshin-herb-case': ['Zanshin Herb Case', [
    { n: 'CRIT Rate', fx: [['critRate', [10, 11.5, 13, 14.5, 16]]] },
    { n: 'CRIT Rate after Anomaly / Stun', fx: [['critRate', [10, 11.5, 13, 14.5, 16]]], cond: up('zanshin', 'Zanshin extra CRIT Rate (15s)', 0.8) },
    { n: 'Dash Attack Electric DMG', fx: [['dmg', [40, 46, 52, 58, 64]]], st: ['dash'], el: 'Electric' },
  ]],
  decrescent: ['[Lunar] Decrescent', [
    { n: 'DMG after Chain / Ultimate', fx: [['dmg', [15, 17.5, 20, 22.5, 25]]], cond: up('decrescent', 'Decrescent buff (6s)', 0.3) },
  ]],
  pleniluna: ['[Lunar] Pleniluna', [
    { n: 'Basic / Dash / Counter DMG', fx: [['dmg', [12, 14, 16, 18, 20]]], st: ['basic', 'dash', 'counter'] },
  ]],

  // ---------- Rupture ----------
  'qingming-birdcage': ['Qingming Birdcage', [
    { n: 'CRIT Rate', fx: [['critRate', [20, 23, 26, 29, 32]]] },
    { n: 'Ether DMG per Qingming Companion', fx: [['dmg', [8, 9.2, 10.4, 11.6, 12.8]]], el: 'Ether', cond: stk('qingming.stacks', 'Qingming Companion stacks', 2) },
    { n: 'EX / Ultimate Ether Sheer DMG per stack', fx: [['sheerDmg', [10, 11.5, 13, 14.5, 16]]], st: ['ex', 'ult'], el: 'Ether',
      cond: stk('qingming.stacks', 'Qingming Companion stacks', 2) },
  ]],
  'starlight-rider-faceplate': ['Starlight Rider Faceplate', [
    { n: 'CRIT Rate', fx: [['critRate', 20]] },
    { n: 'Physical Sheer DMG per stack', fx: [['sheerDmg', 10]], el: 'Physical', cond: stk('faceplate.stacks', 'Faceplate stacks', 2) },
  ]],
  'wrathful-vajra': ['Wrathful Vajra', [
    { n: 'CRIT Rate', fx: [['critRate', [20, 23, 26, 29, 32]]] },
    { n: 'Fire Sheer DMG per stack', fx: [['sheerDmg', [9, 10.35, 11.7, 13.05, 14.4]]], el: 'Fire', cond: stk('vajra.stacks', 'Wrathful Vajra stacks', 2) },
  ]],
  cobalt: ['[Cinder] Cobalt', [
    { n: 'ATK % after switching in', fx: [['atkPct', [7.2, 8.2, 9.3, 10.4, 11.5]]], cond: COND.switchedIn },
  ]],

  // ---------- Support / Stun / Defense (team buffs) ----------
  'bashful-demon': ['Bashful Demon', [
    { n: 'Ice DMG', fx: [['dmg', [15, 17.5, 20, 22, 24]]], el: 'Ice' },
    { n: 'Squad ATK % per stack', t: 'team', fx: [['atkPct', [2, 2.3, 2.6, 2.9, 3.2]]], cond: stk('bashful.stacks', 'Bashful Demon stacks', 4) },
  ]],
  'elegant-vanity': ['Elegant Vanity', [
    { n: 'Squad DMG per stack', t: 'team', fx: [['dmg', [10, 11.5, 13, 14.5, 16]]], cond: stk('vanity.stacks', 'Elegant Vanity stacks', 2) },
  ]],
  'kaboom-the-cannon': ['Kaboom the Cannon', [
    { n: 'Squad ATK % per stack', t: 'team', fx: [['atkPct', [2.5, 2.8, 3.2, 3.6, 4]]], cond: stk('kaboom.stacks', 'Kaboom stacks (1 per squad member)', 4, 3) },
  ]],
  'the-vault': ['The Vault', [
    { n: 'Squad DMG vs the target', t: 'team', fx: [['dmg', [15, 17.5, 20, 22, 24]]], cond: up('vault', 'The Vault debuff (2s, refreshed)', 0.5) },
  ]],
  thoughtbop: ['Thoughtbop', [
    { n: 'Squad DMG per stack', t: 'team', fx: [['dmg', [12.5, 14.3, 16.1, 17.9, 20]]], cond: stk('thoughtbop.stacks', 'Thoughtbop stacks', 2) },
    { n: 'Squad ATK % at 2 stacks', t: 'team', fx: [['atkPct', [10, 11.5, 13, 14.5, 16]]], cond: up('thoughtbop.two', 'Thoughtbop at 2 stacks', 0.9) },
  ]],
  'unfettered-game-ball': ['Unfettered Game Ball', [
    { n: 'Squad CRIT Rate vs the target', t: 'team', fx: [['critRate', [12, 13.5, 15.5, 17.5, 20]]], cond: up('gameball', 'Game Ball debuff (12s)', 0.6) },
  ]],
  'weeping-cradle': ['Weeping Cradle', [
    { n: 'Squad DMG vs the struck target (average)', t: 'team', fx: [['dmg', [15.1, 18.5, 22.5, 26.5, 29.9]]],
      cond: up('weeping', 'Weeping Cradle debuff on the target', 0.8) },
  ]],
  'mark-iii': ['[Reverb] Mark III', [
    { n: 'Squad ATK % after Chain / Ultimate', t: 'team', fx: [['atkPct', [8, 9, 10, 11, 12]]], cond: up('markiii', 'Reverb Mark III (10s)', 0.3) },
  ]],
  'chief-sidekick': ['Chief Sidekick', [
    { n: 'Squad DMG per stack', t: 'team', fx: [['dmg', [12.5, 14.4, 16.3, 18.1, 20]]], cond: stk('sidekick.stacks', 'Chief Sidekick stacks', 2) },
  ]],
  'crimson-moon-casket': ['Crimson Moon Casket', [
    { n: 'Other squad members DMG', t: 'team', fx: [['dmg', [20, 23, 26, 29, 32]]], cond: up('casket', 'Crimson Moon Casket buff (50s)', 0.9) },
  ]],
  'ice-jade-teapot': ['Ice-Jade Teapot', [
    { n: 'Squad DMG (15+ Tea-riffic)', t: 'team', fx: [['dmg', [20, 23, 26, 29, 32]]], cond: up('teapot', 'Teapot squad buff (10s)', 0.8) },
  ]],
  'neon-fantasies': ['Neon Fantasies', [
    { n: 'Squad DMG per stack', t: 'team', fx: [['dmg', [15, 17, 19.5, 21, 24]]], cond: stk('neon.stacks', 'Neon Fantasies stacks', 2) },
    { n: 'Anomaly Proficiency', fx: [['ap', [90, 103, 117, 130, 145]]] },
    { n: 'Anomaly Proficiency at 2 stacks', fx: [['ap', [60, 69, 78, 87, 96]]], cond: up('neon.ap', 'Neon Fantasies at 2 stacks', 0.9) },
  ]],
  'roaring-fur-nace': ['Roaring Fur-nace', [
    { n: 'Squad DMG per stack', t: 'team', fx: [['dmg', [10, 11.5, 13, 14.5, 16]]], cond: stk('furnace.stacks', 'Roaring Fur-nace stacks', 2) },
  ]],
  'spectral-gaze': ['Spectral Gaze', [
    { n: 'Enemy DEF reduced', t: 'team', fx: [['defShred', [25, 28.75, 32.5, 36.25, 40]]], cond: up('spectral', 'Spectral Gaze debuff (5s)', 0.7) },
  ]],
  'blazing-laurel': ['Blazing Laurel', [
    { n: 'Ice CRIT DMG per Wilt stack', t: 'team', el: 'Ice', fx: [['critDmg', [1.5, 1.72, 1.95, 2.17, 2.4]]], cond: stk('laurel.wilt', 'Wilt stacks', 20) },
    { n: 'Fire CRIT DMG per Wilt stack', t: 'team', el: 'Fire', fx: [['critDmg', [1.5, 1.72, 1.95, 2.17, 2.4]]], cond: stk('laurel.wilt', 'Wilt stacks', 20) },
  ]],
  'yesterday-calls': ['Yesterday Calls', [
    { n: 'Squad CRIT DMG (3 stacks)', t: 'team', fx: [['critDmg', [30, 34.5, 39, 43.5, 48]]], cond: up('yesterday', 'Yesterday Calls squad buff (40s)', 0.8) },
  ]],
  'half-sugar-bunny': ['Half-Sugar Bunny', [
    { n: 'Squad ATK % and Max HP %', t: 'team', fx: [['atkPct', [10, 11.5, 13, 14.5, 16]], ['hpPct', [10, 11.5, 13, 14.5, 16]]] },
    { n: 'Squad CRIT DMG after an Ether Veil', t: 'team', fx: [['critDmg', [30, 34.5, 39, 43.5, 48]]], cond: up('halfsugar', 'Half-Sugar Bunny CRIT DMG (60s)', 0.9) },
  ]],
  'tusks-of-fury': ['Tusks of Fury', [
    { n: 'Squad DMG after Interrupt / Perfect Dodge', t: 'team', fx: [['dmg', [18, 22.5, 27, 31.5, 36]]], cond: up('tusks', 'Tusks of Fury buff (20s)', 0.6) },
  ]],
  'ode-of-resurrected-wings': ['Ode of Resurrected Wings', [
    { n: 'Squad DMG after Refringe', t: 'team', fx: [['dmg', [30, 34.5, 39, 43.5, 48]]], cond: up('ode', 'Ode squad buff (30s after Refringe)', 0.8) },
    { n: 'Anomaly Proficiency', fx: [['ap', [96, 105, 115, 125, 135]]] },
    { n: 'Anomaly DMG after Refringe', fx: [['anomalyDmg', [20, 23, 26, 29, 32]]], st: ['anomaly'], cond: up('ode', 'Ode squad buff (30s after Refringe)', 0.8) },
  ]],
  'bunny-band': ['Bunny Band', [{ n: 'ATK % while shielded', fx: [['atkPct', [10, 11.5, 13, 14.5, 16]]], cond: up('bunnyband', 'Shielded', 0.7) }]],
  'tremor-trigram-vessel': ['Tremor Trigram Vessel', [
    { n: 'EX / Ultimate DMG', fx: [['dmg', [25, 28.7, 32.5, 36.2, 40]]], st: ['ex', 'ult'] },
  ]],
  'box-cutter': ['Box Cutter', [
    { n: 'Physical DMG after Aftershock', fx: [['dmg', [15, 17.3, 19.5, 21.8, 24]]], el: 'Physical', cond: up('boxcutter', 'Box Cutter buff (10s)', 0.7) },
  ]],
  'the-simmering-pot': ['The Simmering Pot', [
    { n: 'DMG after Assist Follow-Up', fx: [['dmg', [7.2, 8.2, 9.2, 10.2, 11.5]]], cond: up('simmering', 'Simmering Pot buff (30s)', 0.8) },
  ]],
  'the-restrained': ['The Restrained', [
    { n: 'Basic Attack DMG per stack', fx: [['dmg', [6, 7.5, 9, 10.5, 12]]], st: ['basic'], cond: stk('restrained.stacks', 'The Restrained stacks', 5) },
  ]],
  'demara-battery-mark-ii': ['Demara Battery Mark II', [{ n: 'Electric DMG', fx: [['dmg', [15, 17.5, 20, 22, 24]]], el: 'Electric' }]],

  // ---------- Anomaly / Armorer ----------
  'angel-in-the-shell': ['Angel in the Shell', [
    { n: 'Anomaly Proficiency', fx: [['ap', [90, 103, 117, 130, 144]]] },
    { n: 'DMG vs Anomaly enemies (Ether agent)', fx: [['dmg', [20, 23, 26, 29, 32]]], needEl: 'Ether', cond: up('angel', 'Enemy under an Anomaly', 0.7) },
    { n: 'Attribute Anomaly DMG (Ether agent)', fx: [['anomalyDmg', [10, 11.5, 13, 14.5, 16]]], st: ['anomaly'], needEl: 'Ether',
      cond: up('angel.buff', 'Angel in the Shell buff (15s after on-field / Special / EX)', 0.9) },
  ]],
  'flight-of-fancy': ['Flight of Fancy', [
    { n: 'Anomaly Proficiency per stack (Ether DMG)', fx: [['ap', [20, 23, 26, 29, 32]]], cond: stk('flight.stacks', 'Flight of Fancy stacks', 6) },
  ]],
  'joyau-dore': ['Joyau Dore', [
    { n: 'Anomaly Proficiency', fx: [['ap', [70, 80, 90, 100, 110]]] },
    { n: 'Windswept / Vortex DMG per stack', fx: [['anomalyDmg', [7, 8, 9, 10, 11]]], st: ['anomaly'], el: 'Wind', cond: stk('joyau.stacks', 'Joyau Dore stacks', 2) },
    { n: 'Squad Anomaly Proficiency at 2 stacks', t: 'team', fx: [['ap', [60, 69, 78, 87, 96]]], cond: up('joyau.squad', 'Joyau Dore at 2 stacks (40s)', 0.9) },
  ]],
  'timeweaver': ['Timeweaver', [
    { n: 'Anomaly Proficiency (Special / EX on Anomaly enemy)', fx: [['ap', [75, 85, 95, 105, 115]]], cond: up('timeweaver', 'Timeweaver AP buff (15s)', 0.9) },
    { n: 'Disorder DMG at 375+ Anomaly Proficiency', fx: [['disorderDmg', [25, 27.5, 30, 32.5, 35]]], st: ['disorder'],
      cond: up('timeweaver.375', 'Timeweaver: Anomaly Proficiency is 375 or more', 1) },
  ]],
  'weeping-gemini': ['Weeping Gemini', [
    { n: 'Anomaly Proficiency per stack', fx: [['ap', [30, 34, 38, 42, 46]]], cond: stk('gemini.stacks', 'Weeping Gemini stacks', 4, 3) },
  ]],
  'bravo': ['[Magnetic Storm] Bravo', [
    { n: 'Anomaly Proficiency after buildup', fx: [['ap', [25, 28, 32, 36, 40]]], cond: up('bravo', 'Bravo buff (10s every 20s)', 0.5) },
  ]],
  'mark-ii': ['[Reverb] Mark II', [
    { n: 'Squad Anomaly Proficiency after EX / Chain', t: 'team', fx: [['ap', [10, 12, 13, 15, 16]]], cond: up('markii', 'Reverb Mark II (10s every 20s)', 0.5) },
  ]],
  'metanukimorphosis': ['Metanukimorphosis', [
    { n: 'Squad Anomaly Proficiency after Aftershock', t: 'team', fx: [['ap', [60, 69, 78, 87, 98]]], cond: up('metanuki', 'Metanukimorphosis squad AP (40s)', 0.9) },
  ]],
  'bloodmarrow-coffer': ['Bloodmarrow Coffer', [
    { n: 'DMG per 1% CRIT Rate above 100%', fx: [['dmg', [0.48, 0.56, 0.64, 0.72, 0.8]]],
      cond: stk('bloodmarrow', 'Bloodmarrow Coffer: CRIT Rate points above 100% (max 50)', 50, 20) },
  ]],
  'candlelit-scheme': ['Candlelit Scheme', [
    { n: 'CRIT Rate after EX', fx: [['critRate', [8, 9.2, 10.4, 11.6, 12.8]]], cond: up('candlelit', 'Candlelit Scheme (40s after EX)', 0.95) },
    { n: 'DMG vs enemies below 50% HP', fx: [['dmg', [15, 17.3, 19.5, 21.8, 24]]], cond: up('candlelit.hp', 'Enemy below 50% HP', 0.5) },
  ]],
  'dragonfire-mirage': ['Dragonfire Mirage', [
    { n: 'CRIT Rate', fx: [['critRate', [20, 22, 24, 26, 28]]] },
    { n: 'Fire DMG and Fire Sharp DMG after EX / entering combat', fx: [['dmg', [20, 23, 26, 29, 32]], ['sharpDmg', [10, 11.5, 13, 14.5, 16]]], el: 'Fire',
      cond: up('dragonfire', 'Dragonfire Mirage (25s after EX)', 0.95) },
  ]],
  'iridescent-starsong': ['Iridescent Starsong', [
    { n: 'Squad Laceration DMG (after a shield)', t: 'team', fx: [['laceration', [15, 17.3, 19.5, 21.8, 24]]], cond: up('starsong.lac', 'Iridescent Starsong Laceration (after a shield)', 0.9) },
    { n: 'Squad DMG per stack (after her Aftershock)', t: 'team', fx: [['dmg', [8.5, 9.8, 11, 12.3, 13.6]]], cond: stk('starsong.stacks', 'Iridescent Starsong stacks', 2) },
  ]],
  'catty-luck': ['Catty Luck', [
    { n: 'DEF %', fx: [['defPct', [8, 9, 10, 11, 12]]] },
    { n: 'DEF % after EX', fx: [['defPct', [8, 9, 10, 11, 12]]], cond: up('catty', 'Catty Luck (40s after EX)', 0.95) },
  ]],
  'lunar-semiluna': ['[Lunar] Semiluna', [
    { n: 'Basic Attack DMG after EX', fx: [['dmg', [18, 21, 24, 27, 30]]], st: ['basic'], cond: up('semiluna', 'Semiluna (10s after EX)', 0.6) },
  ]],
  'boisterous-echoes': ['Boisterous Echoes', [
    { n: 'DMG vs Anomaly enemies', fx: [['dmg', [11.5, 13.2, 15, 16.7, 18.4]]], cond: up('boisterous', 'Enemy under an Anomaly', 0.7) },
  ]],
  'electro-lip-gloss': ['Electro-Lip Gloss', [
    { n: 'ATK % and DMG while an enemy has an Anomaly', fx: [['atkPct', [10, 11.5, 13, 14.5, 16]], ['dmg', [15, 17.5, 20, 22.5, 25]]],
      cond: up('lipgloss', 'Enemy under an Anomaly', 0.7) },
  ]],
  'flamemaker-shaker': ['Flamemaker Shaker', [
    { n: 'DMG per stack', fx: [['dmg', [3.5, 4.4, 5.2, 6.1, 7]]], cond: stk('flamemaker.stacks', 'Flamemaker stacks', 10, 6) },
    { n: 'Anomaly Proficiency at 5+ stacks', fx: [['ap', [50, 62, 75, 87, 100]]], cond: up('flamemaker.ap', 'Flamemaker at 5+ stacks', 0.8) },
  ]],
  'frostfall-sickle': ['Frostfall Sickle', [
    { n: 'Ice DMG per stack', fx: [['dmg', [20, 23, 26, 29, 32]]], el: 'Ice', needEl: 'Ice', cond: stk('frostfall.stacks', 'Frostfall stacks', 2) },
  ]],
  'fusion-compiler': ['Fusion Compiler', [
    { n: 'ATK %', fx: [['atkPct', [12, 15, 18, 21, 24]]] },
    { n: 'Anomaly Proficiency per stack (Special / EX)', fx: [['ap', [25, 31, 37, 43, 50]]], cond: stk('fusion.stacks', 'Fusion Compiler stacks', 3, 2) },
  ]],
  'hailstorm-shrine': ['Hailstorm Shrine', [
    { n: 'CRIT DMG', fx: [['critDmg', [50, 57, 65, 72, 80]]] },
    { n: 'Ice DMG per stack', fx: [['dmg', [20, 23, 26, 29, 32]]], el: 'Ice', cond: stk('hailstorm.stacks', 'Hailstorm stacks', 2) },
  ]],
  'plume-of-rebirth': ['Plume of Rebirth', [
    { n: 'Anomaly Proficiency', fx: [['ap', [90, 99, 108, 117, 126]]] },
    { n: 'Fire DMG after an Anomaly crit', fx: [['dmg', [40, 44, 48, 52, 56]]], el: 'Fire', cond: up('plume', 'Plume of Rebirth buff (20s)', 0.8) },
  ]],
  'practiced-perfection': ['Practiced Perfection', [
    { n: 'Physical DMG per stack', fx: [['dmg', [20, 23, 26, 29, 32]]], el: 'Physical', cond: stk('practiced.stacks', 'Practiced Perfection stacks', 2) },
  ]],
  'rainforest-gourmet': ['Rainforest Gourmet', [
    { n: 'ATK % per stack', fx: [['atkPct', [2.5, 2.8, 3.2, 3.6, 4]]], cond: stk('rainforest.stacks', 'Rainforest stacks', 10, 6) },
  ]],
  'roaring-ride': ['Roaring Ride', [
    { n: 'ATK % (random)', fx: [['atkPct', [8, 9.2, 10.4, 11.6, 12.8]]], cond: up('roaringride', 'Roaring Ride ATK roll', 0.33) },
    { n: 'Anomaly Proficiency (random)', fx: [['ap', [40, 46, 52, 58, 64]]], cond: up('roaringride.ap', 'Roaring Ride AP roll', 0.33) },
  ]],
  'sharpened-stinger': ['Sharpened Stinger', [
    { n: 'Physical DMG per stack', fx: [['dmg', [12, 15, 18, 21, 24]]], el: 'Physical', cond: stk('stinger.stacks', 'Predatory Instinct stacks', 3) },
  ]],
  'crimson-thirst': ['Crimson Thirst', [
    { n: 'CRIT Rate', fx: [['critRate', [25, 27.5, 30, 32.5, 35]]] },
    { n: 'Electric DMG', fx: [['dmg', [15, 17.5, 20, 22.5, 25]]], el: 'Electric' },
    { n: 'Electric Sharp DMG after EX / Maim', fx: [['sharpDmg', [10, 11.5, 13, 14.5, 16]]], el: 'Electric', cond: up('crimsonthirst', 'Crimson Thirst buff (40s)', 0.95) },
  ]],
}

export const wengineBuffs: Record<string, (r: number, ctx: TeamContext) => BuffBundle> = Object.fromEntries(
  Object.entries(S).map(([id, [name, parts]]) => [id, bundle(id, name, parts)]),
)
