import { useState } from 'react'
import { toast } from 'sonner'
import { SubmitButton } from '@/components/common/SubmitButton'
import { TextField } from '@/components/common/TextField'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'

export function IdeaForm({ onSaved }: { onSaved: () => Promise<void> }) {
  const { t } = useI18n()
  const [form, setForm] = useState({ title: '', description: '' })
  const submit = useMutation(api.ideas.create, () => {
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
        label={t('ideas.title')}
        hint={t('ideas.titleHint')}
        value={form.title}
        onChange={(title) => setForm({ ...form, title })}
        errors={submit.fields}
      />
      <TextField
        name="description"
        type="area"
        label={t('help.description')}
        hint={t('ideas.descriptionHint')}
        value={form.description}
        onChange={(description) => setForm({ ...form, description })}
        errors={submit.fields}
      />
      <SubmitButton pending={submit.pending}>{t('posts.submit')}</SubmitButton>
    </form>
  )
}
