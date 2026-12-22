import { Router } from 'express';
import { toOpportunity } from '../lib/serializers.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listOpportunities } from '../services/opportunities.js';
import { createReport } from '../services/reports.js';
import { getVolunteering } from '../services/volunteering.js';
import { reportSchema } from '../validation/schemas.js';

// Three small addresses that don't need a file of their own
export function moreRoutes(db) {
  const router = Router();

  router.get('/opportunities', (req, res) => {
    res.json({ items: listOpportunities(db).map(toOpportunity) });
  });

  router.get('/volunteering', requireAuth, (req, res) => {
    res.json(getVolunteering(db, req.user));
  });

  router.post('/reports', requireAuth, validate(reportSchema), (req, res) => {
    createReport(db, req.user, req.valid);
    res.status(201).json({ ok: true });
  });

  return router;
}
