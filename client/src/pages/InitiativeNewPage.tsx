import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { InitiativeForm } from '@/components/initiatives/InitiativeForm'
import { PageShell } from '@/components/layout/PageShell'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'

export function InitiativeNewPage() {
  const { t } = useI18n()
  const navigate = useNavigate()
  return (
    <PageShell title={t('actions.propose')}>
      <div className="mx-auto max-w-2xl">
        <PageHeader title={t('actions.newTitle')} subtitle={t('actions.newSubtitle')} />
        <InitiativeForm
          submitLabel={t('actions.submit')}
          note={t('actions.reviewNote')}
          save={api.initiatives.create}
          onSaved={(initiative) => {
            toast.success(<Trans k="actions.sent" />)
            // replace: the back button shouldn't return to a form that was already sent
            void navigate(`/actions/${initiative.id}`, { replace: true })
          }}
        />
      </div>
    </PageShell>
  )
}
