import { useState } from 'react'
import { toast } from 'sonner'
import { FilterSelect } from '@/components/common/FilterSelect'
import { SubmitButton } from '@/components/common/SubmitButton'
import { TextField } from '@/components/common/TextField'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { CATEGORIES, categoryLabel } from '@/lib/labels'
import type { Category } from '@/types'

export function SkillForm({ onSaved }: { onSaved: () => Promise<void> }) {
  const { t } = useI18n()
  const [form, setForm] = useState({ title: '', category: 'tutoring' as Category, description: '', availability: '' })
  const submit = useMutation(api.skills.create, () => {
    toast.success(<Trans k="posts.sent" />)
    return onSaved()
  })
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        void submit.run(form)
      }}
    >
      <TextField
        name="title"
        label={t('skills.title')}
        hint={t('skills.titleHint')}
        value={form.title}
        onChange={(title) => setForm({ ...form, title })}
        errors={submit.fields}
      />
      <FilterSelect
        id="category"
        label={t('help.category')}
        value={form.category}
        onChange={(category) => setForm({ ...form, category: category as Category })}
        options={CATEGORIES.map((value) => ({ value, text: t(categoryLabel(value)) }))}
      />
      <TextField
        name="description"
        type="area"
        label={t('help.description')}
        hint={t('skills.descriptionHint')}
        value={form.description}
        onChange={(description) => setForm({ ...form, description })}
        errors={submit.fields}
      />
      <TextField
        name="availability"
        label={t('skills.availability')}
        hint={t('skills.availabilityHint')}
        value={form.availability}
        onChange={(availability) => setForm({ ...form, availability })}
        errors={submit.fields}
      />
      <SubmitButton pending={submit.pending}>{t('posts.submit')}</SubmitButton>
    </form>
  )
}
