import { SearchX, TreeDeciduous } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { LoadingState } from '@/components/common/LoadingState'
import { PageHeader } from '@/components/common/PageHeader'
import { SearchField } from '@/components/common/SearchField'
import { InitiativeCard, isAwaiting, isUpcoming } from '@/components/initiatives/InitiativeCard'
import { PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/button'
import { useDebounced } from '@/hooks/useDebounced'
import { useFetch } from '@/hooks/useFetch'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { matchesDemoSearch } from '@/lib/demoText'
import type { InitiativeListItem } from '@/types'

// Public actions, also for visitors
export function InitiativesPage() {
  const { lang, t } = useI18n()
  const [search, setSearch] = useState('')
  const q = useDebounced(search.trim())
  const { data, error, reload } = useFetch(async () => {
    const isLocal = lang === 'bs' // the server doesn't know the Bosnian demo texts
    const { items: all } = await api.initiatives.list({ q: isLocal ? '' : q })
    const items = isLocal ? all.filter((item) => matchesDemoSearch(item, q)) : all
    return { items, isFiltered: q !== '' } // the field may already show something else
  }, [q, lang])

  // Visitors get to the form through the login page.
  const proposeButton = (
    <Button asChild size="lg">
      <Link to="/actions/new">{t('actions.propose')}</Link>
    </Button>
  )

  function results() {
    if (error) return <ErrorState error={error} onRetry={reload} />
    if (!data) return <LoadingState />
    const { items, isFiltered } = data
    if (items.length > 0) {
      return (
        <div className="space-y-12">
          <Section title={t('actions.upcoming')} items={items.filter(isUpcoming)} />
          <Section title={t('actions.awaiting')} items={items.filter(isAwaiting)} />
          <Section title={t('actions.completed')} items={items.filter((item) => item.status === 'completed')} />
        </div>
      )
    }
    return isFiltered ? (
      <EmptyState
        icon={SearchX}
        title={t('help.noResultsTitle')}
        text={t('actions.noResultsText')}
        action={
          <Button variant="outline" onClick={() => setSearch('')}>
            {t('help.clearFilters')}
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon={TreeDeciduous}
        title={t('actions.emptyTitle')}
        text={t('actions.emptyText')}
        action={proposeButton}
      />
    )
  }

  return (
    <PageShell title={t('actions.title')}>
      <PageHeader title={t('actions.title')} subtitle={t('actions.subtitle')} action={proposeButton} />
      <div role="search" className="mb-10 max-w-xl">
        <SearchField value={search} onChange={setSearch} placeholder={t('actions.searchPlaceholder')} />
      </div>
      {results()}
    </PageShell>
  )
}

// The server sends the actions in the right order. An empty section isn't shown.
function Section({ title, items }: { title: string; items: InitiativeListItem[] }) {
  if (items.length === 0) return null
  return (
    <section>
      <h2 className="mb-5 text-3xl">{title}</h2>
      <ul className="grid gap-5 md:grid-cols-2">
        {items.map((initiative) => (
          <li key={initiative.id}>
            <InitiativeCard initiative={initiative} />
          </li>
        ))}
      </ul>
    </section>
  )
}
