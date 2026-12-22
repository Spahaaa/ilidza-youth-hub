import express from 'express';
import helmet from 'helmet';
import { loadUser, sessionMiddleware } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { adminRoutes } from './routes/admin.js';
import { authRoutes } from './routes/auth.js';
import { helpRequestRoutes } from './routes/helpRequests.js';
import { ideaRoutes } from './routes/ideas.js';
import { initiativeRoutes } from './routes/initiatives.js';
import { moreRoutes } from './routes/more.js';
import { offerRoutes } from './routes/offers.js';
import { skillRoutes } from './routes/skills.js';
import { statsRoutes } from './routes/stats.js';
import { strategyRoutes } from './routes/strategy.js';

// Builds the Express app without starting it, so tests can use it directly.
export function createApp({ db, sessionSecret }) {
  const app = express();

  app.use(helmet());
  app.use(express.json({ limit: '50kb' }));
  app.use(sessionMiddleware(sessionSecret));
  app.use(loadUser(db));

  app.get('/api/health', (req, res) => {
    res.json({ ok: true });
  });
  app.use('/api/auth', authRoutes(db));
  app.use('/api/help-requests', helpRequestRoutes(db));
  app.use('/api/offers', offerRoutes(db));
  app.use('/api/initiatives', initiativeRoutes(db));
  app.use('/api/strategy', strategyRoutes(db));
  app.use('/api/stats', statsRoutes(db));
  app.use('/api/skills', skillRoutes(db));
  app.use('/api/ideas', ideaRoutes(db));
  app.use('/api/admin', adminRoutes(db));
  app.use('/api', moreRoutes(db));

  // These two must stay last.
  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
