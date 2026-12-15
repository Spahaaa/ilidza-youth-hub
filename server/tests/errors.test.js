import express from 'express';
import request from 'supertest';
import { afterEach, expect, test, vi } from 'vitest';
import { z } from 'zod';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { makeTestApp } from './helpers.js';

afterEach(() => vi.restoreAllMocks());

// A tiny app whose only route runs the given handler.
function appWithRoute(handler) {
  const app = express();
  app.use(express.json());
  app.post('/test', handler);
  app.use(errorHandler);
  return app;
}

test('unknown /api route returns 404 in the standard format', async () => {
  const res = await request(makeTestApp().app).get('/api/nope');

  expect(res.status).toBe(404);
  expect(res.body).toEqual({
    error: { code: 'NOT_FOUND', message: "The requested content doesn't exist." },
  });
});

test('malformed JSON returns 400, not 500', async () => {
  const res = await request(makeTestApp().app)
    .post('/api/nope')
    .set('Content-Type', 'application/json')
    .send('{"title": ');

  expect(res.status).toBe(400);
  expect(res.body).toEqual({
    error: { code: 'VALIDATION_ERROR', message: 'Please check the entered data.' },
  });
});

test('a body over 50 kb returns 400', async () => {
  const res = await request(makeTestApp().app)
    .post('/api/nope')
    .send({ text: 'a'.repeat(60 * 1024) });

  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_ERROR');
});

test('zod errors become { rule, params } per field', async () => {
  const schema = z.object({
    title: z.string().refine((text) => text.length >= 5 && text.length <= 120, {
      params: { rule: 'length', params: { min: 5, max: 120 } },
    }),
    email: z.email(),
    category: z.enum(['tutoring', 'other']),
    hours: z.number().multipleOf(0.5),
    description: z.string(),
  });
  const app = appWithRoute((req, res) => res.json(schema.parse(req.body)));

  const res = await request(app)
    .post('/test')
    .send({ title: 'abc', email: 'not-an-email', category: 'nope', hours: 0.3 });

  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_ERROR');
  expect(res.body.error.fields).toEqual({
    title: { rule: 'length', params: { min: 5, max: 120 } },
    email: { rule: 'email', params: {} },
    category: { rule: 'enum', params: {} },
    hours: { rule: 'step', params: { step: 0.5 } },
    description: { rule: 'required', params: {} },
  });
});

test('unexpected errors return 500 without any details', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const app = appWithRoute(() => {
    throw new Error('secret database detail');
  });

  const res = await request(app).post('/test').send({});

  expect(res.status).toBe(500);
  expect(res.body).toEqual({
    error: { code: 'INTERNAL', message: 'Something went wrong. Please try again.' },
  });
  expect(res.text).not.toContain('secret');
  expect(log).toHaveBeenCalledOnce();
});
