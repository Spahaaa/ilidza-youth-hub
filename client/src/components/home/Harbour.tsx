import { useI18n } from '@/i18n'

// The end of the river: all boats gather around one goal. The rings are the same as around the
// spring, where the first boat started alone.
// This goal belongs to the people on this site. The promises of the municipality come after it.
export function Harbour() {
  const { t } = useI18n()
  return (
    <div className="relative flex justify-center px-4 pt-80 pb-64 text-center md:pt-96 md:pb-96">
      <div data-river="goal" className="relative max-w-56 sm:max-w-md lg:max-w-2xl">
        {/* The sun rises behind the goal */}
        <span aria-hidden className="sunrise absolute top-1/2 left-1/2 -z-10 size-[min(78rem,230vw)] -translate-1/2" />
        <svg
          aria-hidden
          viewBox="-500 -500 1000 1000"
          className="absolute top-1/2 left-1/2 -z-10 w-[min(64rem,170vw)] max-w-none -translate-1/2 text-amber-100"
        >
          {[190, 270, 360, 460].map((radius, index) => (
            <circle key={radius} r={radius} fill="none" stroke="currentColor" strokeWidth="2" opacity={0.34 - index * 0.07} />
          ))}
        </svg>
        <h2 className="display text-5xl sm:text-6xl lg:text-8xl">{t('home.goalTitle')}</h2>
        <p className="mx-auto mt-5 max-w-md text-pretty text-white/90 sm:text-lg">{t('home.goalText')}</p>
      </div>
    </div>
  )
}
