import type { en } from './en'

export type Lang = 'en' | 'bs'

// Same keys as English, but every text may be any string.
type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> }
export type Translations = Widen<typeof en>

// Every valid key, e.g. 'nav.help'. Counted texts are used without their ending:
// t('help.offerCount', { count: 3 }) reads offerCount_one, offerCount_few or offerCount_other.
type KeysOf<T> = {
  [K in keyof T & string]: T[K] extends string
    ? K extends `${string}_one` | `${string}_few`
      ? never
      : K extends `${infer Base}_other`
        ? Base
        : K
    : T[K] extends readonly unknown[]
      ? never
      : `${K}.${KeysOf<T[K]>}`
}[keyof T & string]

export type TranslationKey = KeysOf<typeof en>
export type TranslationParams = Record<string, string | number>
