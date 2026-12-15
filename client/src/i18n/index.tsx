import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { translate } from './translate'
import type { Lang, TranslationKey, TranslationParams } from './types'

export type { Lang, TranslationKey, TranslationParams } from './types'

const STORAGE_KEY = 'hub.lang'

interface I18n {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (key: TranslationKey, params?: TranslationParams) => string
}

const I18nContext = createContext<I18n | null>(null)

function readSavedLang(): Lang {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'bs' ? 'bs' : 'en'
  } catch {
    return 'en' // storage can be blocked, e.g. in private mode
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(readSavedLang)

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // Not saved: the site still works, it just starts in English next time.
    }
  }, [lang])

  const t = useCallback<I18n['t']>((key, params) => translate(lang, key, params), [lang])
  const value = useMemo(() => ({ lang, setLang, t }), [lang, t])
  return <I18nContext value={value}>{children}</I18nContext>
}

export function useI18n(): I18n {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n must be used inside I18nProvider')
  return value
}

// A translated text as an element. Use it in toasts, so an open toast changes language too.
export function Trans({ k, params }: { k: TranslationKey; params?: TranslationParams }) {
  return <>{useI18n().t(k, params)}</>
}
