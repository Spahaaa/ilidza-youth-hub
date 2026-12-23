import type { Lang } from '@/i18n'

type Text = Record<Lang, string>

export interface Contact {
  name: Text
  about: Text
  phones: string[]
  address?: string
  position?: [latitude: number, longitude: number] // for the pin on the youth map
  email?: string
  website?: string
  source: string // where we found the number. Check it again from time to time.
}

// The day we looked all of them up
export const CONTACTS_CHECKED = '2026-12-22'

const EMERGENCY_SOURCE = 'https://www.visitsarajevo.ba/tourist-information/'

export const EMERGENCY: { name: Text; phone: string; source: string }[] = [
  { name: { en: 'Police', bs: 'Policija' }, phone: '122', source: EMERGENCY_SOURCE },
  { name: { en: 'Fire brigade', bs: 'Vatrogasci' }, phone: '123', source: EMERGENCY_SOURCE },
  { name: { en: 'Ambulance', bs: 'Hitna pomoć' }, phone: '124', source: EMERGENCY_SOURCE },
]

export const TALK: Contact[] = [
  {
    name: { en: 'Plavi telefon (Blue Phone)', bs: 'Plavi telefon' },
    about: {
      en: 'Free and anonymous counselling for children and young people. Weekdays 9:00–17:00, or write to them online.',
      bs: 'Besplatno i anonimno savjetovanje za djecu i mlade. Radnim danima 9:00–17:00, a možete im i pisati online.',
    },
    phones: ['080 05 03 05'],
    website: 'https://www.plavitelefon.ba/',
    source: 'https://www.unicef.org/bih/en/stories/behind-every-report-there-story',
  },
  {
    name: { en: 'Mental Health Center Ilidža', bs: 'Centar za mentalno zdravlje Ilidža' },
    about: {
      en: 'Part of the public health center, on the ground floor of the central building.',
      bs: 'Dio javnog doma zdravlja, u prizemlju centralne zgrade.',
    },
    phones: ['033 773 610'],
    address: 'Dr. Mustafe Pintola 1, Ilidža',
    source: 'https://judzks.ba/dom-zdravlja-ilidza/',
  },
  {
    name: { en: 'SOS helpline 1265', bs: 'SOS telefon 1265' },
    about: {
      en: 'For anyone facing violence in the family or violence against women. Free, 24 hours a day.',
      bs: 'Za sve koji trpe nasilje u porodici ili nasilje prema ženama. Besplatno, 24 sata dnevno.',
    },
    phones: ['1265'],
    source: 'https://www.slobodnaevropa.org/a/federacija-bih-sos-telefon-nasilje/33816119.html',
  },
]

export const SERVICES: Contact[] = [
  {
    name: { en: 'Health Center Ilidža', bs: 'Dom zdravlja Ilidža' },
    about: { en: 'Family doctors, dentists and tests.', bs: 'Porodična medicina, stomatologija i pretrage.' },
    phones: ['033 773 600'],
    address: 'Dr. Mustafe Pintola 1, Ilidža',
    position: [43.82994, 18.31049],
    source: 'https://judzks.ba/dom-zdravlja-ilidza/',
  },
  {
    name: { en: 'Social Protection Service Ilidža', bs: 'Služba socijalne zaštite Ilidža' },
    about: {
      en: 'Part of the Cantonal Center for Social Work. For problems in the family, with money or with housing.',
      bs: 'Dio Kantonalnog centra za socijalni rad. Za probleme u porodici, s novcem ili smještajem.',
    },
    phones: ['033 761 510'],
    address: 'Abdulaha ef. Kantamirije 2, Ilidža',
    email: 'centar.ilidza@kcsr.ba',
    source: 'https://www.kcsr.ba/',
  },
  {
    name: { en: 'Employment Office Ilidža', bs: 'Biro za zapošljavanje Ilidža' },
    about: {
      en: 'Register as a job seeker and ask about programs for first jobs.',
      bs: 'Prijavite se na evidenciju i pitajte za programe za prvo zaposlenje.',
    },
    phones: ['033 762 670', '033 622 356'],
    address: 'Mala aleja 2, Ilidža',
    source: 'https://szks.ba/wp-content/uploads/2026/03/BILTEN-9.pdf',
  },
]

// Opens the way to an address in Google Maps
export const directionsLink = (address: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`

// The link that starts a call on a phone: "080 05 03 05" -> "tel:080050305"
export const phoneLink = (phone: string) => `tel:${phone.replaceAll(' ', '')}`
