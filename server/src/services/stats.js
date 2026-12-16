import { nowIso } from '../lib/time.js';

// The numbers for the Impact page (A9.4), calculated from the database on every request.
// Only numbers: no names, emails or ids.
export function getStats(db) {
  return {
    help: getHelpStats(db),
    initiatives: getInitiativeStats(db),
    strategy: getStrategyStats(db),
    generatedAt: nowIso(),
  };
}

// Requests that were never approved (pending, rejected) or were cancelled don't count.
function getHelpStats(db) {
  const requests = db
    .prepare(
      `SELECT
         COUNT(*) AS total,
         COUNT(*) FILTER (WHERE status = 'open') AS open,
         COUNT(*) FILTER (WHERE status = 'matched') AS matched,
         COUNT(*) FILTER (WHERE status = 'completed') AS completed,
         COALESCE(SUM(hours) FILTER (WHERE status = 'completed'), 0) AS volunteerHours
       FROM help_requests
       WHERE status IN ('open', 'matched', 'completed')`,
    )
    .get();
  // A match that was cancelled later keeps its accepted offer, so we have to look at the request too.
  const { activeVolunteers } = db
    .prepare(
      `SELECT COUNT(DISTINCT o.volunteer_id) AS activeVolunteers
       FROM volunteer_offers o
       JOIN help_requests r ON r.id = o.request_id
       WHERE o.status = 'accepted' AND r.status IN ('matched', 'completed')`,
    )
    .get();
  const { offers } = db
    .prepare("SELECT COUNT(*) AS offers FROM volunteer_offers WHERE status <> 'withdrawn'")
    .get();
  return { ...requests, activeVolunteers, offers };
}

function getInitiativeStats(db) {
  const initiatives = db
    .prepare(
      `SELECT
         COUNT(*) AS total,
         COUNT(*) FILTER (WHERE status = 'approved' AND event_date > ?) AS upcoming,
         COUNT(*) FILTER (WHERE status = 'completed') AS completed
       FROM initiatives
       WHERE status IN ('approved', 'completed')`,
    )
    .get(nowIso());
  const people = db
    .prepare(
      `SELECT COUNT(*) AS participants, COUNT(*) FILTER (WHERE p.attended = 1) AS attended
       FROM initiative_participants p
       JOIN initiatives i ON i.id = p.initiative_id
       WHERE i.status IN ('approved', 'completed')`,
    )
    .get();
  return { ...initiatives, ...people };
}

// Includes the invented samples. sampleCount says how many there are.
function getStrategyStats(db) {
  const { total, sampleCount, ...byStatus } = db
    .prepare(
      `SELECT
         COUNT(*) AS total,
         COUNT(*) FILTER (WHERE is_sample = 1) AS sampleCount,
         COUNT(*) FILTER (WHERE status = 'not_verified') AS not_verified,
         COUNT(*) FILTER (WHERE status = 'planned') AS planned,
         COUNT(*) FILTER (WHERE status = 'in_progress') AS in_progress,
         COUNT(*) FILTER (WHERE status = 'implemented') AS implemented
       FROM strategy_measures`,
    )
    .get();
  return { total, byStatus, sampleCount };
}
