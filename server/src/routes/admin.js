import { Router } from 'express';
import { toCurrentUser } from '../lib/serializers.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { listUsers } from '../services/users.js';

export function adminRoutes(db) {
  const router = Router();
  router.use(requireAuth, requireAdmin); // protects every route below

  router.get('/users', (req, res) => {
    const items = listUsers(db).map((user) => ({
      ...toCurrentUser(user),
      requestCount: user.request_count,
      offerCount: user.offer_count,
      initiativeCount: user.initiative_count,
    }));
    res.json({ items });
  });

  return router;
}
