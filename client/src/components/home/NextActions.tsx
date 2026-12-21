import { Link } from 'react-router'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { useDemoText } from '@/lib/demoText'
import type { InitiativeListItem } from '@/types'

// The next three actions. Shows nothing if there are none, or if they can't load.
export function NextActions({ actions }: { actions: InitiativeListItem[] }) {
  const { t } = useI18n()
  const d = useDemoText()
  const { formatDateTime } = useFormat()
  if (actions.length === 0) return null
  return (
    <div className="mt-10 max-w-lg">
      <h3 className="text-base sm:text-lg">{t('home.nextActions')}</h3>
      <ul className="mt-3 border-b-2 border-foreground">
        {actions.map((initiative) => (
          <li key={initiative.id} className="border-t-2 border-foreground py-3.5">
            <p className="text-sm text-muted-foreground tabular-nums">{formatDateTime(initiative.eventDate)}</p>
            <Link
              to={`/actions/${initiative.id}`}
              className="mt-0.5 block font-heading text-lg leading-tight font-bold tracking-tight wrap-anywhere underline-offset-4 hover:underline sm:text-2xl"
            >
              {d(initiative.title)}
            </Link>
            <p className="mt-1 text-sm wrap-anywhere">{d(initiative.location)}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
