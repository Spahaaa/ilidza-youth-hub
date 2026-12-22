import { ArrowRight, ThumbsUp } from 'lucide-react'
import { Link } from 'react-router'
import { ReportButton } from '@/components/common/ReportButton'
import { SubmitButton } from '@/components/common/SubmitButton'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import { useFormat } from '@/hooks/useFormat'
import { useMutation } from '@/hooks/useMutation'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { useDemoText } from '@/lib/demoText'
import { loginPath } from '@/lib/loginPath'
import type { Idea } from '@/types'

export function IdeaCard({ idea, onChanged }: { idea: Idea; onChanged: () => Promise<void> }) {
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
