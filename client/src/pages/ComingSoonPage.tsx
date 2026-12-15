import { Droplets } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { PageShell } from '@/components/layout/PageShell'
import { useI18n } from '@/i18n'
import type { TranslationKey } from '@/i18n'

// Temporary: stands in for pages that later phases build. Delete it when no route uses it anymore.
export function ComingSoonPage({ title }: { title: TranslationKey }) {
  const { t } = useI18n()
  const isHome = title === 'common.motto'
  return (
    <PageShell title={isHome ? undefined : t(title)}>
      <PageHeader title={t(title)} />
      <EmptyState icon={Droplets} title={t('common.comingSoonTitle')} text={t('common.comingSoonText')} />
    </PageShell>
  )
}
