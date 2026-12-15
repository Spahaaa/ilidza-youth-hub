import { Router } from 'express';
import { toCurrentUser } from '../lib/serializers.js';
import { endSession, requireAuth, startSession } from '../middleware/auth.js';
import { authRateLimit } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { authenticate, registerUser } from '../services/users.js';
import { loginSchema, registerSchema } from '../validation/schemas.js';

export function authRoutes(db) {
  const router = Router();
  const limiter = authRateLimit(); // shared by login and register

  router.post('/register', limiter, validate(registerSchema), async (req, res) => {
    const user = registerUser(db, req.valid);
    await startSession(req, user.id);
    res.status(201).json(toCurrentUser(user));
  });

  router.post('/login', limiter, validate(loginSchema), async (req, res) => {
    const user = authenticate(db, req.valid);
    await startSession(req, user.id);
    res.json(toCurrentUser(user));
  });

  router.post('/logout', async (req, res) => {
    await endSession(req, res);
    res.status(204).end();
  });

  router.get('/me', requireAuth, (req, res) => {
    res.json(toCurrentUser(req.user));
  });

  return router;
}
