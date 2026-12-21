import {
  CalendarCheck,
  CalendarDays,
  Clock,
  HandHeart,
  HeartHandshake,
  MessageCircleQuestion,
  MessagesSquare,
  UserRoundPlus,
  UsersRound,
} from 'lucide-react'
import { Link } from 'react-router'
import { CountUp } from '@/components/common/CountUp'
import { ErrorState } from '@/components/common/ErrorState'
import { LoadingState } from '@/components/common/LoadingState'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { StatusChart } from '@/components/impact/StatusChart'
import { PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/button'
import { useFetch } from '@/hooks/useFetch'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { DEMO_MODE } from '@/lib/constants'
import { STRATEGY_STATUSES, statusLabel } from '@/lib/labels'
import { countStatus, officialOnly } from '@/lib/strategy'
import type { HelpStatus, Stats, StrategyMeasure } from '@/types'

// What was achieved, in numbers from the database. Public.
export function ImpactPage() {
  const { t } = useI18n()
  const { data, error, reload } = useFetch(async () => {
    const [stats, strategy] = await Promise.all([api.stats.get(), api.strategy.list()])
    return { stats, measures: strategy.items }
  }, [])

  return (
    <PageShell title={t('nav.impact')}>
      <PageHeader
        title={t('impact.title')}
        subtitle={`${t('impact.live')}${DEMO_MODE ? ` ${t('impact.testData')}` : ''}`}
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <LoadingState />
      ) : (
        <div className="space-y-16">
          <People stats={data.stats} />
          <Strategy measures={data.measures} />
        </div>
      )}
    </PageShell>
  )
}

const HELP_STATUSES: HelpStatus[] = ['open', 'matched', 'completed']

// What people did for each other
function People({ stats: { help, initiatives } }: { stats: Stats }) {
  const { t } = useI18n()
  return (
    <section>
      <h2 className="sr-only">{t('impact.people')}</h2>
      <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
        <StatCard
          icon={Clock}
          value={<CountUp value={help.volunteerHours} />}
          label={t('impact.volunteerHours')}
          highlight
        />
        <StatCard icon={HandHeart} value={<CountUp value={help.completed} />} label={t('impact.helpCompleted')} />
        <StatCard
          icon={HeartHandshake}
          value={<CountUp value={help.activeVolunteers} />}
          label={t('impact.activeVolunteers')}
        />
        <StatCard
          icon={CalendarCheck}
          value={<CountUp value={initiatives.completed} />}
          label={t('impact.actionsDelivered')}
        />
        <StatCard
          icon={UsersRound}
          value={<CountUp value={initiatives.attended} />}
          label={t('impact.attendance')}
        />
        <StatCard
          icon={MessageCircleQuestion}
          value={<CountUp value={help.total} />}
          label={t('impact.requests')}
        />
        <StatCard icon={MessagesSquare} value={<CountUp value={help.offers} />} label={t('impact.offers')} />
        <StatCard icon={CalendarDays} value={<CountUp value={initiatives.total} />} label={t('impact.actions')} />
        <StatCard
          icon={UserRoundPlus}
          value={<CountUp value={initiatives.participants} />}
          label={t('impact.signUps')}
        />
      </div>
      <div className="mt-5">
        <StatusChart
          title={t('impact.helpChart')}
          rows={HELP_STATUSES.map((status) => ({
            label: t(statusLabel({ kind: 'help', status })),
            value: help[status as 'open' | 'matched' | 'completed'],
          }))}
        />
      </div>
    </section>
  )
}

// What the municipality promised. Kept apart, because the work of volunteers isn't its implementation.
function Strategy({ measures }: { measures: StrategyMeasure[] }) {
  const { t } = useI18n()
  const official = officialOnly(measures)
  const samples = measures.length - official.length
  return (
    <section className="grid items-center gap-8 lg:grid-cols-[2fr_3fr]">
      <div>
        <h2 className="text-3xl md:text-4xl">{t('impact.strategyTitle')}</h2>
        <p className="mt-4 text-pretty text-muted-foreground">{t('impact.strategyText')}</p>
        <Button asChild variant="outline" className="mt-6">
          <Link to="/strategy">{t('impact.strategyLink')}</Link>
        </Button>
      </div>
      <StatusChart
        title={t('impact.strategyChart')}
        note={samples > 0 ? t('impact.withoutSamples', { count: samples }) : undefined}
        rows={STRATEGY_STATUSES.map((status) => ({
          label: t(statusLabel({ kind: 'strategy', status })),
          value: countStatus(official, status),
        }))}
      />
    </section>
  )
}
