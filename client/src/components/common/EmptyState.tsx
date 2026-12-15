import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  text: string
  action?: ReactNode // usually a button that leads somewhere useful
}

export function EmptyState({ icon: Icon, title, text, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-input/60 px-6 py-14 text-center">
      <span className="mb-4 grid size-14 place-items-center rounded-full bg-primary/10 text-primary">
        <Icon aria-hidden className="size-6" />
      </span>
      <h2 className="text-xl">{title}</h2>
      <p className="mt-2 max-w-md text-pretty text-muted-foreground">{text}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
