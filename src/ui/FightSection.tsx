// Pick the fight (Deadly Assault boss / Shiyu room) the builds are compared for.
import { FIGHTS, FIGHT_BY_ID, fightRes } from '../data/fights.ts'
import type { AppState } from '../state.ts'
import './fight.css'

type Updater = (fn: (s: AppState) => AppState) => void

const EL_CLASS = (e: string) => `el-${e.toLowerCase()}`

export function FightSection({ state, update, element }: { state: AppState; update: Updater; element: string }) {
  const chosen = state.fight ? FIGHT_BY_ID[state.fight.id] : undefined
  const pick = (id: string | null) =>
    update((s) => {
      if (!id) return { ...s, fight: null }
      const f = FIGHT_BY_ID[id]
      const keep = s.fight?.option && f.options?.some((o) => o.id === s.fight!.option) ? s.fight.option : (f.options?.[0]?.id ?? null)
      return { ...s, fight: { id, option: keep } }
    })
  const res = chosen ? fightRes(chosen, element) : null
  const modes = ['Deadly Assault', 'Shiyu Defense'] as const

  return (
    <section className="panel fight-panel">
      <div className="panel-head">
        <h2>Fight</h2>
        {chosen && <span className="muted">{chosen.until}</span>}
      </div>
      <div className="fight-modes">
        <button className={`fight-card custom ${!chosen ? 'on' : ''}`} onClick={() => pick(null)}>
          <span className="fight-mode">Any enemy</span>
          <b>Custom</b>
          <small>Set RES and DEF yourself</small>
        </button>
        {modes.map((m) => (
          <div key={m} className="fight-group">
            <span className="fight-group-title">{m}</span>
            <div className="fight-row">
              {FIGHTS.filter((f) => f.mode === m).map((f) => (
                <button key={f.id} className={`fight-card ${chosen?.id === f.id ? 'on' : ''}`} onClick={() => pick(f.id)}>
                  <span className="fight-mode">{f.where}</span>
                  <b>{f.name}</b>
                  <span className="fight-els">
                    {f.weak.map((e) => (
                      <span key={e} className={`el-chip weak ${EL_CLASS(e)}`} title="Weakness">
                        {e}
                      </span>
                    ))}
                    {f.resist.map((e) => (
                      <span key={e} className={`el-chip resist ${EL_CLASS(e)}`} title="Resistance">
                        {e}
                      </span>
                    ))}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {chosen && (
        <div className="fight-detail">
          <p className={`fight-res ${res! < 0 ? 'good' : res! > 0 ? 'bad' : ''}`}>
            {res! < 0
              ? `${element} is a weakness: enemy RES −20%.`
              : res! > 0
                ? `${element} is resisted: enemy RES +20%.`
                : `${element} is neither a weakness nor a resistance.`}
          </p>
          {chosen.options && (
            <>
              <span className="fight-group-title">Deadly Assault buff</span>
              <div className="fight-row">
                {chosen.options.map((o) => (
                  <button
                    key={o.id}
                    className={`fight-card buff ${state.fight?.option === o.id ? 'on' : ''}`}
                    onClick={() => update((s) => ({ ...s, fight: { id: chosen.id, option: o.id } }))}
                  >
                    <b>{o.name}</b>
                    <small>{o.text}</small>
                  </button>
                ))}
              </div>
            </>
          )}
          <p className="hint">
            The fight's buffs and boss mechanics are added to the uptimes and the "Buffs counted" list. The Optimizer uses the
            same fight.
          </p>
        </div>
      )}
    </section>
  )
}
