import type { ReactNode } from 'react'
import { useI18n } from '@/i18n'
import { PageShell } from './PageShell'
import { WaterLines } from './WaterLines'

interface AuthLayoutProps {
  tabTitle: string
  title: string
  subtitle: string
  children: ReactNode
}

// Shared by the login and register pages: the spring on the left, the form on the right.
export function AuthLayout({ tabTitle, title, subtitle, children }: AuthLayoutProps) {
  const { t } = useI18n()
  return (
    <PageShell title={tabTitle}>
      <div className="grid overflow-hidden rounded-3xl border bg-card shadow-sm lg:grid-cols-[5fr_6fr]">
        <div className="relative flex min-h-40 items-end overflow-hidden bg-deep p-6 text-white sm:p-10 lg:min-h-160">
          <WaterLines className="mask-b-from-45% mask-b-to-90% text-teal-200" />
          <p className="relative max-w-sm font-heading text-3xl leading-[1.05] font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            {t('common.motto')}
            <span className="text-accent">.</span>
          </p>
        </div>
        <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-14">
          <h1 className="text-3xl md:text-4xl">{title}</h1>
          <p className="mt-2 mb-8 text-pretty text-muted-foreground">{subtitle}</p>
          {children}
        </div>
      </div>
    </PageShell>
  )
}
