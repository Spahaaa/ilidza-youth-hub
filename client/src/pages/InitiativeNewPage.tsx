import { useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { LoadingState } from '@/components/common/LoadingState'
import { PageHeader } from '@/components/common/PageHeader'
import { InitiativeForm } from '@/components/initiatives/InitiativeForm'
import { PageShell } from '@/components/layout/PageShell'
import { useFetch } from '@/hooks/useFetch'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'

// A new action. With ?idea=3, the texts of that idea are already filled in.
export function InitiativeNewPage() {
  const { t } = useI18n()
  const d = useDemoText()
  const navigate = useNavigate()
  const ideaId = Number(useSearchParams()[0].get('idea'))
  const { data: ideas, error } = useFetch(async () => (ideaId ? (await api.ideas.list()).items : []), [ideaId])
  const idea = ideas?.find((item) => item.id === ideaId)

  return (
    <PageShell title={t('actions.propose')}>
      <div className="mx-auto max-w-2xl">
        <PageHeader title={t('actions.newTitle')} subtitle={t('actions.newSubtitle')} />
        {!ideas && !error ? (
          <LoadingState variant="detail" />
        ) : (
          <InitiativeForm
            initial={idea && { title: d(idea.title), description: d(idea.description) }}
            submitLabel={t('actions.submit')}
            note={t('actions.reviewNote')}
            save={(input) => api.initiatives.create({ ...input, ideaId: idea?.id })}
            onSaved={(initiative) => {
              toast.success(<Trans k="actions.sent" />)
              // replace: the back button shouldn't return to a form that was already sent
              void navigate(`/actions/${initiative.id}`, { replace: true })
            }}
          />
        )}
      </div>
    </PageShell>
  )
}
