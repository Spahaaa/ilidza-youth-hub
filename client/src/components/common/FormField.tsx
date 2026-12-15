import type { ReactNode } from 'react'
import { Label } from '@/components/ui/label'
import { useI18n } from '@/i18n'
import { fieldErrorText } from '@/lib/errorText'
import type { FieldError } from '@/types'

interface FieldControlProps {
  id: string
  name: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

interface FormFieldProps {
  name: string // the same name as in the API, so the server's field errors find it
  label: string
  hint?: string
  error?: FieldError
  children: (control: FieldControlProps) => ReactNode // spread "control" on the input
}

// Label + input + hint or error, connected for screen readers.
export function FormField({ name, label, hint, error, children }: FormFieldProps) {
  const { t } = useI18n()
  const message = error ? fieldErrorText(t, error) : hint
  const messageId = `${name}-message`
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      {children({
        id: name,
        name,
        'aria-invalid': Boolean(error),
        'aria-describedby': message ? messageId : undefined,
      })}
      {message && (
        <p
          id={messageId}
          className={error ? 'text-sm font-medium text-destructive' : 'text-sm text-muted-foreground'}
        >
          {message}
        </p>
      )}
    </div>
  )
}
