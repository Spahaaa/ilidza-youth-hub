import { Link } from 'react-router'
import { isUpcoming } from '@/components/initiatives/InitiativeCard'
import { useFetch } from '@/hooks/useFetch'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { api } from '@/lib/api'

// The next three actions. Shows nothing if there are none, or if they can't load.
export function NextActions() {
  const { t } = useI18n()
  const { formatDateTime } = useFormat()
  const { data } = useFetch(() => api.initiatives.list(), [])
  const next = data?.items.filter(isUpcoming).slice(0, 3) ?? [] // the server sends the nearest one first
  if (next.length === 0) return null
  return (
    <div className="mt-10 max-w-lg">
      <h3 className="text-base sm:text-lg">{t('home.nextActions')}</h3>
      <ul className="mt-3 border-b-2 border-foreground">
        {next.map((initiative) => (
          <li key={initiative.id} className="border-t-2 border-foreground py-3.5">
            <p className="text-sm text-muted-foreground tabular-nums">{formatDateTime(initiative.eventDate)}</p>
            <Link
              to={`/actions/${initiative.id}`}
              className="mt-0.5 block font-heading text-lg leading-tight font-bold tracking-tight wrap-anywhere underline-offset-4 hover:underline sm:text-2xl"
            >
              {initiative.title}
            </Link>
            <p className="mt-1 text-sm wrap-anywhere">{initiative.location}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
