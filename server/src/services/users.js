import { AppError, conflict } from '../lib/errors.js';
import { hashPassword, verifyPassword } from '../lib/passwords.js';
import { nowIso } from '../lib/time.js';

// password_hash is left out on purpose, so it can't leak by accident.
const USER_COLUMNS = 'id, name, email, role, created_at';

export function getUserById(db, id) {
  return db.prepare(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`).get(id);
}

// New accounts are always normal users. Admins are created only by the seed.
export function registerUser(db, { name, email, password }) {
  try {
    const { lastInsertRowid } = db
      .prepare(
        "INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, 'user', ?)",
      )
      .run(name, email, hashPassword(password), nowIso());
    return getUserById(db, lastInsertRowid);
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') throw conflict('EMAIL_TAKEN');
    throw error;
  }
}

// The same error for an unknown email and a wrong password, so it doesn't reveal which one it was.
export function authenticate(db, { email, password }) {
  const row = db.prepare('SELECT id, password_hash FROM users WHERE email = ?').get(email);
  if (!row || !verifyPassword(password, row.password_hash)) {
    throw new AppError(401, 'INVALID_CREDENTIALS');
  }
  return getUserById(db, row.id);
}

// For the admin panel: every user with the number of things they created.
export function listUsers(db) {
  return db
    .prepare(
      `SELECT ${USER_COLUMNS},
         (SELECT COUNT(*) FROM help_requests WHERE requester_id = users.id) AS request_count,
         (SELECT COUNT(*) FROM volunteer_offers WHERE volunteer_id = users.id) AS offer_count,
         (SELECT COUNT(*) FROM initiatives WHERE creator_id = users.id) AS initiative_count
       FROM users
       ORDER BY created_at DESC, id DESC
       LIMIT 100`,
    )
    .all();
}
