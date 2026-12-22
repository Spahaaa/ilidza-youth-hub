import { useSearchParams } from 'react-router'
import { InitiativesTable } from '@/components/admin/InitiativesTable'
import { ModerationQueue } from '@/components/admin/ModerationQueue'
import { OpportunitiesTable } from '@/components/admin/OpportunitiesTable'
import { ReportsTable } from '@/components/admin/ReportsTable'
import { RequestsTable } from '@/components/admin/RequestsTable'
import { StrategyTable } from '@/components/admin/StrategyTable'
import { UsersTable } from '@/components/admin/UsersTable'
import { ErrorState } from '@/components/common/ErrorState'
import { LoadingState } from '@/components/common/LoadingState'
import { PageHeader } from '@/components/common/PageHeader'
import { PageShell } from '@/components/layout/PageShell'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useFetch } from '@/hooks/useFetch'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'

const MAX_ITEMS = 100 // the server never sends more

const TABS = [
  { value: 'pending', label: 'admin.pending' },
  { value: 'reports', label: 'admin.reports' },
  { value: 'requests', label: 'admin.requests' },
  { value: 'actions', label: 'admin.initiatives' },
  { value: 'strategy', label: 'admin.strategy' },
  { value: 'opportunities', label: 'nav.opportunities' },
  { value: 'users', label: 'admin.users' },
] as const

// What is waiting, and the numbers on the tabs. The waiting items are loaded separately,
// so they are never missing just because there are more than 100 newer ones.
async function loadOverview() {
  const [
    pendingRequests,
    pendingInitiatives,
    matches,
    skills,
    ideas,
    reports,
    opportunities,
    requests,
    initiatives,
    measures,
    users,
  ] = await Promise.all([
    api.help.list({ scope: 'all', status: 'pending' }),
    api.initiatives.list({ scope: 'all', status: 'pending' }),
    api.admin.matches(),
    api.skills.list('pending'),
    api.ideas.list('pending'),
    api.admin.reports(),
    api.admin.opportunities(),
    api.help.list({ scope: 'all' }),
    api.initiatives.list({ scope: 'all' }),
    api.strategy.list(),
    api.admin.users(),
  ])
  return {
    requests: pendingRequests.items,
    initiatives: pendingInitiatives.items,
    matches: matches.items,
    skills: skills.items,
    ideas: ideas.items,
    counts: {
      pending: [pendingRequests, pendingInitiatives, matches, skills, ideas].reduce(
        (sum, { items }) => sum + items.length,
        0,
      ),
      reports: reports.items.filter((report) => report.status === 'open').length,
      opportunities: opportunities.items.length,
      requests: requests.items.length,
      actions: initiatives.items.length,
      strategy: measures.items.length,
      users: users.items.length,
    },
  }
}

export function AdminPage() {
  const { t } = useI18n()
  // The tab is in the address, so "back" from a request returns to the same tab.
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = TABS.find(({ value }) => value === searchParams.get('tab'))?.value ?? 'pending'
  const { data, error, reload } = useFetch(loadOverview, [])

  return (
    <PageShell title={t('nav.admin')}>
      <PageHeader title={t('nav.admin')} />
      <Tabs value={tab} onValueChange={(value) => setSearchParams({ tab: value }, { replace: true })} className="gap-8">
        <TabsList className="flex w-full flex-wrap group-data-horizontal/tabs:h-auto sm:w-fit">
          {TABS.map(({ value, label }) => (
            <TabsTrigger key={value} value={value} className="h-10 flex-none px-3 sm:px-4">
              {t(label)}
              {data && <Count value={data.counts[value]} highlight={value === 'pending' || value === 'reports'} />}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="pending" className="text-base">
          {error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : !data ? (
            <LoadingState variant="detail" />
          ) : (
            <ModerationQueue
              requests={data.requests}
              initiatives={data.initiatives}
              matches={data.matches}
              skills={data.skills}
              ideas={data.ideas}
              onChanged={reload}
            />
          )}
        </TabsContent>
        <TabsContent value="reports">
          <ReportsTable onChanged={reload} />
        </TabsContent>
        <TabsContent value="requests">
          <RequestsTable onChanged={reload} />
        </TabsContent>
        <TabsContent value="actions">
          <InitiativesTable onChanged={reload} />
        </TabsContent>
        <TabsContent value="strategy">
          <StrategyTable onChanged={reload} />
        </TabsContent>
        <TabsContent value="opportunities">
          <OpportunitiesTable onChanged={reload} />
        </TabsContent>
        <TabsContent value="users">
          <UsersTable />
        </TabsContent>
      </Tabs>
    </PageShell>
  )
}

// The small number on a tab. Something that is waiting stands out.
function Count({ value, highlight }: { value: number; highlight: boolean }) {
  return (
    <span
      className={cn(
        'grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-semibold tabular-nums',
        highlight && value > 0 ? 'bg-accent text-accent-foreground' : 'bg-foreground/10 text-foreground',
      )}
    >
      {value < MAX_ITEMS ? value : `${MAX_ITEMS}+`}
    </span>
  )
}
