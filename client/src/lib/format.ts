import { dictionaries, fillIn, formatNumber } from '@/i18n/translate'
import type { Lang } from '@/i18n/types'

export { formatNumber }

// We build dates ourselves, because Chrome and Edge show the bs-BA locale wrong ("2026 M11 12").
// en-GB is used only to read the numbers in Sarajevo time.
const sarajevoTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Sarajevo',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function dateParts(iso: string) {
  const parts = Object.fromEntries(
    sarajevoTime.formatToParts(new Date(iso)).map((part) => [part.type, part.value]),
  )
  return {
    day: String(Number(parts.day)),
    month: Number(parts.month),
    year: parts.year,
    time: `${parts.hour}:${parts.minute}`,
  }
}

// "12 November 2026" / "12. novembar 2026."
export function formatDate(lang: Lang, iso: string): string {
  const { day, month, year } = dateParts(iso)
  const texts = dictionaries[lang]
  return fillIn(lang, texts.dates.date, { day, month: texts.months.long[month - 1], year })
}

// "12 Nov 2026" / "12. nov 2026."
export function formatShortDate(lang: Lang, iso: string): string {
  const { day, month, year } = dateParts(iso)
  const texts = dictionaries[lang]
  return fillIn(lang, texts.dates.date, { day, month: texts.months.short[month - 1], year })
}

// "12 Nov 2026, 14:30" / "12. nov 2026. u 14:30"
export function formatDateTime(lang: Lang, iso: string): string {
  const { day, month, year, time } = dateParts(iso)
  const texts = dictionaries[lang]
  return fillIn(lang, texts.dates.dateTime, { day, month: texts.months.short[month - 1], year, time })
}

// { day: "12", month: "Nov", year: "2026", time: "14:30" }, for a date block
export function formatDateBlock(lang: Lang, iso: string) {
  const { day, month, year, time } = dateParts(iso)
  return { day, month: dictionaries[lang].months.short[month - 1], year, time }
}

// For <input type="datetime-local">, which works with "2026-11-12T14:30" and knows no time zone.
// We always mean Sarajevo time, like everywhere on the site, even if the computer is set differently.
export function toDateTimeInput(iso: string): string {
  const { day, month, year, time } = dateParts(iso)
  return `${year}-${String(month).padStart(2, '0')}-${day.padStart(2, '0')}T${time}`
}

// The other way round: "2026-11-12T14:30" in Sarajevo -> "2026-11-12T13:30:00.000Z"
export function fromDateTimeInput(value: string): string {
  const asUtc = new Date(`${value}Z`)
  if (Number.isNaN(asUtc.getTime())) return value // the server will say that it isn't valid
  const ahead = new Date(`${toDateTimeInput(asUtc.toISOString())}Z`).getTime() - asUtc.getTime()
  return new Date(asUtc.getTime() - ahead).toISOString()
}

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

// Number of the calendar day in Sarajevo, so "yesterday" follows midnight and not 24 hours.
function dayNumber(iso: string): number {
  const { day, month, year } = dateParts(iso)
  return Date.UTC(Number(year), month - 1, Number(day)) / DAY
}

// "5 min ago", "yesterday", "in 3 days"... More than 7 days away it shows the full date.
export function formatRelative(lang: Lang, iso: string, now = new Date()): string {
  const texts = dictionaries[lang].relative
  const difference = new Date(iso).getTime() - now.getTime()
  const distance = Math.abs(difference)
  const isPast = difference < 0

  if (distance < MINUTE) return texts.now
  if (distance < HOUR) {
    const n = Math.floor(distance / MINUTE)
    return fillIn(lang, isPast ? texts.minutesAgo : texts.inMinutes, { n })
  }
  if (distance < DAY) {
    const n = Math.floor(distance / HOUR)
    return fillIn(lang, isPast ? texts.hoursAgo : texts.inHours, { n })
  }

  const n = Math.abs(dayNumber(iso) - dayNumber(now.toISOString()))
  if (n === 1) return isPast ? texts.yesterday : texts.tomorrow
  if (n <= 7) return fillIn(lang, isPast ? texts.daysAgo : texts.inDays, { n })
  return formatDate(lang, iso)
}

// 56.4 -> "56.4%" / "56,4 %"
export function formatPercent(lang: Lang, value: number): string {
  return lang === 'bs' ? `${formatNumber(lang, value)} %` : `${formatNumber(lang, value)}%`
}
