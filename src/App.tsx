import { useEffect, useMemo, useState } from 'react'
import InventoryPage from './discs/InventoryPage.tsx'
import TeamsPage from './teams/TeamsPage.tsx'
import { AgentPicker, EnginePicker, SetPicker } from './ui/Pickers.tsx'
import { FightSection } from './ui/FightSection.tsx'
import { CountUp } from './ui/CountUp.tsx'
import { fightSetup } from './fight.ts'
import { setId } from './optimizer/sets.ts'
import OptimizerPage from './optimizer/OptimizerPage.tsx'
import { allAgents, allEngines, mainAgents, registry } from './data/index.ts'
import {
  buffEffects,
  collectBuffs,
  conditionValue,
  DEFAULT_DISORDER_SECONDS,
  multiplierAt,
  rankBuilds,
  robustness,
  type Collected,
  type CondValues,
} from './engine/calc.ts'
import type { AgentConfig, AgentDef } from './engine/defs.ts'
import type { Build, Condition, Enemy, RotationRow, StatScreen } from './engine/types.ts'
import {
  agentConfig,
  defaultRotation,
  emptyBuild,
  newId,
  usePersistentState,
  type AppState,
} from './state.ts'
import './App.css'
import './ui/shell.css'
import './ui/lively.css'

const fmt = (n: number, d = 0) =>
  n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })

function ComparerPage() {
  const [state, setState] = usePersistentState()
  const update = (fn: (s: AppState) => AppState) => setState((s) => fn(structuredClone(s)))

  const main = registry.agents[state.team[0].agentId]
  const fs = useMemo(() => fightSetup(state), [state])
  const col = useMemo(
    () => collectBuffs(state.team.filter((c): c is AgentConfig => !!c), registry, fs.extra),
    [state.team, fs],
  )
  const ranked = useMemo(
    () => rankBuilds(main, state.team[0], state.builds, state.rotation, col, state.condValues, fs.enemy),
    [main, state, col, fs],
  )
  const robust = useMemo(
    () =>
      state.builds.length > 1
        ? robustness(main, state.team[0], state.builds, state.rotation, col, state.condValues, fs.enemy)
        : null,
    [main, state, col, fs],
  )

  return (
    <>
      <header className="top">
        <div>
          <h1>Build Comparer</h1>
          <p className="sub">
            Enter your stat screens, pick the team, and see which build does the most damage once
            every team buff, W-Engine and disc set effect is counted.
          </p>
        </div>
      </header>

      <FightSection state={state} update={update} element={main.element} />

      <TeamSection state={state} update={update} />

      <div className="layout">
        <main className="col">
          <BuildsSection
            state={state}
            update={update}
            isRupture={!!main.sheer}
            isSharp={!!main.sharp}
            showAp={main.specialty === 'Anomaly' || hasAnomalyRows(state, main)}
            element={main.element}
          />
          <RotationSection state={state} update={update} />
          <ConditionsSection
            col={col}
            values={state.condValues}
            onChange={(id, v) => update((s) => ({ ...s, condValues: { ...s.condValues, [id]: v } }))}
            onReset={() => update((s) => ({ ...s, condValues: {} }))}
          />
          <EnemySection enemy={fs.enemy} isRupture={!!main.sheer} resFromFight={!!fs.fight} update={update} />
        </main>

        <aside className="col side">
          <ResultsPanel
            ranked={ranked}
            robust={robust}
            isRupture={!!main.sheer}
            isSharp={!!main.sharp}
            showAp={main.specialty === 'Anomaly' || hasAnomalyRows(state, main)}
          />
          <BuffList col={col} values={state.condValues} element={main.element} rupture={!!main.sheer} />
        </aside>
      </div>

      <footer className="foot">
        Kit numbers from Prydwen. In-combat % buffs to HP / ATK are applied to the stat-screen value.
        Buff uptimes are averaged, so a 90% uptime counts as 90% of the buff.
      </footer>
    </>
  )
}

const PAGES = [
  { hash: '#compare', label: 'Build Comparer', icon: 'bars' },
  { hash: '#optimize', label: 'Optimizer', icon: 'spark' },
  { hash: '#discs', label: 'Disc Inventory', icon: 'disc' },
  { hash: '#teams', label: 'Teams', icon: 'users' },
] as const

function NavIcon({ name }: { name: (typeof PAGES)[number]['icon'] }) {
  const p = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  if (name === 'bars')
    return (
      <svg {...p}>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </svg>
    )
  if (name === 'spark')
    return (
      <svg {...p}>
        <path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z" />
        <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
      </svg>
    )
  if (name === 'disc')
    return (
      <svg {...p}>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="2.5" />
        <path d="M12 3a9 9 0 0 1 9 9" />
      </svg>
    )
  return (
    <svg {...p}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5" />
      <circle cx="17" cy="9" r="2.6" />
      <path d="M16.5 14.6c2.4.3 4 2.1 4.5 5.4" />
    </svg>
  )
}

export default function App() {
  const [hash, setHash] = useState(() => location.hash || '#compare')
  useEffect(() => {
    const on = () => setHash(location.hash || '#compare')
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return (
    <div className="shell">
      <aside className="sidebar">
        <a className="brand" href="#compare">
          <span className="brand-mark">Z</span>
          <span className="brand-text">
            <b>ZZZ Calc</b>
            <small>Build &amp; disc tools</small>
          </span>
        </a>
        <nav className="nav">
          {PAGES.map((p) => (
            <a key={p.hash} href={p.hash} className={hash === p.hash ? 'active' : ''}>
              <NavIcon name={p.icon} />
              <span>{p.label}</span>
            </a>
          ))}
        </nav>
        <div className="sidebar-foot">
          Kit data from Prydwen
          <br />
          Saved in this browser
        </div>
      </aside>
      <main className="content" key={hash}>
        {hash === '#discs' ? <InventoryPage /> : hash === '#optimize' ? <OptimizerPage /> : hash === '#teams' ? <TeamsPage /> : <ComparerPage />}
      </main>
    </div>
  )
}

type Updater = (fn: (s: AppState) => AppState) => void


/* ---------------- Team ---------------- */

function TeamSection({ state, update }: { state: AppState; update: Updater }) {
  const chosen = state.team.map((c) => c?.agentId)
  return (
    <section className="panel">
      <h2>Team</h2>
      <div className="team">
        {state.team.map((cfg, i) => (
          <AgentCard
            key={i}
            slot={i}
            cfg={cfg}
            taken={chosen.filter((id, j) => j !== i && id) as string[]}
            onChange={(next) =>
              update((s) => {
                const team = [...s.team] as AppState['team']
                const prevId = team[i]?.agentId
                team[i] = next as AgentConfig
                const rotation =
                  i === 0 && next && next.agentId !== prevId ? defaultRotation(next.agentId) : s.rotation
                return { ...s, team, rotation }
              })
            }
          />
        ))}
      </div>
    </section>
  )
}

function AgentCard({
  slot,
  cfg,
  taken,
  onChange,
}: {
  slot: number
  cfg: AgentConfig | null
  taken: string[]
  onChange: (c: AgentConfig | null) => void
}) {
  const isMain = slot === 0
  const options = (isMain ? mainAgents : allAgents).filter((a) => !taken.includes(a.id) || a.id === cfg?.agentId)
  const agent = cfg ? registry.agents[cfg.agentId] : null
  const set = (patch: Partial<AgentConfig>) => cfg && onChange({ ...cfg, ...patch })
  const engines = allEngines.filter((w) => w.id !== 'other')
  const discs = Object.values(registry.discs)
  const engine = cfg?.wengineId ? registry.wengines[cfg.wengineId] : undefined

  return (
    <div className={`agent ${isMain ? 'main' : ''}`}>
      <div className="agent-head">
        <span className="slot">{isMain ? 'Main DPS' : `Teammate ${slot}`}</span>
        {agent && (
          <span className={`tag el-${agent.element.toLowerCase()}`}>
            {agent.element} · {agent.specialty}
          </span>
        )}
      </div>
      <AgentPicker
        value={cfg?.agentId ?? null}
        options={options}
        allowNone={!isMain}
        label={isMain ? 'the main DPS' : `teammate ${slot}`}
        onChange={(id) => onChange(id ? agentConfig(id) : null)}
      />
      {isMain && agent?.mainNote && <p className="warn small">{agent.mainNote}</p>}
      {cfg && agent && (
        <div className="fields">
          <label>
            Mindscape
            <select value={cfg.mindscape} onChange={(e) => set({ mindscape: +e.target.value })}>
              {[0, 1, 2, 3, 4, 5, 6].map((m) => (
                <option key={m} value={m}>
                  M{m}
                </option>
              ))}
            </select>
          </label>
          <label title="Core skill level (F = max). Many teammate buffs grow with it.">
            Core skill
            <select value={cfg.coreLevel} onChange={(e) => set({ coreLevel: +e.target.value })}>
              {['—', 'A', 'B', 'C', 'D', 'E', 'F'].map((l, idx) => (
                <option key={l} value={idx + 1}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label title="Skill level for all skills (before Mindscape 3 / 5 bonuses). Some teammate buffs grow with it.">
            Skill levels
            <input
              type="number"
              min={1}
              max={12}
              value={cfg.skillLevels.basic}
              onChange={(e) => {
                const v = Math.min(12, Math.max(1, +e.target.value || 1))
                set({ skillLevels: { basic: v, dodge: v, assist: v, special: v, chain: v } })
              }}
            />
          </label>
          <label className="wide">
            W-Engine
            <EnginePicker
              value={cfg.wengineId}
              options={engines}
              preferSpecialty={isMain ? agent.specialty : undefined}
              signature={agent.signatureWengine}
              onChange={(id) => set({ wengineId: id })}
            />
            {engine && engine.id !== 'other' && (
              <details className="passive">
                <summary>{engine.coded === false ? 'Passive (not counted)' : 'Passive'}</summary>
                {engine.passive}
              </details>
            )}
          </label>
          {cfg.wengineId && cfg.wengineId !== 'other' && (
            <label>
              Refine
              <select value={cfg.refinement} onChange={(e) => set({ refinement: +e.target.value })}>
                {[1, 2, 3, 4, 5].map((r) => (
                  <option key={r} value={r}>
                    {agent.signatureWengine === cfg.wengineId ? `W${r}` : `R${r}`}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="wide">
            4-piece disc set
            <SetPicker
              value={cfg.disc4 ? (registry.discs[cfg.disc4]?.name ?? null) : null}
              options={discs.map((d) => ({ name: d.name, text: d.fourPiece }))}
              noneLabel="None / other"
              onChange={(name) => set({ disc4: name ? setId(name) : null })}
            />
          </label>
          {agent.inputs?.map((inp) => (
            <label key={inp.key} className="wide" title={inp.help}>
              {inp.label}
              <input
                type="number"
                value={cfg.extra[inp.key] ?? inp.default}
                onChange={(e) => set({ extra: { ...cfg.extra, [inp.key]: +e.target.value } })}
              />
              {inp.help && <small>{inp.help}</small>}
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------------- Builds ---------------- */

type StatRow = {
  key: keyof StatScreen
  label: string
  rupture?: boolean
  std?: boolean
  sharp?: boolean
  noSharp?: boolean
  anomaly?: boolean
  hint?: string
}

const STAT_ROWS: StatRow[] = [
  { key: 'hp', label: 'HP' },
  { key: 'atk', label: 'ATK' },
  { key: 'def', label: 'DEF', sharp: true, hint: 'Sharp DMG scales on DEF' },
  { key: 'critRate', label: 'CRIT Rate %' },
  { key: 'critDmg', label: 'CRIT DMG %', noSharp: true },
  { key: 'sheerForce', label: 'Sheer Force', rupture: true },
  { key: 'ap', label: 'Anomaly Proficiency', anomaly: true, hint: 'For Anomaly and Disorder hits' },
  { key: 'attrDmg', label: 'Attribute DMG %', hint: 'Disc 5 main stat, not on the stat overview' },
  { key: 'penRatio', label: 'PEN Ratio %', std: true },
]

/** True when the rotation has Anomaly or Disorder lines. */
function hasAnomalyRows(state: AppState, agent: AgentDef) {
  return state.rotation.some((r) => {
    const skill = agent.skills.find((s) => s.id === r.skillId)
    return r.count > 0 && (skill?.type === 'anomaly' || skill?.type === 'disorder')
  })
}

function BuildsSection({
  state,
  update,
  isRupture,
  isSharp,
  showAp,
  element,
}: {
  state: AppState
  update: Updater
  isRupture: boolean
  isSharp: boolean
  showAp: boolean
  element: string
}) {
  const rows = STAT_ROWS.filter((r) =>
    r.rupture
      ? isRupture
      : r.std
        ? !isRupture || showAp
        : r.sharp
          ? isSharp
          : r.noSharp
            ? !isSharp
            : r.anomaly
              ? showAp
              : true,
  )
  const setStat = (id: string, key: keyof StatScreen, v: number) =>
    update((s) => ({
      ...s,
      builds: s.builds.map((b) => (b.id === id ? { ...b, stats: { ...b.stats, [key]: v } } : b)),
    }))
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Builds</h2>
        <button
          onClick={() =>
            update((s) => ({ ...s, builds: [...s.builds, emptyBuild(`Build ${s.builds.length + 1}`)] }))
          }
        >
          + Add build
        </button>
      </div>
      <p className="hint">Copy the numbers from the agent's stat screen (out of combat).</p>
      <div className="table-wrap">
        <table className="builds">
          <thead>
            <tr>
              <th />
              {state.builds.map((b) => (
                <th key={b.id}>
                  <div className="build-name">
                    <input
                      className="name"
                      value={b.name}
                      onChange={(e) =>
                        update((s) => ({
                          ...s,
                          builds: s.builds.map((x) => (x.id === b.id ? { ...x, name: e.target.value } : x)),
                        }))
                      }
                    />
                    <button
                      className="x"
                      title="Remove build"
                      onClick={() => update((s) => ({ ...s, builds: s.builds.filter((x) => x.id !== b.id) }))}
                    >
                      ×
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td className="label" title={r.hint}>
                  {r.key === 'attrDmg' ? `${element} DMG %` : r.label}
                  {r.hint && <small>{r.hint}</small>}
                </td>
                {state.builds.map((b) => (
                  <td key={b.id}>
                    <input
                      type="number"
                      step="any"
                      value={b.stats[r.key] ?? 0}
                      onChange={(e) => setStat(b.id, r.key, +e.target.value)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {isRupture && <SheerCheck builds={state.builds} agentId={state.team[0].agentId} />}
    </section>
  )
}

/** Warn if the typed Sheer Force does not match HP / ATK (likely a typo). */
function SheerCheck({ builds, agentId }: { builds: Build[]; agentId: string }) {
  const sheer = registry.agents[agentId]?.sheer
  if (!sheer) return null
  const off = builds.filter((b) => {
    const exp = b.stats.atk * sheer.fromAtk + b.stats.hp * sheer.fromHp
    return b.stats.hp > 0 && Math.abs(exp - b.stats.sheerForce) > 3
  })
  if (!off.length) return null
  return (
    <p className="warn">
      Sheer Force doesn't match HP and ATK for {off.map((b) => b.name).join(', ')}. Check for a typo.
    </p>
  )
}

/* ---------------- Rotation ---------------- */

function RotationSection({ state, update }: { state: AppState; update: Updater }) {
  const cfg = state.team[0]
  const agent = registry.agents[cfg.agentId]
  const hitOptions = agent.skills.flatMap((s) =>
    s.multipliers.map((m) => ({ key: `${s.id}::${m.name}`, label: `${s.name} — ${m.name}` })),
  )
  const setRow = (id: string, patch: Partial<RotationRow>) =>
    update((s) => ({ ...s, rotation: s.rotation.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Rotation</h2>
        <div className="btns">
          <button
            onClick={() =>
              update((s) => ({
                ...s,
                rotation: [
                  ...s.rotation,
                  {
                    id: newId('row'),
                    skillId: agent.skills[0].id,
                    multName: agent.skills[0].multipliers[0].name,
                    count: 1,
                    stunned: false,
                  },
                ],
              }))
            }
          >
            + Add hit
          </button>
          <button className="ghost" onClick={() => update((s) => ({ ...s, rotation: defaultRotation(cfg.agentId) }))}>
            Reset
          </button>
        </div>
      </div>
      <p className="hint">
        The hits in one fight cycle and how often each happens. The default is a starting guess; set it
        to how you actually play. Anomaly and Disorder are at the bottom of the list: add how many your main DPS
        triggers per cycle.
      </p>
      <div className="table-wrap">
        <table className="rotation">
          <thead>
            <tr>
              <th>Hit</th>
              <th>Mult.</th>
              <th>Times</th>
              <th>In stun</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {state.rotation.map((r) => {
              const m = multiplierAt(agent, cfg, r.skillId, r.multName, r.seconds)
              return (
                <tr key={r.id}>
                  <td>
                    <select
                      value={`${r.skillId}::${r.multName}`}
                      onChange={(e) => {
                        const [skillId, multName] = e.target.value.split('::')
                        setRow(r.id, { skillId, multName })
                      }}
                    >
                      {hitOptions.map((o) => (
                        <option key={o.key} value={o.key}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    {m?.mult.disorder && (
                      <label className="disorder-sec" title="Seconds between the old anomaly being applied and the Disorder">
                        <input
                          type="number"
                          min={0}
                          max={10}
                          step={0.5}
                          className="small"
                          value={r.seconds ?? DEFAULT_DISORDER_SECONDS}
                          onChange={(e) => setRow(r.id, { seconds: Math.min(10, Math.max(0, +e.target.value)) })}
                        />
                        s after the old anomaly
                      </label>
                    )}
                  </td>
                  <td className="num">{m ? `${fmt(m.value, 1)}%` : '—'}</td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      className="small"
                      value={r.count}
                      onChange={(e) => setRow(r.id, { count: Math.max(0, +e.target.value) })}
                    />
                  </td>
                  <td className="center">
                    <input
                      type="checkbox"
                      checked={r.stunned}
                      onChange={(e) => setRow(r.id, { stunned: e.target.checked })}
                    />
                  </td>
                  <td>
                    <button
                      className="x"
                      title="Remove"
                      onClick={() => update((s) => ({ ...s, rotation: s.rotation.filter((x) => x.id !== r.id) }))}
                    >
                      ×
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/* ---------------- Conditions ---------------- */

function ConditionsSection({
  col,
  values,
  onChange,
  onReset,
}: {
  col: Collected
  values: CondValues
  onChange: (id: string, v: number) => void
  onReset: () => void
}) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Buff uptimes</h2>
        <button className="ghost" onClick={onReset}>
          Reset
        </button>
      </div>
      <p className="hint">How much of the fight each buff is up. Only buffs this team actually has are shown.</p>
      <div className="conds">
        {col.conditions.map((c) => (
          <CondSlider key={c.id} c={c} value={conditionValue(c, values)} onChange={(v) => onChange(c.id, v)} />
        ))}
      </div>
      {col.notes.length > 0 && (
        <ul className="notes">
          {col.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
    </section>
  )
}

function CondSlider({ c, value, onChange }: { c: Condition; value: number; onChange: (v: number) => void }) {
  const isUp = c.kind === 'uptime'
  return (
    <label className="cond" title={c.help}>
      <span className="cond-label">{c.label}</span>
      <input
        type="range"
        min={0}
        max={isUp ? 100 : (c.max ?? 1)}
        step={isUp ? 5 : 1}
        value={isUp ? Math.round(value * 100) : value}
        onChange={(e) => onChange(isUp ? +e.target.value / 100 : +e.target.value)}
      />
      <span className="cond-val">{isUp ? `${Math.round(value * 100)}%` : `${value} / ${c.max}`}</span>
    </label>
  )
}

/* ---------------- Enemy ---------------- */

function EnemySection({
  enemy,
  isRupture,
  resFromFight,
  update,
}: {
  enemy: Enemy
  isRupture: boolean
  resFromFight: boolean
  update: Updater
}) {
  const set = (patch: Partial<Enemy>) => update((s) => ({ ...s, enemy: { ...s.enemy, ...patch } }))
  return (
    <section className="panel">
      <h2>Enemy</h2>
      <div className="fields">
        <label>
          RES to your element %
          <input type="number" value={enemy.res} disabled={resFromFight} onChange={(e) => set({ res: +e.target.value })} />
          <small>{resFromFight ? 'Set by the chosen fight' : '0 normal, −20 weak, 20 resistant'}</small>
        </label>
        <label>
          Stun multiplier %
          <input type="number" value={enemy.stunBase} onChange={(e) => set({ stunBase: +e.target.value })} />
          <small>Most enemies 150</small>
        </label>
        {!isRupture && (
          <label>
            DEF
            <input type="number" value={enemy.def} onChange={(e) => set({ def: +e.target.value })} />
          </label>
        )}
      </div>
      {isRupture && <p className="hint">Sheer damage ignores enemy DEF.</p>}
    </section>
  )
}

/* ---------------- Results ---------------- */

function ResultsPanel({
  ranked,
  robust,
  isRupture,
  isSharp,
  showAp,
}: {
  ranked: ReturnType<typeof rankBuilds>
  robust: ReturnType<typeof robustness> | null
  isRupture: boolean
  isSharp: boolean
  showAp: boolean
}) {
  if (!ranked.length) return <section className="panel results">Add a build to compare.</section>
  if (ranked.every((r) => !r.build.stats.hp && !r.build.stats.atk))
    return (
      <section className="panel results empty-state">
        <h2>Result</h2>
        <p className="verdict">Enter a build to see its damage</p>
        <p className="hint">
          Copy HP, ATK, CRIT Rate, CRIT DMG (and Sheer Force for Rupture agents) from the agent's stat screen into the Builds
          table. Add more builds to compare them, or use the Optimizer to find the best discs.
        </p>
      </section>
    )
  const best = ranked[0]
  const second = ranked[1]
  const gap = second ? (best.total / second.total - 1) * 100 : 0
  const verdict = !second
    ? best.build.name
    : gap < 1
      ? `${best.build.name} wins, but it's basically a tie with ${second.build.name} (${fmt(gap, 1)}% apart)`
      : `${best.build.name} is best, ${fmt(gap, 1)}% ahead of ${second.build.name}`
  const bestWins = robust?.wins[best.build.id] ?? 0

  return (
    <section className="panel results">
      <h2>Result</h2>
      <p className="verdict">{verdict}</p>
      <ol className="ranking">
        {ranked.map((r, i) => {
          const pct = best.total > 0 ? (r.total / best.total) * 100 : 0
          const s = r.summary
          return (
            <li key={r.build.id} className={i === 0 ? 'win' : ''}>
              <div className="rank-head">
                <span className="rank-name">{r.build.name}</span>
                <span className="rank-pct">{i === 0 ? 'best' : `−${fmt(100 - pct, 1)}%`}</span>
              </div>
              <div className="bar">
                <div style={{ width: `${pct}%` }} />
              </div>
              <div className="rank-stats">
                <span>
                  <CountUp value={r.total} format={(n) => fmt(n)} /> <em>dmg / cycle</em>
                </span>
                {isRupture ? (
                  <span>
                    {fmt(s.sheerForce)} <em>Sheer</em>
                  </span>
                ) : isSharp ? (
                  <span>
                    {fmt(s.def)} <em>DEF</em>
                  </span>
                ) : (
                  <span>
                    {fmt(s.atk)} <em>ATK</em>
                  </span>
                )}
                <span
                  className={s.critRate > 100 ? 'capped' : ''}
                  title={s.critRate > 100 ? 'Over 100%: the extra is wasted' : ''}
                >
                  {fmt(s.critRate, 1)}% <em>CR</em>
                </span>
                {!isSharp && (
                  <span>
                    {fmt(s.critDmg, 1)}% <em>CD</em>
                  </span>
                )}
                {showAp && (
                  <span>
                    {fmt(s.ap)} <em>AP</em>
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      {robust && (
        <div className="robust">
          <strong>
            {best.build.name} wins {bestWins} of {robust.scenarios} what-if checks
          </strong>
          <p className="hint">
            Each check turns one buff fully on or off, doubles or removes one rotation line, or moves every
            hit in or out of stun.
          </p>
          {robust.flips.length > 0 && (
            <details>
              <summary>Where a different build wins ({robust.flips.length})</summary>
              <ul>
                {robust.flips.map((f) => (
                  <li key={f.label}>
                    {f.label} → <b>{f.winner}</b>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
      <p className="hint">In-combat stats are for a plain hit; skill-specific buffs are left out of them.</p>
    </section>
  )
}

function BuffList({
  col,
  values,
  element,
  rupture,
}: {
  col: Collected
  values: CondValues
  element: string
  rupture: boolean
}) {
  return (
    <section className="panel">
      <h2>Buffs counted</h2>
      <ul className="buffs">
        {col.buffs.map((b) => {
          const cond = col.conditions.find((c) => c.id === b.condition)
          const v = conditionValue(cond, values)
          const wrongElement =
            (b.onlyElement && b.onlyElement !== element) || (b.exceptElement && b.exceptElement === element)
          const fx = buffEffects(b, col.conditions, { ...values, ...(cond ? { [cond.id]: cond.kind === 'uptime' ? 1 : (cond.max ?? 1) } : {}) })
          const sheerOnly = !rupture && fx.length > 0 && fx.every((e) => e.stat === 'sheerFlat' || e.stat === 'sheerDmg')
          const off = (!!cond && v === 0) || wrongElement || sheerOnly
          return (
            <li key={b.id} className={off ? 'off' : ''}>
              <span className="buff-name">{b.name}</span>
              <span className="buff-src">
                {wrongElement ? `does not apply (${b.onlyElement ? `${b.onlyElement} only` : `not ${element}`}) · ` : ''}
                {sheerOnly ? 'does not apply (Rupture agents only) · ' : ''}
                {b.from} · {b.source}
                {b.onlyStunned ? ' · only vs Stunned' : ''}
                {b.skillTypes?.length ? ` · only ${b.skillTypes.join('/')}` : ''}
                {cond ? ` · ${cond.kind === 'uptime' ? `${Math.round(v * 100)}% up` : `${v} stacks`}` : ''}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
