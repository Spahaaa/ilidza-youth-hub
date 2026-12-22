import { Router } from 'express';
import { toOpportunity } from '../lib/serializers.js';
import { listOpportunities } from '../services/opportunities.js';

// Everybody may read them. Creating, editing and deleting them is in admin.js.
export function opportunityRoutes(db) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json({ items: listOpportunities(db).map(toOpportunity) });
  });

  return router;
}
