// Picture pickers for agents and W-Engines (images from Prydwen's CDN, with a
// lettered fallback when an image is missing).
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { registry } from '../data/index.ts'
import type { AgentDef, WEngineDef } from '../engine/defs.ts'
import { agentImg, engineImg, setImg } from './images.ts'
import './pickers.css'


function Img({ src, alt, size, round }: { src: string; alt: string; size: number; round?: boolean }) {
  const [bad, setBad] = useState(false)
  const initials = alt
    .split(/[\s:-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
  return bad ? (
    <span className={`img-fallback ${round ? 'round' : ''}`} style={{ width: size, height: size, fontSize: size * 0.36 }} title={alt}>
      {initials}
    </span>
  ) : (
    <img
      className={`pic ${round ? 'round' : ''}`}
      src={src}
      alt={alt}
      title={alt}
      width={size}
      height={size}
      loading="lazy"
      onError={() => setBad(true)}
    />
  )
}

export function AgentIcon({ id, size = 40 }: { id: string; size?: number }) {
  const a = registry.agents[id]
  return <Img src={agentImg(id)} alt={a?.name ?? id} size={size} round />
}

export function EngineIcon({ id, size = 40 }: { id: string; size?: number }) {
  const w = registry.wengines[id]
  return <Img src={engineImg(id)} alt={w?.name ?? id} size={size} />
}

interface Item {
  id: string
  name: string
  img: string
  sub: string
  groups: string[]
  rarity: string
}

function PickerModal({
  title,
  items,
  filters,
  initialFilter,
  noneLabel,
  onPick,
  onClose,
  round,
}: {
  title: string
  items: Item[]
  filters: string[][]
  initialFilter?: string
  noneLabel?: string
  onPick: (id: string | null) => void
  onClose: () => void
  round?: boolean
}) {
  const [q, setQ] = useState('')
  const [on, setOn] = useState<string[]>(initialFilter ? [initialFilter] : [])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  const shown = items.filter(
    (it) =>
      (!q || it.name.toLowerCase().includes(q.toLowerCase())) &&
      filters.every((row) => {
        const active = on.filter((f) => row.includes(f))
        return !active.length || active.some((f) => it.groups.includes(f))
      }),
  )
  const toggle = (f: string) => setOn((o) => (o.includes(f) ? o.filter((x) => x !== f) : [...o, f]))
  // Rendered on <body>, so no card / animation around the button can trap or clip it.
  return createPortal(
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <input autoFocus placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="x" onClick={onClose} title="Close">
            ×
          </button>
        </div>
        {filters.map((row, i) => (
          <div key={i} className="filter-row">
            {row.map((f) => (
              <button key={f} className={`chip ${on.includes(f) ? 'on' : ''}`} onClick={() => toggle(f)}>
                {f}
              </button>
            ))}
          </div>
        ))}
        <div className="pick-grid">
          {noneLabel && (
            <button className="pick-card none" onClick={() => onPick(null)}>
              <span className="pick-none">—</span>
              <span className="pick-name">{noneLabel}</span>
            </button>
          )}
          {shown.map((it) => (
            <button key={it.id} className={`pick-card r-${it.rarity}`} onClick={() => onPick(it.id)}>
              <Img src={it.img} alt={it.name} size={84} round={round} />
              <span className="pick-name">{it.name}</span>
              <span className="pick-sub">{it.sub}</span>
            </button>
          ))}
          {!shown.length && <p className="hint">Nothing matches.</p>}
        </div>
      </div>
    </div>,
    document.body,
  )
}

const ELEMENTS = ['Physical', 'Fire', 'Ice', 'Electric', 'Ether', 'Wind', 'Lumiflux']
const SPECIALTIES = ['Attack', 'Rupture', 'Anomaly', 'Stun', 'Support', 'Defense', 'Armorer']

export function AgentPicker({
  value,
  options,
  allowNone,
  label,
  onChange,
}: {
  value: string | null
  options: AgentDef[]
  allowNone?: boolean
  label: string
  onChange: (id: string | null) => void
}) {
  const [open, setOpen] = useState(false)
  const items = useMemo(
    () =>
      options.map((a) => ({
        id: a.id,
        name: a.name,
        img: agentImg(a.id),
        sub: `${a.element} · ${a.specialty}`,
        groups: [a.element, a.specialty],
        rarity: a.rarity,
      })),
    [options],
  )
  const a = value ? registry.agents[value] : null
  return (
    <>
      <button className="tile agent-tile" onClick={() => setOpen(true)} title={`Change ${label}`}>
        {a ? <AgentIcon id={a.id} size={64} /> : <span className="tile-plus">+</span>}
        <span className="tile-text">
          <b>{a ? a.name : `Pick ${label}`}</b>
          {a && <small>{a.faction}</small>}
        </span>
      </button>
      {open && (
        <PickerModal
          title={`Pick ${label}`}
          items={items}
          round
          filters={[SPECIALTIES.filter((s) => options.some((o) => o.specialty === s)), ELEMENTS.filter((e) => options.some((o) => o.element === e))]}
          noneLabel={allowNone ? 'Nobody' : undefined}
          onPick={(id) => {
            onChange(id)
            setOpen(false)
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

export function EnginePicker({
  value,
  options,
  preferSpecialty,
  signature,
  onChange,
}: {
  value: string | null
  options: WEngineDef[]
  preferSpecialty?: string
  signature?: string
  onChange: (id: string | null) => void
}) {
  const [open, setOpen] = useState(false)
  const items = useMemo(
    () =>
      options.map((w) => ({
        id: w.id,
        name: w.name + (w.id === signature ? ' ★' : ''),
        img: engineImg(w.id),
        sub: `${w.rarity} · ${w.specialty}${w.coded === false ? ' · not counted' : ''}`,
        groups: [w.specialty, w.rarity],
        rarity: w.rarity,
      })),
    [options, signature],
  )
  const w = value && value !== 'other' ? registry.wengines[value] : null
  return (
    <>
      <button className="tile engine-tile" onClick={() => setOpen(true)} title="Change W-Engine">
        {w ? <EngineIcon id={w.id} size={52} /> : <span className="tile-plus small">+</span>}
        <span className="tile-text">
          <b>{w ? w.name : 'No W-Engine'}</b>
          {w && <small>{w.id === signature ? 'Signature · ' : ''}{w.rarity}-rank {w.specialty}</small>}
        </span>
      </button>
      {open && (
        <PickerModal
          title="Pick a W-Engine"
          items={items}
          filters={[SPECIALTIES.filter((s) => options.some((o) => o.specialty === s)), ['S', 'A', 'B']]}
          initialFilter={preferSpecialty}
          noneLabel="None / no buffs"
          onPick={(id) => {
            onChange(id ?? 'other')
            setOpen(false)
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

export function SetIcon({ name, size = 28 }: { name: string; size?: number }) {
  return <Img src={setImg(name)} alt={name} size={size} round />
}

/** Disc set picker by set name (the 4-piece bonus is shown under each set). */
export function SetPicker({
  value,
  options,
  noneLabel,
  label = '4-piece set',
  compact,
  onChange,
}: {
  value: string | null
  options: { name: string; text: string }[]
  noneLabel?: string
  label?: string
  compact?: boolean
  onChange: (name: string | null) => void
}) {
  const [open, setOpen] = useState(false)
  const items = useMemo(
    () => options.map((o) => ({ id: o.name, name: o.name, img: setImg(o.name), sub: o.text, groups: [], rarity: 'S' })),
    [options],
  )
  return (
    <>
      <button className={`tile set-tile ${compact ? 'compact' : ''}`} onClick={() => setOpen(true)} title={`Change ${label}`}>
        {value ? <SetIcon name={value} size={compact ? 30 : 44} /> : <span className="tile-plus small set">+</span>}
        <span className="tile-text">
          <b>{value ?? noneLabel ?? `Pick ${label}`}</b>
        </span>
      </button>
      {open && (
        <PickerModal
          title={`Pick ${label}`}
          items={items}
          filters={[]}
          round
          noneLabel={noneLabel}
          onPick={(id) => {
            onChange(id)
            setOpen(false)
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}
