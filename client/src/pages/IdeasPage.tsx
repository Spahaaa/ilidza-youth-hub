import { ArrowRight, Lightbulb, ThumbsUp } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { FormDialog } from '@/components/common/FormDialog'
import { LoadingState } from '@/components/common/LoadingState'
import { MyPosts } from '@/components/common/MyPosts'
import { PageHeader } from '@/components/common/PageHeader'
import { ReportButton } from '@/components/common/ReportButton'
import { SubmitButton } from '@/components/common/SubmitButton'
import { TextField } from '@/components/common/TextFields'
import { PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import { useFetch } from '@/hooks/useFetch'
import { useFormat } from '@/hooks/useFormat'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'
import { loginPath } from '@/lib/loginPath'
import type { Idea } from '@/types'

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

function IdeaCard({ idea, onChanged }: { idea: Idea; onChanged: () => Promise<void> }) {
  const { t } = useI18n()
  const d = useDemoText()
  const { user } = useAuth()
  const { formatRelative } = useFormat()
  const support = useMutation(api.ideas.support, onChanged, onChanged)
  const label = t(idea.isSupported ? 'ideas.supported' : 'ideas.support')
  return (
    <article className="flex flex-col gap-5 rounded-2xl border bg-card p-5 shadow-sm sm:flex-row sm:p-6">
      <p className="flex shrink-0 items-baseline gap-2 self-start rounded-xl bg-sandstone px-4 py-3 sm:w-28 sm:flex-col sm:items-center sm:gap-0">
        <span className="font-heading text-4xl leading-none font-bold tabular-nums">{idea.supportCount}</span>
        <span className="text-sm font-medium">{t('ideas.supporters', { count: idea.supportCount })}</span>
      </p>
      <div className="min-w-0 flex-1">
        <h2 className="text-2xl leading-tight wrap-anywhere">{d(idea.title)}</h2>
        <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">
          {idea.user.displayName} · {formatRelative(idea.createdAt)}
        </p>
        <p className="mt-3 whitespace-pre-wrap wrap-anywhere">{d(idea.description)}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {user ? (
            <SubmitButton
              type="button"
              variant={idea.isSupported ? 'default' : 'outline'}
              pending={support.pending}
              aria-pressed={idea.isSupported}
              aria-label={`${label}: ${d(idea.title)}`}
              onClick={() => void support.run(idea.id, !idea.isSupported)}
            >
              {!support.pending && <ThumbsUp aria-hidden />}
              {label}
            </SubmitButton>
          ) : (
            <Button asChild variant="outline">
              <Link to={loginPath('/ideas')}>{t('ideas.support')}</Link>
            </Button>
          )}
          <Button asChild variant="ghost" className="text-primary">
            {idea.initiativeId ? (
              <Link to={`/actions/${idea.initiativeId}`}>
                {t('ideas.seeAction')}
                <ArrowRight aria-hidden />
              </Link>
            ) : (
              <Link to={`/actions/new?idea=${idea.id}`}>
                {t('ideas.organize')}
                <ArrowRight aria-hidden />
              </Link>
            )}
          </Button>
          {!idea.isMine && <ReportButton kind="idea" id={idea.id} about={d(idea.title)} />}
        </div>
      </div>
    </article>
  )
}

function IdeaForm({ onSaved }: { onSaved: () => Promise<void> }) {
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
