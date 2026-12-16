import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'

interface MessagePageProps {
  tabTitle: string
  icon: LucideIcon
  title: string
  text: string
}

// A whole page with one message and a way back (page not found, no access).
export function MessagePage({ tabTitle, icon: Icon, title, text }: MessagePageProps) {
  const { t } = useI18n()
  return (
    <PageShell title={tabTitle}>
      <div className="flex flex-col items-center py-12 text-center md:py-20">
        <Icon aria-hidden className="mb-6 size-12 text-primary" strokeWidth={1.5} />
        <h1 className="display text-5xl md:text-7xl">{title}</h1>
        <p className="mt-4 max-w-md text-lg text-pretty text-muted-foreground">{text}</p>
        <Button asChild size="lg" className="mt-8">
          <Link to="/">{t('common.backHome')}</Link>
        </Button>
      </div>
    </PageShell>
  )
}
