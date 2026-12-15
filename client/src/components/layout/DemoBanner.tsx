import { useI18n } from '@/i18n'
import { DEMO_MODE } from '@/lib/constants'

export function DemoBanner() {
  const { t } = useI18n()
  if (!DEMO_MODE) return null
  return (
    <p className="bg-foreground px-4 py-1.5 text-center text-xs text-balance text-background">
      {t('common.demoBanner')}
    </p>
  )
}
