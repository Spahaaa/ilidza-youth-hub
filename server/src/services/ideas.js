import { notFound } from '../lib/errors.js';
import { nowIso } from '../lib/time.js';
import { getPost, scopeCondition } from './posts.js';

// The most supported ideas come first.
export function listIdeas(db, user, scope) {
  return db
    .prepare(
      `SELECT p.*, u.name AS user_name,
         (SELECT COUNT(*) FROM idea_supports s WHERE s.idea_id = p.id) AS support_count,
         EXISTS (SELECT 1 FROM idea_supports s WHERE s.idea_id = p.id AND s.user_id = @userId) AS is_supported,
         (SELECT i.id FROM initiatives i WHERE i.idea_id = p.id AND i.status IN ('approved', 'completed')
          ORDER BY i.id LIMIT 1) AS initiative_id
       FROM ideas p
       JOIN users u ON u.id = p.user_id
       WHERE ${scopeCondition(scope)}
       ORDER BY support_count DESC, p.created_at DESC, p.id DESC LIMIT 100`,
    )
    .all({ userId: user?.id ?? null });
}

export function createIdea(db, user, { title, description }) {
  const now = nowIso();
  db.prepare(
    'INSERT INTO ideas (user_id, title, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
  ).run(user.id, title, description, now, now);
}

// Support it or take the support back. Doing the same twice changes nothing.
export function setSupport(db, user, id, isSupported) {
  if (getPost(db, 'ideas', id).status !== 'approved') throw notFound();
  if (isSupported) {
    db.prepare('INSERT OR IGNORE INTO idea_supports (idea_id, user_id, created_at) VALUES (?, ?, ?)').run(
      id,
      user.id,
      nowIso(),
    );
  } else {
    db.prepare('DELETE FROM idea_supports WHERE idea_id = ? AND user_id = ?').run(id, user.id);
  }
}
