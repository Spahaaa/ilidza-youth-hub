import { useI18n } from '@/i18n'
import { errorText } from '@/lib/errorText'

// An error as translated text. As an element, it changes language even in an open toast.
export function ErrorText({ error }: { error: unknown }) {
  return <>{errorText(useI18n().t, error)}</>
}
