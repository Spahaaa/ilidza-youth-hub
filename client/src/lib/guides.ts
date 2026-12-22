import type { Lang } from '@/i18n'

interface Guide {
  id: string
  title: string
  steps: string[]
  file?: { href: string; label: string }
}

// Short guides for the "Help right now" page. General advice, without facts that can become outdated.
export const GUIDES: Record<Lang, Guide[]> = {
  en: [
    {
      id: 'cv',
      title: 'Your first CV',
      steps: [
        'Keep it to one page. Name, phone and a serious email address go at the top.',
        'No work experience? Write about school projects, volunteering, sports, languages and things you made yourself.',
        'For each one, say what you did and what came of it: “Organized a tournament for 40 players”, not “hard-working”.',
        'Put the newest things first, and leave out what has nothing to do with this job.',
        'Ask somebody else to read it before you send it. You no longer see your own mistakes.',
        'Send it as a PDF, with your name in the file name.',
      ],
      file: { href: '/cv-template-en.docx', label: 'Download the CV template (Word)' },
    },
    {
      id: 'interview',
      title: 'A job interview tomorrow',
      steps: [
        'Read what the company does and read the job ad again. Mark the three most important things they ask for.',
        'Prepare one example from your life for each of the three.',
        'Practise two answers out loud: “Tell us about yourself” (one minute) and “Why this job?”.',
        'Prepare two questions of your own, for example what a normal day looks like.',
        'Check the way there, and be there ten minutes early.',
        'It is fine to say “I don’t know yet, but I would like to learn it”.',
      ],
    },
    {
      id: 'enrollment',
      title: 'Enrolling at university',
      steps: [
        'Make a list of two or three faculties, and not only one.',
        'Open the official page of each one and write down the deadlines. Don’t rely on what others tell you.',
        'Check which documents you need. Some take several days to get, so start with those.',
        'Look for the entrance exams of earlier years and solve one with a clock next to you.',
        'Ask about scholarships and student dormitories at the same time. They often have their own deadlines.',
        'Talk to somebody who studies there. You can ask for that here, too.',
      ],
    },
  ],
  bs: [
    {
      id: 'cv',
      title: 'Prvi CV',
      steps: [
        'Neka stane na jednu stranicu. Na vrhu su ime, telefon i ozbiljna email adresa.',
        'Nemate radnog iskustva? Napišite školske projekte, volontiranje, sport, jezike i ono što ste sami napravili.',
        'Za svako navedite šta ste uradili i šta je iz toga nastalo: „Organizovao turnir za 40 igrača“, a ne „vrijedan“.',
        'Najnovije ide prvo, a ono što nema veze s ovim poslom izostavite.',
        'Zamolite nekoga da ga pročita prije slanja. Vlastite greške više ne vidite.',
        'Pošaljite ga kao PDF, sa svojim imenom u nazivu fajla.',
      ],
      file: { href: '/cv-predlozak-bs.docx', label: 'Preuzmi predložak za CV (Word)' },
    },
    {
      id: 'interview',
      title: 'Sutra je razgovor za posao',
      steps: [
        'Pročitajte čime se firma bavi i još jednom pročitajte oglas. Označite tri najvažnije stvari koje traže.',
        'Za svaku od te tri pripremite jedan primjer iz svog života.',
        'Dva odgovora uvježbajte naglas: „Recite nam nešto o sebi“ (jedna minuta) i „Zašto baš ovaj posao?“.',
        'Pripremite dva svoja pitanja, na primjer kako izgleda običan radni dan.',
        'Provjerite kako se stiže tamo i dođite deset minuta ranije.',
        'Sasvim je u redu reći „To još ne znam, ali bih volio/voljela naučiti“.',
      ],
    },
    {
      id: 'enrollment',
      title: 'Upis na fakultet',
      steps: [
        'Napravite spisak od dva ili tri fakulteta, a ne samo jednog.',
        'Otvorite zvaničnu stranicu svakog od njih i zapišite rokove. Ne oslanjajte se na ono što čujete od drugih.',
        'Provjerite koji dokumenti su potrebni. Za neke treba nekoliko dana, pa krenite od njih.',
        'Potražite prijemne ispite iz ranijih godina i riješite jedan uz sat.',
        'Odmah pitajte i za stipendije i studentski dom. Često imaju svoje rokove.',
        'Razgovarajte s nekim ko tamo studira. I to možete zatražiti ovdje.',
      ],
    },
  ],
}
