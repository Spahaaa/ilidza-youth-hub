import { Link } from 'react-router'
import { useI18n } from '@/i18n'
import { APP_NAME } from '@/lib/constants'
import { mainLinks, moreLinks } from './MenuPanel'
import { WaterLines } from './WaterLines'

export function Footer() {
  const { t } = useI18n()
  return (
    <footer className="relative mt-auto text-white">
      {/* The page ends at the water's edge */}
      <svg aria-hidden viewBox="0 0 1440 70" preserveAspectRatio="none" className="block h-10 w-full fill-deep md:h-16">
        <path d="M0 38c180-34 330-34 510-8s330 34 510 8 270-32 420-6v38H0Z" />
      </svg>
      <div data-dark-water className="relative -mt-px overflow-hidden bg-deep">
        <WaterLines className="mask-t-from-60% opacity-25" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 pt-8 pb-12 sm:px-6 md:grid-cols-[2fr_1fr_2fr]">
          <div>
            <p className="font-heading text-2xl font-bold tracking-tight">{APP_NAME}</p>
            <p className="mt-3 max-w-sm text-pretty text-white/85">{t('footer.mission')}</p>
          </div>
          <nav aria-label={t('footer.explore')}>
            <p className="mb-2 font-heading font-bold">{t('footer.explore')}</p>
            <ul className="grid grid-cols-2 gap-x-4 md:grid-cols-1 lg:grid-cols-2">
              {[...mainLinks, ...moreLinks].map(({ to, label }) => (
                <li key={to}>
                  <Link to={to} className="inline-block py-2 text-white/85 underline-offset-4 hover:text-white hover:underline">
                    {t(label)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="text-sm text-white/85">
            <p className="mb-2 font-heading text-base font-bold text-white">{t('footer.about')}</p>
            <p className="text-pretty">{t('footer.context')}</p>
            <p className="mt-3">{t('footer.project')}</p>
          </div>
        </div>
      </div>
    </footer>
  )
}
