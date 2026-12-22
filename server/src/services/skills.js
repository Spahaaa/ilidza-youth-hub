import { forbidden, notFound } from '../lib/errors.js';
import { nowIso } from '../lib/time.js';
import { createHelpRequest, getHelpRequest } from './helpRequests.js';
import { getPost, scopeCondition } from './posts.js';

export function listSkills(db, user, scope) {
  return db
    .prepare(
      `SELECT p.*, u.name AS user_name
       FROM skill_offers p
       JOIN users u ON u.id = p.user_id
       WHERE ${scopeCondition(scope)}
       ORDER BY p.created_at DESC, p.id DESC LIMIT 100`,
    )
    .all({ userId: user?.id });
}

export function createSkill(db, user, { title, category, description, availability }) {
  const now = nowIso();
  db.prepare(
    `INSERT INTO skill_offers (user_id, title, category, description, availability, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(user.id, title, category, description, availability, now, now);
}

// Asks this volunteer directly. It becomes a normal help request with the volunteer already chosen.
// An admin still has to approve it, and then the chat opens (approveHelpRequest).
export function askVolunteer(db, user, skillId, { title, description, isAnonymous }) {
  const skill = getPost(db, 'skill_offers', skillId);
  if (skill.status !== 'approved') throw notFound();
  if (skill.user_id === user.id) throw forbidden('CANNOT_OFFER_OWN_REQUEST');

  return db.transaction(() => {
    const { request } = createHelpRequest(db, user, {
      title,
      category: skill.category,
      description,
      isAnonymous,
    });
    const now = nowIso();
    db.prepare(
      `INSERT INTO volunteer_offers (request_id, volunteer_id, message, status, created_at, updated_at)
       VALUES (?, ?, ?, 'chosen', ?, ?)`,
    ).run(request.id, skill.user_id, skill.title, now, now);
    return getHelpRequest(db, user, request.id);
  })();
}
