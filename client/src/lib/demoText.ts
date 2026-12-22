import { useCallback } from 'react'
import { useI18n } from '@/i18n'
import type { Lang } from '@/i18n'

// The demo data (server/src/db/seed.js) is in English. These are its Bosnian texts, found by the
// exact English text. Whatever real users write isn't here, so it always stays as they wrote it.
const BOSNIAN: Record<string, string> = {
  // Requests
  'Help with my CV for a student internship':
    'Pomoć oko CV-ja za studentsku praksu',
  'I\'m applying for my first internship and I have never written a CV. I would like someone to look at my draft and tell me what to add or leave out.':
    'Prijavljujem se na prvu praksu, a nikad nisam pisala CV. Voljela bih da neko pogleda moj nacrt i kaže mi šta da dodam ili izostavim.',
  'Math tutoring for the university entrance exam':
    'Instrukcije iz matematike za prijemni ispit',
  'I need help with functions and trigonometry before the entrance exam. Two or three sessions would be enough, online or in person.':
    'Treba mi pomoć oko funkcija i trigonometrije prije prijemnog ispita. Dovoljna bi bila dva ili tri termina, online ili uživo.',
  'Preparing for my first job interview':
    'Priprema za prvi razgovor za posao',
  'I have my first job interview soon and I would like to practise common questions with someone who has been through it.':
    'Uskoro imam prvi razgovor za posao i voljela bih uvježbati česta pitanja s nekim ko je to već prošao.',
  'English language tutoring':
    'Instrukcije iz engleskog jezika',
  'I would like to practise speaking English before my exam. My grammar is fine, but I get nervous when I have to talk.':
    'Voljela bih vježbati govorni engleski prije ispita. Gramatika mi ide dobro, ali se zbunim kad trebam govoriti.',
  'How do I build a good LinkedIn profile?':
    'Kako napraviti dobar LinkedIn profil?',
  'I opened a LinkedIn account, but I don\'t know what to write in it or how to connect with people in my field.':
    'Otvorio sam LinkedIn nalog, ali ne znam šta da napišem niti kako da se povežem s ljudima iz svoje struke.',
  'Advice on university enrollment':
    'Savjet o upisu na fakultet',
  'I can\'t decide between two faculties. I would like to talk to a student who can explain how enrollment and the first year really work.':
    'Ne mogu se odlučiti između dva fakulteta. Voljela bih razgovarati sa studentom ili studenticom o tome kako upis i prva godina stvarno izgledaju.',
  'Selling used books':
    'Prodaja polovnih knjiga',
  'I am selling used school books in good condition. Contact me if you are interested.':
    'Prodajem polovne školske knjige u dobrom stanju. Javite se ako ste zainteresovani.',
  'This request isn\'t related to youth support.':
    'Ovaj zahtjev nije vezan za podršku mladima.',
  // Offers and chat
  'Hi! I have helped a few friends with their CVs and I\'d be happy to look at yours.':
    'Zdravo! Pomogla sam nekolicini prijatelja oko CV-ja i rado ću pogledati tvoj.',
  'I study engineering and I can help you with both topics.':
    'Studiram tehnički fakultet i mogu ti pomoći oko obje teme.',
  'I can do a practice interview with you and give you feedback.':
    'Mogu s tobom uvježbati razgovor i reći ti svoje utiske.',
  'We can meet a few times and just talk in English.':
    'Možemo se naći nekoliko puta i jednostavno pričati na engleskom.',
  'Hi Emir, thank you for offering to help!':
    'Zdravo Emire, hvala ti što si ponudio pomoć!',
  'No problem! Which topic is the hardest for you?':
    'Nema problema! Koja ti je tema najteža?',
  'Trigonometry, especially the equations.':
    'Trigonometrija, posebno jednačine.',
  'Let\'s start with that. Does Saturday at 11 at the library work for you?':
    'Krenimo od toga. Odgovara li ti subota u 11 u biblioteci?',
  // Actions
  'Free CV workshop for young people':
    'Besplatna CV radionica za mlade',
  'A practical two-hour workshop where you write your own CV with the help of volunteers. Bring a laptop if you have one.':
    'Praktična dvosatna radionica na kojoj uz pomoć volontera pišete vlastiti CV. Ponesite laptop ako ga imate.',
  'Ilidža Youth Center':
    'Omladinski centar Ilidža',
  'Željeznica River Clean-up':
    'Čišćenje obale Željeznice',
  'We are cleaning the riverbank together. Gloves and bags are provided, just wear comfortable shoes and clothes.':
    'Zajedno čistimo obalu rijeke. Rukavice i vreće su obezbijeđene, samo obucite udobnu obuću i odjeću.',
  'Željeznica riverbank, Ilidža':
    'Obala Željeznice, Ilidža',
  'Chess tournament for high school students':
    'Šahovski turnir za srednjoškolce',
  'A friendly one-day chess tournament for high school students from Ilidža. Beginners are welcome, and we have enough boards for everyone.':
    'Prijateljski jednodnevni šahovski turnir za srednjoškolce s Ilidže. Početnici su dobrodošli, a tabli ima dovoljno za sve.',
  'Ilidža, location to be confirmed':
    'Ilidža, lokacija će biti potvrđena',
  'Night marathon':
    'Noćni maraton',
  'A night run through Ilidža for everyone who likes running, with music along the route.':
    'Noćno trčanje kroz Ilidžu za sve koji vole trčati, uz muziku duž staze.',
  'A safety plan is missing.':
    'Nedostaje plan sigurnosti.',
  // Thank-you notes, ideas, volunteers and opportunities
  'Thank you, Lejla! I was much calmer, and I got the job.':
    'Hvala, Lejla! Bila sam puno mirnija i dobila sam posao.',
  'Thank you for your patience. I passed the exam!':
    'Hvala na strpljenju. Položila sam ispit!',
  'A quiet place to study in the evening':
    'Mirno mjesto za učenje navečer',
  'During exams there is nowhere to study after the library closes. One open room would be enough.':
    'U vrijeme ispita nema se gdje učiti kad se biblioteka zatvori. Dovoljna bi bila jedna otvorena prostorija.',
  'Repair the nets on the basketball court':
    'Popraviti mrežice na košarkaškom igralištu',
  'The nets on the court have been torn for months. We could buy new ones and put them up together.':
    'Mrežice na igralištu su mjesecima poderane. Mogli bismo kupiti nove i zajedno ih postaviti.',
  'A shelf for exchanging school books':
    'Polica za razmjenu školskih knjiga',
  'A shelf where you leave the books you no longer need and take the ones you do.':
    'Polica na kojoj ostavite knjige koje vam više ne trebaju i uzmete one koje vam trebaju.',
  'Maths for high school and entrance exams':
    'Matematika za srednju školu i prijemne ispite',
  'I study engineering. I can explain functions, equations and trigonometry, step by step.':
    'Studiram tehnički fakultet. Mogu korak po korak objasniti funkcije, jednačine i trigonometriju.',
  'Weekends, online or at the library':
    'Vikendom, online ili u biblioteci',
  'I will read your CV and tell you what to improve':
    'Pročitat ću tvoj CV i reći šta da popraviš',
  'Send me your draft in the chat and I will write down what is good and what I would change.':
    'Pošalji mi nacrt u razgovoru, a ja ću napisati šta je dobro i šta bih promijenila.',
  'Weekdays after 6 p.m.':
    'Radnim danima poslije 18 sati',
  'First steps in Excel and Word':
    'Prvi koraci u Excelu i Wordu',
  'I can show you tables, simple formulas and how to format a seminar paper.':
    'Mogu ti pokazati tabele, jednostavne formule i kako urediti seminarski rad.',
  'Wednesdays, online':
    'Srijedom, online',
  'Sample organization (invented)':
    'Primjer organizacije (izmišljena)',
  'Sample: scholarship for first-year students':
    'Primjer: stipendija za studente prve godine',
  'Invented example. A real entry says who can apply and which documents are needed.':
    'Izmišljeni primjer. Kod stvarnog unosa piše ko se može prijaviti i koji su dokumenti potrebni.',
  'Sample: paid summer internship in IT':
    'Primjer: plaćena ljetna praksa u IT-u',
  'Invented example. A real entry says how long the internship is and what you learn.':
    'Izmišljeni primjer. Kod stvarnog unosa piše koliko praksa traje i šta se uči.',
  'Sample: free online course in project writing':
    'Primjer: besplatan online kurs pisanja projekata',
  'Invented example. This one has no deadline, so it stays on the page.':
    'Izmišljeni primjer. Ovaj nema rok, pa ostaje na stranici.',
  // Strategy: the invented samples and the evidence notes
  'Sample: internship program for young people in public institutions':
    'Primjer: program praksi za mlade u javnim institucijama',
  'Sample: free sports sessions for high school students':
    'Primjer: besplatni sportski termini za srednjoškolce',
  'Sample institution (invented)':
    'Primjer institucije (izmišljena)',
  'Invented example that shows how this status looks. It is not part of the official strategy.':
    'Izmišljeni primjer koji pokazuje kako izgleda ovaj status. Nije dio zvanične strategije.',
  'Invented example. Not evidence of real implementation.':
    'Izmišljeni primjer. Nije dokaz stvarne provedbe.',
  'Official strategy summary, PDF p. 9 (measure) and p. 15 (institutions, scheduled 2026–2029).':
    'Zvanični sažetak strategije, PDF str. 9 (mjera) i str. 15 (institucije, planirano 2026–2029.).',
  'Official strategy summary, PDF p. 9 (measure) and p. 18 (institutions, scheduled 2026–2029).':
    'Zvanični sažetak strategije, PDF str. 9 (mjera) i str. 18 (institucije, planirano 2026–2029.).',
  'Official strategy summary, PDF p. 9 (measure) and p. 23 (institutions, scheduled 2026 only).':
    'Zvanični sažetak strategije, PDF str. 9 (mjera) i str. 23 (institucije, planirano samo 2026.).',
  'Official strategy summary, PDF p. 10 (measure) and p. 27 (institutions, scheduled 2026–2029).':
    'Zvanični sažetak strategije, PDF str. 10 (mjera) i str. 27 (institucije, planirano 2026–2029.).',
  'Official strategy summary, PDF p. 10 (measure) and p. 28 (institutions, scheduled 2026–2029).':
    'Zvanični sažetak strategije, PDF str. 10 (mjera) i str. 28 (institucije, planirano 2026–2029.).',
  'Official strategy summary, PDF p. 10 (measure) and pp. 29–30 (institutions, scheduled 2026–2029).':
    'Zvanični sažetak strategije, PDF str. 10 (mjera) i str. 29–30 (institucije, planirano 2026–2029.).',
}

export const demoText = (lang: Lang, text: string) => (lang === 'bs' && BOSNIAN[text]) || text

// const d = useDemoText(), then {d(request.title)}
export function useDemoText() {
  const { lang } = useI18n()
  return useCallback((text: string) => demoText(lang, text), [lang])
}

// Lowercase and without diacritics, like normalizeText on the server
export const normalize = (text: string) =>
  text.toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/\p{Diacritic}/gu, '')

// The server searches only what is stored. In Bosnian, the demo texts have to be searched here.
export function matchesDemoSearch({ title, description }: { title: string; description: string }, search: string) {
  const texts = [title, description, demoText('bs', title), demoText('bs', description)]
  return normalize(texts.join(' ')).includes(normalize(search))
}
