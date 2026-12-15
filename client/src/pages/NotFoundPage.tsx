import { Waves } from 'lucide-react'
import { MessagePage } from '@/components/common/MessagePage'
import { useI18n } from '@/i18n'

export function NotFoundPage() {
  const { t } = useI18n()
  return (
    <MessagePage
      tabTitle={t('common.notFoundPage')}
      icon={Waves}
      title={t('common.notFoundTitle')}
      text={t('common.notFoundText')}
    />
  )
}
