import { useI18n } from '@/i18n'
import type { Lang } from '@/i18n'
import { cn } from '@/lib/utils'

const languages: { lang: Lang; short: string; name: string }[] = [
  { lang: 'en', short: 'EN', name: 'English' },
  { lang: 'bs', short: 'BS', name: 'Bosanski' },
]

export function LanguageSwitcher() {
  const { lang: current, setLang, t } = useI18n()
  return (
    <div role="group" aria-label={t('nav.language')} className="flex rounded-full bg-muted p-1">
      {languages.map(({ lang, short, name }) => (
        <button
          key={lang}
          type="button"
          lang={lang}
          title={name}
          aria-label={`${short}, ${name}`}
          aria-pressed={lang === current}
          onClick={() => setLang(lang)}
          className={cn(
            'h-10 min-w-12 rounded-full px-2.5 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:h-8 lg:min-w-10',
            lang === current ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {short}
        </button>
      ))}
    </div>
  )
}
