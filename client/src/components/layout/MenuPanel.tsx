import { LogOut, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useAuth } from '@/context/AuthContext'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import type { TranslationKey } from '@/i18n'
import { APP_NAME } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { LanguageSwitcher } from './LanguageSwitcher'
import { LogoMark } from './Logo'

interface MenuLink {
  to: string
  label: TranslationKey
}

export const mainLinks: MenuLink[] = [
  { to: '/help', label: 'nav.help' },
  { to: '/actions', label: 'nav.actions' },
  { to: '/strategy', label: 'nav.strategy' },
  { to: '/impact', label: 'nav.impact' },
]

// Smaller, below the main links
export const moreLinks: MenuLink[] = [
  { to: '/now', label: 'nav.now' },
  { to: '/map', label: 'nav.map' },
  { to: '/volunteers', label: 'nav.volunteers' },
  { to: '/ideas', label: 'nav.ideas' },
  { to: '/opportunities', label: 'nav.opportunities' },
]

// The menu slides in from the right, with large words. The rest of the page blurs behind it.
export function MenuPanel({ waiting }: { waiting: number }) {
  const { t } = useI18n()
  const { user, loading, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const { run: runLogout } = useMutation(logout, () => toast.success(<Trans k="auth.loggedOut" />))

  const links: MenuLink[] = [{ to: '/', label: 'nav.home' }, ...mainLinks]
  if (user) links.push({ to: '/my', label: 'nav.myActivity' })
  if (user?.role === 'admin') links.push({ to: '/admin', label: 'nav.admin' })

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label={t('nav.openMenu')}
          className="group grid size-12 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
        >
          <span className="grid w-8 gap-2">
            <span className="h-1.25 bg-foreground transition-transform group-hover:-translate-y-0.5 motion-reduce:transition-none" />
            <span className="h-1.25 bg-foreground transition-transform group-hover:translate-y-0.5 motion-reduce:transition-none" />
          </span>
        </button>
      </SheetTrigger>
      <SheetContent
        showCloseButton={false}
        className="menu-panel dark gap-0 overflow-y-auto border-0 data-[side=right]:w-full data-[side=right]:sm:w-[max(26rem,40vw)] data-[side=right]:sm:max-w-none"
      >
        <div className="flex h-20 shrink-0 items-center justify-between pr-4 pl-7 sm:pr-8 sm:pl-12 lg:pr-10">
          <div className="flex min-w-0 items-center gap-4">
            <LogoMark className="size-9 shrink-0" />
            <SheetTitle className="truncate border-l pl-4 font-sans text-base font-semibold tracking-normal">
              {APP_NAME}
            </SheetTitle>
          </div>
          <SheetDescription className="sr-only">{t('nav.main')}</SheetDescription>
          <SheetClose asChild>
            <button
              type="button"
              aria-label={t('common.close')}
              className="grid size-12 shrink-0 place-items-center rounded-full bg-foreground/10 outline-none transition-colors hover:bg-foreground/20 focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              <X aria-hidden className="size-5" strokeWidth={3} />
            </button>
          </SheetClose>
        </div>

        <nav aria-label={t('nav.main')} className="px-7 py-6 sm:px-12 sm:py-10">
          <ul>
            {links.map(({ to, label }, index) => (
              <li
                key={to}
                className="animate-in duration-500 fill-mode-both fade-in-0 slide-in-from-right-8"
                style={{ animationDelay: `${60 + index * 45}ms` }}
              >
                <NavLink
                  to={to}
                  end={to === '/'}
                  onClick={close}
                  className={({ isActive }) =>
                    cn(
                      'display flex w-fit items-start gap-3 py-[0.6svh] text-[min(13.5vw,6.2svh,4.25rem)] outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/60',
                      isActive ? 'text-accent' : 'text-foreground/75 hover:text-primary',
                    )
                  }
                >
                  {t(label)}
                  {to === '/my' && waiting > 0 && (
                    <span className="grid h-7 min-w-7 place-items-center rounded-full bg-accent px-2 font-sans text-sm font-bold tracking-normal text-accent-foreground">
                      <span aria-hidden>{waiting}</span>
                      <span className="sr-only normal-case">{t('nav.waiting', { count: waiting })}</span>
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
          <ul className="mt-6 grid grid-cols-2 gap-x-6 border-t border-foreground/20 pt-4">
            {moreLinks.map(({ to, label }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  onClick={close}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex min-h-11 items-center text-lg font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/60',
                      isActive ? 'text-accent' : 'text-foreground/85 hover:text-primary',
                    )
                  }
                >
                  {t(label)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-5 px-7 pt-6 pb-8 sm:px-12">
          {user ? (
            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
              <span className="min-w-0 font-semibold wrap-anywhere">{user.name}</span>
              <Button
                variant="outline"
                onClick={() => {
                  close()
                  void runLogout()
                }}
              >
                <LogOut aria-hidden />
                {t('nav.logout')}
              </Button>
            </div>
          ) : (
            !loading && (
              <div className="flex flex-wrap gap-3">
                <Button asChild size="lg" onClick={close}>
                  <Link to="/login">{t('nav.login')}</Link>
                </Button>
                <Button asChild size="lg" variant="outline" onClick={close}>
                  <Link to="/register">{t('nav.register')}</Link>
                </Button>
              </div>
            )
          )}
          <LanguageSwitcher />
        </div>
      </SheetContent>
    </Sheet>
  )
}
