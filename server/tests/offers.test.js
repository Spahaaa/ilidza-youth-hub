import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { createOfferRow, createRequestRow, createUser, loginAgent, makeTestApp } from './helpers.js';

const URL = '/api/help-requests';

let app;
let db;
const users = {};
const as = {}; // logged-in agents: as.amina, as.emir...

beforeAll(async () => {
  ({ app, db } = makeTestApp());
  const people = { amina: 'Amina Hadžić', emir: 'Emir Kovač', lejla: 'Lejla Mehić', sara: 'Sara Omerović' };
  for (const [key, name] of Object.entries(people)) {
    users[key] = createUser(db, { name, email: `${key}@example.test` });
  }
  users.admin = createUser(db, { name: 'Admin Hub', email: 'admin@example.test', role: 'admin' });
  for (const key of Object.keys(users)) as[key] = await loginAgent(app, `${key}@example.test`);
});
beforeEach(() => db.prepare('DELETE FROM help_requests').run()); // offers go with them

// Amina always asks for help here
const addRequest = (status = 'open') => createRequestRow(db, users.amina.id, { status });
const addOffer = (requestId, who, status) => createOfferRow(db, requestId, users[who].id, status);
const offer = (who, requestId, body) => as[who].post(`${URL}/${requestId}/offers`).send(body);
const decide = (who, offerId, action) => as[who].post(`/api/offers/${offerId}/${action}`);
const review = (offerId, action, who = 'admin') => as[who].post(`/api/admin/offers/${offerId}/${action}`);
const detail = async (who, requestId) => (await as[who].get(`${URL}/${requestId}`)).body;
const complete = (who, requestId, hours) => as[who].post(`${URL}/${requestId}/complete`).send({ hours });
const code = (res) => res.body.error?.code;

test('visitors get 401', async () => {
  const id = addRequest();
  const offerId = addOffer(id, 'emir');
  const visitor = request(app);
  const responses = [
    await visitor.post(`${URL}/${id}/offers`).send({}),
    await visitor.post(`${URL}/${id}/complete`).send({ hours: 1 }),
    await visitor.post(`/api/offers/${offerId}/accept`),
    await visitor.post(`/api/offers/${offerId}/decline`),
    await visitor.post(`/api/offers/${offerId}/withdraw`),
  ];
  expect(responses.map((res) => res.status)).toEqual(Array(5).fill(401));
});

describe('offering help', () => {
  test('creates a pending offer and raises the offer count', async () => {
    const id = addRequest();
    const res = await offer('emir', id, { message: '  I can help on Saturday.  ' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(Number),
      requestId: id,
      volunteer: { id: users.emir.id, displayName: 'Emir K.' },
      message: 'I can help on Saturday.',
      status: 'pending',
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
    expect((await detail('amina', id)).offerCount).toBe(1);
  });

  test('the message is optional, but not longer than 500 characters', async () => {
    const id = addRequest();
    const tooLong = await offer('emir', id, { message: 'a'.repeat(501) });
    expect(tooLong.status).toBe(400);
    expect(tooLong.body.error.fields.message).toEqual({ rule: 'length', params: { min: 0, max: 500 } });
    const empty = await offer('emir', id);
    expect(empty.status).toBe(201);
    expect(empty.body.message).toBe('');
  });

  test('is not possible on your own request', async () => {
    const res = await offer('amina', addRequest(), {});
    expect(res.status).toBe(403);
    expect(code(res)).toBe('CANNOT_OFFER_OWN_REQUEST');
  });

  test.each(['pending', 'chosen', 'accepted', 'declined'])('is not possible again after a %s offer', async (status) => {
    const id = addRequest();
    addOffer(id, 'emir', status);
    const res = await offer('emir', id, {});
    expect(res.status).toBe(409);
    expect(code(res)).toBe('ALREADY_OFFERED');
  });

  test('is possible only while the request is open', async () => {
    expect((await offer('emir', addRequest('pending'), {})).status).toBe(404);
    expect((await offer('emir', addRequest('matched'), {})).status).toBe(404);

    const matched = addRequest('matched'); // Emir can see this one, because he once made an offer
    addOffer(matched, 'emir', 'withdrawn');
    const res = await offer('emir', matched, {});
    expect(res.status).toBe(409);
    expect(code(res)).toBe('INVALID_TRANSITION');
    expect((await offer('emir', 9999, {})).status).toBe(404);
  });

  test('an admin can volunteer like anybody else', async () => {
    const id = addRequest();
    expect((await offer('admin', id, {})).status).toBe(201);
    expect((await detail('admin', id)).viewer.canOffer).toBe(false);
  });
});

describe('withdrawing', () => {
  test('works, and offering again brings back the same offer', async () => {
    const id = addRequest();
    const first = (await offer('emir', id, { message: 'First message' })).body;
    const withdrawn = await decide('emir', first.id, 'withdraw');
    expect(withdrawn.status).toBe(200);
    expect(withdrawn.body.status).toBe('withdrawn');
    expect((await detail('emir', id)).offerCount).toBe(0);

    const second = await offer('emir', id, { message: 'Second message' });
    expect(second.status).toBe(201);
    expect(second.body).toMatchObject({ id: first.id, status: 'pending', message: 'Second message' });
  });

  test('is only for the volunteer, and only until the match is confirmed', async () => {
    const id = addRequest();
    const offerId = addOffer(id, 'emir');
    expect((await decide('lejla', offerId, 'withdraw')).status).toBe(403);
    expect((await decide('amina', offerId, 'withdraw')).status).toBe(403);
    await decide('amina', offerId, 'accept');
    await review(offerId, 'approve');
    expect((await decide('emir', offerId, 'withdraw')).status).toBe(409);
    expect((await decide('lejla', offerId, 'withdraw')).status).toBe(404); // not visible anymore
  });
});

describe('choosing a volunteer', () => {
  test('the owner sees every offer, a volunteer only their own', async () => {
    const id = addRequest();
    addOffer(id, 'emir');
    addOffer(id, 'lejla');
    expect((await detail('amina', id)).offers).toHaveLength(2);
    const forEmir = await detail('emir', id);
    expect(forEmir.offers).toEqual([]);
    expect(forEmir.viewer.myOffer.volunteer.displayName).toBe('Emir K.');
    expect(JSON.stringify(forEmir)).not.toContain('Lejla');
  });

  test('the newest activity comes first, also when an offer was sent again', async () => {
    const id = addRequest();
    const emirs = addOffer(id, 'emir', 'withdrawn');
    const lejlas = addOffer(id, 'lejla');
    const setTime = db.prepare('UPDATE volunteer_offers SET created_at = ?, updated_at = ? WHERE id = ?');
    setTime.run('2026-01-01T10:00:00.000Z', '2026-01-01T10:00:00.000Z', emirs);
    setTime.run('2026-01-02T10:00:00.000Z', '2026-01-02T10:00:00.000Z', lejlas);
    await offer('emir', id, { message: 'I have time after all.' });
    expect((await detail('amina', id)).offers.map((o) => o.id)).toEqual([emirs, lejlas]);
  });

  test('accepting only chooses the volunteer: nothing is matched before an admin confirms', async () => {
    const id = addRequest();
    const emirs = addOffer(id, 'emir');
    const lejlas = addOffer(id, 'lejla');
    const res = await decide('amina', emirs, 'accept');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'open',
      awaitsMatch: true,
      matchedVolunteer: null,
      offerCount: 2,
      viewer: { canReadChat: false, canWriteChat: false },
    });
    expect((await as.emir.get(`${URL}/${id}/messages`)).status).toBe(403);
    expect((await detail('lejla', id)).viewer.myOffer.status).toBe('pending');
    // one at a time
    expect((await decide('amina', emirs, 'accept')).status).toBe(409);
    expect((await decide('amina', lejlas, 'accept')).status).toBe(409);
  });

  test('the owner can change their mind, and the chosen volunteer can withdraw', async () => {
    const id = addRequest();
    const emirs = addOffer(id, 'emir');
    const lejlas = addOffer(id, 'lejla');
    await decide('amina', emirs, 'accept');
    expect((await decide('amina', emirs, 'decline')).body.status).toBe('declined');
    expect((await decide('amina', lejlas, 'accept')).status).toBe(200);
    expect((await decide('lejla', lejlas, 'withdraw')).body.status).toBe('withdrawn');
    expect(await detail('amina', id)).toMatchObject({ status: 'open', awaitsMatch: false });
    expect((await review(lejlas, 'approve')).status).toBe(409);
  });

  test('cancelling the request also declines the chosen volunteer', async () => {
    const id = addRequest();
    const emirs = addOffer(id, 'emir');
    await decide('amina', emirs, 'accept');
    const res = await as.amina.post(`${URL}/${id}/cancel`);
    expect(res.body).toMatchObject({ status: 'cancelled', offers: [{ status: 'declined' }] });
    expect((await review(emirs, 'approve')).status).toBe(409);
  });
});

describe('confirming a match', () => {
  test('only an admin can do it, and only for a chosen volunteer', async () => {
    const offerId = addOffer(addRequest(), 'emir');
    expect((await review(offerId, 'approve')).status).toBe(409);
    expect((await review(offerId, 'reject')).status).toBe(409);
    await decide('amina', offerId, 'accept');
    for (const who of ['amina', 'emir', 'lejla']) {
      expect((await review(offerId, 'approve', who)).status, who).toBe(403);
      expect((await review(offerId, 'reject', who)).status, who).toBe(403);
      expect((await as[who].get('/api/admin/matches')).status, who).toBe(403);
    }
    expect((await request(app).post(`/api/admin/offers/${offerId}/approve`)).status).toBe(401);
    expect((await review(9999, 'approve')).status).toBe(404);
  });

  test('the admin sees who would help whom', async () => {
    const id = addRequest();
    const offerId = addOffer(id, 'emir');
    addOffer(id, 'lejla');
    await decide('amina', offerId, 'accept');
    const { items } = (await as.admin.get('/api/admin/matches')).body;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: offerId,
      requestId: id,
      status: 'chosen',
      requestTitle: 'Help with math homework',
      requester: { displayName: 'Amina H.' },
      volunteer: { displayName: 'Emir K.' },
    });
    await review(offerId, 'approve');
    expect((await as.admin.get('/api/admin/matches')).body.items).toEqual([]);
  });

  test('refusing keeps the request open for somebody else', async () => {
    const id = addRequest();
    const emirs = addOffer(id, 'emir');
    const lejlas = addOffer(id, 'lejla');
    await decide('amina', emirs, 'accept');
    const res = await review(emirs, 'reject');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'open', awaitsMatch: false, matchedVolunteer: null });
    await decide('amina', lejlas, 'accept');
    expect((await review(lejlas, 'approve')).body.matchedVolunteer.displayName).toBe('Lejla M.');
  });

  test('confirming matches the request and declines the others', async () => {
    const id = addRequest();
    const emirs = addOffer(id, 'emir');
    const lejlas = addOffer(id, 'lejla');
    addOffer(id, 'sara', 'withdrawn');

    await decide('amina', emirs, 'accept');
    const res = await review(emirs, 'approve');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'matched',
      matchedVolunteer: { id: users.emir.id, displayName: 'Emir K.' },
      offerCount: 1,
    });
    const statusOf = Object.fromEntries(res.body.offers.map((o) => [o.volunteer.displayName, o.status]));
    expect(statusOf).toEqual({ 'Emir K.': 'accepted', 'Lejla M.': 'declined', 'Sara O.': 'withdrawn' });

    const again = await decide('amina', lejlas, 'accept');
    expect(again.status).toBe(409);
    expect(code(again)).toBe('INVALID_TRANSITION');
  });

  test('if one step of confirming fails, nothing is saved', async () => {
    const id = addRequest();
    const offerId = addOffer(id, 'emir', 'chosen');
    db.exec(`CREATE TEMP TRIGGER fail_match BEFORE UPDATE ON help_requests
             BEGIN SELECT RAISE(ABORT, 'test failure'); END`);
    const log = console.error;
    console.error = () => {}; // the server logs the 500 on purpose
    const res = await review(offerId, 'approve');
    console.error = log;
    db.exec('DROP TRIGGER fail_match');

    expect(res.status).toBe(500);
    expect(await detail('amina', id)).toMatchObject({ status: 'open', offers: [{ status: 'chosen' }] });
  });

  test('only the owner can accept or decline', async () => {
    const id = addRequest();
    const offerId = addOffer(id, 'emir');
    for (const who of ['emir', 'lejla', 'admin']) {
      expect((await decide(who, offerId, 'accept')).status, who).toBe(403);
      expect((await decide(who, offerId, 'decline')).status, who).toBe(403);
    }
    expect((await decide('amina', 9999, 'accept')).status).toBe(404);
    expect((await decide('amina', 'abc', 'accept')).status).toBe(404);
  });

  test('declining keeps the request open, and is final for that volunteer', async () => {
    const id = addRequest();
    const offerId = addOffer(id, 'emir');
    const res = await decide('amina', offerId, 'decline');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('declined');
    expect((await detail('amina', id)).status).toBe('open');
    expect((await decide('amina', offerId, 'accept')).status).toBe(409);
    expect(code(await offer('emir', id, {}))).toBe('ALREADY_OFFERED');
  });

  test('a withdrawn offer cannot be accepted', async () => {
    const offerId = addOffer(addRequest(), 'emir', 'withdrawn');
    expect((await decide('amina', offerId, 'accept')).status).toBe(409);
  });
});

describe('completing', () => {
  function addMatched() {
    const id = addRequest('matched');
    addOffer(id, 'emir', 'accepted');
    return id;
  }

  test('the owner confirms it with the hours', async () => {
    const id = addMatched();
    expect((await detail('amina', id)).viewer.canComplete).toBe(true);
    const res = await complete('amina', id, 2.5);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'completed', hours: 2.5, completedAt: expect.any(String) });
    expect(res.body.viewer.canComplete).toBe(false);
    expect((await complete('amina', id, 1)).status).toBe(409);
  });

  test('an admin can do it, the volunteer and strangers cannot', async () => {
    const id = addMatched();
    expect((await complete('emir', id, 1)).status).toBe(403);
    expect((await complete('lejla', id, 1)).status).toBe(404);
    expect((await complete('admin', id, 1)).status).toBe(200);
  });

  test('the hours must be 0.5 to 100 in steps of 0.5', async () => {
    const id = addMatched();
    const ruleFor = async (hours) => (await complete('amina', id, hours)).body.error.fields.hours.rule;
    expect(await ruleFor(0)).toBe('range');
    expect(await ruleFor(0.3)).toBe('range');
    expect(await ruleFor(101)).toBe('range');
    expect(await ruleFor(1.3)).toBe('step');
    expect(await ruleFor('2')).toBe('invalid');
    expect(await ruleFor(undefined)).toBe('required');
    expect((await detail('amina', id)).status).toBe('matched');
  });

  test('is possible only after a match', async () => {
    expect((await complete('amina', addRequest('open'), 1)).status).toBe(409);
    expect((await complete('amina', addRequest('pending'), 1)).status).toBe(409);
  });
});

describe('cancelling a matched request', () => {
  test('keeps the accepted offer, and the volunteer can still open it', async () => {
    const id = addRequest();
    const offerId = addOffer(id, 'emir');
    await decide('amina', offerId, 'accept');
    await review(offerId, 'approve');
    const res = await as.amina.post(`${URL}/${id}/cancel`);
    expect(res.body).toMatchObject({ status: 'cancelled', offers: [{ status: 'accepted' }] });
    expect(await detail('emir', id)).toMatchObject({ status: 'cancelled', viewer: { isMatchedVolunteer: true } });
  });
});

test('scope=volunteering lists the requests I offered on, with my offer', async () => {
  const matched = addRequest('matched');
  addOffer(matched, 'emir', 'accepted');
  const open = addRequest();
  addOffer(open, 'emir', 'withdrawn');
  addOffer(open, 'lejla');
  addRequest(); // nobody offered here

  const { items } = (await as.emir.get(`${URL}?scope=volunteering`)).body;
  expect(items.map((item) => [item.id, item.myOffer.status])).toEqual([
    [open, 'withdrawn'],
    [matched, 'accepted'],
  ]);
  expect(items[0].myOffer.volunteer.id).toBe(users.emir.id);
  expect((await as.sara.get(`${URL}?scope=volunteering`)).body.items).toEqual([]);
  expect((await as.emir.get(URL)).body.items.every((item) => item.myOffer === null)).toBe(true);
});

test('the full story, using only the API', async () => {
  const created = await as.amina.post(URL).send({
    title: 'Help with my CV',
    category: 'cv_career',
    description: 'I need somebody to look at my first CV.',
  });
  const { id } = created.body;
  expect((await offer('emir', id, {})).status).toBe(404); // nobody sees it before approval

  await as.admin.post(`/api/admin/help-requests/${id}/approve`);
  const emirs = (await offer('emir', id, { message: 'I can do it today.' })).body;
  await offer('lejla', id, { message: 'I have time tomorrow.' });
  expect((await detail('amina', id)).offerCount).toBe(2);

  await decide('amina', emirs.id, 'accept');
  await review(emirs.id, 'approve');
  expect((await detail('lejla', id)).viewer.myOffer.status).toBe('declined');
  expect((await as.sara.get(URL)).body.items).toEqual([]); // no longer on the board

  const done = (await complete('amina', id, 2)).body;
  expect(done).toMatchObject({ status: 'completed', hours: 2 });
  expect(done.matchedVolunteer.displayName).toBe('Emir K.');
  expect((await detail('emir', id)).status).toBe('completed');
});
