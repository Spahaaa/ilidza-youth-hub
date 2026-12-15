import { Link } from 'react-router'
import { Paper } from '@/components/common/Paper'
import { StatusBadge } from '@/components/common/StatusBadge'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { categoryLabel } from '@/lib/labels'
import type { HelpRequestListItem } from '@/types'
import { CategoryIcon } from './CategoryIcon'

export function RequestGrid({ requests }: { requests: HelpRequestListItem[] }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {requests.map((request) => (
        <li key={request.id}>
          <RequestCard request={request} />
        </li>
      ))}
    </ul>
  )
}

// A request as a sheet of paper. The title's link covers the whole card, so a click anywhere opens it.
export function RequestCard({ request }: { request: HelpRequestListItem }) {
  const { t } = useI18n()
  const { formatRelative } = useFormat()
  const { category, myOffer } = request
  return (
    <Paper className="h-full shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <article className="flex h-full flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-medium text-primary">
            <CategoryIcon category={category} className="size-5" />
            {t(categoryLabel(category))}
          </p>
          <StatusBadge kind="help" status={request.status} />
        </div>
        <h2 className="mt-6 text-2xl leading-tight wrap-anywhere">
          <Link to={`/help/${request.id}`} className="outline-none after:absolute after:-inset-5">
            {request.title}
          </Link>
        </h2>
        <p className="mt-2 mb-6 line-clamp-2 wrap-anywhere text-muted-foreground">{request.description}</p>
        <div className="mt-auto space-y-3 border-t border-foreground/15 pt-4 text-sm">
          <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
            <p className="min-w-0 wrap-anywhere">
              <span className="font-semibold">{request.requester.displayName}</span>
              <span className="text-muted-foreground"> · {formatRelative(request.createdAt)}</span>
            </p>
            <p className="font-medium">{t('help.offerCount', { count: request.offerCount })}</p>
          </div>
          {myOffer && (
            <p className="flex flex-wrap items-center justify-between gap-2">
              {t('offers.mine')}
              <StatusBadge kind="offer" status={myOffer.status} />
            </p>
          )}
        </div>
      </article>
    </Paper>
  )
}
