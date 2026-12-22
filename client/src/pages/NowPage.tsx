import { ArrowUpRight, ChevronDown, Download, Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/button'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { CONTACTS_CHECKED, EMERGENCY, SERVICES, TALK } from '@/lib/contacts'
import type { Contact } from '@/lib/contacts'
import { GUIDES } from '@/lib/guides'

const call = (phone: string) => `tel:${phone.replaceAll(' ', '')}`

// Help that doesn't have to wait for a volunteer. Public, and it works even if the server is down.
export function NowPage() {
  const { lang, t } = useI18n()
  const { formatDate } = useFormat()
  return (
    <PageShell title={t('nav.now')}>
      <PageHeader title={t('nav.now')} subtitle={t('now.subtitle')} />

      <section className="rounded-2xl bg-deep p-6 text-white sm:p-8">
        <h2 className="text-2xl">{t('now.emergency')}</h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-3">
          {EMERGENCY.map(({ name, phone }) => (
            <li key={phone}>
              <a
                href={call(phone)}
                className="flex items-center justify-between gap-3 rounded-xl bg-white/10 px-5 py-4 outline-none hover:bg-white/20 focus-visible:ring-3 focus-visible:ring-accent"
              >
                <span className="font-semibold">{name[lang]}</span>
                <span className="font-heading text-4xl font-bold tabular-nums">{phone}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14">
        <h2 className="text-3xl md:text-4xl">{t('now.talk')}</h2>
        <p className="mt-2 max-w-2xl text-pretty text-muted-foreground">{t('now.talkText')}</p>
        <Contacts contacts={TALK} />
      </section>

      <section className="mt-14">
        <h2 className="text-3xl md:text-4xl">{t('now.guides')}</h2>
        <div className="mt-6 space-y-4">
          {GUIDES[lang].map(({ id, title, steps, file }) => (
            <details key={id} className="group rounded-2xl border bg-card shadow-sm">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 font-heading text-xl font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-6 sm:text-2xl [&::-webkit-details-marker]:hidden">
                {title}
                <ChevronDown aria-hidden className="size-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
              </summary>
              <div className="px-5 pb-6 sm:px-6">
                <ol className="max-w-3xl list-decimal space-y-3 pl-6 marker:font-semibold marker:text-primary">
                  {steps.map((step) => (
                    <li key={step} className="pl-1 text-pretty">
                      {step}
                    </li>
                  ))}
                </ol>
                {file && (
                  <Button asChild className="mt-6">
                    <a href={file.href} download>
                      <Download aria-hidden />
                      {file.label}
                    </a>
                  </Button>
                )}
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-3xl md:text-4xl">{t('now.services')}</h2>
        <Contacts contacts={SERVICES} />
        <p className="mt-5 text-sm text-muted-foreground">{t('now.checked', { date: formatDate(CONTACTS_CHECKED) })}</p>
      </section>

      <section className="mt-14 rounded-2xl border-2 border-primary bg-card p-6 sm:p-8">
        <h2 className="text-2xl">{t('now.personTitle')}</h2>
        <p className="mt-2 max-w-2xl text-pretty text-muted-foreground">{t('now.personText')}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/volunteers">{t('now.seeVolunteers')}</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/help/new">{t('help.askForHelp')}</Link>
          </Button>
        </div>
      </section>
    </PageShell>
  )
}

function Contacts({ contacts }: { contacts: Contact[] }) {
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
              <a key={phone} href={call(phone)} className={`${link} text-lg font-bold text-primary tabular-nums`}>
                <Phone aria-hidden className="size-4" />
                {phone}
              </a>
            ))}
            {address && (
              <p className="flex min-h-10 items-center gap-2 text-sm">
                <MapPin aria-hidden className="size-4 shrink-0" />
                {address}
              </p>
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
