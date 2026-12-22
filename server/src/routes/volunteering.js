import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getVolunteering } from '../services/volunteering.js';

// The data for the volunteer confirmation
export function volunteeringRoutes(db) {
  const router = Router();

  router.get('/', requireAuth, (req, res) => {
    res.json(getVolunteering(db, req.user));
  });

  return router;
}
