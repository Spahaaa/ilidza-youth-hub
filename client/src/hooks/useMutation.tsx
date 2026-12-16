import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { ErrorText } from '@/components/common/ErrorText'
import { ApiError } from '@/lib/api'
import type { FieldErrors } from '@/types'
import { useFocusFirstError } from './useFocusFirstError'

// Sent after every successful change, so that the number in the main menu is up to date.
export const CHANGED_EVENT = 'hub:changed'

// Runs an action that changes something on the server (submit, accept, cancel...).
// It blocks double clicks, shows an error toast and collects the field errors for forms.
// If onSuccess returns a promise (usually the reload), the button stays disabled until it is done.
// onOutdated runs when the server answers 404 or 409: something has changed in the meantime,
// so what is on the screen is out of date. Usually it reloads the data.
export function useMutation<Args extends unknown[], Result>(
  action: (...args: Args) => Promise<Result>,
  onSuccess?: (result: Result) => unknown,
  onOutdated?: () => unknown,
) {
  const [pending, setPending] = useState(false)
  const [fields, setFields] = useState<FieldErrors>({})
  useFocusFirstError(fields)
  const running = useRef(false) // changes immediately, unlike state, so it also stops fast double clicks

  async function run(...args: Args) {
    if (running.current) return
    running.current = true
    setPending(true)
    setFields({})
    try {
      const result = await action(...args)
      window.dispatchEvent(new Event(CHANGED_EVENT))
      await onSuccess?.(result)
    } catch (error) {
      if (error instanceof ApiError) setFields(error.fields)
      toast.error(<ErrorText error={error} />)
      if (error instanceof ApiError && [404, 409].includes(error.status)) await onOutdated?.()
    } finally {
      running.current = false
      setPending(false)
    }
  }

  return { run, pending, fields }
}
