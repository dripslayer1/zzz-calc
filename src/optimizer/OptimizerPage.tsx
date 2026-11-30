import { useEffect, useMemo, useRef, useState } from 'react'
import { registry } from '../data/index.ts'
import { DISC_SETS, SLOT_MAINS, STAT_LABEL, formatStat, type Disc, type DiscStat } from '../discs/model.ts'
import { useDiscs } from '../discs/store.ts'
import { newId, usePersistentState } from '../state.ts'
import { prepareSearch, type OptimizerOptions } from './prepare.ts'
import { fightSetup } from '../fight.ts'
import type { SearchResult } from './search.ts'
import { AgentIcon, EngineIcon, SetIcon } from '../ui/Pickers.tsx'
import './optimizer.css'

const fmt = (n: number, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })

interface Saved {
  fourPiece: string
  twoPiece: string | null
  mains: Partial<Record<number, DiscStat[]>>
  base: Record<string, OptimizerOptions['base']>
}

const KEY = 'zzz-calc:optimizer:v1'
const loadSaved = (): Saved => {
  try {
    return { fourPiece: 'auto', twoPiece: null, mains: {}, base: {}, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return { fourPiece: 'auto', twoPiece: null, mains: {}, base: {} }
  }
}

type Run =
  | { status: 'idle' }
  | { status: 'running'; done: number; total: number; started: number }
  | { status: 'done'; results: SearchResult[]; secs: number; options: number }
  | { status: 'error'; message: string }

export default function OptimizerPage() {
  const [app, setApp] = usePersistentState()
  const [discs] = useDiscs()
  const [saved, setSaved] = useState<Saved>(loadSaved)
  const [run, setRun] = useState<Run>({ status: 'idle' })
  const [added, setAdded] = useState<Record<number, boolean>>({})
  const worker = useRef<Worker | null>(null)
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(saved)), [saved])
  useEffect(() => () => worker.current?.terminate(), [])

  const cfg = app.team[0]
  const agent = registry.agents[cfg.agentId]
  const engine = cfg.wengineId ? registry.wengines[cfg.wengineId] : undefined
  const base = saved.base[agent.id] ?? agent.base
  const baseMissing = !base.hp || !base.atk
  const mates = app.team.slice(1).filter(Boolean).map((c) => registry.agents[c!.agentId]?.name)
  const fightInfo = fightSetup(app).fight
  const fightName = fightInfo ? fightInfo.fight.name + (fightInfo.option ? ` (${fightInfo.option.name})` : '') : ''

  // Sets you could run as a 4-piece (discs on at least 4 slots).
  const setsOwned = useMemo(() => {
    const by = new Map<string, Set<number>>()
    for (const d of discs) by.set(d.set, (by.get(d.set) ?? new Set()).add(d.slot))
    return DISC_SETS.filter((s) => by.has(s)).map((s) => ({ set: s, slots: by.get(s)!.size }))
  }, [discs])
  const discById = useMemo(() => new Map(discs.map((d) => [d.id, d])), [discs])

  const start = () => {
    worker.current?.terminate()
    const opts: OptimizerOptions = {
      fourPiece: saved.fourPiece,
      twoPiece: saved.twoPiece,
      mains: saved.mains,
      base,
      keep: 5,
    }
    const input = prepareSearch(app, discs, opts)
    if (!input.fourPiece.length) {
      setRun({ status: 'error', message: 'No 4-piece set to try with these filters.' })
      return
    }
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.current = w
    const started = performance.now()
    setRun({ status: 'running', done: 0, total: input.fourPiece.length * 2, started })
    setAdded({})
    w.onmessage = (e) => {
      const m = e.data
      if (m.type === 'progress') setRun({ status: 'running', done: m.done, total: m.total, started })
      else if (m.type === 'done') {
        setRun({ status: 'done', results: m.results, secs: (performance.now() - started) / 1000, options: input.fourPiece.length })
        w.terminate()
      } else if (m.type === 'error') setRun({ status: 'error', message: m.message })
    }
    w.postMessage(input)
  }

  const addToComparer = (r: SearchResult, i: number) => {
    const s = r.screen
    setApp((a) => ({
      ...a,
      builds: [
        ...a.builds,
        {
          id: newId('build'),
          name: `Optimizer #${i + 1}`,
          stats: {
            hp: Math.round(s.hp),
            atk: Math.round(s.atk),
            critRate: Math.round(s.critRate * 10) / 10,
            critDmg: Math.round(s.critDmg * 10) / 10,
            sheerForce: Math.round(s.sheerForce),
            attrDmg: Math.round(s.attrDmg * 10) / 10,
            penRatio: Math.round(s.penRatio * 10) / 10,
            pen: Math.round(s.pen ?? 0),
          },
        },
      ],
    }))
    setAdded((x) => ({ ...x, [i]: true }))
  }

  return (
    <div className="optimizer">
      <header className="top">
        <div>
          <h1>Disc Optimizer</h1>
          <p className="sub">
            Finds the 6 discs from your inventory that give the most damage for the team, rotation and buff uptimes set on
            the Build Comparer tab.
          </p>
        </div>
      </header>

      <section className="panel">
        <h2>Who</h2>
        <div className="who-faces">
          <AgentIcon id={agent.id} size={56} />
          {engine && engine.id !== 'other' && <EngineIcon id={engine.id} size={48} />}
          {app.team.slice(1).filter(Boolean).map((c, i) => (
            <AgentIcon key={i} id={c!.agentId} size={40} />
          ))}
        </div>
        <p className="who">
          <b>{agent.name}</b> with {engine && engine.id !== 'other' ? `${engine.name} R${cfg.refinement}` : <span className="warn-inline">no W-Engine picked</span>}
          {mates.length ? ` · team: ${mates.join(', ')}` : ''} · {app.rotation.length} rotation lines
          {fightName ? <> · fight: <b>{fightName}</b></> : ' · no specific fight'}
        </p>
        <p className="hint">
          Change the agent, W-Engine, teammates, rotation or uptimes on the <a href="#compare">Build Comparer</a> tab.
          {(!engine || engine.id === 'other') && ' Pick the W-Engine there: its base ATK and bonus stat change the result.'}
        </p>
        {agent.mainNote && <p className="warn">{agent.mainNote}</p>}
        <details open={baseMissing}>
          <summary>
            {agent.name} base stats at level 60 {baseMissing ? '(unknown — please enter them)' : '(from the game data)'}
          </summary>
          <div className="fields base-fields">
            {(['hp', 'atk', 'def', 'critRate', 'critDmg', 'ap'] as const).map((k) => (
              <label key={k}>
                {{ hp: 'HP', atk: 'ATK', def: 'DEF', critRate: 'CRIT Rate %', critDmg: 'CRIT DMG %', ap: 'Anomaly Proficiency' }[k]}
                <input
                  type="number"
                  step="any"
                  value={base[k] ?? agent.base.ap ?? 0}
                  onChange={(e) => setSaved((s) => ({ ...s, base: { ...s.base, [agent.id]: { ...base, [k]: +e.target.value } } }))}
                />
              </label>
            ))}
          </div>
          <p className="hint">The agent's own stats without W-Engine or discs (core passive bonuses included).</p>
        </details>
      </section>

      <section className="panel">
        <h2>Rules</h2>
        {discs.length === 0 ? (
          <p className="warn">
            No discs saved yet. Scan them on the <a href="#discs">Disc Inventory</a> tab first.
          </p>
        ) : (
          <p className="hint">{discs.length} discs in your inventory. The optimizer does not know which discs other agents are wearing.</p>
        )}
        <div className="fields rules">
          <label className="wide">
            4-piece set
            <select value={saved.fourPiece} onChange={(e) => setSaved((s) => ({ ...s, fourPiece: e.target.value }))}>
              <option value="auto">Try every set you have 4+ slots of (recommended)</option>
              {setsOwned
                .filter((x) => x.slots >= 4)
                .map((x) => (
                  <option key={x.set} value={x.set}>
                    {x.set}
                  </option>
                ))}
              <option value="">No 4-piece (mixed sets)</option>
            </select>
          </label>
          <label className="wide">
            Must include a 2-piece of
            <select value={saved.twoPiece ?? ''} onChange={(e) => setSaved((s) => ({ ...s, twoPiece: e.target.value || null }))}>
              <option value="">Any set (or none)</option>
              {setsOwned.map((x) => (
                <option key={x.set} value={x.set}>
                  {x.set}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mains">
          {[4, 5, 6].map((slot) => {
            const allowed = saved.mains[slot] ?? []
            return (
              <div key={slot} className="main-row">
                <span className="stat-label">Slot {slot}</span>
                {SLOT_MAINS[slot].map((st) => {
                  const on = allowed.includes(st)
                  return (
                    <button
                      key={st}
                      className={`chip ${on ? 'on' : ''}`}
                      onClick={() =>
                        setSaved((s) => ({
                          ...s,
                          mains: { ...s.mains, [slot]: on ? allowed.filter((x) => x !== st) : [...allowed, st] },
                        }))
                      }
                    >
                      {STAT_LABEL[st]}
                    </button>
                  )
                })}
                <span className="muted">{allowed.length ? '' : 'any'}</span>
              </div>
            )
          })}
        </div>
        <p className="hint">Leave main stats on "any" to let the optimizer decide.</p>
        <div className="btns">
          <button disabled={!discs.length || run.status === 'running'} onClick={start}>
            {run.status === 'running' ? 'Searching…' : 'Find best discs'}
          </button>
          {run.status === 'running' && (
            <button
              className="ghost"
              onClick={() => {
                worker.current?.terminate()
                setRun({ status: 'idle' })
              }}
            >
              Stop
            </button>
          )}
        </div>
        {run.status === 'running' && (
          <div className="bar big">
            <div style={{ width: `${(run.done / Math.max(1, run.total)) * 100}%` }} />
          </div>
        )}
        {run.status === 'error' && <p className="warn">{run.message}</p>}
      </section>

      {run.status === 'done' && (
        <section className="panel">
          <h2>Best builds</h2>
          <p className="hint">
            Checked {run.options} set option{run.options === 1 ? '' : 's'} in {fmt(run.secs, 1)} s. Damage is for one rotation
            cycle, same as the Build Comparer.
          </p>
          {run.results.length === 0 && <p className="warn">No build fits these rules.</p>}
          <ol className="opt-results">
            {run.results.map((r, i) => {
              const pct = (r.total / run.results[0].total) * 100
              const picked = r.discIds.map((id) => (id ? discById.get(id) : undefined))
              return (
                <li key={r.discIds.join()} className={i === 0 ? 'win' : ''}>
                  <div className="rank-head">
                    <span>
                      <span className="set-name">
                        #{i + 1}
                        {[...new Set(picked.filter(Boolean).map((d) => d!.set))]
                          .filter((n) => picked.filter((d) => d?.set === n).length >= 2)
                          .map((n) => (
                            <SetIcon key={n} name={n} size={26} />
                          ))}
                        {setsLabel(picked)}
                      </span>
                    </span>
                    <span className="rank-pct">{i === 0 ? 'best' : `−${fmt(100 - pct, 2)}%`}</span>
                  </div>
                  <div className="rank-stats">
                    <span>
                      {fmt(r.total)} <em>dmg / cycle</em>
                    </span>
                    <span>
                      {fmt(r.screen.hp)} <em>HP</em>
                    </span>
                    <span>
                      {fmt(r.screen.atk)} <em>ATK</em>
                    </span>
                    <span>
                      {fmt(r.screen.critRate, 1)}% <em>CR</em>
                    </span>
                    <span>
                      {fmt(r.screen.critDmg, 1)}% <em>CD</em>
                    </span>
                    {agent.sheer ? (
                      <span>
                        {fmt(r.screen.sheerForce)} <em>Sheer</em>
                      </span>
                    ) : (
                      <span>
                        {fmt(r.screen.penRatio, 1)}% <em>PEN Ratio</em>
                      </span>
                    )}
                    {r.screen.attrDmg > 0 && (
                      <span>
                        {fmt(r.screen.attrDmg, 1)}% <em>{agent.element} DMG</em>
                      </span>
                    )}
                  </div>
                  <table className="opt-discs">
                    <tbody>
                      {picked.map((d, s) => (
                        <tr key={s}>
                          <td className="center">{s + 1}</td>
                          {d ? (
                            <>
                              <td>
                                <span className="set-name">
                                  <SetIcon name={d.set} size={24} />
                                  {d.set}
                                </span>
                              </td>
                              <td>{formatStat(d.main)}</td>
                              <td className="subs">
                                {d.subs.map((x, k) => (
                                  <span key={k} className={x.stat === 'critRate' || x.stat === 'critDmg' ? 'crit' : ''}>
                                    {formatStat(x)}
                                    {x.rolls && x.rolls > 1 ? <sup>+{x.rolls - 1}</sup> : null}
                                  </span>
                                ))}
                              </td>
                            </>
                          ) : (
                            <td colSpan={3} className="muted">
                              no disc for this slot
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <button className="ghost" disabled={added[i]} onClick={() => addToComparer(r, i)}>
                    {added[i] ? 'Added to Build Comparer' : 'Add to Build Comparer'}
                  </button>
                </li>
              )
            })}
          </ol>
          <p className="hint">
            Stat numbers are what the agent's stat page should show with these discs. If they differ from the game, tell me —
            it means a base stat or bonus is off.
          </p>
        </section>
      )}
    </div>
  )
}

function setsLabel(picked: (Disc | undefined)[]) {
  const c = new Map<string, number>()
  for (const d of picked) if (d) c.set(d.set, (c.get(d.set) ?? 0) + 1)
  const parts = [...c.entries()].sort((a, b) => b[1] - a[1])
  const named = parts.filter(([, k]) => k >= 2).map(([s, k]) => `${k}× ${s}`)
  const singles = parts.filter(([, k]) => k < 2).length
  return [...named, ...(singles ? [`${singles} other`] : [])].join(' + ') || 'mixed sets'
}
