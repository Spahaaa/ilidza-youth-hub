import { Router } from 'express';
import {
  toChosenOffer,
  toCurrentUser,
  toHelpRequestDetail,
  toInitiativeDetail,
  toOpportunity,
  toReport,
  toStrategyMeasure,
} from '../lib/serializers.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { parseId, validate } from '../middleware/validate.js';
import {
  approveHelpRequest,
  closeHelpRequest,
  rejectHelpRequest,
} from '../services/helpRequests.js';
import { approveInitiative, closeInitiative, rejectInitiative } from '../services/initiatives.js';
import { approveMatch, listChosenOffers, rejectMatch } from '../services/offers.js';
import {
  createOpportunity,
  deleteOpportunity,
  listOpportunities,
  updateOpportunity,
} from '../services/opportunities.js';
import { approvePost, closePost, rejectPost } from '../services/posts.js';
import { listReports, resolveReport } from '../services/reports.js';
import { createMeasure, deleteMeasure, updateMeasure } from '../services/strategy.js';
import { listUsers } from '../services/users.js';
import {
  noteSchema,
  opportunitySchema,
  strategyMeasureSchema,
  strategyMeasureUpdateSchema,
} from '../validation/schemas.js';

export function adminRoutes(db) {
  const router = Router();
  router.use(requireAuth, requireAdmin); // protects every route below
  router.param('id', parseId);

  // --- Users ---

  router.get('/users', (req, res) => {
    const items = listUsers(db).map((user) => ({
      ...toCurrentUser(user),
      requestCount: user.request_count,
      offerCount: user.offer_count,
      initiativeCount: user.initiative_count,
    }));
    res.json({ items });
  });

  // --- Help requests ---

  router.post('/help-requests/:id/approve', (req, res) => {
    res.json(toHelpRequestDetail(approveHelpRequest(db, req.user, req.params.id)));
  });

  router.post('/help-requests/:id/reject', validate(noteSchema), (req, res) => {
    const rejected = rejectHelpRequest(db, req.user, req.params.id, req.valid.note);
    res.json(toHelpRequestDetail(rejected));
  });

  router.post('/help-requests/:id/close', validate(noteSchema), (req, res) => {
    const closed = closeHelpRequest(db, req.user, req.params.id, req.valid.note);
    res.json(toHelpRequestDetail(closed));
  });

  // --- Matches: the owner has chosen a volunteer, and an admin confirms it ---

  router.get('/matches', (req, res) => {
    res.json({ items: listChosenOffers(db).map(toChosenOffer) });
  });

  router.post('/offers/:id/approve', (req, res) => {
    res.json(toHelpRequestDetail(approveMatch(db, req.user, req.params.id)));
  });

  router.post('/offers/:id/reject', (req, res) => {
    res.json(toHelpRequestDetail(rejectMatch(db, req.user, req.params.id)));
  });

  // --- Initiatives ---

  router.post('/initiatives/:id/approve', (req, res) => {
    res.json(toInitiativeDetail(approveInitiative(db, req.user, req.params.id)));
  });

  router.post('/initiatives/:id/reject', validate(noteSchema), (req, res) => {
    const rejected = rejectInitiative(db, req.user, req.params.id, req.valid.note);
    res.json(toInitiativeDetail(rejected));
  });

  router.post('/initiatives/:id/close', validate(noteSchema), (req, res) => {
    const closed = closeInitiative(db, req.user, req.params.id, req.valid.note);
    res.json(toInitiativeDetail(closed));
  });

  // --- Skill offers ---

  router.post('/skills/:id/approve', (req, res) => {
    approvePost(db, 'skill_offers', req.params.id);
    res.json({ ok: true });
  });

  router.post('/skills/:id/reject', validate(noteSchema), (req, res) => {
    rejectPost(db, 'skill_offers', req.params.id, req.valid.note);
    res.json({ ok: true });
  });

  router.post('/skills/:id/close', validate(noteSchema), (req, res) => {
    closePost(db, 'skill_offers', req.params.id, req.valid.note);
    res.json({ ok: true });
  });

  // --- Ideas ---

  router.post('/ideas/:id/approve', (req, res) => {
    approvePost(db, 'ideas', req.params.id);
    res.json({ ok: true });
  });

  router.post('/ideas/:id/reject', validate(noteSchema), (req, res) => {
    rejectPost(db, 'ideas', req.params.id, req.valid.note);
    res.json({ ok: true });
  });

  router.post('/ideas/:id/close', validate(noteSchema), (req, res) => {
    closePost(db, 'ideas', req.params.id, req.valid.note);
    res.json({ ok: true });
  });

  // --- Reports ---

  router.get('/reports', (req, res) => {
    res.json({ items: listReports(db).map(toReport) });
  });

  router.post('/reports/:id/resolve', (req, res) => {
    resolveReport(db, req.params.id);
    res.json({ ok: true });
  });

  // --- Opportunities ---

  // Also the ones whose deadline is over
  router.get('/opportunities', (req, res) => {
    res.json({ items: listOpportunities(db, { includeExpired: true }).map(toOpportunity) });
  });

  router.post('/opportunities', validate(opportunitySchema), (req, res) => {
    res.status(201).json(toOpportunity(createOpportunity(db, req.valid)));
  });

  router.put('/opportunities/:id', validate(opportunitySchema), (req, res) => {
    res.json(toOpportunity(updateOpportunity(db, req.params.id, req.valid)));
  });

  router.delete('/opportunities/:id', (req, res) => {
    deleteOpportunity(db, req.params.id);
    res.status(204).end();
  });

  // --- Strategy measures ---

  router.post('/strategy', validate(strategyMeasureSchema), (req, res) => {
    res.status(201).json(toStrategyMeasure(createMeasure(db, req.valid)));
  });

  router.patch('/strategy/:id', validate(strategyMeasureUpdateSchema), (req, res) => {
    res.json(toStrategyMeasure(updateMeasure(db, req.params.id, req.valid)));
  });

  router.delete('/strategy/:id', (req, res) => {
    deleteMeasure(db, req.params.id);
    res.status(204).end();
  });

  return router;
}
