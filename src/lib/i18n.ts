import { useSyncExternalStore } from 'react'
import { BN } from './bn'

export type Lang = 'en' | 'bn'

const KEY = 'agrotrends.lang'
const listeners = new Set<() => void>()

function read(): Lang | undefined {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'bn' || value === 'en' ? value : undefined
  } catch {
    return undefined
  }
}

let chosen = read()
let current: Lang = chosen ?? 'en'
if (typeof document !== 'undefined') document.documentElement.lang = current

export function getLang(): Lang {
  return current
}

export function setLang(lang: Lang): void {
  current = lang
  chosen = lang
  try {
    localStorage.setItem(KEY, lang)
  } catch {
    // Kept for this visit only.
  }
  document.documentElement.lang = lang
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useLang(fallback: Lang = 'en'): Lang {
  return useSyncExternalStore(subscribe, () => chosen ?? fallback, () => fallback)
}

/**
 * Interface text in the reader's language. Keyed by the English text, so anything not yet translated stays English.
 * `{name}` placeholders are filled from `values`.
 */
export function translate(lang: Lang, text: string, values?: Record<string, string | number>): string {
  const template = lang === 'bn' ? (BN[text] ?? text) : text
  return values ? template.replace(/\{(\w+)\}/g, (_match: string, key: string) => String(values[key] ?? '')) : template
}

export function useT(fallback: Lang = 'en') {
  const lang = useLang(fallback)
  return (text: string, values?: Record<string, string | number>) => translate(lang, text, values)
}

/** Digits in the reader's script (Bengali digits for bn). */
export function formatNumber(n: number, lang: Lang = current): string {
  return n.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US')
}
