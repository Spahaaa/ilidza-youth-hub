import { Router } from 'express';
import { toHelpRequestDetail, toOffer } from '../lib/serializers.js';
import { requireAuth } from '../middleware/auth.js';
import { parseId } from '../middleware/validate.js';
import { acceptOffer, declineOffer, withdrawOffer } from '../services/offers.js';

// Making an offer is in helpRequests.js, because its address starts with the request.
export function offerRoutes(db) {
  const router = Router();
  router.use(requireAuth);
  router.param('id', parseId);

  router.post('/:id/accept', (req, res) => {
    res.json(toHelpRequestDetail(acceptOffer(db, req.user, req.params.id)));
  });

  router.post('/:id/decline', (req, res) => {
    res.json(toOffer(declineOffer(db, req.user, req.params.id)));
  });

  router.post('/:id/withdraw', (req, res) => {
    res.json(toOffer(withdrawOffer(db, req.user, req.params.id)));
  });

  return router;
}
