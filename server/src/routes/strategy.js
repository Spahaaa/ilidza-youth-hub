import { Router } from 'express';
import { toStrategyMeasure } from '../lib/serializers.js';
import { parseId, validate } from '../middleware/validate.js';
import { getMeasure, listMeasures } from '../services/strategy.js';
import { strategyQuerySchema } from '../validation/schemas.js';

// Everybody may read the measures. Creating, editing and deleting them is in admin.js.
export function strategyRoutes(db) {
  const router = Router();
  router.param('id', parseId);

  router.get('/', validate(strategyQuerySchema, 'query'), (req, res) => {
    res.json({ items: listMeasures(db, req.valid).map(toStrategyMeasure) });
  });

  router.get('/:id', (req, res) => {
    res.json(toStrategyMeasure(getMeasure(db, req.params.id)));
  });

  return router;
}
