import { Badge } from '@/components/ui/badge'
import { useI18n } from '@/i18n'
import { statusLabel } from '@/lib/labels'
import type { StatusProps } from '@/lib/labels'
import { cn } from '@/lib/utils'

const colors = {
  amber: 'bg-amber-100 text-amber-900',
  teal: 'bg-teal-100 text-teal-900',
  blue: 'bg-blue-100 text-blue-900',
  green: 'bg-green-100 text-green-900',
  gray: 'bg-stone-200 text-stone-700',
  slate: 'bg-slate-200 text-slate-800',
}

const statusColor: Record<StatusProps['status'], keyof typeof colors> = {
  // help requests, offers and initiatives
  pending: 'amber',
  open: 'teal',
  approved: 'teal',
  matched: 'blue',
  accepted: 'green',
  completed: 'green',
  rejected: 'gray',
  cancelled: 'gray',
  declined: 'gray',
  withdrawn: 'gray',
  // strategy
  not_verified: 'gray',
  planned: 'slate',
  in_progress: 'amber',
  implemented: 'green',
}

export function StatusBadge({ className, ...props }: StatusProps & { className?: string }) {
  const { t } = useI18n()
  return (
    <Badge className={cn('h-6 px-2.5', colors[statusColor[props.status]], className)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {t(statusLabel(props))}
    </Badge>
  )
}
