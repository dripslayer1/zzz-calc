// A number box you can simply type into. Accepts Western, Arabic-Indic and
// Persian digits and "," / "٫" as the decimal point, selects everything on
// click, may be empty while typing, and keeps Up / Down arrow keys
// (Shift = x10). No spinner buttons.
import { useState, type InputHTMLAttributes } from 'react'
import { parseNumber } from './parseNumber.ts'

const show = (n: number) => (Number.isFinite(n) ? String(Math.round(n * 1e6) / 1e6) : '')

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'min' | 'max' | 'step'> & {
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
  step?: number
}

export function NumberInput({ value, onChange, min, max, step = 1, onFocus, onBlur, onKeyDown, ...rest }: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  const clamp = (n: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n))
  const commit = (n: number) => {
    const c = clamp(n)
    if (c !== value) onChange(c)
    return c
  }
  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      dir="ltr"
      lang="en"
      autoComplete="off"
      spellCheck={false}
      value={draft ?? show(value)}
      onFocus={(e) => {
        setDraft(show(value))
        e.currentTarget.select()
        onFocus?.(e)
      }}
      onChange={(e) => {
        setDraft(e.target.value)
        const n = parseNumber(e.target.value)
        if (n !== null) commit(n)
      }}
      onBlur={(e) => {
        const n = draft === null ? null : parseNumber(draft)
        if (n !== null) commit(n)
        setDraft(null)
        onBlur?.(e)
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault()
          const d = (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : 1)
          const c = commit(Math.round((value + d) * 1e6) / 1e6)
          setDraft(show(c))
        } else if (e.key === 'Enter') {
          e.currentTarget.blur()
        }
        onKeyDown?.(e)
      }}
    />
  )
}
