import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

// The creases left in a sheet of paper that was once folded into a boat.
// The parent must be "relative".
export function Creases() {
  return (
    <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
      <path
        d="M50 0V100M0 50H100M0 100 50 50 100 100M0 0 50 50 100 0"
        className="fill-none stroke-foreground"
        strokeWidth="1"
        opacity=".08"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

// A sheet of paper: the content of a help request (BUILD_PLAN A11.1).
export function Paper({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('relative border-2 border-foreground bg-card p-5', className)}>
      <Creases />
      <div className="relative h-full">{children}</div>
    </div>
  )
}
