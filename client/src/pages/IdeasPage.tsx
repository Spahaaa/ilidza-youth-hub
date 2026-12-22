import { Lightbulb } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { FormDialog } from '@/components/common/FormDialog'
import { LoadingState } from '@/components/common/LoadingState'
import { MyPosts } from '@/components/common/MyPosts'
import { PageHeader } from '@/components/common/PageHeader'
import { PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import { useFetch } from '@/hooks/useFetch'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { loginPath } from '@/lib/loginPath'
import { IdeaCard } from '@/components/ideas/IdeaCard'
import { IdeaForm } from '@/components/ideas/IdeaForm'

// What young people would change in Ilidža. The most supported ideas can become actions. Public.
export function IdeasPage() {
  const { t } = useI18n()
  const { user } = useAuth()
  const { data, error, reload } = useFetch(async () => {
    const [ideas, mine] = await Promise.all([api.ideas.list(), user ? api.ideas.list('mine') : { items: [] }])
    return { ideas: ideas.items, mine: mine.items }
  }, [user?.id])

  const newButton = user ? (
    <FormDialog trigger={<Button size="lg">{t('ideas.new')}</Button>} title={t('ideas.newTitle')} text={t('ideas.newText')}>
      {(close) => (
        <IdeaForm
          onSaved={() => {
            close()
            return reload()
          }}
        />
      )}
    </FormDialog>
  ) : (
    <Button asChild size="lg">
      <Link to={loginPath('/ideas')}>{t('ideas.new')}</Link>
    </Button>
  )

  return (
    <PageShell title={t('nav.ideas')}>
      <PageHeader title={t('nav.ideas')} subtitle={t('ideas.subtitle')} action={newButton} />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <LoadingState />
      ) : (
        <>
          <MyPosts title={t('ideas.mine')} posts={data.mine} close={api.ideas.close} onChanged={reload} />
          {data.ideas.length === 0 ? (
            <EmptyState icon={Lightbulb} title={t('ideas.emptyTitle')} text={t('ideas.emptyText')} />
          ) : (
            <ul className="space-y-5">
              {data.ideas.map((idea) => (
                <li key={idea.id}>
                  <IdeaCard idea={idea} onChanged={reload} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </PageShell>
  )
}
