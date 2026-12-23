import request from 'supertest';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { displayName, toUserSummary } from '../src/lib/serializers.js';
import { createUser, loginAgent, makeTestApp } from './helpers.js';

const amina = { name: 'Amina Hadžić', email: 'amina@example.test', password: 'Secret123!' };
const sessionCookie = (res) =>
  (res.headers['set-cookie'] ?? []).find((cookie) => cookie.startsWith('hub.sid='));

let app;
let db;
beforeEach(() => {
  ({ app, db } = makeTestApp());
});
afterEach(() => vi.unstubAllEnvs());

describe('register', () => {
  test('creates the account, hides the hash and logs the user in', async () => {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/register').send(amina);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(Number),
      name: 'Amina Hadžić',
      email: 'amina@example.test',
      role: 'user',
      createdAt: expect.any(String),
    });
    expect(res.text).not.toMatch(/password|hash/i);
    expect(sessionCookie(res)).toMatch(/HttpOnly/);
    expect(sessionCookie(res)).toMatch(/SameSite=Lax/);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body).toEqual(res.body);
  });

  test('stores a bcrypt hash, not the password', async () => {
    await request(app).post('/api/auth/register').send(amina);
    const { password_hash: hash } = db.prepare('SELECT password_hash FROM users').get();
    expect(hash).toMatch(/^\$2/);
    expect(hash).not.toContain(amina.password);
  });

  test.each(['x'.repeat(72), 'č'.repeat(36)])('registers and signs in at the password byte limit', async (password) => {
    const res = await request(app).post('/api/auth/register').send({ ...amina, password });
    expect(res.status).toBe(201);
    const signedIn = await request(app).post('/api/auth/login').send({ email: amina.email, password });
    expect(signedIn.status).toBe(200);
    expect(signedIn.body).toEqual(res.body);
  });

  test.each(['x'.repeat(73), 'č'.repeat(36) + 'x'])('rejects a password over the byte limit before creating an account', async (password) => {
    const res = await request(app).post('/api/auth/register').send({ ...amina, password });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      fields: { password: { rule: 'passwordLength', params: { min: 8, maxBytes: 72 } } },
    });
    expect(db.prepare('SELECT COUNT(*) AS count FROM users').get().count).toBe(0);
    expect(sessionCookie(res)).toBeUndefined();
  });

  test('ignores role in the body', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...amina, role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.role).toBe('user');
    expect(db.prepare('SELECT role FROM users').get().role).toBe('user');
  });

  test('rejects an email that differs only in case', async () => {
    await request(app).post('/api/auth/register').send(amina);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...amina, email: 'AMINA@Example.Test' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  test('returns a rule for every invalid field', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: ' A ', email: 'not-an-email', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Please check the entered data.',
      fields: {
        name: { rule: 'length', params: { min: 2, max: 80 } },
        email: { rule: 'email', params: {} },
        password: { rule: 'passwordLength', params: { min: 8, maxBytes: 72 } },
      },
    });
  });

  test('does not accept an email address as the name, because names are public', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...amina, name: 'amina@demo.test' });
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({ name: { rule: 'invalid', params: {} } });
  });

  test('reports missing fields as required, even without a body', async () => {
    const res = await request(app).post('/api/auth/register');
    const required = { rule: 'required', params: {} };
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({ name: required, email: required, password: required });
  });
});

describe('login', () => {
  beforeEach(() => createUser(db, amina));

  test('works with any email casing', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: ' Amina@EXAMPLE.test ', password: amina.password });
    expect(res.status).toBe(200);
    expect(res.body.email).toBe(amina.email);
    expect(res.text).not.toMatch(/password|hash/i);
  });

  test('gives the same answer for a wrong password and an unknown email', async () => {
    const login = (email, password) => request(app).post('/api/auth/login').send({ email, password });
    const wrongPassword = await login(amina.email, 'WrongPassword1');
    const unknownEmail = await login('nobody@example.test', amina.password);

    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  test('creates a new session id on every login', async () => {
    const agent = request.agent(app);
    const login = () => agent.post('/api/auth/login').send(amina);
    const sessionId = (res) => sessionCookie(res).split(';')[0];
    expect(sessionId(await login())).not.toBe(sessionId(await login()));
  });

  test('is limited to 20 attempts', async () => {
    vi.stubEnv('NODE_ENV', 'development'); // the limit is off in tests
    const attempt = () =>
      request(app).post('/api/auth/login').send({ email: 'x@example.test', password: 'nope' });

    for (let i = 0; i < 20; i++) expect((await attempt()).status).toBe(401);
    const blocked = await attempt();
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
  });
});

describe('session', () => {
  test('/me returns 401 for visitors and sets no cookie', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
    expect(sessionCookie(res)).toBeUndefined();
  });

  test('logout ends the session on the server, not just in the browser', async () => {
    createUser(db, amina);
    const login = await request(app).post('/api/auth/login').send(amina);
    const cookie = sessionCookie(login).split(';')[0];
    const me = () => request(app).get('/api/auth/me').set('Cookie', cookie);
    expect((await me()).status).toBe(200);

    const logout = await request(app).post('/api/auth/logout').set('Cookie', cookie);
    expect(logout.status).toBe(204);
    expect(sessionCookie(logout)).toMatch(/^hub\.sid=;/);
    expect((await me()).status).toBe(401);
  });

  test('stops working when the account is deleted', async () => {
    const user = createUser(db, amina);
    const agent = await loginAgent(app, amina.email, amina.password);
    db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });
});

describe('admin user list', () => {
  beforeEach(() => {
    ({ app, db } = makeTestApp({ seed: true }));
  });

  test('is closed to visitors and normal users', async () => {
    const visitor = await request(app).get('/api/admin/users');
    expect(visitor.status).toBe(401);
    expect(visitor.body.error.code).toBe('UNAUTHENTICATED');

    const user = await (await loginAgent(app, 'amina@demo.test')).get('/api/admin/users');
    expect(user.status).toBe(403);
    expect(user.body.error.code).toBe('FORBIDDEN');
  });

  test('shows the admin every user with counts', async () => {
    const admin = await loginAgent(app, 'admin@demo.test');
    const res = await admin.get('/api/admin/users');

    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(6);
    expect(res.body.items.find((user) => user.email === 'dino@demo.test')).toMatchObject({
      name: 'Dino Begić',
      requestCount: 3,
      offerCount: 0,
      initiativeCount: 1,
    });
    expect(res.body.items.find((user) => user.email === 'emir@demo.test')).toMatchObject({
      requestCount: 0,
      offerCount: 2,
      initiativeCount: 1,
    });
    expect(res.text).not.toMatch(/password|hash/i);
  });
});

test('displayName shows the first name and last initial', () => {
  expect(displayName('Amina Hadžić')).toBe('Amina H.');
  expect(displayName('Emir')).toBe('Emir');
  expect(displayName('  Ana Marija   Šarić ')).toBe('Ana Š.');
  expect(toUserSummary({ id: 1, name: 'Amina Hadžić', email: 'a@b.c' })).toEqual({
    id: 1,
    displayName: 'Amina H.',
  });
});

test('responses carry the helmet security headers', async () => {
  const res = await request(app).get('/api/health');
  expect(res.headers['x-content-type-options']).toBe('nosniff');
  expect(res.headers['x-powered-by']).toBeUndefined();
});
