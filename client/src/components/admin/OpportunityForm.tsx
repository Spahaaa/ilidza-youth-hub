import { useState } from 'react'
import { toast } from 'sonner'
import { FilterSelect } from '@/components/common/FilterSelect'
import { SubmitButton } from '@/components/common/SubmitButton'
import { TextField } from '@/components/common/TextField'
import { Checkbox } from '@/components/ui/checkbox'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { OPPORTUNITY_KINDS, opportunityLabel } from '@/lib/labels'
import type { Opportunity, OpportunityInput, OpportunityKind } from '@/types'

const EMPTY: OpportunityInput = {
  title: '',
  kind: 'scholarship',
  organizer: '',
  description: '',
  deadline: null,
  sourceUrl: '',
  isSample: false,
}

interface OpportunityFormProps {
  initial?: Opportunity
  close: () => void
  onSaved: () => Promise<void>
}

export function OpportunityForm({ initial, close, onSaved }: OpportunityFormProps) {
  const { t } = useI18n()
  const [form, setForm] = useState<OpportunityInput>(initial ?? EMPTY)
  const submit = useMutation(
    (input: OpportunityInput) =>
      initial ? api.admin.updateOpportunity(initial.id, input) : api.admin.createOpportunity(input),
    () => {
      toast.success(<Trans k="help.saved" />)
      close()
      return onSaved()
    },
  )
  const { fields } = submit
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        void submit.run(form)
      }}
    >
      <TextField name="title" label={t('admin.title')} value={form.title} onChange={(title) => setForm({ ...form, title })} errors={fields} />
      <TextField
        name="organizer"
        label={t('opportunities.organizer')}
        value={form.organizer}
        onChange={(organizer) => setForm({ ...form, organizer })}
        errors={fields}
      />
      <FilterSelect
        id="kind"
        label={t('opportunities.kind')}
        value={form.kind}
        onChange={(kind) => setForm({ ...form, kind: kind as OpportunityKind })}
        options={OPPORTUNITY_KINDS.map((value) => ({ value, text: t(opportunityLabel(value)) }))}
      />
      <TextField
        name="description"
        type="area"
        label={t('help.description')}
        value={form.description}
        onChange={(description) => setForm({ ...form, description })}
        errors={fields}
      />
      <TextField
        name="deadline"
        type="date"
        label={t('opportunities.deadline')}
        hint={t('opportunities.deadlineHint')}
        value={form.deadline ?? ''}
        onChange={(deadline) => setForm({ ...form, deadline: deadline || null })}
        errors={fields}
      />
      <TextField
        name="sourceUrl"
        type="url"
        label={t('opportunities.link')}
        hint={t('opportunities.linkHint')}
        value={form.sourceUrl}
        onChange={(sourceUrl) => setForm({ ...form, sourceUrl })}
        errors={fields}
      />
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
        <Checkbox
          className="size-5"
          checked={form.isSample}
          onCheckedChange={(isSample) => setForm({ ...form, isSample: isSample === true })}
        />
        {t('measure.isSample')}
      </label>
      <SubmitButton pending={submit.pending}>{t('help.save')}</SubmitButton>
    </form>
  )
}
