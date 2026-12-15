import request from 'supertest';
import { expect, test } from 'vitest';
import { makeTestApp } from './helpers.js';

test('GET /api/health returns ok', async () => {
  const res = await request(makeTestApp().app).get('/api/health');

  expect(res.status).toBe(200);
  expect(res.body).toEqual({ ok: true });
});
