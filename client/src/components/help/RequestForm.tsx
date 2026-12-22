import { useState } from 'react'
import { FormField } from '@/components/common/FormField'
import { SubmitButton } from '@/components/common/SubmitButton'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useMutation } from '@/hooks/useMutation'
import { useI18n } from '@/i18n'
import { fieldErrorText } from '@/lib/errorText'
import { CATEGORIES, categoryLabel } from '@/lib/labels'
import { cn } from '@/lib/utils'
import type { HelpRequestDetail, HelpRequestInput } from '@/types'
import { AnonymousField } from './AnonymousField'
import { CategoryIcon } from './CategoryIcon'

const MAX_DESCRIPTION = 2000

interface RequestFormProps {
  initial?: HelpRequestInput // filled in when editing
  submitLabel: string
  note?: string // shown next to the button
  save: (input: HelpRequestInput) => Promise<HelpRequestDetail>
  onSaved: (request: HelpRequestDetail) => unknown
  onOutdated?: () => unknown
}

// For new requests and for editing. The server checks the rules.
export function RequestForm({ initial, submitLabel, note, save, onSaved, onOutdated }: RequestFormProps) {
  const { t } = useI18n()
  const [title, setTitle] = useState(initial?.title ?? '')
  const [category, setCategory] = useState(initial?.category)
  const [description, setDescription] = useState(initial?.description ?? '')
  const [isAnonymous, setIsAnonymous] = useState(initial?.isAnonymous ?? false)
  const submit = useMutation(save, onSaved, onOutdated)
  const { fields } = submit
  const length = description.trim().length

  return (
    <form
      noValidate
      className="space-y-7"
      onSubmit={(event) => {
        event.preventDefault()
        // Without a category the server answers "required", which appears under the cards.
        void submit.run({ title, category, description, isAnonymous } as HelpRequestInput)
      }}
    >
      <fieldset aria-describedby={fields.category ? 'category-message' : undefined}>
        <legend className="text-sm font-medium">{t('help.category')}</legend>
        <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {CATEGORIES.map((option) => (
            <label
              key={option}
              className="relative flex min-h-22 cursor-pointer flex-col justify-between gap-2 rounded-2xl border-2 bg-card p-3.5 text-sm font-semibold transition-colors hover:border-foreground/40 has-checked:border-primary has-checked:bg-primary/10 has-checked:text-deep has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name="category"
                value={option}
                checked={category === option}
                onChange={() => setCategory(option)}
                data-invalid={Boolean(fields.category)}
                className="sr-only"
              />
              <CategoryIcon category={option} className="size-6 text-primary" />
              {t(categoryLabel(option))}
            </label>
          ))}
        </div>
        {fields.category && (
          <p id="category-message" className="mt-2 text-sm font-medium text-destructive">
            {fieldErrorText(t, fields.category)}
          </p>
        )}
      </fieldset>

      <FormField name="title" label={t('help.title')} hint={t('help.titleHint')} error={fields.title}>
        {(control) => (
          <Input {...control} autoComplete="off" value={title} onChange={(event) => setTitle(event.target.value)} />
        )}
      </FormField>

      <FormField
        name="description"
        label={t('help.description')}
        hint={t('help.descriptionHint')}
        error={fields.description}
      >
        {(control) => (
          <>
            <Textarea
              {...control}
              className="max-h-96 min-h-40"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
            <p
              className={cn(
                'text-right text-sm tabular-nums',
                length > MAX_DESCRIPTION ? 'font-medium text-destructive' : 'text-muted-foreground',
              )}
            >
              {length} / {MAX_DESCRIPTION}
            </p>
          </>
        )}
      </FormField>

      <AnonymousField checked={isAnonymous} onChange={setIsAnonymous} />

      <div className="flex flex-col gap-4 sm:flex-row-reverse sm:items-center sm:justify-between">
        <SubmitButton size="lg" pending={submit.pending}>
          {submitLabel}
        </SubmitButton>
        {note && <p className="max-w-sm text-sm text-pretty text-muted-foreground">{note}</p>}
      </div>
    </form>
  )
}
