// Saved teams: the whole Build Comparer setup under a name, to open again later.
import { useEffect, useRef, useState } from 'react'
import { registry } from '../data/index.ts'
import { newId, usePersistentState, type AppState } from '../state.ts'
import { AgentIcon } from '../ui/Pickers.tsx'
import './teams.css'

export interface SavedTeam {
  id: string
  name: string
  savedAt: string
  setup: Omit<AppState, 'version'>
}

const KEY = 'zzz-calc:teams:v1'

function useTeams() {
  const [teams, setTeams] = useState<SavedTeam[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? '[]') as SavedTeam[]
    } catch {
      return []
    }
  })
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(teams)), [teams])
  return [teams, setTeams] as const
}

const teamNames = (s: SavedTeam['setup']) =>
  s.team.filter(Boolean).map((c) => registry.agents[c!.agentId]?.name ?? c!.agentId)

export default function TeamsPage() {
  const [app, setApp] = usePersistentState()
  const [teams, setTeams] = useTeams()
  const [name, setName] = useState('')
  const [msg, setMsg] = useState('')
  const file = useRef<HTMLInputElement>(null)

  const current = teamNames(app)
  const save = () => {
    const { version: _v, ...setup } = app
    void _v
    const n = name.trim() || current.join(' / ')
    setTeams((t) => [{ id: newId('team'), name: n, savedAt: new Date().toISOString(), setup: structuredClone(setup) }, ...t])
    setName('')
    setMsg(`Saved "${n}".`)
  }
  const load = (t: SavedTeam) => {
    setApp({ version: 1, ...structuredClone(t.setup) })
    location.hash = '#compare'
  }
  const overwrite = (t: SavedTeam) => {
    const { version: _v, ...setup } = app
    void _v
    setTeams((all) => all.map((x) => (x.id === t.id ? { ...x, setup: structuredClone(setup), savedAt: new Date().toISOString() } : x)))
    setMsg(`Updated "${t.name}" with the current setup.`)
  }

  return (
    <div className="teams-page">
      <header className="top">
        <div>
          <h1>Teams</h1>
          <p className="sub">
            Save the whole setup from the Build Comparer — agents, Mindscapes, core / skill levels, W-Engines, disc sets,
            rotation, buff uptimes, enemy and builds — and open it again later.
          </p>
        </div>
      </header>

      <section className="panel">
        <h2>Current setup</h2>
        <div className="team-row current">
          <div className="faces">
            {app.team.filter(Boolean).map((c, i) => (
              <AgentIcon key={i} id={c!.agentId} size={44} />
            ))}
          </div>
          <div className="team-info">
            <b>{current.join(' / ')}</b>
            <span className="muted">
              {app.rotation.length} rotation lines · {app.builds.length} builds
            </span>
          </div>
          <input className="team-name" placeholder="Name (optional)" value={name} onChange={(e) => setName(e.target.value)} />
          <button onClick={save}>Save as new team</button>
        </div>
        {msg && <p className="hint ok">{msg}</p>}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Saved teams ({teams.length})</h2>
          <div className="btns">
            <button
              className="ghost"
              disabled={!teams.length}
              onClick={() => {
                const url = URL.createObjectURL(new Blob([JSON.stringify(teams, null, 1)], { type: 'application/json' }))
                const a = document.createElement('a')
                a.href = url
                a.download = 'zzz-teams.json'
                a.click()
                URL.revokeObjectURL(url)
              }}
            >
              Export
            </button>
            <button className="ghost" onClick={() => file.current?.click()}>
              Import
            </button>
            <input
              ref={file}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (!f) return
                try {
                  const list = JSON.parse(await f.text()) as SavedTeam[]
                  if (!Array.isArray(list)) throw new Error('not a list')
                  const ok = list.filter((t) => t?.setup?.team?.[0] && registry.agents[t.setup.team[0].agentId])
                  setTeams((all) => [...ok.map((t) => ({ ...t, id: newId('team') })), ...all])
                  setMsg(`Imported ${ok.length} team${ok.length === 1 ? '' : 's'}.`)
                } catch {
                  alert('That file is not a team export from this page.')
                }
              }}
            />
          </div>
        </div>
        {teams.length === 0 ? (
          <p className="hint">No saved teams yet.</p>
        ) : (
          <ul className="team-list">
            {teams.map((t) => (
              <li key={t.id} className="team-row">
                <div className="faces">
                  {t.setup.team.filter(Boolean).map((c, i) => (
                    <AgentIcon key={i} id={c!.agentId} size={44} />
                  ))}
                </div>
                <div className="team-info">
                  <input
                    className="team-title"
                    value={t.name}
                    title="Rename"
                    onChange={(e) => setTeams((all) => all.map((x) => (x.id === t.id ? { ...x, name: e.target.value } : x)))}
                  />
                  <span className="muted">
                    {teamNames(t.setup).join(' / ')} · {t.setup.builds.length} builds · saved{' '}
                    {new Date(t.savedAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="btns">
                  <button onClick={() => load(t)}>Open</button>
                  <button className="ghost" title="Replace this saved team with the current setup" onClick={() => overwrite(t)}>
                    Update
                  </button>
                  <button
                    className="x"
                    title="Delete"
                    onClick={() => confirm(`Delete the saved team "${t.name}"?`) && setTeams((all) => all.filter((x) => x.id !== t.id))}
                  >
                    ×
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="hint">Opening a team replaces the current Build Comparer setup (save it first if you want to keep it).</p>
      </section>
    </div>
  )
}
