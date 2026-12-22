import { Badge } from '@/components/ui/badge'
import { useI18n } from '@/i18n'
import { statusLabel } from '@/lib/labels'
import type { StatusProps } from '@/lib/labels'
import { tones } from '@/lib/tones'
import { cn } from '@/lib/utils'

const statusColor: Record<StatusProps['status'], keyof typeof tones> = {
  // help requests, offers and initiatives
  pending: 'amber',
  open: 'teal',
  approved: 'teal',
  matched: 'blue',
  chosen: 'blue',
  accepted: 'green',
  completed: 'green',
  rejected: 'gray',
  cancelled: 'gray',
  closed: 'gray',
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
    <Badge className={cn('h-6 px-2.5', tones[statusColor[props.status]], className)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {t(statusLabel(props))}
    </Badge>
  )
}
