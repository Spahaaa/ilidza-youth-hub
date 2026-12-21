import type { Lang } from '@/i18n'
import type { StrategyMeasure } from '@/types'

// The official measures are stored as exact Bosnian quotes. This is our own English translation.
// It is found by the exact quote, so when an administrator changes a text, the old translation
// no longer applies and the original is shown.
const ENGLISH: Record<string, string> = {
  // 1.2.1
  'Smanjiti finansijske barijere za nastavak obrazovanja i usavršavanja.':
    'Reduce financial barriers to continuing education and training.',
  'Općina; Zainteresovani privredni subjekti': 'Municipality; Interested businesses',
  'Prioritet 1.2. Povećanje pristupa obrazovanju i stručnim obukama':
    'Priority 1.2. Increasing access to education and professional training',
  // 1.3.1
  'Jačati podršku i povećati broj mladih koji pokreću vlastiti biznis.':
    'Strengthen support and increase the number of young people who start their own business.',
  'Općina Ilidža; Služba za privredu i lokalni ekonomski razvoj; Lokalne biznis asocijacije; NVO sektor':
    'Municipality of Ilidža; Department for the Economy and Local Economic Development; Local business associations; NGO sector',
  'Prioritet 1.3. Obezbijediti institucionalnu podršku za preduzetništvo mladih':
    'Priority 1.3. Provide institutional support for youth entrepreneurship',
  // 2.3.1
  'Uspostaviti bazu podataka o mladima u riziku i njihovim potrebama.':
    'Establish a database of young people at risk and their needs.',
  'JU „Kantonalni centar za socijalni rad“ Sarajevo – Služba socijalne zaštite Općine Ilidža; Općina Ilidža; lokalni privrednici; NVO':
    'Cantonal Center for Social Work Sarajevo – Social Protection Service of the Municipality of Ilidža; Municipality of Ilidža; local businesses; NGOs',
  'Prioritet 2.3. Povećati socijalnu inkluziju i unaprijediti podršku mladima u riziku od marginalizacije':
    'Priority 2.3. Increase social inclusion and improve support for young people at risk of marginalization',
  // 2.5.1
  'Unaprijediti zdravstvenu pismenost i dostupnost usluga za mlade.':
    'Improve health literacy and the availability of services for young people.',
  'Općina Ilidža; Dom zdravlja Ilidža/Centar za mentalno zdravlje; JU Zavod za zdravstvenu zaštitu žena i materinstva KS; Uključiti fakultete sa područja Ilidže koji imaju programe vezane za zaštitu zdravlja; Nevladine organizacije; Srednje škole':
    'Municipality of Ilidža; Ilidža Health Center/Mental Health Center; Institute for Women’s Health and Maternity of Sarajevo Canton; Involve faculties in the Ilidža area that have programs related to health protection; Non-governmental organizations; Secondary schools',
  'Prioritet: 2.5. Jačati podršku mladima u oblasti brige o fizičkom i mentalnom zdravlju':
    'Priority 2.5. Strengthen support for young people in caring for their physical and mental health',
  // 3.1.2
  'Podržati razvoj i jačanje omladinskog sektora.': 'Support the development and strengthening of the youth sector.',
  'Općina Ilidža; Služba za obrazovanje, kulturu, sport i mlade; Komisije za obrazovanje, kulturu, sport i pitanja mladih':
    'Municipality of Ilidža; Department for Education, Culture, Sport and Youth; Commissions for education, culture, sport and youth issues',
  'Prioritet 3.1 Jačanje infrastrukturne i institucionalne podrške mladima':
    'Priority 3.1. Strengthening infrastructural and institutional support for young people',
  // 3.1.4
  'Modernizacija postojećih sportskih i kulturnih objekata.':
    'Modernization of existing sports and cultural facilities.',
  'Općina Ilidža; JU „Kulturno – sportski i rekreacioni centar“ Ilidža; Vlada KS i Ministarstvo kulture i sporta KS':
    'Municipality of Ilidža; Ilidža Cultural, Sports and Recreation Center; Government of Sarajevo Canton and Ministry of Culture and Sport of Sarajevo Canton',
}

// One text of a measure in the language of the site, and the language it really is in.
// Screen readers need that language: a new measure may not have a translation yet.
export function measureText(measure: StrategyMeasure, text: string, lang: Lang): { text: string; lang?: Lang } {
  if (measure.isSample) return { text } // the invented examples are in English
  const english = lang === 'en' ? ENGLISH[text] : undefined
  return english ? { text: english, lang: 'en' } : { text, lang: 'bs' }
}

// Lowercase and without diacritics, like normalizeText on the server
const normalize = (text: string) =>
  text.toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/\p{Diacritic}/gu, '')

// Searches the quote and its translation, so both "obrazovanje" and "education" find something.
export function matchesSearch({ title, description }: StrategyMeasure, search: string): boolean {
  const texts = [title, description, ENGLISH[title] ?? '', ENGLISH[description] ?? '']
  return normalize(texts.join(' ')).includes(normalize(search))
}
