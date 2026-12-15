import { bs } from './bs'
import { en } from './en'
import type { Lang, TranslationKey, TranslationParams, Translations } from './types'

export const dictionaries: Record<Lang, Translations> = { en, bs }

// Chooses the ending for a counted text. Bosnian looks at the last digits:
// 1, 21 ponuda / 2, 3, 4, 22 ponude / 5, 11, 12 ponuda.
export function plural(lang: Lang, n: number): 'one' | 'few' | 'other' {
  if (lang === 'en') return n === 1 ? 'one' : 'other'
  if (!Number.isInteger(n)) return 'other'
  const lastDigit = n % 10
  const lastTwo = n % 100
  if (lastDigit === 1 && lastTwo !== 11) return 'one'
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'few'
  return 'other'
}

// 56.4 -> "56.4" in English, "56,4" in Bosnian
export function formatNumber(lang: Lang, value: number): string {
  const text = String(Math.round(value * 100) / 100)
  return lang === 'bs' ? text.replace('.', ',') : text
}

function findText(lang: Lang, key: string): string | undefined {
  let value: unknown = dictionaries[lang]
  for (const part of key.split('.')) value = (value as Record<string, unknown> | undefined)?.[part]
  return typeof value === 'string' ? value : undefined
}

// Replaces {name} in a text with params.name. Numbers are written in the given language.
export function fillIn(lang: Lang, text: string, params: TranslationParams = {}): string {
  return text.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    const value = params[name]
    if (value === undefined) return placeholder
    return typeof value === 'number' ? formatNumber(lang, value) : value
  })
}

export function translate(lang: Lang, key: TranslationKey, params?: TranslationParams): string {
  const count = Number(params?.count ?? 0)
  const text = findText(lang, key) ?? findText(lang, `${key}_${plural(lang, count)}`) ?? key
  return fillIn(lang, text, params)
}
