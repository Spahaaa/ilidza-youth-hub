import type { TranslationKey, TranslationParams } from '@/i18n'
import { en } from '@/i18n/en'
import { ApiError } from '@/lib/api'
import { STRATEGY_STATUSES, statusLabel } from '@/lib/labels'
import type { FieldError } from '@/types'

type Translate = (key: TranslationKey, params?: TranslationParams) => string

// The error in the user's language. The server's English message is only a fallback.
export function errorText(t: Translate, error: unknown): string {
  if (!(error instanceof ApiError)) return t('errors.INTERNAL')
  return error.code in en.errors ? t(`errors.${error.code as keyof typeof en.errors}`) : error.message
}

// { rule: 'length', params: { min: 5, max: 120 } } -> "Must be 5–120 characters."
export function fieldErrorText(t: Translate, { rule, params }: FieldError): string {
  const known = rule in en.validation ? (rule as keyof typeof en.validation) : 'invalid'
  const texts: TranslationParams = {}
  for (const [name, value] of Object.entries(params)) {
    // "statuses" is a list of raw codes such as in_progress, which users must never see
    texts[name] = Array.isArray(value)
      ? STRATEGY_STATUSES.filter((status) => value.includes(status))
          .map((status) => t(statusLabel({ kind: 'strategy', status })))
          .join(', ')
      : value
  }
  return t(`validation.${known}`, texts)
}
