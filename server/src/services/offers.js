import { conflict, forbidden, invalidTransition, notFound } from '../lib/errors.js';
import { nowIso } from '../lib/time.js';
import { declinePendingOffers, getHelpRequest } from './helpRequests.js';

const SELECT_OFFER = `
  SELECT o.*, u.name AS volunteer_name
  FROM volunteer_offers o
  JOIN users u ON u.id = o.volunteer_id`;

// Not decided yet: neither by the owner (pending) nor by an admin (chosen)
const WAITING = ['pending', 'chosen'];

function getOffer(db, id) {
  return db.prepare(`${SELECT_OFFER} WHERE o.id = ?`).get(id);
}

// The offer together with its request. 404 if this user may not see the request.
function getOfferWithRequest(db, user, offerId) {
  const offer = getOffer(db, offerId);
  if (!offer) throw notFound();
  const { request, viewer } = getHelpRequest(db, user, offer.request_id);
  return { offer, request, viewer };
}

function setOfferStatus(db, offerId, status) {
  db.prepare('UPDATE volunteer_offers SET status = ?, updated_at = ? WHERE id = ?').run(
    status,
    nowIso(),
    offerId,
  );
}

// --- Actions of the volunteer ---

export function createOffer(db, user, requestId, message) {
  const { request, viewer } = getHelpRequest(db, user, requestId);
  if (viewer.isOwner) throw forbidden('CANNOT_OFFER_OWN_REQUEST');
  if (request.status !== 'open') throw invalidTransition();

  const now = nowIso();
  const { myOffer } = viewer;
  if (!myOffer) {
    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO volunteer_offers (request_id, volunteer_id, message, status, created_at, updated_at)
         VALUES (?, ?, ?, 'pending', ?, ?)`,
      )
      .run(requestId, user.id, message, now, now);
    return getOffer(db, lastInsertRowid);
  }

  // Each person has one offer per request, so after withdrawing we bring the same one back.
  if (myOffer.status !== 'withdrawn') throw conflict('ALREADY_OFFERED');
  db.prepare(
    "UPDATE volunteer_offers SET status = 'pending', message = ?, updated_at = ? WHERE id = ?",
  ).run(message, now, myOffer.id);
  return getOffer(db, myOffer.id);
}

export function withdrawOffer(db, user, offerId) {
  const { offer } = getOfferWithRequest(db, user, offerId);
  if (offer.volunteer_id !== user.id) throw forbidden();
  if (!WAITING.includes(offer.status)) throw invalidTransition();

  setOfferStatus(db, offerId, 'withdrawn');
  return getOffer(db, offerId);
}

// --- Actions of the person who asked for help ---

// Chooses this volunteer. The request stays open until an admin confirms the match.
export function acceptOffer(db, user, offerId) {
  const { offer, request } = getOfferToDecide(db, user, offerId);
  // Only one at a time. To choose somebody else, the owner declines the first one.
  if (offer.status !== 'pending' || request.awaits_match) throw invalidTransition();

  setOfferStatus(db, offerId, 'chosen');
  return getHelpRequest(db, user, request.id);
}

export function declineOffer(db, user, offerId) {
  getOfferToDecide(db, user, offerId);
  setOfferStatus(db, offerId, 'declined');
  return getOffer(db, offerId);
}

// The checks that accepting and declining share
function getOfferToDecide(db, user, offerId) {
  const { offer, request, viewer } = getOfferWithRequest(db, user, offerId);
  if (!viewer.isOwner) throw forbidden();
  if (request.status !== 'open' || !WAITING.includes(offer.status)) throw invalidTransition();
  return { offer, request };
}

// --- Actions of the admin (the routes let only admins through) ---

// The matches that wait for confirmation, the oldest first.
export function listChosenOffers(db) {
  return db
    .prepare(
      `SELECT o.*, u.name AS volunteer_name, r.title AS request_title,
         r.requester_id, owner.name AS requester_name
       FROM volunteer_offers o
       JOIN users u ON u.id = o.volunteer_id
       JOIN help_requests r ON r.id = o.request_id
       JOIN users owner ON owner.id = r.requester_id
       WHERE o.status = 'chosen' AND r.status = 'open'
       ORDER BY o.updated_at, o.id`,
    )
    .all();
}

// Matches the request with the chosen volunteer and declines everybody else who was waiting.
// All in one transaction: the request can never end up matched without a volunteer.
export function approveMatch(db, admin, offerId) {
  const { request } = getChosenOffer(db, admin, offerId);
  db.transaction(() => {
    setOfferStatus(db, offerId, 'accepted');
    declinePendingOffers(db, request.id);
    db.prepare("UPDATE help_requests SET status = 'matched', updated_at = ? WHERE id = ?").run(
      nowIso(),
      request.id,
    );
  })();
  return getHelpRequest(db, admin, request.id);
}

// The request stays open, and the owner can choose somebody else.
export function rejectMatch(db, admin, offerId) {
  const { request } = getChosenOffer(db, admin, offerId);
  setOfferStatus(db, offerId, 'declined');
  return getHelpRequest(db, admin, request.id);
}

function getChosenOffer(db, admin, offerId) {
  const { offer, request } = getOfferWithRequest(db, admin, offerId);
  if (request.status !== 'open' || offer.status !== 'chosen') throw invalidTransition();
  return { offer, request };
}
