import { Router } from 'express';
import {
  toHelpRequestDetail,
  toHelpRequestListItem,
  toMessage,
  toOffer,
} from '../lib/serializers.js';
import { requireAuth } from '../middleware/auth.js';
import { parseId, validate } from '../middleware/validate.js';
import * as helpRequests from '../services/helpRequests.js';
import { listMessages, sendMessage } from '../services/messages.js';
import { createOffer } from '../services/offers.js';
import {
  completeSchema,
  helpRequestQuerySchema,
  helpRequestSchema,
  helpRequestUpdateSchema,
  messageQuerySchema,
  messageSchema,
  offerSchema,
} from '../validation/schemas.js';

export function helpRequestRoutes(db) {
  const router = Router();
  router.use(requireAuth);
  router.param('id', parseId);

  router.get('/', validate(helpRequestQuerySchema, 'query'), (req, res) => {
    const found = helpRequests.listHelpRequests(db, req.user, req.valid);
    res.json({ items: found.map(({ request, myOffer }) => toHelpRequestListItem(request, myOffer)) });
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

  router.post('/:id/complete', validate(completeSchema), (req, res) => {
    const { hours } = req.valid;
    res.json(toHelpRequestDetail(helpRequests.completeHelpRequest(db, req.user, req.params.id, hours)));
  });

  router.post('/:id/offers', validate(offerSchema), (req, res) => {
    const offer = createOffer(db, req.user, req.params.id, req.valid.message);
    res.status(201).json(toOffer(offer));
  });

  // --- Chat between the two people who were matched ---

  router.get('/:id/messages', validate(messageQuerySchema, 'query'), (req, res) => {
    const messages = listMessages(db, req.user, req.params.id, req.valid.after);
    res.json({ items: messages.map((message) => toMessage(message, req.user)) });
  });

  router.post('/:id/messages', validate(messageSchema), (req, res) => {
    const message = sendMessage(db, req.user, req.params.id, req.valid.body);
    res.status(201).json(toMessage(message, req.user));
  });

  return router;
}
