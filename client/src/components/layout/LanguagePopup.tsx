import { Check, Globe, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/i18n'
import type { Lang } from '@/i18n'
import { translate } from '@/i18n/translate'

const ASKED_KEY = 'hub.langAsked'

const languages: { lang: Lang; name: string }[] = [
  { lang: 'en', name: 'English' },
  { lang: 'bs', name: 'Bosanski' },
]

function wasAsked(): boolean {
  try {
    return localStorage.getItem(ASKED_KEY) === 'yes'
  } catch {
    return false // storage can be blocked, e.g. in private mode
  }
}

// The button next to the menu. On the first visit it opens by itself and asks for the language.
// The popup hangs below the header: its position belongs to the row in Navbar.tsx.
export function LanguagePopup({ className }: { className?: string }) {
  const { lang: current, setLang, t } = useI18n()
  const [open, setOpen] = useState(() => !wasAsked())
  const button = useRef<HTMLButtonElement>(null)
  const other: Lang = current === 'en' ? 'bs' : 'en'

  function close() {
    setOpen(false)
    button.current?.focus({ preventScroll: true })
    try {
      localStorage.setItem(ASKED_KEY, 'yes')
    } catch {
      // Not saved: it only asks again next time.
    }
  }

  return (
    <div
      className={className}
      onKeyDown={(event) => event.key === 'Escape' && open && close()}
    >
      {open && (
        <section
          id="language-popup"
          aria-label={t('nav.language')}
          className="absolute top-[4.5rem] right-4 w-[min(19rem,calc(100vw-2rem))] animate-in rounded-2xl border bg-card p-5 text-card-foreground shadow-lg fade-in-0 slide-in-from-top-2 motion-reduce:animate-none sm:right-8 lg:right-10"
        >
          <button
            type="button"
            aria-label={t('common.close')}
            onClick={close}
            className="absolute top-2 right-2 grid size-10 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/60"
          >
            <X aria-hidden className="size-4" />
          </button>
          {/* In both languages, because we don't know yet which one the visitor reads */}
          <p className="pr-8 font-heading text-lg leading-tight font-bold">{t('nav.changeLanguage')}</p>
          <p lang={other} className="mt-1 pr-8 text-sm text-muted-foreground">
            {translate(other, 'nav.changeLanguage')}
          </p>
          <div className="mt-4 flex gap-2">
            {languages.map(({ lang, name }) => (
              <Button
                key={lang}
                lang={lang}
                variant={lang === current ? 'default' : 'outline'}
                aria-pressed={lang === current}
                className="flex-1"
                onClick={() => {
                  setLang(lang)
                  close()
                }}
              >
                {lang === current && <Check aria-hidden />}
                {name}
              </Button>
            ))}
          </div>
        </section>
      )}
      <button
        ref={button}
        type="button"
        aria-label={`${t('nav.language')}: ${current.toUpperCase()}`}
        aria-expanded={open}
        aria-controls={open ? 'language-popup' : undefined}
        onClick={() => (open ? close() : setOpen(true))}
        className="flex h-10 items-center gap-2 rounded-full border bg-card/85 px-3 text-sm font-semibold text-foreground backdrop-blur-md sm:px-4 transition-colors outline-none hover:bg-primary hover:text-primary-foreground focus-visible:ring-3 focus-visible:ring-ring/60"
      >
        <Globe aria-hidden className="size-4 max-sm:hidden" />
        {current.toUpperCase()}
      </button>
    </div>
  )
}
