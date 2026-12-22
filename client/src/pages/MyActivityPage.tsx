import { Award, HandHeart, MessageCircleQuestion, TreeDeciduous } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { LoadingState } from '@/components/common/LoadingState'
import { PageHeader } from '@/components/common/PageHeader'
import { InitiativeCard } from '@/components/initiatives/InitiativeCard'
import { RequestGrid } from '@/components/help/RequestCard'
import { PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/context/AuthContext'
import { useFetch } from '@/hooks/useFetch'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'

export function MyActivityPage() {
  const { t } = useI18n()
  const tab = 'sm:px-5 sm:text-base'
  return (
    <PageShell title={t('nav.myActivity')}>
      <PageHeader
        title={t('nav.myActivity')}
        action={
          <Button asChild size="lg" variant="outline">
            <Link to="/my/confirmation">
              <Award aria-hidden />
              {t('confirmation.title')}
            </Link>
          </Button>
        }
      />
      <Tabs defaultValue="requests" className="gap-6">
        <TabsList className="w-full group-data-horizontal/tabs:h-12 sm:w-fit">
          <TabsTrigger value="requests" className={tab}>
            {t('my.requests')}
          </TabsTrigger>
          <TabsTrigger value="offers" className={tab}>
            {t('my.offers')}
          </TabsTrigger>
          <TabsTrigger value="actions" className={tab}>
            {t('my.actions')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="requests" className="text-base">
          <MyRequests
            scope="mine"
            empty={
              <EmptyState
                icon={MessageCircleQuestion}
                title={t('my.noRequestsTitle')}
                text={t('my.noRequestsText')}
                action={
                  <Button asChild>
                    <Link to="/help/new">{t('help.askForHelp')}</Link>
                  </Button>
                }
              />
            }
          />
        </TabsContent>
        <TabsContent value="offers" className="text-base">
          <MyRequests
            scope="volunteering"
            empty={
              <EmptyState
                icon={HandHeart}
                title={t('my.noOffersTitle')}
                text={t('my.noOffersText')}
                action={
                  <Button asChild>
                    <Link to="/help">{t('my.seeRequests')}</Link>
                  </Button>
                }
              />
            }
          />
        </TabsContent>
        <TabsContent value="actions" className="text-base">
          <MyActions />
        </TabsContent>
      </Tabs>
    </PageShell>
  )
}

// mine: what I asked for. volunteering: where I offered help.
function MyRequests({ scope, empty }: { scope: 'mine' | 'volunteering'; empty: ReactNode }) {
  const { data, error, reload } = useFetch(() => api.help.list({ scope }), [scope])
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!data) return <LoadingState />
  return data.items.length > 0 ? <RequestGrid requests={data.items} /> : empty
}

// Actions that I organize or signed up for
function MyActions() {
  const { t } = useI18n()
  const { user } = useAuth()
  const { data, error, reload } = useFetch(() => api.initiatives.list({ scope: 'mine' }), [])
  if (error) return <ErrorState error={error} onRetry={reload} />
  if (!data) return <LoadingState />
  if (data.items.length === 0) {
    return (
      <EmptyState
        icon={TreeDeciduous}
        title={t('my.noActionsTitle')}
        text={t('my.noActionsText')}
        action={
          <Button asChild>
            <Link to="/actions">{t('my.seeActions')}</Link>
          </Button>
        }
      />
    )
  }
  return (
    <ul className="grid gap-5 md:grid-cols-2">
      {data.items.map((initiative) => (
        <li key={initiative.id}>
          <InitiativeCard
            initiative={initiative}
            heading="h2"
            role={initiative.creator.id === user?.id ? 'organizer' : 'participant'}
          />
        </li>
      ))}
    </ul>
  )
}
