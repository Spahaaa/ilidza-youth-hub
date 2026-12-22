import { invalidTransition, notFound } from '../lib/errors.js';
import { nowIso } from '../lib/time.js';
import { getHelpRequest } from './helpRequests.js';
import { getInitiative } from './initiatives.js';
import { getPost } from './posts.js';

export function createReport(db, user, { kind, targetId, reason }) {
  checkVisible(db, user, kind, targetId);
  db.prepare(
    'INSERT INTO reports (reporter_id, kind, target_id, reason, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(user.id, kind, targetId, reason, nowIso());
}

// You can report only what you can see. Otherwise the answer would reveal that it exists.
function checkVisible(db, user, kind, id) {
  if (kind === 'request') getHelpRequest(db, user, id);
  else if (kind === 'chat') {
    if (!getHelpRequest(db, user, id).viewer.canReadChat) throw notFound();
  } else if (kind === 'initiative') getInitiative(db, user, id);
  else if (getPost(db, kind === 'skill' ? 'skill_offers' : 'ideas', id).status !== 'approved') throw notFound();
}

// Open reports first
export function listReports(db) {
  return db
    .prepare(
      `SELECT r.*, u.name AS reporter_name,
         CASE r.kind
           WHEN 'initiative' THEN (SELECT title FROM initiatives WHERE id = r.target_id)
           WHEN 'skill' THEN (SELECT title FROM skill_offers WHERE id = r.target_id)
           WHEN 'idea' THEN (SELECT title FROM ideas WHERE id = r.target_id)
           ELSE (SELECT title FROM help_requests WHERE id = r.target_id)
         END AS target_title
       FROM reports r
       JOIN users u ON u.id = r.reporter_id
       ORDER BY r.status, r.created_at DESC, r.id DESC LIMIT 100`,
    )
    .all();
}

export function resolveReport(db, id) {
  const report = db.prepare('SELECT status FROM reports WHERE id = ?').get(id);
  if (!report) throw notFound();
  if (report.status !== 'open') throw invalidTransition();
  db.prepare("UPDATE reports SET status = 'resolved', resolved_at = ? WHERE id = ?").run(nowIso(), id);
}
