import { ArrowUp } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { useScrolled } from '@/hooks/useScrolled'
import { useI18n } from '@/i18n'

// The round button in the corner, on every page that is longer than the screen
export function GoToTop() {
  const { t } = useI18n()
  const still = useReducedMotion()
  const isVisible = useScrolled(0.9)
  if (!isVisible) return null
  return (
    <button
      type="button"
      aria-label={t('nav.toTop')}
      onClick={() => window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' })}
      className="fixed right-4 bottom-5 z-30 grid size-12 animate-in place-items-center rounded-full border bg-card/85 text-foreground shadow-lg backdrop-blur-md transition-colors outline-none fade-in-0 hover:bg-primary hover:text-primary-foreground focus-visible:ring-3 focus-visible:ring-ring/60 sm:right-8 sm:bottom-8 lg:right-11"
    >
      <ArrowUp aria-hidden className="size-5" />
    </button>
  )
}
