import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { RequestForm } from '@/components/help/RequestForm'
import { PageShell } from '@/components/layout/PageShell'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'

export function HelpNewPage() {
  const { t } = useI18n()
  const navigate = useNavigate()
  return (
    <PageShell title={t('help.askForHelp')}>
      <div className="mx-auto max-w-2xl">
        <PageHeader title={t('help.newTitle')} subtitle={t('help.newSubtitle')} />
        <RequestForm
          submitLabel={t('help.submit')}
          note={t('help.reviewNote')}
          save={api.help.create}
          onSaved={(request) => {
            toast.success(<Trans k="help.sent" />)
            // replace: the back button shouldn't return to a form that was already sent
            void navigate(`/help/${request.id}`, { replace: true })
          }}
        />
      </div>
    </PageShell>
  )
}
