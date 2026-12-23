import type { Contact } from './contacts'

// The places on the youth map. A new place needs only a new entry here.
// Without a position it is still in the list, but it has no pin.
// To find a position: right-click the place on openstreetmap.org and choose "Show address".
export const PLACES: Contact[] = [
  {
    name: { en: 'Culture and Sports Center Ilidža (KSIRC)', bs: 'KSIRC Ilidža' },
    about: {
      en: 'Sports hall “Sabit Hadžić”, an outdoor court and a summer stage. Many clubs train here.',
      bs: 'Dvorana „Sabit Hadžić“, vanjski teren i ljetna pozornica. Ovdje trenira mnogo klubova.',
    },
    phones: ['033 636 511'],
    address: 'Mala aleja 67, Ilidža',
    position: [43.82996, 18.308965],
    website: 'https://ksircilidza.ba/',
    source: 'https://ksircilidza.ba/kontakt/',
  },
  {
    name: { en: 'Library Ilidža', bs: 'Biblioteka Ilidža' },
    about: {
      en: 'Branch 16 of the Sarajevo library. Mon, Tue, Thu and Fri 8:00–16:00, Wed 10:00–18:00.',
      bs: 'Odjeljenje 16 Biblioteke Sarajeva. Pon, uto, čet i pet 8:00–16:00, sri 10:00–18:00.',
    },
    phones: ['033 636 816'],
    address: 'Hrasnička cesta 8, Ilidža',
    source: 'https://www.bgs.ba/odjeljenje-16-hrasnicka-cesta-8/',
  },
  {
    name: { en: 'Sports Center Hrasnica', bs: 'Sportski centar Hrasnica' },
    about: {
      en: 'Football, basketball, volleyball, boxing, karate and more, in two halls and outside.',
      bs: 'Fudbal, košarka, odbojka, boks, karate i drugo, u dvije sale i na otvorenom.',
    },
    phones: ['033 698 245'],
    address: 'Šehitluci 54, Hrasnica',
    source: 'https://www.sarajevonavigator.ba/en/places/hrasnica-sports-center-789',
  },
  {
    name: { en: 'Kino Igman', bs: 'Kino Igman' },
    about: {
      en: 'The multimedia center of KSIRC. Call them to ask what is on.',
      bs: 'Multimedijalni centar KSIRC-a. Nazovite i pitajte šta je na programu.',
    },
    phones: ['033 636 511'],
    address: 'Kino Igman, Hrasnička cesta, Ilidža',
    position: [43.82783, 18.30735],
    source: 'https://ksircilidza.ba/interaktivna-mapa/',
  },
  {
    name: { en: 'Vrelo Bosne', bs: 'Vrelo Bosne' },
    about: {
      en: 'The park at the spring of the Bosna. Walk or cycle there along Velika aleja.',
      bs: 'Park na izvoru Bosne. Do njega se može pješke ili biciklom kroz Veliku aleju.',
    },
    phones: [],
    address: 'Vrelo Bosne, Ilidža',
    position: [43.81887, 18.26945],
    source: 'https://en.wikipedia.org/wiki/Vrelo_Bosne',
  },
  {
    name: { en: 'Ilidža Terminal', bs: 'Terminal Ilidža' },
    about: {
      en: 'Trams to the city, and buses to Hrasnica and other neighbourhoods.',
      bs: 'Tramvaji prema gradu i autobusi prema Hrasnici i drugim naseljima.',
    },
    phones: [],
    address: 'Terminal Ilidža, Ilidža',
    position: [43.83097, 18.30842],
    source: 'https://mapcarta.com/W177028641',
  },
]

// The day we looked all of them up
export const PLACES_CHECKED = '2026-12-23'
