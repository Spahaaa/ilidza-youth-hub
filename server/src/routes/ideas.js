import { Router } from 'express';
import { toIdea } from '../lib/serializers.js';
import { requireAuth } from '../middleware/auth.js';
import { parseId, validate } from '../middleware/validate.js';
import { createIdea, listIdeas, setSupport } from '../services/ideas.js';
import { closeOwnPost } from '../services/posts.js';
import { ideaQuerySchema, ideaSchema } from '../validation/schemas.js';
import { checkScope } from './skills.js';

export function ideaRoutes(db) {
  const router = Router();
  router.param('id', parseId);

  router.get('/', validate(ideaQuerySchema, 'query'), checkScope, (req, res) => {
    const items = listIdeas(db, req.user, req.valid.scope);
    res.json({ items: items.map((idea) => toIdea(idea, req.user)) });
  });

  router.post('/', requireAuth, validate(ideaSchema), (req, res) => {
    createIdea(db, req.user, req.valid);
    res.status(201).json({ ok: true });
  });

  router.post('/:id/support', requireAuth, (req, res) => {
    setSupport(db, req.user, req.params.id, true);
    res.json({ ok: true });
  });

  router.delete('/:id/support', requireAuth, (req, res) => {
    setSupport(db, req.user, req.params.id, false);
    res.json({ ok: true });
  });

  router.post('/:id/close', requireAuth, (req, res) => {
    closeOwnPost(db, 'ideas', req.user, req.params.id);
    res.json({ ok: true });
  });

  return router;
}
