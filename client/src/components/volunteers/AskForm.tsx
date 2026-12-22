import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { SubmitButton } from '@/components/common/SubmitButton'
import { TextField } from '@/components/common/TextField'
import { AnonymousField } from '@/components/help/AnonymousField'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import type { SkillOffer } from '@/types'

// Becomes a normal help request, with this volunteer already chosen.
export function AskForm({ skill }: { skill: SkillOffer }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', description: '', isAnonymous: false })
  const submit = useMutation(api.skills.ask, (request) => {
    toast.success(<Trans k="help.sent" />)
    void navigate(`/help/${request.id}`)
  })
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        void submit.run(skill.id, form)
      }}
    >
      <TextField
        name="title"
        label={t('help.title')}
        value={form.title}
        onChange={(title) => setForm({ ...form, title })}
        errors={submit.fields}
      />
      <TextField
        name="description"
        type="area"
        label={t('help.description')}
        hint={t('help.descriptionHint')}
        value={form.description}
        onChange={(description) => setForm({ ...form, description })}
        errors={submit.fields}
      />
      <AnonymousField checked={form.isAnonymous} onChange={(isAnonymous) => setForm({ ...form, isAnonymous })} />
      <SubmitButton pending={submit.pending}>{t('help.submit')}</SubmitButton>
    </form>
  )
}
