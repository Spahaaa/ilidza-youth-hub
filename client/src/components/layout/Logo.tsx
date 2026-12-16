import { Link } from 'react-router'
import { useI18n } from '@/i18n'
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
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}

// Only the mark. The name is there for screen readers, and to read in the menu.
export function Logo() {
  const { t } = useI18n()
  return (
    <Link
      to="/"
      aria-label={`${APP_NAME}: ${t('nav.home')}`}
      className="grid size-12 place-items-center rounded-full outline-none transition-transform hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/60 motion-reduce:transition-none"
    >
      <LogoMark className="size-11" />
    </Link>
  )
}
