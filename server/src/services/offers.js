import { conflict, forbidden, invalidTransition, notFound } from '../lib/errors.js';
import { nowIso } from '../lib/time.js';
import { declinePendingOffers, getHelpRequest } from './helpRequests.js';

const SELECT_OFFER = `
  SELECT o.*, u.name AS volunteer_name
  FROM volunteer_offers o
  JOIN users u ON u.id = o.volunteer_id`;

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
  if (offer.status !== 'pending') throw invalidTransition();

  setOfferStatus(db, offerId, 'withdrawn');
  return getOffer(db, offerId);
}

// --- Actions of the person who asked for help ---

// Matches the request with this volunteer and declines everybody else who was waiting.
// All in one transaction: the request can never end up matched without a volunteer.
export function acceptOffer(db, user, offerId) {
  const { request } = getOfferToDecide(db, user, offerId);
  db.transaction(() => {
    setOfferStatus(db, offerId, 'accepted');
    declinePendingOffers(db, request.id);
    db.prepare("UPDATE help_requests SET status = 'matched', updated_at = ? WHERE id = ?").run(
      nowIso(),
      request.id,
    );
  })();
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
  if (request.status !== 'open' || offer.status !== 'pending') throw invalidTransition();
  return { offer, request };
}
