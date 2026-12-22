import { Router } from 'express';
import { toInitiativeDetail, toInitiativeListItem } from '../lib/serializers.js';
import { requireAuth } from '../middleware/auth.js';
import { parseId, validate } from '../middleware/validate.js';
import * as initiatives from '../services/initiatives.js';
import {
  attendanceSchema,
  initiativeCreateSchema,
  initiativeQuerySchema,
  initiativeUpdateSchema,
} from '../validation/schemas.js';

// Visitors may read public initiatives, so requireAuth is on each action and not on the whole router.
export function initiativeRoutes(db) {
  const router = Router();
  router.param('id', parseId);

  router.get('/', validate(initiativeQuerySchema, 'query'), (req, res) => {
    const items = initiatives.listInitiatives(db, req.user, req.valid).map(toInitiativeListItem);
    res.json({ items });
  });

  router.get('/:id', (req, res) => {
    res.json(toInitiativeDetail(initiatives.getInitiative(db, req.user, req.params.id)));
  });

  router.post('/', requireAuth, validate(initiativeCreateSchema), (req, res) => {
    const created = initiatives.createInitiative(db, req.user, req.valid);
    res.status(201).json(toInitiativeDetail(created));
  });

  router.patch('/:id', requireAuth, validate(initiativeUpdateSchema), (req, res) => {
    const updated = initiatives.updateInitiative(db, req.user, req.params.id, req.valid);
    res.json(toInitiativeDetail(updated));
  });

  router.post('/:id/join', requireAuth, (req, res) => {
    res.json(toInitiativeDetail(initiatives.joinInitiative(db, req.user, req.params.id)));
  });

  router.post('/:id/leave', requireAuth, (req, res) => {
    res.json(toInitiativeDetail(initiatives.leaveInitiative(db, req.user, req.params.id)));
  });

  router.post('/:id/cancel', requireAuth, (req, res) => {
    res.json(toInitiativeDetail(initiatives.cancelInitiative(db, req.user, req.params.id)));
  });

  router.post('/:id/complete', requireAuth, validate(attendanceSchema), (req, res) => {
    const { attendance } = req.valid;
    const completed = initiatives.completeInitiative(db, req.user, req.params.id, attendance);
    res.json(toInitiativeDetail(completed));
  });

  return router;
}
