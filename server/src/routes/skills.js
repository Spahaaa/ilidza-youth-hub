import { Router } from 'express';
import { forbidden, unauthenticated } from '../lib/errors.js';
import { toHelpRequestDetail, toSkillOffer } from '../lib/serializers.js';
import { requireAuth } from '../middleware/auth.js';
import { parseId, validate } from '../middleware/validate.js';
import { closeOwnPost } from '../services/posts.js';
import { askVolunteer, createSkill, listSkills } from '../services/skills.js';
import { helpRequestSchema, skillQuerySchema, skillSchema } from '../validation/schemas.js';

// Visitors may read the approved ones.
export function skillRoutes(db) {
  const router = Router();
  router.param('id', parseId);

  router.get('/', validate(skillQuerySchema, 'query'), checkScope, (req, res) => {
    const items = listSkills(db, req.user, req.valid.scope);
    res.json({ items: items.map((skill) => toSkillOffer(skill, req.user)) });
  });

  router.post('/', requireAuth, validate(skillSchema), (req, res) => {
    createSkill(db, req.user, req.valid);
    res.status(201).json({ ok: true });
  });

  router.post('/:id/close', requireAuth, (req, res) => {
    closeOwnPost(db, 'skill_offers', req.user, req.params.id);
    res.json({ ok: true });
  });

  // The category comes from the offer.
  router.post('/:id/ask', requireAuth, validate(helpRequestSchema.omit({ category: true })), (req, res) => {
    res.status(201).json(toHelpRequestDetail(askVolunteer(db, req.user, req.params.id, req.valid)));
  });

  return router;
}

// scope=mine needs a login, scope=pending an admin
export function checkScope(req, res, next) {
  const { scope } = req.valid;
  if (scope !== 'public' && !req.user) throw unauthenticated();
  if (scope === 'pending' && req.user.role !== 'admin') throw forbidden();
  next();
}
