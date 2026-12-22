import express from 'express';
import helmet from 'helmet';
import { loadUser, sessionMiddleware } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { adminRoutes } from './routes/admin.js';
import { authRoutes } from './routes/auth.js';
import { helpRequestRoutes } from './routes/helpRequests.js';
import { ideaRoutes } from './routes/ideas.js';
import { initiativeRoutes } from './routes/initiatives.js';
import { offerRoutes } from './routes/offers.js';
import { opportunityRoutes } from './routes/opportunities.js';
import { reportRoutes } from './routes/reports.js';
import { skillRoutes } from './routes/skills.js';
import { statsRoutes } from './routes/stats.js';
import { strategyRoutes } from './routes/strategy.js';
import { volunteeringRoutes } from './routes/volunteering.js';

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
  app.use('/api/opportunities', opportunityRoutes(db));
  app.use('/api/volunteering', volunteeringRoutes(db));
  app.use('/api/reports', reportRoutes(db));
  app.use('/api/admin', adminRoutes(db));

  // These two must stay last.
  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
