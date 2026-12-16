import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface StatCardProps {
  icon: LucideIcon
  value: ReactNode
  label: string
  highlight?: boolean // the most important number: dark, and as tall as two cards on wide screens
}

// One big number with its meaning underneath.
export function StatCard({ icon: Icon, value, label, highlight = false }: StatCardProps) {
  return (
    <Card
      className={cn('gap-1 px-5', highlight && 'col-span-2 justify-end border-deep bg-deep text-white lg:row-span-2')}
    >
      <Icon aria-hidden className={cn('mb-3 size-5', highlight ? 'text-accent' : 'text-primary')} />
      <p
        className={cn(
          'font-heading leading-none font-bold tracking-tight tabular-nums',
          highlight ? 'text-8xl lg:text-[10rem]' : 'text-5xl sm:text-6xl',
        )}
      >
        {value}
      </p>
      <p className={cn('mt-1 text-base text-pretty', highlight ? 'text-xl font-semibold' : 'text-muted-foreground')}>
        {label}
      </p>
    </Card>
  )
}
