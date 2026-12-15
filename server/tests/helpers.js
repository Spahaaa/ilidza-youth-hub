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
