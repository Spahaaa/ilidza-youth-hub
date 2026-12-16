import { useMemo } from 'react'
import { useI18n } from '@/i18n'
import * as format from '@/lib/format'

// The functions from lib/format.ts with the current language already filled in.
export function useFormat() {
  const { lang } = useI18n()
  return useMemo(
    () => ({
      formatDate: (iso: string) => format.formatDate(lang, iso),
      formatShortDate: (iso: string) => format.formatShortDate(lang, iso),
      formatDateTime: (iso: string) => format.formatDateTime(lang, iso),
      formatDateBlock: (iso: string) => format.formatDateBlock(lang, iso),
      formatRelative: (iso: string) => format.formatRelative(lang, iso),
      formatNumber: (value: number) => format.formatNumber(lang, value),
      formatPercent: (value: number) => format.formatPercent(lang, value),
    }),
    [lang],
  )
}
