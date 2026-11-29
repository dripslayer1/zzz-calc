import { useEffect, useState } from 'react'
import type { Disc } from './model.ts'
import { FULL, type Region } from './ocr.ts'

const KEY = 'zzz-calc:discs:v1'
const REGION_KEY = 'zzz-calc:scan-region:v1'

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function usePersistent<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => load(key, fallback))
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value))
  }, [key, value])
  return [value, setValue] as const
}

/** The disc inventory, saved in this browser. */
export const useDiscs = () => usePersistent<Disc[]>(KEY, [])

/** The screen area that holds the disc details (same for every screenshot of one resolution). */
export const useScanRegion = () => usePersistent<Region>(REGION_KEY, FULL)

export const countDiscs = () => load<Disc[]>(KEY, []).length
