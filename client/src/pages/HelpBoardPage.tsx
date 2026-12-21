import { HandHeart, SearchX } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { LoadingState } from '@/components/common/LoadingState'
import { PageHeader } from '@/components/common/PageHeader'
import { RequestGrid } from '@/components/help/RequestCard'
import { RequestFilters } from '@/components/help/RequestFilters'
import type { CategoryFilter } from '@/components/help/RequestFilters'
import { PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/button'
import { useDebounced } from '@/hooks/useDebounced'
import { useFetch } from '@/hooks/useFetch'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { matchesDemoSearch } from '@/lib/demoText'

const MAX_ITEMS = 100 // the server never sends more

// The board: all open requests, for everybody who is logged in
export function HelpBoardPage() {
  const { lang, t } = useI18n()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const q = useDebounced(search.trim())
  const { data, error, reload } = useFetch(
    async () => {
      const isLocal = lang === 'bs' // the server doesn't know the Bosnian demo texts
      const { items: all } = await api.help.list({
        q: isLocal ? '' : q,
        category: category === 'all' ? undefined : category,
      })
      const items = isLocal ? all.filter((item) => matchesDemoSearch(item, q)) : all
      // Remember whether these results were filtered. The fields may already show something else.
      return { items, isFiltered: q !== '' || category !== 'all' }
    },
    [q, category, lang],
  )

  const askButton = (
    <Button asChild size="lg">
      <Link to="/help/new">{t('help.askForHelp')}</Link>
    </Button>
  )

  // While a new search loads, the old results stay, so the page doesn't flicker.
  function results() {
    if (error) return <ErrorState error={error} onRetry={reload} />
    if (!data) return <LoadingState />
    if (data.items.length > 0) {
      return (
        <>
          <p role="status" className="mb-4 text-sm text-muted-foreground">
            {t(data.items.length < MAX_ITEMS ? 'help.openCount' : 'help.newestCount', {
              count: data.items.length,
            })}
          </p>
          <RequestGrid requests={data.items} onBoard />
        </>
      )
    }
    if (!data.isFiltered) {
      return (
        <EmptyState icon={HandHeart} title={t('help.emptyTitle')} text={t('help.emptyText')} action={askButton} />
      )
    }
    return (
      <EmptyState
        icon={SearchX}
        title={t('help.noResultsTitle')}
        text={t('help.noResultsText')}
        action={
          <Button
            variant="outline"
            onClick={() => {
              setSearch('')
              setCategory('all')
            }}
          >
            {t('help.clearFilters')}
          </Button>
        }
      />
    )
  }

  return (
    <PageShell title={t('nav.help')}>
      <PageHeader title={t('nav.help')} subtitle={t('help.subtitle')} action={askButton} />
      <RequestFilters search={search} onSearch={setSearch} category={category} onCategory={setCategory} />
      {results()}
    </PageShell>
  )
}
