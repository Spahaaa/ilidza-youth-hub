import { useState } from 'react'
import { FormField } from '@/components/common/FormField'
import { SubmitButton } from '@/components/common/SubmitButton'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useMutation } from '@/hooks/useMutation'
import { useI18n } from '@/i18n'
import { fromDateTimeInput, toDateTimeInput } from '@/lib/format'
import type { InitiativeDetail, InitiativeInput } from '@/types'

interface InitiativeFormProps {
  initial?: Partial<InitiativeInput> // filled in when editing, or when it grew out of an idea
  submitLabel: string
  note?: string // shown next to the button
  save: (input: InitiativeInput) => Promise<InitiativeDetail>
  onSaved: (initiative: InitiativeDetail) => unknown
  onOutdated?: () => unknown
}

// For new actions and for editing. The server checks the rules.
export function InitiativeForm({ initial, submitLabel, note, save, onSaved, onOutdated }: InitiativeFormProps) {
  const { t } = useI18n()
  const [form, setForm] = useState({
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    location: initial?.location ?? '',
    eventDate: initial?.eventDate ? toDateTimeInput(initial.eventDate) : '',
    capacity: initial?.capacity?.toString() ?? '',
  })
  const submit = useMutation(save, onSaved, onOutdated)
  const { fields } = submit

  // The fields hold text. Anything that isn't a date or a number goes to the server as it is,
  // and comes back as an error under the right field.
  function toInput() {
    const capacity = form.capacity.trim()
    return {
      ...form,
      eventDate: form.eventDate ? fromDateTimeInput(form.eventDate) : undefined,
      capacity: capacity === '' ? null : Number.isFinite(Number(capacity)) ? Number(capacity) : capacity,
    } as InitiativeInput
  }

  return (
    <form
      noValidate
      className="space-y-7"
      onSubmit={(event) => {
        event.preventDefault()
        void submit.run(toInput())
      }}
    >
      <FormField name="title" label={t('actions.name')} hint={t('actions.nameHint')} error={fields.title}>
        {(control) => (
          <Input
            {...control}
            autoComplete="off"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
          />
        )}
      </FormField>
      <FormField
        name="description"
        label={t('actions.description')}
        hint={t('actions.descriptionHint')}
        error={fields.description}
      >
        {(control) => (
          <Textarea
            {...control}
            className="max-h-96 min-h-40"
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
        )}
      </FormField>
      <FormField
        name="location"
        label={t('actions.location')}
        hint={t('actions.locationHint')}
        error={fields.location}
      >
        {(control) => (
          <Input
            {...control}
            autoComplete="off"
            value={form.location}
            onChange={(event) => setForm({ ...form, location: event.target.value })}
          />
        )}
      </FormField>
      <div className="grid gap-7 sm:grid-cols-2 sm:gap-5">
        <FormField name="eventDate" label={t('actions.date')} hint={t('actions.dateHint')} error={fields.eventDate}>
          {(control) => (
            <Input
              {...control}
              type="datetime-local"
              value={form.eventDate}
              onChange={(event) => setForm({ ...form, eventDate: event.target.value })}
            />
          )}
        </FormField>
        <FormField
          name="capacity"
          label={t('actions.capacity')}
          hint={t('actions.capacityHint')}
          error={fields.capacity}
        >
          {(control) => (
            // Not type="number": the browser would hide a wrong entry from us, and it would mean "no limit".
            <Input
              {...control}
              inputMode="numeric"
              autoComplete="off"
              value={form.capacity}
              onChange={(event) => setForm({ ...form, capacity: event.target.value })}
            />
          )}
        </FormField>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row-reverse sm:items-center sm:justify-between">
        <SubmitButton size="lg" pending={submit.pending}>
          {submitLabel}
        </SubmitButton>
        {note && <p className="max-w-sm text-sm text-pretty text-muted-foreground">{note}</p>}
      </div>
    </form>
  )
}
