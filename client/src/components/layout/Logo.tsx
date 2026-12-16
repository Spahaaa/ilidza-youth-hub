import { Link } from 'react-router'
import { APP_NAME } from '@/lib/constants'

// A drop of spring water with a current running through it.
export function LogoMark({ className = 'size-9' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 36 36" className={className}>
      <path d="M18 2.5c5.6 6.6 11 12.2 11 19.2a11 11 0 0 1-22 0c0-7 5.4-12.6 11-19.2Z" className="fill-primary" />
      <path
        d="M8.5 22.5c3.2-2.8 6.3-2.8 9.5 0s6.3 2.8 9.5 0"
        className="stroke-accent"
        fill="none"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function Logo() {
  return (
    <Link to="/" className="flex min-h-10 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <LogoMark />
      <span className="font-heading text-xl font-bold tracking-tight whitespace-nowrap">{APP_NAME}</span>
    </Link>
  )
}
