import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

const schema = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');

// Makes text comparable for search: lowercase and without Bosnian diacritics.
// SQLite's own LIKE ignores case only for ASCII letters, so it can't match "Č" with "č".
export function normalizeText(text) {
  return String(text ?? '')
    .toLocaleLowerCase('bs')
    .replace(/[čć]/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'dj');
}

// Opens the database and creates any missing tables. Use ':memory:' for tests.
export function openDb(dbPath) {
  const inMemory = dbPath === ':memory:';
  if (!inMemory) fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);
  if (!inMemory) db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.function('normalize_text', { deterministic: true }, normalizeText);
  db.exec(schema);
  return db;
}
