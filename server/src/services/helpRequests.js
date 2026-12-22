import { forbidden, invalidTransition, notFound } from '../lib/errors.js';
import { containsPattern } from '../lib/search.js';
import { nowIso } from '../lib/time.js';

// A request row plus the requester's name, the number of active offers, and whether
// the owner has chosen a volunteer whom an admin still has to confirm.
const SELECT_REQUEST = `
  SELECT r.*, u.name AS requester_name,
    (SELECT COUNT(*) FROM volunteer_offers o
     WHERE o.request_id = r.id AND o.status IN ('pending', 'chosen', 'accepted')) AS offer_count,
    EXISTS (SELECT 1 FROM volunteer_offers o
     WHERE o.request_id = r.id AND o.status = 'chosen') AS awaits_match,
    (SELECT v.name FROM volunteer_offers o JOIN users v ON v.id = o.volunteer_id
     WHERE o.request_id = r.id AND o.status = 'chosen') AS chosen_volunteer_name
  FROM help_requests r
  JOIN users u ON u.id = r.requester_id`;

// --- Reading ---

// Returns [{ request, myOffer }]. myOffer is filled only for scope=volunteering.
export function listHelpRequests(db, user, { scope, status, category, q }) {
  const conditions = [];
  const params = [];

  if (scope === 'board') {
    conditions.push("r.status = 'open'");
  } else if (scope === 'mine') {
    conditions.push('r.requester_id = ?');
    params.push(user.id);
  } else if (scope === 'volunteering') {
    // Somebody may have asked this volunteer directly. They see it only after an admin approved it.
    conditions.push("r.status NOT IN ('pending', 'rejected')");
    conditions.push('r.id IN (SELECT request_id FROM volunteer_offers WHERE volunteer_id = ?)');
    params.push(user.id);
  } else if (scope === 'all') {
    if (user.role !== 'admin') throw forbidden();
    if (status) {
      conditions.push('r.status = ?');
      params.push(status);
    }
  }
  if (category) {
    conditions.push('r.category = ?');
    params.push(category);
  }
  if (q) {
    conditions.push("normalize_text(r.title || ' ' || r.description) LIKE ? ESCAPE '\\'");
    params.push(containsPattern(q));
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const requests = db
    .prepare(`${SELECT_REQUEST} ${where} ORDER BY r.created_at DESC, r.id DESC LIMIT 100`)
    .all(...params);

  const myOffers = scope === 'volunteering' ? getOffersByVolunteer(db, user.id) : [];
  return requests.map((request) => ({
    request: hideRequester(request, user, myOffers.find((offer) => offer.request_id === request.id)),
    myOffer: myOffers.find((offer) => offer.request_id === request.id) ?? null,
  }));
}

// An anonymous request: only the owner, the matched volunteer and admins learn the name.
function hideRequester(request, user, myOffer) {
  const knowsName =
    request.is_anonymous === 0 ||
    request.requester_id === user.id ||
    user.role === 'admin' ||
    myOffer?.status === 'accepted';
  return { ...request, hide_requester: !knowsName };
}

function getOffersByVolunteer(db, volunteerId) {
  return db
    .prepare(
      `SELECT o.*, u.name AS volunteer_name
       FROM volunteer_offers o
       JOIN users u ON u.id = o.volunteer_id
       WHERE o.volunteer_id = ?`,
    )
    .all(volunteerId);
}

// Everything this user may know about one request, and what they may do with it.
// Throws 404 if they may not see it, so nobody learns that it exists.
export function getHelpRequest(db, user, id) {
  const request = db.prepare(`${SELECT_REQUEST} WHERE r.id = ?`).get(id);
  if (!request) throw notFound();

  const offers = db
    .prepare(
      `SELECT o.*, u.name AS volunteer_name
       FROM volunteer_offers o
       JOIN users u ON u.id = o.volunteer_id
       WHERE o.request_id = ?
       ORDER BY o.updated_at DESC, o.id DESC`, // an offer can be withdrawn and sent again later
    )
    .all(id);

  const isOwner = request.requester_id === user.id;
  const isAdmin = user.role === 'admin';
  const myOffer = offers.find((offer) => offer.volunteer_id === user.id) ?? null;
  const matchedOffer = offers.find((offer) => offer.status === 'accepted') ?? null;
  const isMatchedVolunteer = matchedOffer !== null && matchedOffer === myOffer;

  if (!isVisible(request.status, { isOwner, isAdmin, hasOffer: myOffer !== null })) throw notFound();

  const { status } = request;
  const isPartOfMatch = matchedOffer !== null && (isOwner || isMatchedVolunteer);
  return {
    request: hideRequester(request, user, myOffer),
    thankYou: isOwner || isAdmin || isMatchedVolunteer ? request.thank_you : null,
    adminNote: isOwner || isAdmin ? request.admin_note : null,
    matchedOffer: isOwner || isAdmin || isMatchedVolunteer ? matchedOffer : null,
    offers: isOwner || isAdmin ? offers : [],
    viewer: {
      isOwner,
      isAdmin,
      isMatchedVolunteer,
      myOffer,
      canEdit: isOwner && status === 'pending',
      canCancel: isOwner && ['pending', 'open', 'matched'].includes(status),
      canOffer: !isOwner && status === 'open' && (!myOffer || myOffer.status === 'withdrawn'),
      canComplete: (isOwner || isAdmin) && status === 'matched',
      canReadChat: isPartOfMatch || (isAdmin && matchedOffer !== null),
      canWriteChat: isPartOfMatch && status === 'matched',
    },
  };
}

function isVisible(status, { isOwner, isAdmin, hasOffer }) {
  if (isOwner || isAdmin || status === 'open') return true;
  return hasOffer && ['matched', 'completed', 'cancelled'].includes(status);
}

// --- Actions of the owner ---

export function createHelpRequest(db, user, { title, category, description, isAnonymous }) {
  const now = nowIso();
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO help_requests (requester_id, title, category, description, is_anonymous, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`,
    )
    .run(user.id, title, category, description, isAnonymous ? 1 : 0, now, now);
  return getHelpRequest(db, user, lastInsertRowid);
}

// changes: any of title, category, description and isAnonymous
export function updateHelpRequest(db, user, id, changes) {
  const { request, viewer } = getHelpRequest(db, user, id);
  if (!viewer.isOwner) throw forbidden();
  if (!viewer.canEdit) throw invalidTransition();

  if (Object.keys(changes).length === 0) return getHelpRequest(db, user, id);

  const { title, category, description, isAnonymous } = {
    ...request,
    isAnonymous: request.is_anonymous === 1,
    ...changes,
  };
  db.prepare(
    'UPDATE help_requests SET title = ?, category = ?, description = ?, is_anonymous = ?, updated_at = ? WHERE id = ?',
  ).run(title, category, description, isAnonymous ? 1 : 0, nowIso(), id);
  return getHelpRequest(db, user, id);
}

export function cancelHelpRequest(db, user, id) {
  const { request, viewer } = getHelpRequest(db, user, id);
  if (!viewer.isOwner) throw forbidden();
  if (!viewer.canCancel) throw invalidTransition();

  stopRequest(db, id, 'cancelled', request.admin_note);
  return getHelpRequest(db, user, id);
}

// The owner confirms that the help happened. An admin may do it for them, but can't say thank you
// in their name.
export function completeHelpRequest(db, user, id, { hours, thankYou }) {
  const { request, viewer } = getHelpRequest(db, user, id);
  if (!viewer.isOwner && !viewer.isAdmin) throw forbidden();
  if (request.status !== 'matched') throw invalidTransition();

  const now = nowIso();
  db.prepare(
    "UPDATE help_requests SET status = 'completed', hours = ?, thank_you = ?, completed_at = ?, updated_at = ? WHERE id = ?",
  ).run(hours, viewer.isOwner ? thankYou || null : null, now, now, id);
  return getHelpRequest(db, user, id);
}

// --- Actions of the admin (the routes let only admins through) ---

export function approveHelpRequest(db, admin, id) {
  const { request } = getHelpRequest(db, admin, id);
  if (request.status !== 'pending') throw invalidTransition();

  // Asked a volunteer directly (services/skills.js): the volunteer is already known, so one
  // decision is enough. The request is matched immediately and never shown on the board.
  const status = request.awaits_match ? 'matched' : 'open';
  db.transaction(() => {
    db.prepare(
      "UPDATE volunteer_offers SET status = 'accepted', updated_at = ? WHERE request_id = ? AND status = 'chosen'",
    ).run(nowIso(), id);
    db.prepare('UPDATE help_requests SET status = ?, admin_note = NULL, updated_at = ? WHERE id = ?').run(
      status,
      nowIso(),
      id,
    );
  })();
  return getHelpRequest(db, admin, id);
}

export function rejectHelpRequest(db, admin, id, note) {
  const { request } = getHelpRequest(db, admin, id);
  if (request.status !== 'pending') throw invalidTransition();

  stopRequest(db, id, 'rejected', note);
  return getHelpRequest(db, admin, id);
}

export function closeHelpRequest(db, admin, id, note) {
  const { request } = getHelpRequest(db, admin, id);
  if (!['pending', 'open', 'matched'].includes(request.status)) throw invalidTransition();

  stopRequest(db, id, 'cancelled', note);
  return getHelpRequest(db, admin, id);
}

// Ends a request and declines the offers that were still waiting, both or neither.
// An accepted offer stays accepted: it shows who the volunteer was.
function stopRequest(db, id, status, adminNote) {
  db.transaction(() => {
    db.prepare('UPDATE help_requests SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?').run(
      status,
      adminNote,
      nowIso(),
      id,
    );
    declinePendingOffers(db, id);
  })();
}

// Also used when a match is confirmed: everybody else who was waiting gets declined.
export function declinePendingOffers(db, requestId) {
  db.prepare(
    "UPDATE volunteer_offers SET status = 'declined', updated_at = ? WHERE request_id = ? AND status IN ('pending', 'chosen')",
  ).run(nowIso(), requestId);
}
