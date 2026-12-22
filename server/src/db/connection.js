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

// CREATE TABLE IF NOT EXISTS doesn't change old tables. Say so at the start,
// or asking for help would fail later with an error that nobody understands.
function checkIsUpToDate(db) {
  const table = db.prepare("SELECT sql FROM sqlite_master WHERE name = 'help_requests'").get();
  if (!table || table.sql.includes('is_anonymous')) return; // no table: a new database
  db.close();
  throw new Error('The database is from an older version. Run "npm run db:reset" (this deletes its data).');
}

// Opens the database and creates any missing tables. Use ':memory:' for tests.
export function openDb(dbPath) {
  const inMemory = dbPath === ':memory:';
  if (!inMemory) fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);
  if (!inMemory) db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.function('normalize_text', { deterministic: true }, normalizeText);
  checkIsUpToDate(db);
  db.exec(schema);
  return db;
}
