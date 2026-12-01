// A number that rolls from its old value to its new one (skipped with "reduce motion").
import { useEffect, useRef, useState } from 'react'

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function CountUp({ value, format, ms = 650 }: { value: number; format: (n: number) => string; ms?: number }) {
  const still = reduced()
  const [shown, setShown] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    if (still) return
    const start = performance.now()
    const a = from.current
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ms)
      const eased = 1 - Math.pow(1 - p, 4)
      const v = a + (value - a) * eased
      from.current = v
      setShown(v)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, ms, still])
  return <>{format(still ? value : shown)}</>
}
