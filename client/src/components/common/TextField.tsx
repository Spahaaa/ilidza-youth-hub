import { FormField } from '@/components/common/FormField'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { FieldErrors } from '@/types'

interface TextFieldProps {
  name: string
  label: string
  hint?: string
  value: string
  onChange: (value: string) => void
  errors: FieldErrors
  type?: 'text' | 'area' | 'date' | 'url'
}

// A label with one text field, for the short forms in dialogs.
export function TextField({ name, label, hint, value, onChange, errors, type = 'text' }: TextFieldProps) {
  return (
    <FormField name={name} label={label} hint={hint} error={errors[name]}>
      {(control) =>
        type === 'area' ? (
          <Textarea
            {...control}
            className="max-h-60 min-h-28"
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
        ) : (
          <Input
            {...control}
            type={type}
            autoComplete="off"
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
        )
      }
    </FormField>
  )
}
