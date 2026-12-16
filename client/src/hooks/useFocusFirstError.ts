import { useEffect } from 'react'
import type { FieldErrors } from '@/types'

// When a form comes back with errors, puts the cursor into the first wrong field.
// Fields mark themselves: inputs with aria-invalid, groups of radio buttons with data-invalid.
export function useFocusFirstError(fields: FieldErrors) {
  useEffect(() => {
    if (Object.keys(fields).length === 0) return
    document.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus()
  }, [fields])
}
