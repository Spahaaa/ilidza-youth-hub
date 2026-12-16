import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { createUser, loginAgent, makeTestApp } from './helpers.js';

const URL = '/api/strategy';
const ADMIN_URL = '/api/admin/strategy';
const valid = {
  code: '1.2.1',
  title: 'Mjera za mlade',
  area: 'education',
  description: 'Prioritet 1.2. Pristup obrazovanju',
  institution: 'Općina Ilidža',
  status: 'planned',
  sourceUrl: 'https://opcinailidza.ba/strategija.pdf',
  evidenceNote: 'PDF p. 9',
  verifiedAt: null,
  isSample: false,
};
const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

let app;
let db;
let visitor;
let user;
let admin;

beforeAll(async () => {
  ({ app, db } = makeTestApp());
  createUser(db, { email: 'user@example.test' });
  createUser(db, { email: 'admin@example.test', role: 'admin' });
  visitor = request(app);
  user = await loginAgent(app, 'user@example.test');
  admin = await loginAgent(app, 'admin@example.test');
});
beforeEach(() => db.prepare('DELETE FROM strategy_measures').run());

const create = (changes) => admin.post(ADMIN_URL).send({ ...valid, ...changes });
const add = async (changes) => (await create(changes)).body.id;
const edit = (id, changes) => admin.patch(`${ADMIN_URL}/${id}`).send(changes);
const codes = async (query) => (await visitor.get(URL).query(query)).body.items.map((item) => item.code);
const ruleFor = (res, field) => res.body.error?.fields?.[field]?.rule;
const honesty = {
  verifiedAt: { rule: 'requiredForStatus', params: { statuses: ['in_progress', 'implemented'] } },
};

describe('reading, without an account', () => {
  test('one measure', async () => {
    const id = await add();
    const res = await visitor.get(`${URL}/${id}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ...valid, id, updatedAt: expect.any(String) });
  });

  test('a wrong id is 404', async () => {
    for (const id of ['999', 'abc', '0']) expect((await visitor.get(`${URL}/${id}`)).status, id).toBe(404);
  });

  test('the list is ordered by code and can be filtered', async () => {
    await add({ code: '3.1.4', area: 'culture_sport', title: 'Sportski objekti' });
    await add({ code: '1.2.1' });
    await add({ code: '2.5.1', area: 'health', status: 'not_verified', description: 'Briga o zdravlju mladih' });

    expect(await codes()).toEqual(['1.2.1', '2.5.1', '3.1.4']);
    expect(await codes({ area: 'health' })).toEqual(['2.5.1']);
    expect(await codes({ status: 'planned' })).toEqual(['1.2.1', '3.1.4']);
    expect(await codes({ status: 'planned', area: 'health' })).toEqual([]);
    expect(await codes({ q: 'SPORTSKI' })).toEqual(['3.1.4']);
    expect(await codes({ q: 'zdravlju' })).toEqual(['2.5.1']);
    expect(await codes({ q: '%' })).toEqual([]);
  });

  test('an invalid filter is 400', async () => {
    for (const query of ['area=space', 'status=done', `q=${'a'.repeat(101)}`]) {
      expect((await visitor.get(`${URL}?${query}`)).status, query).toBe(400);
    }
  });
});

test('only an admin can change anything', async () => {
  const id = await add();
  const attempts = (agent) => [
    agent.post(ADMIN_URL).send({ ...valid, code: 'NEW' }),
    agent.patch(`${ADMIN_URL}/${id}`).send({ title: 'Changed' }),
    agent.delete(`${ADMIN_URL}/${id}`),
  ];
  const statuses = async (agent) => (await Promise.all(attempts(agent))).map((res) => res.status);
  expect(await statuses(visitor)).toEqual([401, 401, 401]);
  expect(await statuses(user)).toEqual([403, 403, 403]);
  // The public address only reads.
  expect((await admin.post(URL).send(valid)).status).toBe(404);
  expect((await visitor.get(`${URL}/${id}`)).body.title).toBe(valid.title);
});

describe('create', () => {
  test('answers 201 with the measure', async () => {
    const res = await create();
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ ...valid, id: expect.any(Number), updatedAt: expect.any(String) });
  });

  test('without the optional fields it counts as a sample', async () => {
    const { evidenceNote, verifiedAt, isSample, ...required } = valid;
    const res = await admin.post(ADMIN_URL).send(required);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ evidenceNote: null, verifiedAt: null, isSample: true });
    expect((await create({ code: 'B', evidenceNote: '  ' })).body.evidenceNote).toBeNull();
  });

  test('explains every invalid field', async () => {
    const res = await admin.post(ADMIN_URL).send({
      code: 'mjera 1',
      title: 'Hi',
      area: 'space',
      description: 'Short',
      institution: 'X',
      status: 'done',
      sourceUrl: 'opcinailidza.ba',
      evidenceNote: 'a'.repeat(1001),
      verifiedAt: '12.11.2026.',
      isSample: 'no',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({
      code: { rule: 'invalid', params: {} },
      title: { rule: 'length', params: { min: 5, max: 200 } },
      area: { rule: 'enum', params: {} },
      description: { rule: 'length', params: { min: 10, max: 3000 } },
      institution: { rule: 'length', params: { min: 2, max: 300 } },
      status: { rule: 'enum', params: {} },
      sourceUrl: { rule: 'url', params: {} },
      evidenceNote: { rule: 'length', params: { min: 0, max: 1000 } },
      verifiedAt: { rule: 'invalid', params: {} },
      isSample: { rule: 'invalid', params: {} },
    });
    const empty = await admin.post(ADMIN_URL).send({});
    const required = ['code', 'title', 'area', 'description', 'institution', 'status', 'sourceUrl'];
    expect(Object.keys(empty.body.error.fields)).toEqual(required);
  });

  test('the source must be a normal web link', async () => {
    const links = ['javascript:alert(1)', 'ftp://x', 'data:text/html,hi', '//example.org', 'http:example.org', 'https://'];
    for (const sourceUrl of links) expect(ruleFor(await create({ sourceUrl }), 'sourceUrl'), sourceUrl).toBe('url');
    expect(ruleFor(await create({ sourceUrl: `https://example.org/${'a'.repeat(500)}` }), 'sourceUrl')).toBe('length');
    expect((await create({ sourceUrl: 'http://example.org' })).status).toBe(201);
  });

  test('the same code cannot be used twice', async () => {
    await add();
    const res = await create({ title: 'Another measure' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CODE_TAKEN');
  });
});

describe('the honesty rule', () => {
  test.each(['in_progress', 'implemented'])('%s needs the date of the check', async (status) => {
    const without = await create({ status });
    expect(without.status).toBe(400);
    expect(without.body.error.fields).toEqual(honesty);
    expect((await create({ status, verifiedAt: daysAgo(3) })).body).toMatchObject({ status, verifiedAt: daysAgo(3) });
  });

  test.each(['not_verified', 'planned'])('%s does not', async (status) => {
    expect((await create({ status })).status).toBe(201);
  });

  test('an edit is checked together with what is already saved', async () => {
    const id = await add();
    const onlyStatus = await edit(id, { status: 'implemented' });
    expect(onlyStatus.status).toBe(400);
    expect(onlyStatus.body.error.fields).toEqual(honesty);
    expect((await visitor.get(`${URL}/${id}`)).body.status).toBe('planned');

    expect((await edit(id, { status: 'implemented', verifiedAt: daysAgo(3) })).status).toBe(200);
    expect((await edit(id, { title: 'A better title' })).status).toBe(200); // the date is already there
    expect((await edit(id, { verifiedAt: null })).body.error.fields).toEqual(honesty);
    expect((await edit(id, { status: 'planned', verifiedAt: null })).status).toBe(200);
  });

  test('the date cannot be in the future. Today is fine, also just after midnight in Sarajevo', async () => {
    const tomorrow = await create({ verifiedAt: daysAgo(-2) });
    expect(ruleFor(tomorrow, 'verifiedAt')).toBe('notFuture');
    expect(ruleFor(await create({ verifiedAt: '2026-02-30' }), 'verifiedAt')).toBe('invalid');

    // 23:30 in London (UTC) on 14 January is already 15 January in Sarajevo.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-14T23:30:00Z') });
    try {
      const { strategyMeasureSchema } = await import('../src/validation/schemas.js');
      const isValid = (verifiedAt) => strategyMeasureSchema.safeParse({ ...valid, verifiedAt }).success;
      expect([isValid('2027-01-15'), isValid('2027-01-16')]).toEqual([true, false]);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('edit and delete', () => {
  test('changes only the fields that were sent', async () => {
    const id = await add();
    const res = await edit(id, { title: 'A better title', id: 999, createdAt: 'x' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ...valid, id, title: 'A better title', updatedAt: expect.any(String) });
    expect((await edit(id, { isSample: true })).body.isSample).toBe(true);
    expect((await edit(id, { sourceUrl: 'javascript:alert(1)' })).status).toBe(400);
    expect((await edit(999, { title: 'A better title' })).status).toBe(404);
  });

  test('a code that belongs to another measure is 409, the own code is fine', async () => {
    await add();
    const id = await add({ code: '1.3.1' });
    expect((await edit(id, { code: '1.2.1' })).body.error.code).toBe('CODE_TAKEN');
    expect((await edit(id, { code: '1.3.1' })).status).toBe(200);
  });

  test('a deleted measure is gone', async () => {
    const id = await add();
    expect((await admin.delete(`${ADMIN_URL}/${id}`)).status).toBe(204);
    expect((await visitor.get(`${URL}/${id}`)).status).toBe(404);
    expect((await admin.delete(`${ADMIN_URL}/${id}`)).status).toBe(404);
  });
});

test('demo data: official measures come first, and no sample links to the official document', async () => {
  const demo = makeTestApp({ seed: true });
  const { items } = (await request(demo.app).get(URL)).body;
  expect(items.map((item) => item.code)).toEqual([
    '1.2.1', '1.3.1', '2.3.1', '2.5.1', '3.1.2', '3.1.4', 'SAMPLE-1', 'SAMPLE-2',
  ]);
  for (const { isSample, sourceUrl, status, verifiedAt } of items) {
    expect(sourceUrl.startsWith('https://opcinailidza.ba/')).toBe(!isSample);
    if (['in_progress', 'implemented'].includes(status)) expect(verifiedAt).toMatch(/^\d{4}-\d\d-\d\d$/);
  }
  const found = (await request(demo.app).get(URL).query({ q: 'PREDUZETNISTVO' })).body.items;
  expect(found.map((item) => item.code)).toEqual(['1.3.1']); // "preduzetništvo" in the description
});
