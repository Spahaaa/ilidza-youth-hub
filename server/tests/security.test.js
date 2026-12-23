import request from 'supertest';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { loginAgent, makeTestApp } from './helpers.js';

let app;
let db;
let admin;
let amina;

beforeAll(async () => {
  ({ app, db } = makeTestApp({ seed: true }));
  admin = await loginAgent(app, 'admin@demo.test');
  amina = await loginAgent(app, 'amina@demo.test');
});

describe('SQL injection', () => {
  const attacks = ["' OR 1=1 --", "'; DROP TABLE users; --", '" OR ""="', "%' OR '1'='1", '\\'];

  test.each(attacks)('a search for %s is only a search', async (q) => {
    for (const url of ['/api/help-requests', '/api/initiatives', '/api/strategy']) {
      const res = await amina.get(url).query({ q });
      expect(res.status, url).toBe(200);
      expect(res.body.items, url).toEqual([]);
    }
    expect(db.prepare('SELECT COUNT(*) AS n FROM users').get().n).toBe(6);
  });

  test('does not work in the login', async () => {
    const login = (email, password) => request(app).post('/api/auth/login').send({ email, password });
    expect((await login("admin@demo.test' --", 'x')).status).toBe(401);
    expect((await login('admin@demo.test', "' OR 1=1 --")).status).toBe(401);
  });

  test('does not work in ids and filters', async () => {
    expect((await amina.get(`/api/help-requests/${encodeURIComponent('1 OR 1=1')}`)).status).toBe(404);
    expect((await amina.get('/api/help-requests').query({ category: "other' OR 1=1 --" })).status).toBe(400);
  });
});

describe('the session cookie', () => {
  const login = () =>
    request(app).post('/api/auth/login').send({ email: 'amina@demo.test', password: 'Demo1234!' });
  afterEach(() => vi.unstubAllEnvs());

  test('is invisible to JavaScript and not sent with forms from other sites', async () => {
    const [cookie] = (await login()).headers['set-cookie'];
    expect(cookie).toMatch(/^hub\.sid=/);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
  });

  test('a made-up cookie is worth nothing', async () => {
    const res = await request(app).get('/api/auth/me').set('Cookie', 'hub.sid=s%3Amade-up.signature');
    expect(res.status).toBe(401);
  });
});

test('every answer has the security headers of helmet', async () => {
  for (const url of ['/api/health', '/api/strategy', '/api/nope']) {
    const { headers } = await request(app).get(url);
    expect(headers['x-content-type-options'], url).toBe('nosniff');
    expect(headers['content-security-policy'], url).toBeDefined();
    expect(headers['x-powered-by'], url).toBeUndefined();
  }
});

describe('nothing secret leaves the server', () => {
  // Opens every list and then every item in it.
  async function crawl(agent, lists) {
    const pages = [];
    for (const [url, detailUrl] of lists) {
      const list = await agent.get(url);
      expect(list.status, url).toBe(200);
      pages.push(list);
      for (const { id } of detailUrl ? list.body.items : []) {
        pages.push(await agent.get(`${detailUrl}/${id}`));
        if (detailUrl === '/api/help-requests') pages.push(await agent.get(`${detailUrl}/${id}/messages`));
      }
    }
    return pages.map((page) => page.text).join('\n');
  }

  const hashes = () => db.prepare('SELECT password_hash FROM users').all().map((user) => user.password_hash);

  test('no password hash anywhere, not even for the admin', async () => {
    const text = await crawl(admin, [
      ['/api/auth/me'],
      ['/api/admin/users'],
      ['/api/help-requests?scope=all', '/api/help-requests'],
      ['/api/initiatives?scope=all', '/api/initiatives'],
      ['/api/strategy', '/api/strategy'],
      ['/api/stats'],
    ]);
    expect(text).toContain('Amina'); // the crawl really saw something
    expect(text).not.toMatch(/password|\$2[aby]\$/i);
    for (const hash of hashes()) expect(text).not.toContain(hash);
  });

  test('users never see the email or the surname of somebody else', async () => {
    const text = await crawl(amina, [
      ['/api/help-requests', '/api/help-requests'],
      ['/api/help-requests?scope=mine', '/api/help-requests'],
      ['/api/initiatives', '/api/initiatives'],
      ['/api/initiatives?scope=mine', '/api/initiatives'],
    ]);
    expect(text).toContain('Lejla M.');
    expect(text).not.toContain('@demo.test');
    for (const surname of ['Mehić', 'Kovač', 'Begić', 'Omerović']) expect(text).not.toContain(surname);
  });
});

describe('errors', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  test('an unexpected error shows no details in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = makeTestApp();
    broken.db.close(); // every query fails from here on
    const res = await request(broken.app).get('/api/strategy');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { code: 'INTERNAL', message: expect.any(String) } });
    expect(res.text).not.toMatch(/database|stack|node_modules|\.js/i);
  });

  test('an id that is not a number is 404 everywhere', async () => {
    const paths = ['help-requests', 'initiatives', 'strategy'].flatMap((name) =>
      ['abc', '1.5', '-1', '0', '%ZZ'].map((id) => `/api/${name}/${id}`),
    );
    for (const path of paths) expect((await admin.get(path)).status, path).toBe(404);
    for (const path of ['/api/offers/abc/accept', '/api/admin/help-requests/abc/approve', '/api/initiatives/abc/join']) {
      expect((await admin.post(path)).status, path).toBe(404);
    }
  });
});

test('denied writes leave another user’s request and an official measure unchanged', async () => {
  const other = db.prepare(
    "SELECT * FROM help_requests WHERE status = 'pending' AND requester_id <> (SELECT id FROM users WHERE email = ?)",
  ).get('amina@demo.test');
  const measure = db.prepare('SELECT * FROM strategy_measures WHERE is_sample = 0 ORDER BY id LIMIT 1').get();
  const edit = (actor, id) => actor.patch(`/api/help-requests/${id}`).send({ title: 'Changed request title' });
  const remove = (actor) => actor.delete(`/api/admin/strategy/${measure.id}`);

  expect((await edit(request(app), other.id)).status).toBe(401);
  expect((await edit(amina, other.id)).status).toBe(404);
  expect((await edit(amina, 999999)).status).toBe(404);
  expect((await remove(request(app))).status).toBe(401);
  expect((await remove(amina)).status).toBe(403);

  expect(db.prepare('SELECT * FROM help_requests WHERE id = ?').get(other.id)).toEqual(other);
  expect(db.prepare('SELECT * FROM strategy_measures WHERE id = ?').get(measure.id)).toEqual(measure);
});
