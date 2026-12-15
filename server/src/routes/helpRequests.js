import { Router } from 'express';
import { toHelpRequestDetail, toHelpRequestListItem } from '../lib/serializers.js';
import { requireAuth } from '../middleware/auth.js';
import { parseId, validate } from '../middleware/validate.js';
import * as helpRequests from '../services/helpRequests.js';
import {
  helpRequestQuerySchema,
  helpRequestSchema,
  helpRequestUpdateSchema,
} from '../validation/schemas.js';

export function helpRequestRoutes(db) {
  const router = Router();
  router.use(requireAuth);
  router.param('id', parseId);

  router.get('/', validate(helpRequestQuerySchema, 'query'), (req, res) => {
    const rows = helpRequests.listHelpRequests(db, req.user, req.valid);
    res.json({ items: rows.map((row) => toHelpRequestListItem(row)) });
  });

  router.post('/', validate(helpRequestSchema), (req, res) => {
    const created = helpRequests.createHelpRequest(db, req.user, req.valid);
    res.status(201).json(toHelpRequestDetail(created));
  });

  router.get('/:id', (req, res) => {
    res.json(toHelpRequestDetail(helpRequests.getHelpRequest(db, req.user, req.params.id)));
  });

  router.patch('/:id', validate(helpRequestUpdateSchema), (req, res) => {
    const updated = helpRequests.updateHelpRequest(db, req.user, req.params.id, req.valid);
    res.json(toHelpRequestDetail(updated));
  });

  router.post('/:id/cancel', (req, res) => {
    res.json(toHelpRequestDetail(helpRequests.cancelHelpRequest(db, req.user, req.params.id)));
  });

  return router;
}
