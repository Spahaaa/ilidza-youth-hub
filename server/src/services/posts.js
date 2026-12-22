import { invalidTransition, notFound } from '../lib/errors.js';
import { nowIso } from '../lib/time.js';

// Skill offers and ideas follow the same path: pending -> approved or rejected, and later closed.
// table is always one of these two names from our own code, never something a user sent.

export function getPost(db, table, id) {
  const post = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id);
  if (!post) throw notFound();
  return post;
}

export function approvePost(db, table, id) {
  changeStatus(db, table, id, ['pending'], 'approved', null);
}

export function rejectPost(db, table, id, note) {
  changeStatus(db, table, id, ['pending'], 'rejected', note);
}

// An admin takes it down, with a reason.
export function closePost(db, table, id, note) {
  changeStatus(db, table, id, ['pending', 'approved'], 'closed', note);
}

// The author takes it down. For everybody else, it doesn't exist (404).
export function closeOwnPost(db, table, user, id) {
  if (getPost(db, table, id).user_id !== user.id) throw notFound();
  changeStatus(db, table, id, ['pending', 'approved'], 'closed', null);
}

function changeStatus(db, table, id, from, to, note) {
  if (!from.includes(getPost(db, table, id).status)) throw invalidTransition();
  db.prepare(`UPDATE ${table} SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?`).run(
    to,
    note,
    nowIso(),
    id,
  );
}

// Which posts a list shows. user is null for visitors. They only get here with scope=public.
export function scopeCondition(scope) {
  if (scope === 'mine') return "p.user_id = @userId AND p.status <> 'closed'";
  return scope === 'pending' ? "p.status = 'pending'" : "p.status = 'approved'";
}
