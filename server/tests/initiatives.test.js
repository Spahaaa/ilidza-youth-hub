import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import {
  createInitiativeRow,
  createParticipantRow,
  createUser,
  loginAgent,
  makeTestApp,
} from './helpers.js';

const URL = '/api/initiatives';
const inDays = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
const valid = {
  title: 'Chess tournament',
  description: 'A friendly tournament for everybody who likes chess.',
  location: 'Omladinski centar Ilidža',
  eventDate: inDays(10),
  capacity: 16,
};

let app;
let db;
const users = {};
const as = {}; // logged-in agents: as.emir, as.amina... and as.visitor

beforeAll(async () => {
  ({ app, db } = makeTestApp());
  const people = { emir: 'Emir Kovač', amina: 'Amina Hadžić', dino: 'Dino Begić', sara: 'Sara Omerović' };
  for (const [key, name] of Object.entries(people)) {
    users[key] = createUser(db, { name, email: `${key}@example.test` });
  }
  users.admin = createUser(db, { name: 'Admin Hub', email: 'admin@example.test', role: 'admin' });
  for (const key of Object.keys(users)) as[key] = await loginAgent(app, `${key}@example.test`);
  as.visitor = request(app);
});
beforeEach(() => db.prepare('DELETE FROM initiatives').run()); // participants go with them

// Emir is always the creator here
const add = (options) => createInitiativeRow(db, users.emir.id, options);
const signUp = (id, ...names) => names.forEach((name) => createParticipantRow(db, id, users[name].id));
const open = (who, id) => as[who].get(`${URL}/${id}`);
const detail = async (who, id) => (await open(who, id)).body;
const list = async (who, query) => (await as[who].get(URL).query(query)).body.items.map((item) => item.id);
const act = (who, id, action, body) => as[who].post(`${URL}/${id}/${action}`).send(body);
const moderate = (who, id, action, body) => as[who].post(`/api/admin/initiatives/${id}/${action}`).send(body);
const code = (res) => res.body.error?.code;

describe('visitors', () => {
  test('can list public initiatives and open them, without any rights', async () => {
    const id = add();
    expect(await list('visitor')).toEqual([id]);
    const res = await open('visitor', id);
    expect(res.status).toBe(200);
    expect(res.body.viewer).toEqual({
      isCreator: false,
      isAdmin: false,
      isJoined: false,
      canEdit: false,
      canJoin: false,
      canLeave: false,
      canCancel: false,
      canComplete: false,
    });
  });

  test('get 401 for everything else', async () => {
    const id = add();
    const { visitor } = as;
    const responses = [
      await visitor.get(URL).query({ scope: 'mine' }),
      await visitor.get(URL).query({ scope: 'all' }),
      await visitor.post(URL).send(valid),
      await visitor.patch(`${URL}/${id}`).send(valid),
      await act('visitor', id, 'join'),
      await act('visitor', id, 'leave'),
      await act('visitor', id, 'cancel'),
      await act('visitor', id, 'complete', { attendance: [] }),
      await moderate('visitor', id, 'approve'),
    ];
    expect(responses.map((res) => res.status)).toEqual(Array(9).fill(401));
  });
});

describe('create', () => {
  test('starts as pending and shows the creator what they can do', async () => {
    const res = await as.emir.post(URL).send({ ...valid, status: 'approved', creatorId: users.sara.id });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      ...valid,
      id: expect.any(Number),
      status: 'pending',
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
      completedAt: null,
      creator: { id: users.emir.id, displayName: 'Emir K.' },
      participantCount: 0,
      adminNote: null,
      participants: [],
      attendedCount: null,
      viewer: {
        isCreator: true,
        isAdmin: false,
        isJoined: false,
        canEdit: true,
        canJoin: false,
        canLeave: false,
        canCancel: true,
        canComplete: false,
      },
    });
  });

  test('explains every invalid field', async () => {
    const res = await as.emir
      .post(URL)
      .send({ title: 'Hi', description: 'Too short', location: 'X', eventDate: inDays(-1), capacity: 0 });
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({
      title: { rule: 'length', params: { min: 5, max: 120 } },
      description: { rule: 'length', params: { min: 20, max: 2000 } },
      location: { rule: 'length', params: { min: 2, max: 120 } },
      eventDate: { rule: 'future', params: {} },
      capacity: { rule: 'range', params: { min: 1, max: 500 } },
    });
  });

  test('the capacity is a whole number from 1 to 500, or no limit', async () => {
    const create = (capacity) => as.emir.post(URL).send({ ...valid, capacity });
    for (const capacity of [0, 501, 2.5, '10']) expect((await create(capacity)).status, capacity).toBe(400);
    for (const capacity of [1, 500]) expect((await create(capacity)).body.capacity).toBe(capacity);
    for (const capacity of [null, undefined]) expect((await create(capacity)).body.capacity).toBeNull();
  });

  test('the date must be a real moment, and is saved in UTC', async () => {
    const create = (eventDate) => as.emir.post(URL).send({ ...valid, eventDate });
    for (const date of ['tomorrow', '2099-02-30T10:00:00Z', '2099-05-01', '2099-05-01T10:00']) {
      const res = await create(date);
      expect(res.status, date).toBe(400);
      expect(res.body.error.fields.eventDate.rule, date).toBe('invalid');
    }
    expect((await create(undefined)).body.error.fields.eventDate.rule).toBe('required');
    expect((await create('2099-05-01T18:00:00+02:00')).body.eventDate).toBe('2099-05-01T16:00:00.000Z');
  });
});

describe('who can see an initiative', () => {
  test.each([
    ['pending', 404, 404, 404],
    ['approved', 200, 200, 200],
    ['rejected', 404, 404, 404],
    ['completed', 200, 200, 200],
    ['cancelled', 404, 404, 200],
  ])('%s: visitor %i, stranger %i, somebody who signed up %i', async (status, visitor, stranger, joined) => {
    const id = add({ status });
    if (joined === 200) signUp(id, 'amina');
    expect((await open('visitor', id)).status).toBe(visitor);
    expect((await open('sara', id)).status).toBe(stranger);
    expect((await open('amina', id)).status).toBe(joined);
    expect((await open('emir', id)).status).toBe(200);
    expect((await open('admin', id)).status).toBe(200);
  });

  test('a wrong id is 404', async () => {
    for (const id of ['999', 'abc', '0', '-1']) expect((await open('emir', id)).status, id).toBe(404);
  });

  test('only the creator and the admin see who signed up. Everybody sees how many', async () => {
    const id = add();
    signUp(id, 'amina', 'dino');
    for (const who of ['emir', 'admin']) {
      const { participants, participantCount } = await detail(who, id);
      expect(participantCount).toBe(2);
      expect(participants.map((participant) => participant.user.displayName).sort()).toEqual(['Amina H.', 'Dino B.']);
      expect(participants[0]).toEqual({ user: expect.any(Object), attended: null, joinedAt: expect.any(String) });
    }
    for (const who of ['visitor', 'sara', 'amina']) {
      expect(await detail(who, id), who).toMatchObject({ participants: [], participantCount: 2 });
    }
  });
});

describe('lists', () => {
  test('public order: upcoming, waiting for confirmation, completed', async () => {
    const completedFirst = add({ status: 'completed', eventInDays: -30, completedAt: inDays(-20) });
    const completedLast = add({ status: 'completed', eventInDays: -40, completedAt: inDays(-5) });
    const longAgo = add({ eventInDays: -9 });
    const recent = add({ eventInDays: -2 });
    const later = add({ eventInDays: 20 });
    const soon = add({ eventInDays: 3 });
    for (const status of ['pending', 'rejected', 'cancelled']) add({ status });

    expect(await list('visitor')).toEqual([soon, later, recent, longAgo, completedLast, completedFirst]);
  });

  test('scope=mine has everything I created or joined, newest first', async () => {
    const pending = add({ status: 'pending' });
    const cancelled = add({ status: 'cancelled' });
    const other = add();
    signUp(cancelled, 'amina');
    signUp(other, 'amina');
    expect(await list('emir', { scope: 'mine' })).toEqual([other, cancelled, pending]);
    expect(await list('amina', { scope: 'mine' })).toEqual([other, cancelled]);
    expect(await list('sara', { scope: 'mine' })).toEqual([]);
  });

  test('scope=all is only for the admin and can filter by status', async () => {
    const approved = add();
    const pending = add({ status: 'pending' });
    expect((await as.emir.get(URL).query({ scope: 'all' })).status).toBe(403);
    expect(await list('admin', { scope: 'all' })).toEqual([pending, approved]);
    expect(await list('admin', { scope: 'all', status: 'pending' })).toEqual([pending]);
  });

  test('search works in every scope, and an invalid filter is 400', async () => {
    const chess = add({ title: 'Šahovski turnir' });
    add({ title: 'Something else' });
    for (const query of [{ q: 'SAHOVSKI' }, { q: 'šah', scope: 'mine' }]) {
      expect(await list('emir', query)).toEqual([chess]);
    }
    expect(await list('visitor', { q: '%' })).toEqual([]);
    for (const query of ['scope=everything', 'status=open', `q=${'a'.repeat(101)}`]) {
      expect((await as.admin.get(`${URL}?${query}`)).status, query).toBe(400);
    }
  });
});

describe('edit', () => {
  test('the creator can change some fields while pending, and the rest stays', async () => {
    const { id } = (await as.emir.post(URL).send(valid)).body;
    const edit = (body) => as.emir.patch(`${URL}/${id}`).send(body);

    const res = await edit({ title: 'A better title', status: 'approved' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ...valid, title: 'A better title', status: 'pending' });
    expect((await edit({ capacity: null })).body.capacity).toBeNull();
    expect((await edit({ eventDate: inDays(-1) })).body.error.fields.eventDate.rule).toBe('future');
  });

  test('is refused later and for other people', async () => {
    const approved = add();
    const pending = add({ status: 'pending' });
    const edit = (who, id) => as[who].patch(`${URL}/${id}`).send({ title: 'A better title' });
    expect(code(await edit('emir', approved))).toBe('INVALID_TRANSITION');
    expect((await edit('sara', approved)).status).toBe(403);
    expect((await edit('sara', pending)).status).toBe(404);
    expect((await edit('admin', pending)).status).toBe(403);
  });
});

describe('moderation', () => {
  test('a pending initiative becomes public only after the admin approves it', async () => {
    const id = add({ status: 'pending' });
    expect(await list('visitor')).toEqual([]);
    expect(await list('emir', { scope: 'mine' })).toEqual([id]);
    expect((await moderate('emir', id, 'approve')).status).toBe(403);

    const res = await moderate('admin', id, 'approve');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('approved');
    expect(await list('visitor')).toEqual([id]);
    expect(code(await moderate('admin', id, 'approve'))).toBe('INVALID_TRANSITION');
  });

  test('reject needs a note, which only the creator and the admin can read', async () => {
    const id = add({ status: 'pending' });
    expect((await moderate('admin', id, 'reject', {})).body.error.fields.note.rule).toBe('required');
    const res = await moderate('admin', id, 'reject', { note: 'A safety plan is missing.' });
    expect(res.body.status).toBe('rejected');
    expect((await detail('emir', id)).adminNote).toBe('A safety plan is missing.');
  });

  test.each(['pending', 'approved'])('close works while %s and needs a note', async (status) => {
    const id = add({ status });
    if (status === 'approved') signUp(id, 'amina');
    expect((await moderate('admin', id, 'close', {})).status).toBe(400);
    const res = await moderate('admin', id, 'close', { note: 'The park is closed.' });
    expect(res.body).toMatchObject({ status: 'cancelled', adminNote: 'The park is closed.' });
    if (status === 'approved') {
      expect(await detail('amina', id)).toMatchObject({ status: 'cancelled', adminNote: null });
    }
  });

  test.each(['completed', 'rejected', 'cancelled'])('%s is final', async (status) => {
    const id = add({ status });
    const responses = [
      await moderate('admin', id, 'approve'),
      await moderate('admin', id, 'reject', { note: 'Too late' }),
      await moderate('admin', id, 'close', { note: 'Too late' }),
      await act('emir', id, 'cancel'),
      await act('emir', id, 'complete', { attendance: [] }),
    ];
    expect(responses.map(code)).toEqual(Array(5).fill('INVALID_TRANSITION'));
  });
});

describe('cancel by the creator', () => {
  test.each(['pending', 'approved'])('works while %s', async (status) => {
    const id = add({ status });
    expect((await act('emir', id, 'cancel')).body.status).toBe('cancelled');
  });

  test('is refused for other people', async () => {
    const id = add();
    expect((await act('sara', id, 'cancel')).status).toBe(403);
    expect((await act('admin', id, 'cancel')).status).toBe(403);
  });
});

describe('join and leave', () => {
  test('works, but only once each', async () => {
    const id = add();
    expect((await detail('amina', id)).viewer).toMatchObject({ canJoin: true, canLeave: false });

    const joined = await act('amina', id, 'join');
    expect(joined.status).toBe(200);
    expect(joined.body).toMatchObject({
      participantCount: 1,
      viewer: { isJoined: true, canJoin: false, canLeave: true },
    });
    const again = await act('amina', id, 'join');
    expect([again.status, code(again)]).toEqual([409, 'ALREADY_JOINED']);
    expect(await detail('emir', id)).toMatchObject({
      participantCount: 1,
      participants: [{ user: { id: users.amina.id }, attended: null }],
    });

    expect((await act('amina', id, 'leave')).body).toMatchObject({ participantCount: 0, viewer: { isJoined: false } });
    const notJoined = await act('amina', id, 'leave');
    expect([notJoined.status, code(notJoined)]).toEqual([409, 'NOT_JOINED']);
  });

  test('is not possible for your own initiative', async () => {
    const res = await act('emir', add(), 'join');
    expect([res.status, code(res)]).toEqual([403, 'CANNOT_JOIN_OWN']);
  });

  test('stops when it is full, and opens again when somebody leaves', async () => {
    const id = add({ capacity: 1 });
    await act('amina', id, 'join');
    const full = await act('dino', id, 'join');
    expect([full.status, code(full)]).toEqual([409, 'INITIATIVE_FULL']);
    expect((await detail('dino', id)).viewer.canJoin).toBe(false);
    await act('amina', id, 'leave');
    expect((await act('dino', id, 'join')).status).toBe(200);
  });

  test('is not possible after the event', async () => {
    const id = add({ eventInDays: -1 });
    signUp(id, 'dino');
    const late = await act('amina', id, 'join');
    expect([late.status, code(late)]).toEqual([409, 'EVENT_PASSED']);
    expect(code(await act('dino', id, 'leave'))).toBe('EVENT_PASSED');
    expect((await detail('amina', id)).viewer.canJoin).toBe(false);
    expect((await detail('dino', id)).viewer.canLeave).toBe(false);
  });

  test('is possible only while approved', async () => {
    expect((await act('amina', add({ status: 'pending' }), 'join')).status).toBe(404);
    expect(code(await act('amina', add({ status: 'completed' }), 'join'))).toBe('INVALID_TRANSITION');
    const cancelled = add({ status: 'cancelled' });
    signUp(cancelled, 'amina');
    expect(code(await act('amina', cancelled, 'leave'))).toBe('INVALID_TRANSITION');
  });

  test('an admin can take part like anybody else', async () => {
    expect((await act('admin', add(), 'join')).body.viewer).toMatchObject({ isAdmin: true, isJoined: true });
  });
});

describe('complete', () => {
  test('the creator records who came', async () => {
    const id = add(); // the date doesn't have to be in the past
    signUp(id, 'amina', 'dino', 'sara');
    expect((await detail('emir', id)).viewer.canComplete).toBe(true);

    const res = await act('emir', id, 'complete', {
      attendance: [
        { userId: users.amina.id, attended: true },
        { userId: users.dino.id, attended: false },
      ],
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'completed',
      completedAt: expect.any(String),
      participantCount: 3,
      attendedCount: 1,
      viewer: { canComplete: false, canCancel: false },
    });
    const attended = Object.fromEntries(res.body.participants.map((p) => [p.user.displayName, p.attended]));
    expect(attended).toEqual({ 'Amina H.': true, 'Dino B.': false, 'Sara O.': null }); // Sara wasn't listed
    expect(await detail('visitor', id)).toMatchObject({ attendedCount: 1, participants: [] });
  });

  test('somebody who never signed up is 400, and nothing is saved', async () => {
    const id = add();
    signUp(id, 'amina');
    const res = await act('emir', id, 'complete', {
      attendance: [
        { userId: users.amina.id, attended: true },
        { userId: users.sara.id, attended: true },
      ],
    });
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({ attendance: { rule: 'invalid', params: {} } });
    expect(await detail('emir', id)).toMatchObject({ status: 'approved', participants: [{ attended: null }] });
  });

  test('the list must be there and make sense', async () => {
    const id = add();
    for (const body of [{}, { attendance: 'all' }, { attendance: [{ userId: users.amina.id, attended: 'yes' }] }]) {
      expect((await act('emir', id, 'complete', body)).status).toBe(400);
    }
    expect((await act('emir', id, 'complete', { attendance: [] })).body.attendedCount).toBe(0);
  });

  test.each([true, false])('rejects a repeated attendee without saving when the second value is %s', async (attended) => {
    const id = add();
    signUp(id, 'amina');
    const before = await detail('emir', id);
    const statsBefore = (await request(app).get('/api/stats')).body.initiatives;

    const res = await act('emir', id, 'complete', {
      attendance: [
        { userId: users.amina.id, attended: true },
        { userId: users.amina.id, attended },
      ],
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      fields: { attendance: { rule: 'invalid', params: {} } },
    });
    expect(await detail('emir', id)).toEqual(before);
    expect((await request(app).get('/api/stats')).body.initiatives).toEqual(statsBefore);
  });

  test('completing an initiative twice records attendance and impact only once', async () => {
    const id = add();
    signUp(id, 'amina');
    const before = (await request(app).get('/api/stats')).body.initiatives;
    const complete = (attended) =>
      act('emir', id, 'complete', { attendance: [{ userId: users.amina.id, attended }] });

    const done = await complete(true);
    expect(done.status).toBe(200);
    const replay = await complete(false);
    expect(replay.status).toBe(409);
    expect(code(replay)).toBe('INVALID_TRANSITION');
    expect(await detail('emir', id)).toEqual(done.body);
    expect((await request(app).get('/api/stats')).body.initiatives).toEqual({
      ...before,
      upcoming: before.upcoming - 1,
      completed: before.completed + 1,
      attended: before.attended + 1,
    });
  });

  test('only for the creator and the admin, and only once it is approved', async () => {
    const id = add();
    signUp(id, 'amina');
    const complete = (who, target) => act(who, target, 'complete', { attendance: [] });
    expect((await complete('amina', id)).status).toBe(403);
    expect((await complete('emir', add({ status: 'pending' }))).status).toBe(409);
    expect((await complete('admin', id)).status).toBe(200);
  });
});

test('works with the demo data: search ignores Bosnian letters, and no emails are shown', async () => {
  const demo = makeTestApp({ seed: true });
  const get = async (path) => (await request(demo.app).get(`${URL}${path}`)).body;

  expect((await get('')).items.map((item) => item.title)).toEqual([
    'Free CV workshop for young people',
    'Željeznica River Clean-up',
  ]);
  for (const q of ['zeljeznica', 'ŽELJEZNICA']) {
    const { items } = await get(`?q=${encodeURIComponent(q)}`);
    expect(items.map((item) => item.title)).toEqual(['Željeznica River Clean-up']);
    expect(await get(`/${items[0].id}`)).toMatchObject({ participantCount: 4, attendedCount: 3 });
  }

  const admin = await loginAgent(demo.app, 'admin@demo.test');
  const { items } = (await admin.get(URL).query({ scope: 'all' })).body;
  const details = await Promise.all(items.map((item) => admin.get(`${URL}/${item.id}`)));
  expect(items).toHaveLength(4);
  expect(JSON.stringify([items, details.map((res) => res.body)])).not.toMatch(/@demo\.test|password/);
});
