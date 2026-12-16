import { Router } from 'express';
import { getStats } from '../services/stats.js';

// Public: everybody may see what was achieved.
export function statsRoutes(db) {
  const router = Router();
  router.get('/', (req, res) => {
    res.json(getStats(db));
  });
  return router;
}
