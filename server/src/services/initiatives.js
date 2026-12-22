import {
  conflict,
  forbidden,
  invalidTransition,
  notFound,
  unauthenticated,
  validationError,
} from '../lib/errors.js';
import { containsPattern } from '../lib/search.js';
import { nowIso } from '../lib/time.js';

// An initiative row plus the creator's name and how many people signed up.
const SELECT_INITIATIVE = `
  SELECT i.*, u.name AS creator_name,
    (SELECT COUNT(*) FROM initiative_participants p WHERE p.initiative_id = i.id) AS participant_count
  FROM initiatives i
  JOIN users u ON u.id = i.creator_id`;

// The public page has three groups: upcoming (the next one first), waiting for the organizer to
// confirm that it took place, and completed. @now is compared as text, which works for ISO dates.
const PUBLIC_ORDER = `
  CASE WHEN i.status = 'completed' THEN 3 WHEN i.event_date > @now THEN 1 ELSE 2 END,
  CASE WHEN i.status = 'approved' AND i.event_date > @now THEN i.event_date END ASC,
  CASE WHEN i.status = 'approved' THEN i.event_date END DESC,
  i.completed_at DESC,
  i.id DESC`;
const NEWEST_FIRST = 'i.created_at DESC, i.id DESC';

// --- Reading ---

// user is null for visitors. They may see only scope=public.
export function listInitiatives(db, user, { scope, status, q }) {
  const conditions = [];
  const params = {};

  if (scope === 'public') {
    conditions.push("i.status IN ('approved', 'completed')");
    params.now = nowIso();
  } else {
    if (!user) throw unauthenticated();
    if (scope === 'mine') {
      conditions.push(`(i.creator_id = @userId
        OR i.id IN (SELECT initiative_id FROM initiative_participants WHERE user_id = @userId))`);
      params.userId = user.id;
    } else {
      if (user.role !== 'admin') throw forbidden();
      if (status) {
        conditions.push('i.status = @status');
        params.status = status;
      }
    }
  }
  if (q) {
    conditions.push("normalize_text(i.title || ' ' || i.description) LIKE @pattern ESCAPE '\\'");
    params.pattern = containsPattern(q);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const order = scope === 'public' ? PUBLIC_ORDER : NEWEST_FIRST;
  return db.prepare(`${SELECT_INITIATIVE} ${where} ORDER BY ${order} LIMIT 100`).all(params);
}

// Everything this user (or visitor: null) may know about one initiative, and what they may do.
// Throws 404 if they may not see it, so nobody learns that it exists.
export function getInitiative(db, user, id) {
  const initiative = db.prepare(`${SELECT_INITIATIVE} WHERE i.id = ?`).get(id);
  if (!initiative) throw notFound();

  const participants = db
    .prepare(
      `SELECT p.*, u.name AS user_name
       FROM initiative_participants p
       JOIN users u ON u.id = p.user_id
       WHERE p.initiative_id = ?
       ORDER BY p.joined_at DESC, p.user_id DESC`,
    )
    .all(id);

  const { status } = initiative;
  const isCreator = user !== null && initiative.creator_id === user.id;
  const isAdmin = user !== null && user.role === 'admin';
  const isJoined = user !== null && participants.some((participant) => participant.user_id === user.id);

  if (!isVisible(status, { isCreator, isAdmin, isJoined })) throw notFound();

  const isUpcoming = status === 'approved' && initiative.event_date > nowIso();
  return {
    initiative,
    adminNote: isCreator || isAdmin ? initiative.admin_note : null,
    participants: isCreator || isAdmin ? participants : [],
    attendedCount:
      status === 'completed' ? participants.filter((participant) => participant.attended === 1).length : null,
    viewer: {
      isCreator,
      isAdmin,
      isJoined,
      canEdit: isCreator && status === 'pending',
      canJoin: user !== null && !isCreator && !isJoined && isUpcoming && !isFull(initiative),
      canLeave: isJoined && isUpcoming,
      canCancel: isCreator && ['pending', 'approved'].includes(status),
      canComplete: (isCreator || isAdmin) && status === 'approved',
    },
  };
}

function isVisible(status, { isCreator, isAdmin, isJoined }) {
  if (isCreator || isAdmin || status === 'approved' || status === 'completed') return true;
  return status === 'cancelled' && isJoined; // people who had signed up should learn about it
}

// capacity is null when there is no limit.
function isFull({ capacity, participant_count }) {
  return capacity !== null && participant_count >= capacity;
}

// --- Actions of the creator ---

export function createInitiative(db, user, { title, description, location, eventDate, capacity, ideaId }) {
  // Only public ideas can become an action.
  const idea = ideaId && db.prepare("SELECT id FROM ideas WHERE id = ? AND status = 'approved'").get(ideaId);
  if (ideaId && !idea) throw notFound();
  const now = nowIso();
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO initiatives
         (creator_id, idea_id, title, description, location, event_date, capacity, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
    )
    .run(user.id, ideaId ?? null, title, description, location, eventDate, capacity ?? null, now, now);
  return getInitiative(db, user, lastInsertRowid);
}

// changes: any of title, description, location, eventDate and capacity
export function updateInitiative(db, user, id, changes) {
  const { initiative, viewer } = getInitiative(db, user, id);
  if (!viewer.isCreator) throw forbidden();
  if (!viewer.canEdit) throw invalidTransition();

  if (Object.keys(changes).length === 0) return getInitiative(db, user, id);

  const { title, description, location, eventDate, capacity } = {
    ...initiative,
    eventDate: initiative.event_date,
    ...changes,
  };
  db.prepare(
    `UPDATE initiatives
     SET title = ?, description = ?, location = ?, event_date = ?, capacity = ?, updated_at = ?
     WHERE id = ?`,
  ).run(title, description, location, eventDate, capacity, nowIso(), id);
  return getInitiative(db, user, id);
}

export function cancelInitiative(db, user, id) {
  const { initiative, viewer } = getInitiative(db, user, id);
  if (!viewer.isCreator) throw forbidden();
  if (!viewer.canCancel) throw invalidTransition();

  setStatus(db, id, 'cancelled', initiative.admin_note);
  return getInitiative(db, user, id);
}

// The creator (or an admin) confirms that it took place and who came.
// attendance: [{ userId, attended }]. Nobody has to be listed: the others stay "unknown".
export function completeInitiative(db, user, id, attendance) {
  const { participants, viewer } = getInitiative(db, user, id);
  if (!viewer.isCreator && !viewer.isAdmin) throw forbidden();
  if (!viewer.canComplete) throw invalidTransition();

  const signedUp = new Set(participants.map((participant) => participant.user_id));
  if (!attendance.every(({ userId }) => signedUp.has(userId))) {
    throw validationError({ attendance: { rule: 'invalid', params: {} } });
  }

  const now = nowIso();
  const setAttended = db.prepare(
    'UPDATE initiative_participants SET attended = ? WHERE initiative_id = ? AND user_id = ?',
  );
  db.transaction(() => {
    for (const { userId, attended } of attendance) setAttended.run(attended ? 1 : 0, id, userId);
    db.prepare(
      "UPDATE initiatives SET status = 'completed', completed_at = ?, updated_at = ? WHERE id = ?",
    ).run(now, now, id);
  })();
  return getInitiative(db, user, id);
}

// --- Actions of the participants ---

export function joinInitiative(db, user, id) {
  const { initiative, viewer } = getInitiative(db, user, id);
  if (viewer.isCreator) throw forbidden('CANNOT_JOIN_OWN');
  if (initiative.status !== 'approved') throw invalidTransition();
  if (viewer.isJoined) throw conflict('ALREADY_JOINED');
  if (isFull(initiative)) throw conflict('INITIATIVE_FULL');
  if (initiative.event_date <= nowIso()) throw conflict('EVENT_PASSED');

  db.prepare(
    'INSERT INTO initiative_participants (initiative_id, user_id, joined_at) VALUES (?, ?, ?)',
  ).run(id, user.id, nowIso());
  return getInitiative(db, user, id);
}

export function leaveInitiative(db, user, id) {
  const { initiative, viewer } = getInitiative(db, user, id);
  if (initiative.status !== 'approved') throw invalidTransition();
  if (!viewer.isJoined) throw conflict('NOT_JOINED');
  if (initiative.event_date <= nowIso()) throw conflict('EVENT_PASSED');

  db.prepare('DELETE FROM initiative_participants WHERE initiative_id = ? AND user_id = ?').run(id, user.id);
  return getInitiative(db, user, id);
}

// --- Actions of the admin (the routes let only admins through) ---

export function approveInitiative(db, admin, id) {
  const { initiative } = getInitiative(db, admin, id);
  if (initiative.status !== 'pending') throw invalidTransition();

  setStatus(db, id, 'approved', null);
  return getInitiative(db, admin, id);
}

export function rejectInitiative(db, admin, id, note) {
  const { initiative } = getInitiative(db, admin, id);
  if (initiative.status !== 'pending') throw invalidTransition();

  setStatus(db, id, 'rejected', note);
  return getInitiative(db, admin, id);
}

export function closeInitiative(db, admin, id, note) {
  const { initiative } = getInitiative(db, admin, id);
  if (!['pending', 'approved'].includes(initiative.status)) throw invalidTransition();

  setStatus(db, id, 'cancelled', note);
  return getInitiative(db, admin, id);
}

function setStatus(db, id, status, adminNote) {
  db.prepare('UPDATE initiatives SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?').run(
    status,
    adminNote,
    nowIso(),
    id,
  );
}
