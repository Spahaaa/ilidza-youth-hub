import request from 'supertest';
import { createApp } from '../src/app.js';
import { openDb } from '../src/db/connection.js';
import { seed as seedDb } from '../src/db/seed.js';
import { hashPassword } from '../src/lib/passwords.js';
import { nowIso } from '../src/lib/time.js';

// A fresh app with its own in-memory database. Pass { seed: true } to load the demo data.
export function makeTestApp({ seed = false } = {}) {
  const db = openDb(':memory:');
  if (seed) seedDb(db);
  return { app: createApp({ db, sessionSecret: 'test-secret' }), db };
}

// Inserts a user directly into the database and returns the row.
export function createUser(
  db,
  { name = 'Test User', email = 'test@demo.test', password = 'Demo1234!', role = 'user' } = {},
) {
  const { lastInsertRowid } = db
    .prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(name, email, hashPassword(password), role, nowIso());
  return db.prepare('SELECT * FROM users WHERE id = ?').get(lastInsertRowid);
}

// Logs in and returns a supertest agent that keeps the session cookie (works from Phase 2 on).
export async function loginAgent(app, email, password = 'Demo1234!') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email, password });
  if (res.status !== 200) throw new Error(`Login failed for ${email}: ${res.status}`);
  return agent;
}

// Inserts a help request directly into the database, in any status, and returns its id.
export function createRequestRow(
  db,
  requesterId,
  {
    title = 'Help with math homework',
    category = 'tutoring',
    description = 'I need some help with fractions.',
    status = 'open',
  } = {},
) {
  const now = nowIso();
  return db
    .prepare(
      `INSERT INTO help_requests (requester_id, title, category, description, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(requesterId, title, category, description, status, now, now).lastInsertRowid;
}

// Inserts a volunteer offer directly into the database and returns its id.
export function createOfferRow(db, requestId, volunteerId, status = 'pending') {
  const now = nowIso();
  return db
    .prepare(
      `INSERT INTO volunteer_offers (request_id, volunteer_id, message, status, created_at, updated_at)
       VALUES (?, ?, 'I can help.', ?, ?, ?)`,
    )
    .run(requestId, volunteerId, status, now, now).lastInsertRowid;
}

// Inserts an initiative directly into the database and returns its id.
// eventInDays: negative means that it already took place.
export function createInitiativeRow(
  db,
  creatorId,
  { title = 'Park clean-up', status = 'approved', eventInDays = 7, capacity = null, completedAt = null } = {},
) {
  const now = nowIso();
  const eventDate = new Date(Date.now() + eventInDays * 24 * 60 * 60 * 1000).toISOString();
  return db
    .prepare(
      `INSERT INTO initiatives
         (creator_id, title, description, location, event_date, capacity, status, created_at, updated_at, completed_at)
       VALUES (?, ?, 'We clean the park together.', 'Ilidža', ?, ?, ?, ?, ?, ?)`,
    )
    .run(creatorId, title, eventDate, capacity, status, now, now, completedAt).lastInsertRowid;
}

// Signs a user up directly in the database.
export function createParticipantRow(db, initiativeId, userId) {
  db.prepare(
    'INSERT INTO initiative_participants (initiative_id, user_id, joined_at) VALUES (?, ?, ?)',
  ).run(initiativeId, userId, nowIso());
}
