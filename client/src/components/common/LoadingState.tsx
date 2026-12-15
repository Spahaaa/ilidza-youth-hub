import { Skeleton } from '@/components/ui/skeleton'
import { useI18n } from '@/i18n'

// Grey placeholders while data loads: a grid of cards for lists, one block for detail pages.
export function LoadingState({ variant = 'cards' }: { variant?: 'cards' | 'detail' }) {
  const { t } = useI18n()
  return (
    <div role="status">
      <span className="sr-only">{t('common.loading')}</span>
      {variant === 'cards' ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-48 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
      )}
    </div>
  )
}
