import { CircleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'
import { errorText } from '@/lib/errorText'

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useI18n()
  return (
    <div
      role="alert"
      className="flex flex-col items-center rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-14 text-center"
    >
      <CircleAlert aria-hidden className="mb-4 size-8 text-destructive" />
      <h2 className="text-xl">{t('common.errorTitle')}</h2>
      <p className="mt-2 max-w-md text-muted-foreground">{errorText(t, error)}</p>
      {onRetry && (
        <Button variant="outline" className="mt-6" onClick={onRetry}>
          {t('common.tryAgain')}
        </Button>
      )}
    </div>
  )
}
