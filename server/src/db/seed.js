import { hashPassword } from '../lib/passwords.js';

export const DEMO_PASSWORD = 'Demo1234!';

// Summary of the youth strategy 2025-2029, published by the municipality of Ilidža.
const STRATEGY_SOURCE_URL =
  'https://opcinailidza.ba/dokumenti/76/sluzba-za-obrazovanje-kulturu-sport-i-informisanje/7843/sazetak-strategije-prema-mladima-opcine-ilidza.pdf';
// The invented samples must never link to the official document.
const SAMPLE_SOURCE_URL = 'https://example.org/sample-measure';

const DAY_MS = 24 * 60 * 60 * 1000;

// Time relative to now: daysFromNow(-2) is two days ago.
function daysFromNow(days) {
  return new Date(Date.now() + days * DAY_MS).toISOString();
}

// Same, but at a fixed hour (UTC), so events don't start at odd times like 03:47.
function eventAt(days, hourUtc) {
  const date = new Date(Date.now() + days * DAY_MS);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toISOString();
}

// Fills an empty database with the demo data from the build plan (A10).
// Everything runs in one transaction: either all of it is saved or nothing.
export function seed(db) {
  db.transaction(() => {
    const users = seedUsers(db);
    seedHelpRequests(db, users);
    seedInitiatives(db, users);
    seedIdeas(db, users);
    seedSkills(db, users);
    seedOpportunities(db);
    seedStrategy(db);
  })();
}

function seedUsers(db) {
  const insert = db.prepare(
    'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)',
  );
  const addUser = (name, email, role = 'user') =>
    insert.run(name, email, hashPassword(DEMO_PASSWORD), role, daysFromNow(-60)).lastInsertRowid;

  return {
    admin: addUser('Admin Hub', 'admin@demo.test', 'admin'),
    amina: addUser('Amina Hadžić', 'amina@demo.test'),
    dino: addUser('Dino Begić', 'dino@demo.test'),
    emir: addUser('Emir Kovač', 'emir@demo.test'),
    lejla: addUser('Lejla Mehić', 'lejla@demo.test'),
    sara: addUser('Sara Omerović', 'sara@demo.test'),
  };
}

function seedHelpRequests(db, { amina, dino, emir, lejla, sara }) {
  const insertRequest = db.prepare(`
    INSERT INTO help_requests
      (requester_id, title, category, description, status, admin_note, hours, thank_you, is_anonymous, created_at, updated_at, completed_at)
    VALUES
      (@requesterId, @title, @category, @description, @status, @adminNote, @hours, @thankYou, @isAnonymous, @createdAt, @updatedAt, @completedAt)
  `);
  const addRequest = (request) =>
    insertRequest.run({
      adminNote: null,
      hours: null,
      thankYou: null,
      isAnonymous: 0,
      completedAt: null,
      updatedAt: request.createdAt,
      ...request,
    }).lastInsertRowid;

  const insertOffer = db.prepare(`
    INSERT INTO volunteer_offers (request_id, volunteer_id, message, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertMessage = db.prepare(
    'INSERT INTO messages (request_id, sender_id, body, created_at) VALUES (?, ?, ?, ?)',
  );

  // 1. Open, with one pending offer
  const cvRequest = addRequest({
    requesterId: amina,
    title: 'Help with my CV for a student internship',
    category: 'cv_career',
    description:
      "I'm applying for my first internship and I have never written a CV. I would like someone to look at my draft and tell me what to add or leave out.",
    status: 'open',
    createdAt: daysFromNow(-2),
  });
  insertOffer.run(
    cvRequest,
    lejla,
    "Hi! I have helped a few friends with their CVs and I'd be happy to look at yours.",
    'pending',
    daysFromNow(-1),
    daysFromNow(-1),
  );

  // 2. Matched, with a short conversation
  const mathRequest = addRequest({
    requesterId: dino,
    title: 'Math tutoring for the university entrance exam',
    category: 'tutoring',
    description:
      'I need help with functions and trigonometry before the entrance exam. Two or three sessions would be enough, online or in person.',
    status: 'matched',
    createdAt: daysFromNow(-6),
    updatedAt: daysFromNow(-4),
  });
  insertOffer.run(
    mathRequest,
    emir,
    'I study engineering and I can help you with both topics.',
    'accepted',
    daysFromNow(-5),
    daysFromNow(-4),
  );
  insertMessage.run(mathRequest, dino, 'Hi Emir, thank you for offering to help!', daysFromNow(-3.9));
  insertMessage.run(mathRequest, emir, 'No problem! Which topic is the hardest for you?', daysFromNow(-3.8));
  insertMessage.run(mathRequest, dino, 'Trigonometry, especially the equations.', daysFromNow(-3.7));
  insertMessage.run(
    mathRequest,
    emir,
    "Let's start with that. Does Saturday at 11 at the library work for you?",
    daysFromNow(-3.6),
  );

  // 3. Completed, 2 hours
  const interviewRequest = addRequest({
    requesterId: sara,
    title: 'Preparing for my first job interview',
    category: 'interview',
    description:
      'I have my first job interview soon and I would like to practise common questions with someone who has been through it.',
    status: 'completed',
    hours: 2,
    thankYou: 'Thank you, Lejla! I was much calmer, and I got the job.',
    createdAt: daysFromNow(-20),
    updatedAt: daysFromNow(-15),
    completedAt: daysFromNow(-15),
  });
  insertOffer.run(
    interviewRequest,
    lejla,
    'I can do a practice interview with you and give you feedback.',
    'accepted',
    daysFromNow(-19),
    daysFromNow(-18),
  );

  // 4. Completed, 3 hours
  const englishRequest = addRequest({
    requesterId: amina,
    title: 'English language tutoring',
    category: 'tutoring',
    description:
      'I would like to practise speaking English before my exam. My grammar is fine, but I get nervous when I have to talk.',
    status: 'completed',
    hours: 3,
    thankYou: 'Thank you for your patience. I passed the exam!',
    createdAt: daysFromNow(-30),
    updatedAt: daysFromNow(-22),
    completedAt: daysFromNow(-22),
  });
  insertOffer.run(
    englishRequest,
    emir,
    'We can meet a few times and just talk in English.',
    'accepted',
    daysFromNow(-29),
    daysFromNow(-28),
  );

  // 5. Pending: waits in the admin queue
  addRequest({
    requesterId: dino,
    title: 'How do I build a good LinkedIn profile?',
    category: 'digital_skills',
    description:
      "I opened a LinkedIn account, but I don't know what to write in it or how to connect with people in my field.",
    status: 'pending',
    createdAt: daysFromNow(-0.5),
  });

  // 6. Open, no offers yet, and anonymous
  addRequest({
    requesterId: sara,
    isAnonymous: 1,
    title: 'Advice on university enrollment',
    category: 'other',
    description:
      "I can't decide between two faculties. I would like to talk to a student who can explain how enrollment and the first year really work.",
    status: 'open',
    createdAt: daysFromNow(-3),
  });

  // 7. Rejected by the admin
  addRequest({
    requesterId: dino,
    title: 'Selling used books',
    category: 'other',
    description: 'I am selling used school books in good condition. Contact me if you are interested.',
    status: 'rejected',
    adminNote: "This request isn't related to youth support.",
    createdAt: daysFromNow(-10),
    updatedAt: daysFromNow(-9),
  });
}

function seedInitiatives(db, { amina, dino, emir, lejla, sara }) {
  const insertInitiative = db.prepare(`
    INSERT INTO initiatives
      (creator_id, title, description, location, event_date, capacity, status, admin_note, created_at, updated_at, completed_at)
    VALUES
      (@creatorId, @title, @description, @location, @eventDate, @capacity, @status, @adminNote, @createdAt, @updatedAt, @completedAt)
  `);
  const addInitiative = (initiative) =>
    insertInitiative.run({
      capacity: null,
      adminNote: null,
      completedAt: null,
      updatedAt: initiative.createdAt,
      ...initiative,
    }).lastInsertRowid;

  const insertParticipant = db.prepare(
    'INSERT INTO initiative_participants (initiative_id, user_id, attended, joined_at) VALUES (?, ?, ?, ?)',
  );

  // 1. Approved and upcoming. Amina is not signed up: she joins live in the demo.
  const workshop = addInitiative({
    creatorId: emir,
    title: 'Free CV workshop for young people',
    description:
      'A practical two-hour workshop where you write your own CV with the help of volunteers. Bring a laptop if you have one.',
    location: 'Ilidža Youth Center',
    eventDate: eventAt(10, 16),
    capacity: 15,
    status: 'approved',
    createdAt: daysFromNow(-5),
  });
  for (const userId of [lejla, dino, sara]) {
    insertParticipant.run(workshop, userId, null, daysFromNow(-3));
  }

  // 2. Completed, with attendance: three came, Sara did not
  const cleanUp = addInitiative({
    creatorId: lejla,
    title: 'Željeznica River Clean-up',
    description:
      'We are cleaning the riverbank together. Gloves and bags are provided, just wear comfortable shoes and clothes.',
    location: 'Željeznica riverbank, Ilidža',
    eventDate: eventAt(-14, 9),
    status: 'completed',
    createdAt: daysFromNow(-28),
    updatedAt: daysFromNow(-13),
    completedAt: daysFromNow(-13),
  });
  insertParticipant.run(cleanUp, amina, 1, daysFromNow(-25));
  insertParticipant.run(cleanUp, dino, 1, daysFromNow(-24));
  insertParticipant.run(cleanUp, emir, 1, daysFromNow(-22));
  insertParticipant.run(cleanUp, sara, 0, daysFromNow(-20));

  // 3. Pending: waits in the admin queue
  addInitiative({
    creatorId: dino,
    title: 'Chess tournament for high school students',
    description:
      'A friendly one-day chess tournament for high school students from Ilidža. Beginners are welcome, and we have enough boards for everyone.',
    location: 'Ilidža, location to be confirmed',
    eventDate: eventAt(20, 10),
    capacity: 32,
    status: 'pending',
    createdAt: daysFromNow(-1),
  });

  // 4. Rejected by the admin
  addInitiative({
    creatorId: sara,
    title: 'Night marathon',
    description: 'A night run through Ilidža for everyone who likes running, with music along the route.',
    location: 'Ilidža',
    eventDate: eventAt(30, 20),
    status: 'rejected',
    adminNote: 'A safety plan is missing.',
    createdAt: daysFromNow(-8),
    updatedAt: daysFromNow(-7),
  });
}

function seedIdeas(db, { amina, dino, emir, lejla, sara }) {
  const insert = db.prepare(
    `INSERT INTO ideas (user_id, title, description, status, created_at, updated_at)
     VALUES (@userId, @title, @description, @status, @createdAt, @createdAt)`,
  );
  const support = db.prepare('INSERT INTO idea_supports (idea_id, user_id, created_at) VALUES (?, ?, ?)');
  const addIdea = (idea, supporters = []) => {
    const { lastInsertRowid } = insert.run(idea);
    for (const userId of supporters) support.run(lastInsertRowid, userId, daysFromNow(-1));
  };

  addIdea(
    {
      userId: sara,
      title: 'A quiet place to study in the evening',
      description: 'During exams there is nowhere to study after the library closes. One open room would be enough.',
      status: 'approved',
      createdAt: daysFromNow(-9),
    },
    [amina, dino, emir, lejla],
  );
  addIdea(
    {
      userId: dino,
      title: 'Repair the nets on the basketball court',
      description: 'The nets on the court have been torn for months. We could buy new ones and put them up together.',
      status: 'approved',
      createdAt: daysFromNow(-5),
    },
    [emir, sara],
  );
  addIdea({
    userId: amina,
    title: 'A shelf for exchanging school books',
    description: 'A shelf where you leave the books you no longer need and take the ones you do.',
    status: 'pending',
    createdAt: daysFromNow(-0.3),
  });
}

function seedSkills(db, { emir, lejla, sara }) {
  const insert = db.prepare(
    `INSERT INTO skill_offers (user_id, title, category, description, availability, status, created_at, updated_at)
     VALUES (@userId, @title, @category, @description, @availability, @status, @createdAt, @createdAt)`,
  );
  insert.run({
    userId: emir,
    title: 'Maths for high school and entrance exams',
    category: 'tutoring',
    description: 'I study engineering. I can explain functions, equations and trigonometry, step by step.',
    availability: 'Weekends, online or at the library',
    status: 'approved',
    createdAt: daysFromNow(-8),
  });
  insert.run({
    userId: lejla,
    title: 'I will read your CV and tell you what to improve',
    category: 'cv_career',
    description: 'Send me your draft in the chat and I will write down what is good and what I would change.',
    availability: 'Weekdays after 6 p.m.',
    status: 'approved',
    createdAt: daysFromNow(-6),
  });
  insert.run({
    userId: sara,
    title: 'First steps in Excel and Word',
    category: 'digital_skills',
    description: 'I can show you tables, simple formulas and how to format a seminar paper.',
    availability: 'Wednesdays, online',
    status: 'pending',
    createdAt: daysFromNow(-0.2),
  });
}

// Invented examples. Real ones have a real source and are added in the admin panel.
function seedOpportunities(db) {
  const insert = db.prepare(
    `INSERT INTO opportunities
       (title, kind, organizer, description, deadline, source_url, is_sample, created_at, updated_at)
     VALUES (@title, @kind, 'Sample organization (invented)', @description, @deadline, @sourceUrl, 1, @now, @now)`,
  );
  const day = (days) => daysFromNow(days).slice(0, 10);
  const add = (opportunity) =>
    insert.run({ ...opportunity, sourceUrl: 'https://example.org/sample-opportunity', now: daysFromNow(0) });
  add({
    title: 'Sample: scholarship for first-year students',
    kind: 'scholarship',
    description: 'Invented example. A real entry says who can apply and which documents are needed.',
    deadline: day(25),
  });
  add({
    title: 'Sample: paid summer internship in IT',
    kind: 'internship',
    description: 'Invented example. A real entry says how long the internship is and what you learn.',
    deadline: day(60),
  });
  add({
    title: 'Sample: free online course in project writing',
    kind: 'training',
    description: 'Invented example. This one has no deadline, so it stays on the page.',
    deadline: null,
  });
}

// Official measures: title, institution and description are exact quotes from the
// document at STRATEGY_SOURCE_URL. Do not translate, shorten or "correct" them.
const OFFICIAL_MEASURES = [
  {
    code: '1.2.1',
    area: 'education',
    status: 'planned',
    title: 'Smanjiti finansijske barijere za nastavak obrazovanja i usavršavanja.',
    institution: 'Općina; Zainteresovani privredni subjekti',
    description: 'Prioritet 1.2. Povećanje pristupa obrazovanju i stručnim obukama',
    evidenceNote:
      'Official strategy summary, PDF p. 9 (measure) and p. 15 (institutions, scheduled 2026–2029).',
  },
  {
    code: '1.3.1',
    area: 'employment',
    status: 'planned',
    title: 'Jačati podršku i povećati broj mladih koji pokreću vlastiti biznis.',
    institution:
      'Općina Ilidža; Služba za privredu i lokalni ekonomski razvoj; Lokalne biznis asocijacije; NVO sektor',
    description: 'Prioritet 1.3. Obezbijediti institucionalnu podršku za preduzetništvo mladih',
    evidenceNote:
      'Official strategy summary, PDF p. 9 (measure) and p. 18 (institutions, scheduled 2026–2029).',
  },
  {
    code: '2.3.1',
    area: 'social',
    status: 'not_verified',
    title: 'Uspostaviti bazu podataka o mladima u riziku i njihovim potrebama.',
    institution:
      'JU „Kantonalni centar za socijalni rad“ Sarajevo – Služba socijalne zaštite Općine Ilidža; Općina Ilidža; lokalni privrednici; NVO',
    description:
      'Prioritet 2.3. Povećati socijalnu inkluziju i unaprijediti podršku mladima u riziku od marginalizacije',
    evidenceNote:
      'Official strategy summary, PDF p. 9 (measure) and p. 23 (institutions, scheduled 2026 only).',
  },
  {
    code: '2.5.1',
    area: 'health',
    status: 'planned',
    title: 'Unaprijediti zdravstvenu pismenost i dostupnost usluga za mlade.',
    institution:
      'Općina Ilidža; Dom zdravlja Ilidža/Centar za mentalno zdravlje; JU Zavod za zdravstvenu zaštitu žena i materinstva KS; Uključiti fakultete sa područja Ilidže koji imaju programe vezane za zaštitu zdravlja; Nevladine organizacije; Srednje škole',
    description:
      'Prioritet: 2.5. Jačati podršku mladima u oblasti brige o fizičkom i mentalnom zdravlju',
    evidenceNote:
      'Official strategy summary, PDF p. 10 (measure) and p. 27 (institutions, scheduled 2026–2029).',
  },
  {
    code: '3.1.2',
    area: 'participation',
    status: 'planned',
    title: 'Podržati razvoj i jačanje omladinskog sektora.',
    institution:
      'Općina Ilidža; Služba za obrazovanje, kulturu, sport i mlade; Komisije za obrazovanje, kulturu, sport i pitanja mladih',
    description: 'Prioritet 3.1 Jačanje infrastrukturne i institucionalne podrške mladima',
    evidenceNote:
      'Official strategy summary, PDF p. 10 (measure) and p. 28 (institutions, scheduled 2026–2029).',
  },
  {
    code: '3.1.4',
    area: 'culture_sport',
    status: 'planned',
    title: 'Modernizacija postojećih sportskih i kulturnih objekata.',
    institution:
      'Općina Ilidža; JU „Kulturno – sportski i rekreacioni centar“ Ilidža; Vlada KS i Ministarstvo kulture i sporta KS',
    description: 'Prioritet 3.1 Jačanje infrastrukturne i institucionalne podrške mladima',
    evidenceNote:
      'Official strategy summary, PDF p. 10 (measure) and pp. 29–30 (institutions, scheduled 2026–2029).',
  },
];

// Invented examples that only show what the other two statuses look like.
const SAMPLE_MEASURES = [
  {
    code: 'SAMPLE-1',
    area: 'employment',
    status: 'in_progress',
    title: 'Sample: internship program for young people in public institutions',
    verifiedDaysAgo: 30,
  },
  {
    code: 'SAMPLE-2',
    area: 'culture_sport',
    status: 'implemented',
    title: 'Sample: free sports sessions for high school students',
    verifiedDaysAgo: 60,
  },
];

function seedStrategy(db) {
  const insert = db.prepare(`
    INSERT INTO strategy_measures
      (code, title, area, description, institution, status, source_url, evidence_note, verified_at, is_sample, created_at, updated_at)
    VALUES
      (@code, @title, @area, @description, @institution, @status, @sourceUrl, @evidenceNote, @verifiedAt, @isSample, @now, @now)
  `);
  const now = daysFromNow(0);

  for (const measure of OFFICIAL_MEASURES) {
    // verified_at stays empty: we confirmed the measure is in the document, not that it was carried out.
    insert.run({ ...measure, sourceUrl: STRATEGY_SOURCE_URL, verifiedAt: null, isSample: 0, now });
  }

  for (const { verifiedDaysAgo, ...measure } of SAMPLE_MEASURES) {
    insert.run({
      ...measure,
      institution: 'Sample institution (invented)',
      description:
        'Invented example that shows how this status looks. It is not part of the official strategy.',
      evidenceNote: 'Invented example. Not evidence of real implementation.',
      sourceUrl: SAMPLE_SOURCE_URL,
      verifiedAt: daysFromNow(-verifiedDaysAgo).slice(0, 10), // YYYY-MM-DD
      isSample: 1,
      now,
    });
  }
}
