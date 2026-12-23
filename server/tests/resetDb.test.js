import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { openDb } from '../src/db/connection.js';
import { getVolunteering } from '../src/services/volunteering.js';
import { createOfferRow, createRequestRow, createUser } from './helpers.js';

const SCRIPT = fileURLToPath(new URL('../scripts/reset-db.js', import.meta.url));
let dir;
let dbPath;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-reset-'));
  dbPath = path.join(dir, 'hub.db');
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

// Runs the real script on a temporary database, never on the demo one.
function runReset() {
  return spawnSync(process.execPath, [SCRIPT], {
    env: { ...process.env, DB_PATH: dbPath },
    encoding: 'utf8',
  });
}

function userEmails() {
  const db = openDb(dbPath);
  const emails = db.prepare('SELECT email FROM users').all().map((user) => user.email);
  db.close();
  return emails;
}

test('db:reset replaces the old data with the demo data', () => {
  const db = openDb(dbPath);
  createUser(db, { email: 'old@demo.test' });
  db.close();

  const result = runReset();

  expect(result.status).toBe(0);
  expect(result.stdout).toContain('amina@demo.test');
  expect(userEmails()).toHaveLength(6);
  expect(userEmails()).not.toContain('old@demo.test');
});

test('db:reset refuses and changes nothing while the database is in use', () => {
  const db = openDb(dbPath);
  createUser(db, { email: 'old@demo.test' });

  const result = runReset();
  db.close();

  expect(result.status).toBe(1);
  expect(result.stderr.trim()).toBe(
    'The database is in use. Stop the server (Ctrl+C in the npm run dev terminal) and run npm run db:reset again.',
  );
  expect(userEmails()).toEqual(['old@demo.test']);
});

test('completed help is still linked to the volunteer when the database is reopened', () => {
  const first = openDb(dbPath);
  const owner = createUser(first, { email: 'owner@example.test' });
  const volunteer = createUser(first, { email: 'volunteer@example.test' });
  const id = createRequestRow(first, owner.id, { status: 'completed' });
  createOfferRow(first, id, volunteer.id, 'accepted');
  const completedAt = '2026-12-01T11:00:00.000Z';
  first.prepare('UPDATE help_requests SET hours = ?, completed_at = ? WHERE id = ?').run(1.5, completedAt, id);
  first.close();

  const reopened = openDb(dbPath);
  try {
    expect(reopened.pragma('foreign_keys', { simple: true })).toBe(1);
    expect(getVolunteering(reopened, volunteer)).toMatchObject({
      totalHours: 1.5,
      help: [{ category: 'tutoring', hours: 1.5, completedAt }],
    });
    expect(getVolunteering(reopened, owner).totalHours).toBe(0);
  } finally {
    reopened.close();
  }
});
