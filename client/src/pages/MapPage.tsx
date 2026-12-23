import { Link } from 'react-router'
import { PageHeader } from '@/components/common/PageHeader'
import { PageShell } from '@/components/layout/PageShell'
import { PlacesMap } from '@/components/map/PlacesMap'
import { Contacts } from '@/components/now/Contacts'
import { Button } from '@/components/ui/button'
import { useFormat } from '@/hooks/useFormat'
import { useI18n } from '@/i18n'
import { SERVICES } from '@/lib/contacts'
import { PLACES, PLACES_CHECKED } from '@/lib/places'

// Public. The list below the map has the same places, also for people who can't use the map.
export function MapPage() {
  const { t } = useI18n()
  const { formatDate } = useFormat()
  return (
    <PageShell title={t('nav.map')}>
      <PageHeader title={t('nav.map')} subtitle={t('map.subtitle')} />
      <PlacesMap places={[...PLACES, ...SERVICES]} />
      <section className="mt-14">
        <h2 className="text-3xl md:text-4xl">{t('map.places')}</h2>
        <Contacts contacts={PLACES} />
        <p className="mt-5 text-sm text-muted-foreground">{t('map.checked', { date: formatDate(PLACES_CHECKED) })}</p>
        <Button asChild variant="outline" className="mt-6">
          <Link to="/now">{t('map.toServices')}</Link>
        </Button>
      </section>
    </PageShell>
  )
}
