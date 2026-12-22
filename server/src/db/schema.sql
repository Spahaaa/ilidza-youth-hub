PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  created_at    TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS help_requests (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  requester_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT    NOT NULL,
  category      TEXT    NOT NULL CHECK (category IN ('cv_career','tutoring','interview','digital_skills','other')),
  description   TEXT    NOT NULL,
  status        TEXT    NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','open','matched','completed','rejected','cancelled')),
  admin_note    TEXT,
  hours         REAL    CHECK (hours IS NULL OR (hours > 0 AND hours <= 100)),
  thank_you     TEXT,   -- from the owner to the volunteer, when the help is completed
  is_anonymous  INTEGER NOT NULL DEFAULT 0 CHECK (is_anonymous IN (0,1)),
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL,
  completed_at  TEXT
);
CREATE INDEX IF NOT EXISTS idx_help_status    ON help_requests(status);
CREATE INDEX IF NOT EXISTS idx_help_requester ON help_requests(requester_id);

CREATE TABLE IF NOT EXISTS volunteer_offers (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id    INTEGER NOT NULL REFERENCES help_requests(id) ON DELETE CASCADE,
  volunteer_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message       TEXT    NOT NULL DEFAULT '',
  status        TEXT    NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','chosen','accepted','declined','withdrawn')),
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL,
  UNIQUE (request_id, volunteer_id)
);
-- chosen: the owner picked it and an admin has to confirm. accepted: the admin confirmed.
-- At most ONE chosen or accepted offer per request (enforced by the database)
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_accepted_offer
  ON volunteer_offers(request_id) WHERE status IN ('chosen','accepted');
CREATE INDEX IF NOT EXISTS idx_offers_volunteer ON volunteer_offers(volunteer_id);

CREATE TABLE IF NOT EXISTS messages (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id    INTEGER NOT NULL REFERENCES help_requests(id) ON DELETE CASCADE,
  sender_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body          TEXT    NOT NULL,
  created_at    TEXT    NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_request ON messages(request_id, id);

-- Ideas and problems in the neighbourhood. Others can support them.
CREATE TABLE IF NOT EXISTS ideas (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT    NOT NULL,
  description   TEXT    NOT NULL,
  status        TEXT    NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','approved','rejected','closed')),
  admin_note    TEXT,
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS idea_supports (
  idea_id       INTEGER NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at    TEXT    NOT NULL,
  PRIMARY KEY (idea_id, user_id)
);

-- "I can help with...": what volunteers offer before anybody asks
CREATE TABLE IF NOT EXISTS skill_offers (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT    NOT NULL,
  category      TEXT    NOT NULL CHECK (category IN ('cv_career','tutoring','interview','digital_skills','other')),
  description   TEXT    NOT NULL,
  availability  TEXT    NOT NULL,
  status        TEXT    NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','approved','rejected','closed')),
  admin_note    TEXT,
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL
);

-- Scholarships, internships... added by an admin
CREATE TABLE IF NOT EXISTS opportunities (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  title         TEXT    NOT NULL,
  kind          TEXT    NOT NULL CHECK (kind IN ('scholarship','internship','training','competition','other')),
  organizer     TEXT    NOT NULL,
  description   TEXT    NOT NULL,
  deadline      TEXT,   -- 2027-01-31, the last day. NULL: open all the time
  source_url    TEXT    NOT NULL,
  is_sample     INTEGER NOT NULL DEFAULT 1 CHECK (is_sample IN (0,1)),
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL
);

-- target_id points to a table that depends on kind, so it can't be a foreign key.
CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  reporter_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind          TEXT    NOT NULL CHECK (kind IN ('request','chat','initiative','skill','idea')),
  target_id     INTEGER NOT NULL,
  reason        TEXT    NOT NULL,
  status        TEXT    NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  created_at    TEXT    NOT NULL,
  resolved_at   TEXT
);

CREATE TABLE IF NOT EXISTS initiatives (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  idea_id       INTEGER REFERENCES ideas(id) ON DELETE SET NULL, -- the idea it grew out of
  creator_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT    NOT NULL,
  description   TEXT    NOT NULL,
  location      TEXT    NOT NULL,
  event_date    TEXT    NOT NULL,
  capacity      INTEGER CHECK (capacity IS NULL OR capacity BETWEEN 1 AND 500),
  status        TEXT    NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','approved','rejected','completed','cancelled')),
  admin_note    TEXT,
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL,
  completed_at  TEXT
);
CREATE INDEX IF NOT EXISTS idx_initiatives_status ON initiatives(status);

CREATE TABLE IF NOT EXISTS initiative_participants (
  initiative_id INTEGER NOT NULL REFERENCES initiatives(id) ON DELETE CASCADE,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  attended      INTEGER CHECK (attended IS NULL OR attended IN (0,1)),
  joined_at     TEXT    NOT NULL,
  PRIMARY KEY (initiative_id, user_id)
);

CREATE TABLE IF NOT EXISTS strategy_measures (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  code          TEXT    NOT NULL UNIQUE,
  title         TEXT    NOT NULL,
  area          TEXT    NOT NULL
                CHECK (area IN ('education','employment','health','culture_sport','participation','social')),
  description   TEXT    NOT NULL,
  institution   TEXT    NOT NULL,
  status        TEXT    NOT NULL DEFAULT 'not_verified'
                CHECK (status IN ('not_verified','planned','in_progress','implemented')),
  source_url    TEXT    NOT NULL,
  evidence_note TEXT,
  verified_at   TEXT,
  is_sample     INTEGER NOT NULL DEFAULT 1 CHECK (is_sample IN (0,1)),
  created_at    TEXT    NOT NULL,
  updated_at    TEXT    NOT NULL
);
