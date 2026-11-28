// Game data import, run after a patch (dev server must be running: npm run dev).
//
// 1. Open https://www.prydwen.gg/zenless/characters in a browser.
// 2. Paste this file into the DevTools console. It reads every agent page plus the
//    W-Engine list (about 1 request per second) and sends the data to
//    http://localhost:5180/import.html, which saves it under raw-data/.
//    Batches are passed in the page address, so the tab moves to localhost
//    between batches: go back to the characters page and run it again until it
//    says "all done".
// 3. Run `npm run gen` to rebuild src/data/generated/, then code any new
//    agent's buffs in src/data/kits/ (raw-data/digest/agents.txt has the texts).
;(async () => {
  const BATCH = 22
  const done = JSON.parse(localStorage.getItem('zzzImportDone') || '[]')
  const all = [
    ...new Set(
      [...document.querySelectorAll('a[href*="/zenless/characters/"]')]
        .map((a) => a.getAttribute('href').split('/').pop())
        .filter(Boolean),
    ),
  ]
  const todo = all.filter((s) => !done.includes(s))

  const flight = (html) => {
    const re = /self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g
    let m
    let payload = ''
    while ((m = re.exec(html))) payload += JSON.parse(m[1])
    return payload
  }

  async function agent(slug) {
    try {
      const payload = flight(await (await fetch(`/zenless/characters/${slug}`)).text())
      const enc = new TextEncoder()
      const dec = new TextDecoder()
      const jrows = {}
      for (const l of payload.split('\n')) {
        const mm = l.match(/^([0-9a-f]+):([[{"].*)$/)
        if (mm) jrows[mm[1]] = mm[2]
      }
      // Long texts are stored as "$<id>" references to "<id>:T<hexlen>,<text>" rows.
      const trow = (id) => {
        const mm = new RegExp(`(?<![0-9a-f])${id}:T([0-9a-f]+),`).exec(payload)
        if (!mm) return null
        const start = mm.index + mm[0].length
        const n = parseInt(mm[1], 16)
        return dec.decode(enc.encode(payload.slice(start, start + n + 10)).slice(0, n))
      }
      const resolve = (x, depth = 0) => {
        if (depth > 6) return x
        if (typeof x === 'string' && /^\$[0-9a-f]+$/.test(x)) {
          const id = x.slice(1)
          const t = trow(id)
          if (t !== null) return t
          if (id in jrows) {
            try {
              return resolve(JSON.parse(jrows[id]), depth + 1)
            } catch {
              return x
            }
          }
          return x
        }
        if (Array.isArray(x)) return x.map((v) => resolve(v, depth))
        if (x && typeof x === 'object')
          return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, resolve(v, depth)]))
        return x
      }
      const line = payload.split('\n').find((l) => l.includes('"character":{') && l.includes(`"slug":"${slug}"`))
      if (!line) return { slug, error: 'no character data' }
      const find = (x) => {
        if (x && typeof x === 'object') {
          if (x.character && x.character.slug === slug) return x
          for (const v of Object.values(x)) {
            const r = find(v)
            if (r) return r
          }
        }
        return null
      }
      const raw = find(JSON.parse(line.slice(line.indexOf(':') + 1)))
      const c = resolve({ ...raw.character, review: null, howToPlay: null, pros: null, cons: null, videos: null })
      const d = c.data || {}
      const stats = resolve(raw.statsData)
      const pots = resolve(raw.potentials)
      return {
        slug,
        name: c.name,
        rarity: c.rarity,
        element: c.element,
        style: c.style,
        faction: c.faction,
        stats: (Array.isArray(stats) ? stats[0] : null) || null,
        skills: (d.skills || []).map((s) => ({
          name: s.name,
          type: s.skill_type,
          desc: s.description,
          mult: (s.multipliers || []).map((x) => ({ name: x.name, base: x.dmg_base, growth: x.dmg_growth })),
        })),
        core: d.core_skills,
        additional: { name: d.additional_ability_name, condition: d.additional_ability_condition, desc: d.additional_ability_description },
        mindscapes: (Array.isArray(c.talents) ? c.talents : []).map((t) => ({ name: t.name, desc: t.desc })),
        potentials: pots && pots !== '$undefined' ? pots : null,
      }
    } catch (e) {
      return { slug, error: String(e) }
    }
  }

  async function wengines() {
    const payload = flight(await (await fetch('/zenless/w-engines')).text())
    const line = payload.split('\n').find((l) => l.includes('"engines":[{'))
    const find = (x) => {
      if (x && typeof x === 'object') {
        if (Array.isArray(x.engines)) return x.engines
        for (const v of Object.values(x)) {
          const r = find(v)
          if (r) return r
        }
      }
      return null
    }
    return find(JSON.parse(line.slice(line.indexOf(':') + 1))).map((e) => ({
      name: e.name,
      slug: e.slug,
      rarity: e.rarity,
      type: e.type,
      element: e.element,
      desc: e.description,
      stats: e.stats,
    }))
  }

  const items = []
  if (!done.includes('__wengines')) {
    items.push({ kind: 'wengines', slug: 'all', data: await wengines() })
    done.push('__wengines')
  }
  for (const slug of todo.slice(0, BATCH)) {
    items.push({ kind: 'agents', slug, data: await agent(slug) })
    done.push(slug)
    await new Promise((r) => setTimeout(r, 700))
  }
  if (!items.length) {
    localStorage.removeItem('zzzImportDone')
    console.log('all done — run `npm run gen`')
    return
  }
  localStorage.setItem('zzzImportDone', JSON.stringify(done))
  console.log(`sending ${items.length}; ${all.length - done.filter((d) => d !== '__wengines').length} agents left`)
  location.href = 'http://localhost:5180/import.html#' + encodeURIComponent(JSON.stringify(items))
})()
