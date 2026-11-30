import { useCallback, useEffect, useRef, useState } from 'react'
import {
  DISC_SETS,
  IS_PERCENT,
  SLOT_MAINS,
  STAT_LABEL,
  SUB_STATS,
  formatStat,
  sameDisc,
  type Disc,
  type DiscStat,
  type StatLine,
} from './model.ts'
import { FULL, WHOLE, effectiveRegion, isAuto, loadImage, type Region } from './ocr.ts'
import { readDisc } from './read.ts'
import { frameImage, openVideo, scanVideo, type VideoProgress } from './video.ts'
import { useDiscs, useScanRegion } from './store.ts'
import { registry } from '../data/index.ts'
import { setId } from '../optimizer/sets.ts'
import { SetIcon, SetPicker } from '../ui/Pickers.tsx'
import './inventory.css'

type Draft = Omit<Disc, 'id'>

interface QueueItem {
  id: string
  name: string
  status: 'waiting' | 'reading' | 'done' | 'error'
  preview?: string
  text?: string
  draft?: Draft
  warnings: string[]
  error?: string
}

interface VideoJob {
  name: string
  video: HTMLVideoElement
  status: 'ready' | 'running' | 'done' | 'error'
  progress?: VideoProgress
  error?: string
}

const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`

let n = 0
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(n++).toString(36)}`

const emptyDraft = (): Draft => ({
  set: DISC_SETS[0],
  slot: 1,
  rarity: 'S',
  level: 15,
  main: { stat: 'hp', value: 2200 },
  subs: [],
})

export default function InventoryPage() {
  const [discs, setDiscs] = useDiscs()
  const [region, setRegion] = useScanRegion()
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [sample, setSample] = useState<HTMLImageElement | null>(null)
  const [filterSet, setFilterSet] = useState('')
  const [filterSlot, setFilterSlot] = useState(0)
  const busy = useRef(false)
  const pending = useRef<{ id: string; file: Blob }[]>([])
  // Latest values for the async reader loop.
  const latest = useRef({ region, discs })
  useEffect(() => {
    latest.current = { region, discs }
  }, [region, discs])

  const update = (id: string, patch: Partial<QueueItem>) =>
    setQueue((q) => q.map((x) => (x.id === id ? { ...x, ...patch } : x)))

  /** Read queued screenshots one at a time. */
  const runQueue = useCallback(async () => {
    if (busy.current) return
    busy.current = true
    for (let next = pending.current.shift(); next; next = pending.current.shift()) {
      const { id, file } = next
      update(id, { status: 'reading' })
      try {
        const img = await loadImage(file)
        const { text, preview, disc, warnings } = await readDisc(
          img,
          img.naturalWidth,
          img.naturalHeight,
          effectiveRegion(latest.current.region, img.naturalWidth, img.naturalHeight),
        )
        const dup = latest.current.discs.some((d) => sameDisc(d, disc))
        update(id, {
          status: 'done',
          text,
          preview,
          draft: disc,
          warnings: dup ? [...warnings, 'Looks like a disc you already saved.'] : warnings,
        })
      } catch (e) {
        update(id, { status: 'error', error: String(e) })
      }
    }
    busy.current = false
  }, [])

  const [job, setJob] = useState<VideoJob | null>(null)
  const abort = useRef<AbortController | null>(null)

  const addVideo = useCallback(async (file: Blob, name: string) => {
    abort.current?.abort()
    try {
      const video = await openVideo(file)
      // Show a frame so the reading area can be drawn on the video itself.
      setSample(await frameImage(video, Math.min(1, video.duration / 2)))
      setJob({ name, video, status: 'ready' })
    } catch (e) {
      setJob({ name, video: document.createElement('video'), status: 'error', error: e instanceof Error ? e.message : String(e) })
    }
  }, [])

  const runVideo = async () => {
    if (!job) return
    const ctrl = new AbortController()
    abort.current = ctrl
    setJob({ ...job, status: 'running' })
    try {
      await scanVideo(
        job.video,
        effectiveRegion(latest.current.region, job.video.videoWidth, job.video.videoHeight),
        latest.current.discs,
        (d) =>
          setQueue((q) => [
            ...q,
            { id: uid('vid'), name: `${job.name} at ${mmss(d.time)}`, status: 'done', preview: d.preview, text: d.text, draft: d.disc, warnings: d.warnings },
          ]),
        (progress) => setJob((j) => (j ? { ...j, progress } : j)),
        ctrl.signal,
      )
      setJob((j) => (j ? { ...j, status: 'done' } : j))
    } catch (e) {
      setJob((j) => (j ? { ...j, status: 'error', error: String(e) } : j))
    }
  }

  const addFiles = useCallback(
    async (list: Blob[], names: string[]) => {
      const vid = list.findIndex((f) => f.type.startsWith('video/'))
      if (vid >= 0) return addVideo(list[vid], names[vid] ?? 'video')
      const imgs = list.filter((f) => f.type.startsWith('image/'))
      if (!imgs.length) return
      if (!sample) setSample(await loadImage(imgs[0]))
      const items: QueueItem[] = imgs.map((f, i) => {
        const id = uid('scan')
        pending.current.push({ id, file: f })
        return { id, name: names[i] ?? 'pasted image', status: 'waiting', warnings: [] }
      })
      setQueue((q) => [...q, ...items])
      runQueue()
    },
    [sample, runQueue, addVideo],
  )

  // Paste screenshots with Ctrl+V anywhere on the page.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const blobs = [...(e.clipboardData?.items ?? [])]
        .filter((i) => i.type.startsWith('image/') || i.type.startsWith('video/'))
        .map((i) => i.getAsFile())
        .filter((f): f is File => !!f)
      if (blobs.length) addFiles(blobs, blobs.map((b) => (b.type.startsWith('video/') ? 'pasted video' : 'pasted image')))
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [addFiles])

  const save = (item: QueueItem) => {
    if (!item.draft) return
    setDiscs((d) => [...d, { ...item.draft!, id: uid('disc') }])
    setQueue((q) => q.filter((x) => x.id !== item.id))
  }
  const saveAllClean = () => {
    const clean = queue.filter((x) => x.status === 'done' && x.draft && x.warnings.length === 0)
    setDiscs((d) => [...d, ...clean.map((x) => ({ ...x.draft!, id: uid('disc') }))])
    setQueue((q) => q.filter((x) => !clean.includes(x)))
  }

  const shown = discs
    .filter((d) => (!filterSet || d.set === filterSet) && (!filterSlot || d.slot === filterSlot))
    .sort((a, b) => a.set.localeCompare(b.set) || a.slot - b.slot)
  const cleanCount = queue.filter((x) => x.status === 'done' && x.warnings.length === 0).length

  return (
    <div className="inventory">
      <header className="top">
        <div>
          <h1>Disc Inventory</h1>
          <p className="sub">
            Scan your Drive Discs from a screen recording or screenshots, check them, and keep them here for the Optimizer.
          </p>
        </div>
      </header>
      <section className="panel">
        <div className="panel-head">
          <h2>Scan discs</h2>
          <button className="ghost" onClick={() => setQueue((q) => [...q, { id: uid('manual'), name: 'Manual entry', status: 'done', draft: emptyDraft(), warnings: [] }])}>
            + Add by hand
          </button>
        </div>
        <div className="how">
          <div>
            <b>Fastest: a screen recording.</b> Open your Drive Disc inventory, start recording with <b>Win + Alt + R</b>,
            click through your discs (about 2–3 per second is fine; scrolling speed does not matter), stop with Win + Alt + R
            again, and drop the video here. Recordings are saved in Videos → Captures.
          </div>
          <div>
            <b>Or screenshots:</b> open a disc's details, press Win + Shift + S, then <b>Ctrl + V</b> here. You can also drop
            many screenshots at once.
          </div>
        </div>
        <p className="hint">Everything is read on this computer; nothing is uploaded.</p>
        <DropZone onFiles={addFiles} />
        {job && (
          <VideoPanel
            job={job}
            onRun={runVideo}
            onStop={() => abort.current?.abort()}
            onClose={() => {
              abort.current?.abort()
              setJob(null)
            }}
            regionSet={!!job.video.videoWidth && effectiveRegion(region, job.video.videoWidth, job.video.videoHeight).w < 1}
          />
        )}
        {sample && <RegionPicker img={sample} region={region} onChange={setRegion} />}
      </section>

      {queue.length > 0 && (
        <section className="panel">
          <div className="panel-head">
            <h2>Check and save ({queue.length})</h2>
            <div className="btns">
              {cleanCount > 0 && <button onClick={saveAllClean}>Save {cleanCount} without warnings</button>}
              <button className="ghost" onClick={() => setQueue([])}>
                Clear
              </button>
            </div>
          </div>
          <div className="queue">
            {queue.map((item) => (
              <div key={item.id} className={`scan ${item.warnings.length ? 'has-warn' : ''}`}>
                <div className="scan-side">
                  {item.preview ? <img src={item.preview} alt="What was read" /> : <div className="scan-ph">{item.status}…</div>}
                  <small>{item.name}</small>
                  {item.text && (
                    <details>
                      <summary>Text read</summary>
                      <pre>{item.text}</pre>
                    </details>
                  )}
                </div>
                <div className="scan-main">
                  {item.status === 'error' && <p className="warn">{item.error}</p>}
                  {item.draft && (
                    <>
                      <DiscEditor value={item.draft} onChange={(draft) => update(item.id, { draft })} />
                      {item.warnings.length > 0 && (
                        <ul className="notes">
                          {item.warnings.map((w) => (
                            <li key={w}>{w}</li>
                          ))}
                        </ul>
                      )}
                      <div className="btns">
                        <button onClick={() => save(item)}>Save disc</button>
                        <button className="ghost" onClick={() => setQueue((q) => q.filter((x) => x.id !== item.id))}>
                          Discard
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="panel">
        <div className="panel-head">
          <h2>Your discs ({discs.length})</h2>
          <div className="btns">
            <ExportImport discs={discs} onImport={(list) => setDiscs((d) => [...d, ...list.filter((x) => !d.some((y) => sameDisc(x, y)))])} />
            {discs.length > 0 && (
              <button
                className="ghost"
                onClick={() => confirm(`Delete all ${discs.length} saved discs? This cannot be undone.`) && setDiscs([])}
              >
                Delete all
              </button>
            )}
          </div>
        </div>
        <div className="filters">
          <select value={filterSet} onChange={(e) => setFilterSet(e.target.value)}>
            <option value="">All sets</option>
            {DISC_SETS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select value={filterSlot} onChange={(e) => setFilterSlot(+e.target.value)}>
            <option value={0}>All slots</option>
            {[1, 2, 3, 4, 5, 6].map((s) => (
              <option key={s} value={s}>
                Slot {s}
              </option>
            ))}
          </select>
        </div>
        {shown.length === 0 ? (
          <p className="hint">No discs yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="disc-table">
              <thead>
                <tr>
                  <th>Set</th>
                  <th>Slot</th>
                  <th>Main stat</th>
                  <th>Substats</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {shown.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <span className="set-name">
                        <SetIcon name={d.set} size={26} />
                        {d.set}
                      </span>{' '}
                      <span className="muted">{d.rarity} · Lv{d.level}</span>
                    </td>
                    <td className="center">{d.slot}</td>
                    <td>{formatStat(d.main)}</td>
                    <td className="subs">
                      {d.subs.map((s, i) => (
                        <span key={i} className={s.stat === 'critRate' || s.stat === 'critDmg' ? 'crit' : ''}>
                          {formatStat(s)}
                          {s.rolls && s.rolls > 1 ? <sup>+{s.rolls - 1}</sup> : null}
                        </span>
                      ))}
                    </td>
                    <td>
                      <button className="x" title="Delete" onClick={() => setDiscs((all) => all.filter((x) => x.id !== d.id))}>
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

function VideoPanel({
  job,
  onRun,
  onStop,
  onClose,
  regionSet,
}: {
  job: VideoJob
  onRun: () => void
  onStop: () => void
  onClose: () => void
  regionSet: boolean
}) {
  const p = job.progress
  const pct = p ? Math.min(100, (p.time / Math.max(0.01, p.duration)) * 100) : 0
  return (
    <div className="video-job">
      <div className="video-head">
        <b>{job.name}</b>
        {job.status !== 'error' && <span className="muted">{mmss(job.video.duration || 0)} long</span>}
        <button className="x" title="Close" onClick={onClose}>
          ×
        </button>
      </div>
      {job.status === 'error' && <p className="warn">{job.error}</p>}
      {job.status === 'ready' && (
        <>
          <p className="hint">
            {regionSet
              ? 'Reading area is set (see below). Check it covers the disc details panel, then start.'
              : 'Tip: drag a box around the disc details panel on the frame below first — it is faster and more accurate.'}
          </p>
          <button onClick={onRun}>Read video</button>
        </>
      )}
      {(job.status === 'running' || job.status === 'done') && p && (
        <>
          <div className="bar big">
            <div style={{ width: `${pct}%` }} />
          </div>
          <p className="video-stats">
            {job.status === 'running' ? `Reading ${mmss(p.time)} / ${mmss(p.duration)} · ` : 'Done · '}
            <b>{p.found}</b> new discs found
            {p.skippedSaved > 0 ? ` · ${p.skippedSaved} already saved (skipped)` : ''}
          </p>
          {job.status === 'running' && (
            <button className="ghost" onClick={onStop}>
              Stop
            </button>
          )}
          {job.status === 'done' && (
            <p className="hint">
              Compare {p.found + p.skippedSaved} with the disc count shown in your in-game inventory. If some are missing,
              record just those again — repeats are ignored.
            </p>
          )}
        </>
      )}
    </div>
  )
}

function DropZone({ onFiles }: { onFiles: (files: Blob[], names: string[]) => void }) {
  const [over, setOver] = useState(false)
  return (
    <label
      className={`drop ${over ? 'over' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const f = [...e.dataTransfer.files]
        onFiles(f, f.map((x) => x.name))
      }}
    >
      <input
        type="file"
        accept="image/*,video/*"
        multiple
        onChange={(e) => {
          const f = [...(e.target.files ?? [])]
          onFiles(f, f.map((x) => x.name))
          e.target.value = ''
        }}
      />
      <span>Drop a screen recording or screenshots here, click to choose, or press Ctrl + V</span>
    </label>
  )
}

/** Drag a box around the disc details panel; the same box is used for every screenshot. */
function RegionPicker({ img, region, onChange }: { img: HTMLImageElement; region: Region; onChange: (r: Region) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null)
  const [live, setLive] = useState<Region | null>(null)
  const pos = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect()
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }
  }
  const used = effectiveRegion(region, img.naturalWidth, img.naturalHeight)
  const shown = live ?? used
  const auto = isAuto(region)
  const readsAll = used.w === 1 && used.h === 1
  return (
    <div className="region">
      <p className="hint">
        <b>Reading area:</b>{' '}
        {auto && !readsAll
          ? 'using the usual ZZZ disc panel position for a full 16:9 screen (the box below). '
          : readsAll
            ? 'the whole image is read. '
            : 'your own box (below). '}
        Drag a new box around the disc details panel if it is wrong; it is used for every screenshot / video of this size.
      </p>
      <div
        ref={box}
        className="region-img"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          setDrag(pos(e))
        }}
        onPointerMove={(e) => {
          if (!drag) return
          const p = pos(e)
          setLive({ x: Math.min(drag.x, p.x), y: Math.min(drag.y, p.y), w: Math.abs(p.x - drag.x), h: Math.abs(p.y - drag.y) })
        }}
        onPointerUp={() => {
          if (live && live.w > 0.03 && live.h > 0.03) onChange(live)
          setDrag(null)
          setLive(null)
        }}
      >
        <img src={img.src} alt="Screenshot" draggable={false} />
        {!(shown.w === 1 && shown.h === 1) && (
          <div className="region-box" style={{ left: `${shown.x * 100}%`, top: `${shown.y * 100}%`, width: `${shown.w * 100}%`, height: `${shown.h * 100}%` }} />
        )}
      </div>
      <div className="btns region-btns">
        {!auto && (
          <button className="ghost" onClick={() => onChange(FULL)}>
            Use the automatic position
          </button>
        )}
        {!readsAll && (
          <button className="ghost" onClick={() => onChange(WHOLE)}>
            Read the whole image instead
          </button>
        )}
      </div>
    </div>
  )
}

function StatPicker({ options, value, onChange }: { options: DiscStat[]; value: StatLine; onChange: (s: StatLine) => void }) {
  return (
    <span className="statpick">
      <select value={value.stat} onChange={(e) => onChange({ ...value, stat: e.target.value as DiscStat })}>
        {options.map((s) => (
          <option key={s} value={s}>
            {STAT_LABEL[s]}
          </option>
        ))}
      </select>
      <input type="number" step="any" value={value.value} onChange={(e) => onChange({ ...value, value: +e.target.value })} />
      <span className="unit">{IS_PERCENT(value.stat) ? '%' : ''}</span>
    </span>
  )
}

export function DiscEditor({ value, onChange }: { value: Draft; onChange: (d: Draft) => void }) {
  const set = (patch: Partial<Draft>) => onChange({ ...value, ...patch })
  const mains = SLOT_MAINS[value.slot] ?? SLOT_MAINS[1]
  return (
    <div className="disc-editor">
      <div className="fields">
        <label className="wide">
          Set
          <SetPicker
            value={value.set || null}
            label="disc set"
            compact
            options={DISC_SETS.map((n) => ({ name: n, text: `2pc: ${registry.discs[setId(n)]?.twoPiece ?? ''}` }))}
            onChange={(n) => n && set({ set: n })}
          />
        </label>
        <label>
          Slot
          <select
            value={value.slot}
            onChange={(e) => {
              const slot = +e.target.value
              const ok = SLOT_MAINS[slot].includes(value.main.stat)
              set({ slot, main: ok ? value.main : { stat: SLOT_MAINS[slot][0], value: 0 } })
            }}
          >
            {!value.slot && <option value={0}>?</option>}
            {[1, 2, 3, 4, 5, 6].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          Rarity
          <select value={value.rarity} onChange={(e) => set({ rarity: e.target.value as Draft['rarity'] })}>
            {['S', 'A', 'B'].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <label>
          Level
          <input type="number" min={0} max={15} value={value.level} onChange={(e) => set({ level: +e.target.value })} />
        </label>
      </div>
      <div className="stat-rows">
        <div className="sub-row">
          <span className="stat-label">Main</span>
          <StatPicker options={mains} value={value.main} onChange={(main) => set({ main })} />
        </div>
        {[0, 1, 2, 3].map((i) => {
          const s = value.subs[i]
          return (
            <div key={i} className="sub-row">
              <span className="stat-label">Sub {i + 1}</span>
              {s ? (
                <>
                  <StatPicker
                    options={SUB_STATS}
                    value={s}
                    onChange={(ns) => set({ subs: value.subs.map((x, j) => (j === i ? ns : x)) })}
                  />
                  <label className="rolls" title="Upgrades shown as +N in game">
                    +
                    <input
                      type="number"
                      min={0}
                      max={5}
                      value={(s.rolls ?? 1) - 1}
                      onChange={(e) => set({ subs: value.subs.map((x, j) => (j === i ? { ...x, rolls: 1 + +e.target.value } : x)) })}
                    />
                  </label>
                  <button className="x" onClick={() => set({ subs: value.subs.filter((_, j) => j !== i) })}>
                    ×
                  </button>
                </>
              ) : i === value.subs.length ? (
                <button className="ghost small-btn" onClick={() => set({ subs: [...value.subs, { stat: 'critRate', value: 2.4, rolls: 1 }] })}>
                  + substat
                </button>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ExportImport({ discs, onImport }: { discs: Disc[]; onImport: (d: Disc[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <button
        className="ghost"
        disabled={!discs.length}
        onClick={() => {
          const url = URL.createObjectURL(new Blob([JSON.stringify(discs, null, 1)], { type: 'application/json' }))
          const a = document.createElement('a')
          a.href = url
          a.download = 'zzz-discs.json'
          a.click()
          URL.revokeObjectURL(url)
        }}
      >
        Export
      </button>
      <button className="ghost" onClick={() => input.current?.click()}>
        Import
      </button>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try {
            const list = JSON.parse(await f.text()) as Disc[]
            if (!Array.isArray(list)) throw new Error('not a list')
            onImport(list.filter((d) => d && d.set && d.slot && d.main).map((d) => ({ ...d, id: uid('disc') })))
          } catch {
            alert('That file is not a disc export from this page.')
          }
        }}
      />
    </>
  )
}
