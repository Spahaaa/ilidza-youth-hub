import { FlaskConical } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useI18n } from '@/i18n'

export function SampleBadge() {
  const { t } = useI18n()
  return (
    <Badge variant="outline" className="h-6 border-dashed border-foreground/40 px-2.5">
      <FlaskConical aria-hidden />
      {t('common.sampleData')}
    </Badge>
  )
}
