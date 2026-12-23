import request from 'supertest';
import { beforeEach, describe, expect, test } from 'vitest';
import {
  createInitiativeRow,
  createOfferRow,
  createParticipantRow,
  createRequestRow,
  createUser,
  loginAgent,
  makeTestApp,
} from './helpers.js';

const getStats = async (app) => (await request(app).get('/api/stats')).body;

describe('with the demo data', () => {
  test('the numbers are the ones from the plan (A10)', async () => {
    const { app } = makeTestApp({ seed: true });
    const res = await request(app).get('/api/stats'); // without logging in
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      help: { total: 5, open: 2, matched: 1, completed: 2, volunteerHours: 5, activeVolunteers: 2, offers: 4 },
      initiatives: { total: 2, upcoming: 1, completed: 1, participants: 7, attended: 3 },
      strategy: {
        total: 8,
        byStatus: { not_verified: 1, planned: 5, in_progress: 1, implemented: 1 },
        sampleCount: 2,
      },
      generatedAt: expect.any(String),
    });
  });

  test('contain nothing about people', async () => {
    const { app, db } = makeTestApp({ seed: true });
    const text = JSON.stringify(await getStats(app));
    expect(text).not.toMatch(/"(id|email|name|displayName)"/);
    for (const { name, email } of db.prepare('SELECT name, email FROM users').all()) {
      expect(text).not.toContain(name.split(' ')[0]);
      expect(text).not.toContain(email);
    }
  });

  test('grow when a request is completed through the API', async () => {
    const { app } = makeTestApp({ seed: true });
    const before = (await getStats(app)).help;
    const [amina, emir, admin] = await Promise.all(
      ['amina', 'emir', 'admin'].map((name) => loginAgent(app, `${name}@demo.test`)),
    );
    const { id } = (
      await amina.post('/api/help-requests').send({
        title: 'Job interview',
        category: 'interview',
        description: 'I would like to practise for an interview.',
      })
    ).body;
    expect((await getStats(app)).help).toEqual(before); // pending doesn't count

    await admin.post(`/api/admin/help-requests/${id}/approve`);
    const offer = (await emir.post(`/api/help-requests/${id}/offers`).send({})).body;
    const duplicate = await emir.post(`/api/help-requests/${id}/offers`).send({});
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('ALREADY_OFFERED');
    await amina.post(`/api/offers/${offer.id}/accept`);
    await admin.post(`/api/admin/offers/${offer.id}/approve`);
    const path = `/api/help-requests/${id}/complete`;
    const completed = await amina.post(path).send({ hours: 2 });
    expect(completed.status).toBe(200);
    const replay = await amina.post(path).send({ hours: 9 });
    expect(replay.status).toBe(409);
    expect(replay.body.error.code).toBe('INVALID_TRANSITION');
    const saved = await amina.get(`/api/help-requests/${id}`);
    expect(saved.body).toMatchObject({ status: 'completed', hours: 2, completedAt: completed.body.completedAt });

    expect((await getStats(app)).help).toEqual({
      ...before,
      total: before.total + 1,
      completed: before.completed + 1,
      volunteerHours: before.volunteerHours + 2,
      offers: before.offers + 1,
    });
  });
});

describe('what counts', () => {
  let app;
  let db;
  let owner;
  let volunteer;
  beforeEach(() => {
    ({ app, db } = makeTestApp());
    owner = createUser(db, { email: 'owner@example.test' }).id;
    volunteer = createUser(db, { email: 'volunteer@example.test' }).id;
  });

  test('an empty database gives zeros, not null', async () => {
    const { help, initiatives, strategy } = await getStats(app);
    const numbers = [help, initiatives, strategy.byStatus].flatMap(Object.values);
    expect(numbers).toEqual(Array(16).fill(0));
    expect([strategy.total, strategy.sampleCount]).toEqual([0, 0]);
  });

  test('pending, rejected and cancelled requests do not', async () => {
    for (const status of ['pending', 'rejected', 'cancelled']) createRequestRow(db, owner, { status });
    expect((await getStats(app)).help.total).toBe(0);
  });

  test('a volunteer counts once, and not if the only match was cancelled', async () => {
    const cancelled = createRequestRow(db, owner, { status: 'cancelled' });
    createOfferRow(db, cancelled, volunteer, 'accepted');
    expect((await getStats(app)).help.activeVolunteers).toBe(0);

    for (const status of ['matched', 'completed']) {
      createOfferRow(db, createRequestRow(db, owner, { status }), volunteer, 'accepted');
    }
    createOfferRow(db, createRequestRow(db, volunteer), owner, 'pending'); // only offered so far
    expect((await getStats(app)).help.activeVolunteers).toBe(1);
  });

  test('withdrawn offers do not', async () => {
    for (const status of ['pending', 'declined', 'withdrawn']) {
      createOfferRow(db, createRequestRow(db, owner), volunteer, status);
    }
    expect((await getStats(app)).help.offers).toBe(2);
  });

  test('only public initiatives, and only future ones as upcoming', async () => {
    createInitiativeRow(db, owner);
    createInitiativeRow(db, owner, { eventInDays: -2 });
    const cancelled = createInitiativeRow(db, owner, { status: 'cancelled' });
    createInitiativeRow(db, owner, { status: 'pending' });
    createParticipantRow(db, cancelled, volunteer);
    expect((await getStats(app)).initiatives).toEqual({
      total: 2,
      upcoming: 1,
      completed: 0,
      participants: 0,
      attended: 0,
    });
  });
});
