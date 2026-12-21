import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useOverDarkWater } from '@/hooks/useOverDarkWater'
import { useScrolled } from '@/hooks/useScrolled'
import { useWaitingOffers } from '@/hooks/useWaitingOffers'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'
import { LanguagePopup } from './LanguagePopup'
import { Logo } from './Logo'
import { MenuPanel } from './MenuPanel'

// Only the logo, the language and the menu button, floating over the page. Everything else is in the menu.
export function Navbar() {
  const { t } = useI18n()
  const waiting = useWaitingOffers()
  const isScrolled = useScrolled(0.6)
  const isOverDarkWater = useOverDarkWater()
  return (
    // The header itself lets clicks through, so that it never blocks what is under it.
    <header className={cn('pointer-events-none sticky top-0 z-40 h-20', isOverDarkWater && 'dark')}>
      {/* Keeps the logo and the button readable when a text passes under them */}
      <div
        aria-hidden
        className={cn(
          'absolute inset-x-0 top-0 h-28 bg-linear-to-b from-background via-background/70 to-transparent dark:from-deep dark:via-deep/70 transition-opacity duration-300 motion-reduce:transition-none',
          isScrolled ? 'opacity-100' : 'opacity-0',
        )}
      />
      <div className="relative flex h-full items-center justify-between px-4 *:pointer-events-auto sm:px-8 lg:px-10">
        <Logo />
        <div className="flex items-center gap-2 sm:gap-4">
          {waiting > 0 ? (
            <Button asChild className="bg-accent text-accent-foreground shadow-none">
              <Link to="/my">{t('nav.waiting', { count: waiting })}</Link>
            </Button>
          ) : (
            isScrolled && (
              <Button asChild className="animate-in fade-in-0">
                <Link to="/help/new">{t('home.askForHelp')}</Link>
              </Button>
            )
          )}
          {/* On phones there is no space for both. The menu has the languages too. */}
          <LanguagePopup className={waiting > 0 ? 'max-sm:hidden' : undefined} />
          <MenuPanel waiting={waiting} />
        </div>
      </div>
    </header>
  )
}
