// Turns raw-data/ (saved Prydwen page extracts) into src/data/generated/*.json.
// Run after a game patch:  1) re-import raw data (see README)  2) npm run gen
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const rawDir = join(root, 'raw-data')
const outDir = join(root, 'src', 'data', 'generated')
mkdirSync(outDir, { recursive: true })

const strip = (html = '') =>
  String(html)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*<p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#0?39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const SPECIALTY = { Defence: 'Defense' }

/** Skill group (for skill levels) and hit type (for buff filters) from the skill name. */
function classify(name, prydwenType) {
  const n = name.toLowerCase()
  const has = (s) => n.startsWith(s) || n.includes(`: ${s}`) || n.includes(s)
  if (has('ex special attack')) return { group: 'special', type: 'ex' }
  if (has('special attack')) return { group: 'special', type: 'special' }
  if (has('dash attack')) return { group: 'dodge', type: 'dash' }
  if (has('dodge counter')) return { group: 'dodge', type: 'counter' }
  if (has('dodge')) return { group: 'dodge', type: 'other' }
  if (has('chain attack')) return { group: 'chain', type: 'chain' }
  if (has('ultimate')) return { group: 'chain', type: 'ult' }
  if (has('assist') || ['Recover', 'Parry', 'Assist'].includes(prydwenType))
    return { group: 'assist', type: 'assist' }
  if (has('basic attack')) return { group: 'basic', type: 'basic' }
  const byType = {
    Basic: { group: 'basic', type: 'basic' },
    Skill: { group: 'special', type: 'special' },
    Dodge: { group: 'dodge', type: 'other' },
    Chain: { group: 'chain', type: 'chain' },
    Ultimate: { group: 'chain', type: 'ult' },
  }
  return byType[prydwenType] ?? { group: 'basic', type: 'other' }
}

// Skill-table rows that are not damage (costs, buffs such as "Squad DMG Increase").
const NOT_DAMAGE =
  /cost|energy|adrenaline|decibel|duration|cooldown|daze|stun|heal|shield|regen|point|increase|bonus|sheer force|buildup/i

const agents = []
const digest = []
for (const f of readdirSync(join(rawDir, 'agents')).sort()) {
  const d = JSON.parse(readFileSync(join(rawDir, 'agents', f), 'utf8'))
  if (d.error || !d.skills?.length || d.element === 'Unknown') continue
  const seen = new Set()
  const skills = d.skills
    .map((s) => {
      const { group, type } = classify(s.name, s.type)
      let id = slugify(s.name.split(':').pop() || s.name)
      while (seen.has(id)) id += '-2'
      seen.add(id)
      const multipliers = (s.mult ?? [])
        .filter((m) => m.base > 0 && !NOT_DAMAGE.test(m.name ?? ''))
        .map((m) => ({ name: (m.name ?? '').trim() || 'Hit', base: m.base, growth: m.growth ?? 0 }))
      return { id, name: s.name, group, type, multipliers }
    })
    .filter((s) => s.multipliers.length)
  const st = d.stats
  agents.push({
    id: d.slug,
    name: d.name,
    rarity: d.rarity === 'A' ? 'A' : 'S',
    element: d.element,
    specialty: SPECIALTY[d.style] ?? d.style,
    faction: d.faction,
    base: st
      ? { hp: st.hp, atk: st.atk, def: st.def, critRate: st.critRate, critDmg: st.critDmg, ap: st.ano_proficiency ?? 0 }
      : null,
    skills,
  })

  // Readable kit text, used when writing each agent's buffs by hand.
  const lines = [`##### ${d.name} (${d.slug}) — ${d.rarity} ${d.element} ${d.style}, ${d.faction}`]
  for (const c of d.core ?? []) {
    const vals = (c.scaling_values ?? []).map((v) => v[v.length - 1])
    let text = strip(c.description_template)
    vals.forEach((v, i) => (text = text.replaceAll(`{${i}}`, `[${v} at F; levels ${c.scaling_values[i].join('/')}]`)))
    lines.push(`CORE ${c.name}: ${text}`)
  }
  if (d.additional?.desc)
    lines.push(`ADDITIONAL ${d.additional.name} — ${strip(d.additional.condition)} ${strip(d.additional.desc)}`)
  if (d.potentials?.Effect) lines.push(`POTENTIAL ${d.potentials.Name}: ${strip(d.potentials.Effect)}`)
  // Skill text: keep only sentences that look like stat buffs / debuffs.
  const BUFF = /(increase|reduc|ignor|gain|grant|bonus)/i
  const STAT = /(DMG|CRIT|ATK|RES\b|DEF|Sheer|Max HP|PEN|Anomaly Proficiency|Anomaly Mastery|Impact)/
  for (const s of d.skills) {
    const keep = strip(s.desc)
      .split(/(?<=[.!])\s+|\n+/)
      .filter((x) => BUFF.test(x) && STAT.test(x) && !/Anti-Interrupt|invulnerable/i.test(x))
    if (keep.length) lines.push(`SKILL ${s.name}: ${keep.join(' ')}`)
  }
  d.mindscapes?.forEach((m, i) => {
    if (i === 2 || i === 4) return // M3 / M5 are skill levels
    lines.push(`M${i + 1}: ${strip(m.desc)}`)
  })
  digest.push(lines.join('\n'))
}
writeFileSync(join(outDir, 'agents.json'), JSON.stringify(agents, null, 1) + '\n')

const wengines = []
if (existsSync(join(rawDir, 'wengines', 'all.json'))) {
  for (const e of JSON.parse(readFileSync(join(rawDir, 'wengines', 'all.json'), 'utf8'))) {
    wengines.push({
      id: e.slug,
      name: e.name,
      rarity: e.rarity,
      specialty: SPECIALTY[e.type] ?? e.type,
      element: e.element || null,
      baseAtk: e.stats?.max_atk ?? 0,
      advancedStat: e.stats ? `${e.stats.stat} ${e.stats.max_special}` : '',
      passive: strip(e.desc),
    })
  }
  writeFileSync(join(outDir, 'wengines.json'), JSON.stringify(wengines, null, 1) + '\n')
}

mkdirSync(join(rawDir, 'digest'), { recursive: true })
writeFileSync(join(rawDir, 'digest', 'agents.txt'), digest.join('\n\n') + '\n')
writeFileSync(
  join(rawDir, 'digest', 'wengines.txt'),
  wengines.map((w) => `${w.id} | ${w.name} | ${w.rarity} ${w.specialty} | ${w.passive}`).join('\n') + '\n',
)
console.log(`agents: ${agents.length}, wengines: ${wengines.length}`)
