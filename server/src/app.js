import express from 'express';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

// Builds the Express app without starting it, so tests can use it directly.
// db and sessionSecret are used by the routes and sessions from Phase 2 on.
export function createApp({ db, sessionSecret } = {}) {
  const app = express();

  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (req, res) => {
    res.json({ ok: true });
  });

  // These two must stay last.
  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
