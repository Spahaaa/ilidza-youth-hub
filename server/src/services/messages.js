import { forbidden, invalidTransition } from '../lib/errors.js';
import { nowIso } from '../lib/time.js';
import { getHelpRequest } from './helpRequests.js';

const MAX_MESSAGES = 100;

const SELECT_MESSAGE = `
  SELECT m.*, u.name AS sender_name
  FROM messages m
  JOIN users u ON u.id = m.sender_id`;

// Oldest first. Without "after": the newest messages. With it: only what came later, for polling.
export function listMessages(db, user, requestId, after) {
  const { viewer, matchedOffer } = getHelpRequest(db, user, requestId);
  if (!viewer.isOwner && !viewer.isMatchedVolunteer && !viewer.isAdmin) throw forbidden();
  if (!matchedOffer) throw invalidTransition(); // nobody to talk to yet

  if (after !== undefined) {
    return db
      .prepare(`${SELECT_MESSAGE} WHERE m.request_id = ? AND m.id > ? ORDER BY m.id LIMIT ${MAX_MESSAGES}`)
      .all(requestId, after);
  }
  return db
    .prepare(`${SELECT_MESSAGE} WHERE m.request_id = ? ORDER BY m.id DESC LIMIT ${MAX_MESSAGES}`)
    .all(requestId)
    .reverse();
}

// Only the two people who were matched can write, and only until the request ends.
// An admin can write only if they are one of the two.
export function sendMessage(db, user, requestId, body) {
  const { viewer } = getHelpRequest(db, user, requestId);
  if (!viewer.isOwner && !viewer.isMatchedVolunteer) throw forbidden();
  if (!viewer.canWriteChat) throw invalidTransition();

  const { lastInsertRowid } = db
    .prepare('INSERT INTO messages (request_id, sender_id, body, created_at) VALUES (?, ?, ?, ?)')
    .run(requestId, user.id, body, nowIso());
  return db.prepare(`${SELECT_MESSAGE} WHERE m.id = ?`).get(lastInsertRowid);
}
