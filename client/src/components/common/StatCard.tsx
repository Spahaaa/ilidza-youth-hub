import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card } from '@/components/ui/card'

// One big number with its meaning underneath.
export function StatCard({ icon: Icon, value, label }: { icon: LucideIcon; value: ReactNode; label: string }) {
  return (
    <Card className="gap-1 px-5">
      <Icon aria-hidden className="mb-3 size-5 text-primary" />
      <p className="font-heading text-5xl leading-none font-bold tracking-tight tabular-nums">{value}</p>
      <p className="mt-1 text-muted-foreground">{label}</p>
    </Card>
  )
}
