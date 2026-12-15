import express from 'express';

// Builds the Express app without starting it, so tests can use it directly.
// db and sessionSecret are used from Phases 1 and 2 on.
export function createApp({ db, sessionSecret } = {}) {
  const app = express();

  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (req, res) => {
    res.json({ ok: true });
  });

  return app;
}
