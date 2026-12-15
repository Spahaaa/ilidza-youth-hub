import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { ErrorText } from '@/components/common/ErrorText'
import { ApiError } from '@/lib/api'
import type { FieldErrors } from '@/types'

// Runs an action that changes something on the server (submit, accept, cancel...).
// It blocks double clicks, shows an error toast and collects the field errors for forms.
export function useMutation<Args extends unknown[], Result>(
  action: (...args: Args) => Promise<Result>,
  onSuccess?: (result: Result) => void,
) {
  const [pending, setPending] = useState(false)
  const [fields, setFields] = useState<FieldErrors>({})
  const running = useRef(false) // changes immediately, unlike state, so it also stops fast double clicks

  async function run(...args: Args) {
    if (running.current) return
    running.current = true
    setPending(true)
    setFields({})
    try {
      onSuccess?.(await action(...args))
    } catch (error) {
      if (error instanceof ApiError) setFields(error.fields)
      toast.error(<ErrorText error={error} />)
    } finally {
      running.current = false
      setPending(false)
    }
  }

  return { run, pending, fields }
}
