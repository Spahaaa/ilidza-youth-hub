import { Award, Printer } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { LoadingState } from '@/components/common/LoadingState'
import { PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/button'
import { useFetch } from '@/hooks/useFetch'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { APP_NAME, DEMO_MODE } from '@/lib/constants'
import { useDemoText } from '@/lib/demoText'
import { categoryLabel } from '@/lib/labels'

// What I have done for others, on one page to print or save as a PDF (print styles in index.css).
export function ConfirmationPage() {
  const { t } = useI18n()
  const d = useDemoText()
  const { formatDate, formatNumber } = useFormat()
  const { data, error, reload } = useFetch(() => api.volunteering.get(), [])

  if (error) {
    return (
      <PageShell title={t('confirmation.title')}>
        <ErrorState error={error} onRetry={reload} />
      </PageShell>
    )
  }
  if (!data) {
    return (
      <PageShell title={t('confirmation.title')}>
        <LoadingState variant="detail" />
      </PageShell>
    )
  }
  const { name, totalHours, help, actions } = data
  const notes = help.filter((item) => item.thankYou)
  if (help.length + actions.length === 0) {
    return (
      <PageShell title={t('confirmation.title')}>
        <EmptyState
          icon={Award}
          title={t('confirmation.emptyTitle')}
          text={t('confirmation.emptyText')}
          action={
            <Button asChild>
              <Link to="/help">{t('my.seeRequests')}</Link>
            </Button>
          }
        />
      </PageShell>
    )
  }

  return (
    <PageShell title={t('confirmation.title')}>
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
          <p className="max-w-md text-pretty text-muted-foreground">{t('confirmation.hint')}</p>
          <Button size="lg" onClick={() => window.print()}>
            <Printer aria-hidden />
            {t('confirmation.print')}
          </Button>
        </div>

        <article className="rounded-2xl border bg-card p-6 shadow-sm sm:p-10 print:rounded-none print:border-0 print:p-0 print:shadow-none">
          <p className="font-heading font-bold text-primary">{APP_NAME}</p>
          <h1 className="mt-2 text-4xl md:text-5xl">{t('confirmation.title')}</h1>
          <p className="mt-6 text-lg text-pretty">
            {t('confirmation.statement', { name, hours: formatNumber(totalHours), actions: actions.length })}
          </p>

          {help.length > 0 && (
            <section className="mt-8">
              <h2 className="text-xl">{t('confirmation.help')}</h2>
              <ul className="mt-2 divide-y">
                {help.map((item) => (
                  <li key={item.completedAt} className="flex flex-wrap justify-between gap-x-6 py-2.5">
                    <span className="font-medium">{t(categoryLabel(item.category))}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {formatDate(item.completedAt)} · {formatNumber(item.hours)} h
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {actions.length > 0 && (
            <section className="mt-8">
              <h2 className="text-xl">{t('confirmation.actions')}</h2>
              <ul className="mt-2 divide-y">
                {actions.map((action) => (
                  <li key={`${action.title} ${action.eventDate}`} className="flex flex-wrap justify-between gap-x-6 py-2.5">
                    <span className="font-medium wrap-anywhere">{d(action.title)}</span>
                    <span className="text-muted-foreground">
                      {formatDate(action.eventDate)} ·{' '}
                      {t(action.isOrganizer ? 'actions.roleOrganizer' : 'actions.roleParticipant')}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {notes.length > 0 && (
            <section className="mt-8">
              <h2 className="text-xl">{t('confirmation.notes')}</h2>
              {notes.map((item) => (
                <blockquote key={item.completedAt} className="mt-3 border-l-4 border-accent pl-4 whitespace-pre-wrap wrap-anywhere">
                  {d(item.thankYou ?? '')}
                </blockquote>
              ))}
            </section>
          )}
          <p className="mt-10 border-t pt-4 text-sm text-pretty text-muted-foreground">
            {t('confirmation.disclaimer', { date: formatDate(new Date().toISOString()) })}
            {DEMO_MODE && ` ${t('common.demoBanner')}`}
          </p>
        </article>
      </div>
    </PageShell>
  )
}
