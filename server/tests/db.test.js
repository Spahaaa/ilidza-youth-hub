import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import { beforeEach, describe, expect, test } from 'vitest';
import { normalizeText, openDb } from '../src/db/connection.js';
import { nowIso } from '../src/lib/time.js';
import { getStats } from '../src/services/stats.js';
import { createOfferRow, createRequestRow, createUser, makeTestApp } from './helpers.js';

const count = (db, sql, ...params) => db.prepare(`SELECT COUNT(*) AS n FROM ${sql}`).get(...params).n;

describe('normalizeText', () => {
  test('lowercases and removes Bosnian diacritics', () => {
    expect(normalizeText('ČIŠĆENJE Đaka')).toBe('ciscenje djaka');
    expect(normalizeText('Željeznica')).toBe('zeljeznica');
    expect(normalizeText(null)).toBe('');
  });

  test('is available inside SQL', () => {
    const { db } = makeTestApp();
    expect(db.prepare('SELECT normalize_text(?) AS text').get('ŠAH Ćevap').text).toBe('sah cevap');
  });
});

describe('schema', () => {
  let db;
  beforeEach(() => {
    ({ db } = makeTestApp());
  });

  test('creates all 12 tables', () => {
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all()
      .map((table) => table.name);
    expect(tables).toEqual([
      'help_requests',
      'idea_supports',
      'ideas',
      'initiative_participants',
      'initiatives',
      'messages',
      'opportunities',
      'reports',
      'skill_offers',
      'strategy_measures',
      'users',
      'volunteer_offers',
    ]);
  });

  test('enforces foreign keys', () => {
    const insert = db.prepare(
      'INSERT INTO messages (request_id, sender_id, body, created_at) VALUES (999, 999, ?, ?)',
    );
    expect(() => insert.run('Hello', nowIso())).toThrow(/FOREIGN KEY/);
  });

  test('explains what to do with a database from an older version', () => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hub-')), 'old.db');
    const old = new Database(file);
    old.exec("CREATE TABLE help_requests (id INTEGER, status TEXT)");
    old.close();
    expect(() => openDb(file)).toThrow(/db:reset/);
  });

  test('allows only one accepted offer per request', () => {
    const owner = createUser(db, { email: 'owner@demo.test' });
    const first = createUser(db, { email: 'first@demo.test' });
    const second = createUser(db, { email: 'second@demo.test' });
    const { lastInsertRowid: requestId } = db
      .prepare(
        `INSERT INTO help_requests (requester_id, title, category, description, created_at, updated_at)
         VALUES (?, 'Test request', 'other', 'A description for the test request', ?, ?)`,
      )
      .run(owner.id, nowIso(), nowIso());
    const insertOffer = db.prepare(
      'INSERT INTO volunteer_offers (request_id, volunteer_id, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    );

    insertOffer.run(requestId, first.id, 'accepted', nowIso(), nowIso());
    expect(() => insertOffer.run(requestId, second.id, 'accepted', nowIso(), nowIso())).toThrow(/UNIQUE/);
    expect(() => insertOffer.run(requestId, second.id, 'pending', nowIso(), nowIso())).not.toThrow();
  });
});

describe('seed', () => {
  const { db } = makeTestApp({ seed: true });

  test('has no orphaned references and each active or completed match has an accepted offer', () => {
    expect(db.pragma('foreign_key_check')).toEqual([]);
    const incompleteMatches = db.prepare(`
      SELECT r.id FROM help_requests r
      WHERE r.status IN ('matched', 'completed')
        AND NOT EXISTS (
          SELECT 1 FROM volunteer_offers o WHERE o.request_id = r.id AND o.status = 'accepted'
        )
    `).all();
    expect(incompleteMatches).toEqual([]);
  });

  test('inserts the planned number of rows', () => {
    expect(count(db, 'users')).toBe(6);
    expect(count(db, 'help_requests')).toBe(7);
    expect(count(db, 'volunteer_offers')).toBe(4);
    expect(count(db, 'messages')).toBe(4);
    expect(count(db, 'initiatives')).toBe(4);
    expect(count(db, 'strategy_measures')).toBe(8);
  });

  test('help requests match the expected stats', () => {
    expect(count(db, "help_requests WHERE status = 'open'")).toBe(2);
    expect(count(db, "help_requests WHERE status = 'matched'")).toBe(1);
    expect(count(db, "help_requests WHERE status = 'completed'")).toBe(2);
    expect(db.prepare('SELECT SUM(hours) AS hours FROM help_requests').get().hours).toBe(5);
    expect(count(db, "volunteer_offers WHERE status = 'accepted'")).toBe(3);
  });

  test('initiatives match the expected stats', () => {
    expect(count(db, "initiatives WHERE status = 'approved' AND event_date > ?", nowIso())).toBe(1);
    expect(count(db, "initiatives WHERE status = 'completed'")).toBe(1);
    expect(count(db, 'initiative_participants')).toBe(7);
    expect(count(db, 'initiative_participants WHERE attended = 1')).toBe(3);
  });

  test('Amina is not signed up for the CV workshop, because she joins it in the demo', () => {
    const sql = `initiative_participants p
      JOIN initiatives i ON i.id = p.initiative_id
      JOIN users u ON u.id = p.user_id
      WHERE i.title LIKE 'Free CV workshop%' AND u.email = 'amina@demo.test'`;
    expect(count(db, sql)).toBe(0);
  });

  test('has 6 official strategy measures with a PDF page, and 2 samples', () => {
    const measures = db.prepare('SELECT * FROM strategy_measures').all();
    const official = measures.filter((measure) => measure.is_sample === 0);
    const samples = measures.filter((measure) => measure.is_sample === 1);

    expect(official).toHaveLength(6);
    for (const measure of official) {
      expect(measure.evidence_note).toMatch(/PDF p\. \d+/);
      expect(measure.source_url).toContain('opcinailidza.ba');
      expect(['planned', 'not_verified']).toContain(measure.status);
    }

    expect(samples).toHaveLength(2);
    for (const measure of samples) {
      expect(measure.source_url).not.toContain('opcinailidza.ba');
      expect(measure.verified_at).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  test('strategy covers every area and the planned statuses', () => {
    const byStatus = db
      .prepare('SELECT status, COUNT(*) AS n FROM strategy_measures GROUP BY status')
      .all();
    expect(Object.fromEntries(byStatus.map((row) => [row.status, row.n]))).toEqual({
      not_verified: 1,
      planned: 5,
      in_progress: 1,
      implemented: 1,
    });
    expect(db.prepare('SELECT COUNT(DISTINCT area) AS n FROM strategy_measures').get().n).toBe(6);
  });
});
