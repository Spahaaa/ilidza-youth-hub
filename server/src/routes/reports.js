import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createReport } from '../services/reports.js';
import { reportSchema } from '../validation/schemas.js';

// Reading and resolving reports is in admin.js.
export function reportRoutes(db) {
  const router = Router();

  router.post('/', requireAuth, validate(reportSchema), (req, res) => {
    createReport(db, req.user, req.valid);
    res.status(201).json({ ok: true });
  });

  return router;
}
