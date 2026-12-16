import { ChevronDown, LogOut, Menu, ShieldCheck, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import { toast } from 'sonner'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useAuth } from '@/context/AuthContext'
import { useMutation } from '@/hooks/useMutation'
import { Trans, useI18n } from '@/i18n'
import type { TranslationKey } from '@/i18n'
import { cn } from '@/lib/utils'
import type { CurrentUser } from '@/types'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Logo } from './Logo'

export const mainLinks: { to: string; label: TranslationKey }[] = [
  { to: '/help', label: 'nav.help' },
  { to: '/actions', label: 'nav.actions' },
  { to: '/strategy', label: 'nav.strategy' },
  { to: '/impact', label: 'nav.impact' },
]

function useLogout() {
  const { logout } = useAuth()
  return useMutation(logout, () => toast.success(<Trans k="auth.loggedOut" />))
}

export function Navbar() {
  const { t } = useI18n()
  const { user, loading } = useAuth()
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Logo />
        <nav aria-label={t('nav.main')} className="hidden items-center gap-1 lg:flex">
          {mainLinks.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'rounded-full px-3.5 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  isActive ? 'bg-primary/10 font-semibold text-deep' : 'text-foreground/80 hover:bg-muted hover:text-foreground',
                )
              }
            >
              {t(label)}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-3 lg:flex">
          <LanguageSwitcher />
          {!loading && (user ? <UserMenu user={user} /> : <GuestButtons />)}
        </div>
        <div className="ml-auto lg:hidden">
          <MobileMenu />
        </div>
      </div>
    </header>
  )
}

function GuestButtons() {
  const { t } = useI18n()
  return (
    <>
      <Button asChild variant="ghost" className="px-4">
        <Link to="/login">{t('nav.login')}</Link>
      </Button>
      <Button asChild>
        <Link to="/register">{t('nav.register')}</Link>
      </Button>
    </>
  )
}

function UserMenu({ user }: { user: CurrentUser }) {
  const { t } = useI18n()
  const { run: logout } = useLogout()
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="max-w-56 gap-2 pr-3 pl-1.5">
          <UserAvatar name={user.name} />
          <span className="truncate">{user.name}</span>
          <ChevronDown aria-hidden className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem asChild>
          <Link to="/my">
            <UserRound />
            {t('nav.myActivity')}
          </Link>
        </DropdownMenuItem>
        {user.role === 'admin' && (
          <DropdownMenuItem asChild>
            <Link to="/admin">
              <ShieldCheck />
              {t('nav.admin')}
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void logout()}>
          <LogOut />
          {t('nav.logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function UserAvatar({ name }: { name: string }) {
  return (
    <Avatar aria-hidden className="size-7">
      <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
        {[...name][0]?.toUpperCase()}
      </AvatarFallback>
    </Avatar>
  )
}

function MobileMenu() {
  const { t } = useI18n()
  const { user } = useAuth()
  const { run: logout } = useLogout()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  const links = [...mainLinks]
  if (user) links.push({ to: '/my', label: 'nav.myActivity' })
  if (user?.role === 'admin') links.push({ to: '/admin', label: 'nav.admin' })

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t('nav.openMenu')}>
          <Menu className="size-6" />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[85%] gap-0">
        <SheetHeader className="border-b px-5 py-5">
          <SheetTitle className="pr-8 font-heading text-xl font-bold tracking-tight wrap-anywhere">{user ? user.name : t('nav.menu')}</SheetTitle>
          <SheetDescription className="sr-only">{t('nav.main')}</SheetDescription>
        </SheetHeader>
        <nav aria-label={t('nav.main')} className="flex flex-col p-3">
          {links.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={close}
              className={({ isActive }) =>
                cn('rounded-xl px-3 py-3 text-lg font-medium', isActive ? 'bg-primary/10 text-deep' : 'hover:bg-muted')
              }
            >
              {t(label)}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-3 border-t p-5">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t('nav.language')}</span>
            <LanguageSwitcher />
          </div>
          {user ? (
            <Button
              variant="outline"
              onClick={() => {
                close()
                void logout()
              }}
            >
              <LogOut />
              {t('nav.logout')}
            </Button>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Button asChild variant="outline" onClick={close}>
                <Link to="/login">{t('nav.login')}</Link>
              </Button>
              <Button asChild onClick={close}>
                <Link to="/register">{t('nav.register')}</Link>
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
