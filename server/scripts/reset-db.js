// Deletes the database and creates a fresh one with the demo data.
import fs from 'node:fs';
import Database from 'better-sqlite3';
import dotenv from 'dotenv';
import { getDbPath } from '../src/config.js';
import { openDb } from '../src/db/connection.js';
import { DEMO_PASSWORD, seed } from '../src/db/seed.js';

dotenv.config({ quiet: true });
const dbPath = getDbPath();

// Leaving WAL mode only works when nobody else has the database open, so it tells us
// if the server is running. (Windows would refuse to delete the file, but macOS would not:
// the server would silently keep using the deleted database.)
function isInUse() {
  if (!fs.existsSync(dbPath)) return false;
  const db = new Database(dbPath, { timeout: 0 });
  try {
    db.pragma('journal_mode = DELETE');
    return false;
  } catch (error) {
    return error.code.startsWith('SQLITE_BUSY');
  } finally {
    db.close();
  }
}

function stopBecauseInUse() {
  console.error(
    'The database is in use. Stop the server (Ctrl+C in the npm run dev terminal) and run npm run db:reset again.',
  );
  process.exit(1);
}

if (isInUse()) stopBecauseInUse();

try {
  for (const file of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`]) {
    fs.rmSync(file, { force: true }); // force: no error if the file doesn't exist
  }
} catch (error) {
  if (error.code !== 'EPERM' && error.code !== 'EBUSY') throw error;
  stopBecauseInUse(); // another program, such as a database viewer, holds the file
}

const db = openDb(dbPath);
seed(db);
const users = db.prepare('SELECT name, email, role FROM users ORDER BY id').all();
db.close();

console.log('Database reset. Demo accounts:');
console.table(users);
console.log(`Password for all accounts: ${DEMO_PASSWORD}`);
