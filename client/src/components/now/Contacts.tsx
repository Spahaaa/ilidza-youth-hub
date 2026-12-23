import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react'
import { useI18n } from '@/i18n'
import { directionsLink, phoneLink } from '@/lib/contacts'
import type { Contact } from '@/lib/contacts'

export function Contacts({ contacts }: { contacts: Contact[] }) {
  const { lang, t } = useI18n()
  const link = 'inline-flex min-h-10 items-center gap-2 underline-offset-4 hover:underline'
  return (
    <ul className="mt-6 grid gap-5 md:grid-cols-3">
      {contacts.map(({ name, about, phones, address, email, website, source }) => (
        <li key={name.en} className="flex flex-col rounded-2xl border bg-card p-5 shadow-sm">
          <h3 className="text-xl leading-tight">{name[lang]}</h3>
          <p className="mt-2 mb-4 text-pretty text-muted-foreground">{about[lang]}</p>
          <div className="mt-auto flex flex-col items-start border-t pt-3">
            {phones.map((phone) => (
              <a key={phone} href={phoneLink(phone)} className={`${link} text-lg font-bold text-primary tabular-nums`}>
                <Phone aria-hidden className="size-4" />
                {phone}
              </a>
            ))}
            {address && (
              <a href={directionsLink(address)} target="_blank" rel="noopener noreferrer" className={`${link} text-sm`}>
                <MapPin aria-hidden className="size-4 shrink-0" />
                {address}
              </a>
            )}
            {email && (
              <a href={`mailto:${email}`} className={`${link} text-sm`}>
                <Mail aria-hidden className="size-4 shrink-0" />
                {email}
              </a>
            )}
            {website && (
              <a href={website} target="_blank" rel="noopener noreferrer" className={`${link} text-sm font-semibold`}>
                {t('now.website')}
                <ArrowUpRight aria-hidden className="size-4" />
              </a>
            )}
            <a
              href={source}
              target="_blank"
              rel="noopener noreferrer"
              className={`${link} text-sm text-muted-foreground`}
            >
              {t('strategy.source')}
              <span className="sr-only">
                {name[lang]}, {t('strategy.newTab')}
              </span>
              <ArrowUpRight aria-hidden className="size-4" />
            </a>
          </div>
        </li>
      ))}
    </ul>
  )
}
