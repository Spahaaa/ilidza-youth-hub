import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { createOfferRow, createRequestRow, createUser, loginAgent, makeTestApp } from './helpers.js';

const URL = '/api/help-requests';
const valid = {
  title: 'Help with my CV',
  category: 'cv_career',
  description: 'I need feedback on my first CV before Friday.',
};

let app;
let db;
let ownerUser;
let otherUser;
let owner; // logged in as the person asking for help
let other; // logged in as somebody else
let admin;

beforeAll(async () => {
  ({ app, db } = makeTestApp());
  ownerUser = createUser(db, { name: 'Amina Hadžić', email: 'owner@example.test' });
  otherUser = createUser(db, { name: 'Emir Kovač', email: 'other@example.test' });
  createUser(db, { name: 'Admin Hub', email: 'admin@example.test', role: 'admin' });
  owner = await loginAgent(app, 'owner@example.test');
  other = await loginAgent(app, 'other@example.test');
  admin = await loginAgent(app, 'admin@example.test');
});
beforeEach(() => db.prepare('DELETE FROM help_requests').run());

const addRequest = (options) => createRequestRow(db, ownerUser.id, options);
const errorCode = (res) => res.body.error?.code;
const ids = (res) => res.body.items.map((item) => item.id);

test('visitors get 401 everywhere', async () => {
  const id = addRequest();
  const visitor = request(app);
  const responses = [
    await visitor.get(URL),
    await visitor.post(URL).send(valid),
    await visitor.get(`${URL}/${id}`),
    await visitor.patch(`${URL}/${id}`).send(valid),
    await visitor.post(`${URL}/${id}/cancel`),
    await visitor.post(`/api/admin/help-requests/${id}/approve`),
  ];
  expect(responses.map((res) => res.status)).toEqual(Array(6).fill(401));
});

describe('create', () => {
  test('starts as pending and shows the owner what they can do', async () => {
    const res = await owner.post(URL).send({ ...valid, title: '  Help with my CV  ' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(Number),
      ...valid,
      status: 'pending',
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
      completedAt: null,
      hours: null,
      thankYou: null,
      isAnonymous: false,
      askedVolunteer: null,
      adminNote: null,
      requester: { id: ownerUser.id, displayName: 'Amina H.' },
      offerCount: 0,
      awaitsMatch: false,
      myOffer: null,
      matchedVolunteer: null,
      offers: [],
      viewer: {
        isOwner: true,
        isAdmin: false,
        isMatchedVolunteer: false,
        myOffer: null,
        canEdit: true,
        canCancel: true,
        canOffer: false,
        canComplete: false,
        canReadChat: false,
        canWriteChat: false,
      },
    });
  });

  test('explains every invalid field', async () => {
    const res = await owner.post(URL).send({ title: 'Hi', category: 'cooking', description: 'Too short' });
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({
      title: { rule: 'length', params: { min: 5, max: 120 } },
      category: { rule: 'enum', params: {} },
      description: { rule: 'length', params: { min: 20, max: 2000 } },
    });
  });

  test('ignores fields the client may not set', async () => {
    const res = await owner
      .post(URL)
      .send({ ...valid, status: 'open', requesterId: otherUser.id, hours: 50, adminNote: 'ok' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ status: 'pending', hours: null, adminNote: null });
    expect(res.body.requester.id).toBe(ownerUser.id);
  });
});

describe('who can see a request', () => {
  test('a pending request is only for the owner and the admin', async () => {
    const id = addRequest({ status: 'pending' });
    expect(ids(await other.get(URL))).toEqual([]);
    expect(ids(await owner.get(URL))).toEqual([]);
    expect(ids(await owner.get(`${URL}?scope=mine`))).toEqual([id]);
    expect(ids(await other.get(`${URL}?scope=mine`))).toEqual([]);

    const hidden = await other.get(`${URL}/${id}`);
    expect(hidden.status).toBe(404);
    expect(errorCode(hidden)).toBe('NOT_FOUND');
    expect((await owner.get(`${URL}/${id}`)).status).toBe(200);
    expect((await admin.get(`${URL}/${id}`)).status).toBe(200);
  });

  test.each([
    ['pending', 404, 404],
    ['open', 200, 200],
    ['matched', 404, 200],
    ['completed', 404, 200],
    ['rejected', 404, 404],
    ['cancelled', 404, 200],
  ])('%s: stranger gets %i, somebody with an offer gets %i', async (status, stranger, withOffer) => {
    const id = addRequest({ status });
    expect((await other.get(`${URL}/${id}`)).status).toBe(stranger);
    createOfferRow(db, id, otherUser.id, 'declined');
    expect((await other.get(`${URL}/${id}`)).status).toBe(withOffer);
    expect((await owner.get(`${URL}/${id}`)).status).toBe(200);
  });

  test('a wrong id is 404', async () => {
    for (const id of ['999', 'abc', '0', '-1', '1.5', '1e3', '99999999999999999999', '%ZZ']) {
      expect((await owner.get(`${URL}/${id}`)).status, id).toBe(404);
    }
  });

  test('offers and the matched volunteer are shown only to the right people', async () => {
    const id = addRequest({ status: 'matched' });
    const volunteer = createUser(db, { name: 'Lejla Mehić', email: `lejla${id}@example.test` });
    createOfferRow(db, id, volunteer.id, 'accepted');
    createOfferRow(db, id, otherUser.id, 'declined');
    const lejla = { id: volunteer.id, displayName: 'Lejla M.' };

    const forOwner = (await owner.get(`${URL}/${id}`)).body;
    expect(forOwner.offers).toHaveLength(2);
    expect(forOwner).toMatchObject({ matchedVolunteer: lejla, offerCount: 1 });

    const forDeclined = (await other.get(`${URL}/${id}`)).body;
    expect(forDeclined).toMatchObject({ offers: [], matchedVolunteer: null });
    expect(forDeclined.viewer.myOffer.status).toBe('declined');
    expect(JSON.stringify(forDeclined)).not.toContain('Lejla');

    const volunteerAgent = await loginAgent(app, volunteer.email);
    const forVolunteer = (await volunteerAgent.get(`${URL}/${id}`)).body;
    expect(forVolunteer).toMatchObject({ offers: [], matchedVolunteer: lejla });
    expect(forVolunteer.viewer.isMatchedVolunteer).toBe(true);
  });
});

describe('lists', () => {
  test('the board shows open requests from everyone, newest first', async () => {
    const first = addRequest();
    const second = createRequestRow(db, otherUser.id);
    addRequest({ status: 'matched' });
    addRequest({ status: 'rejected' });
    expect(ids(await other.get(URL))).toEqual([second, first]);
  });

  test('scope=all is only for the admin and can filter by status', async () => {
    const open = addRequest();
    const rejected = addRequest({ status: 'rejected' });
    const refused = await owner.get(`${URL}?scope=all`);
    expect(refused.status).toBe(403);
    expect(errorCode(refused)).toBe('FORBIDDEN');
    expect(ids(await admin.get(`${URL}?scope=all`))).toEqual([rejected, open]);
    expect(ids(await admin.get(`${URL}?scope=all&status=rejected`))).toEqual([rejected]);
  });

  test('category filter', async () => {
    addRequest({ category: 'tutoring' });
    const interview = addRequest({ category: 'interview' });
    expect(ids(await other.get(`${URL}?category=interview`))).toEqual([interview]);
  });

  test('search ignores case and Bosnian letters, and looks in title and description', async () => {
    const id = addRequest({ title: 'Učenje engleskog', description: 'Vježbamo svake srijede u školi.' });
    addRequest({ title: 'Something else' });
    for (const q of ['učenje', 'UČENJE', 'ucenje', 'skoli', 'ŠKOLI', ' engleskog ']) {
      expect(ids(await other.get(URL).query({ q })), q).toEqual([id]);
    }
    expect(ids(await other.get(URL).query({ q: 'matematika' }))).toEqual([]);
  });

  test('search treats % and _ as ordinary characters, and SQL as text', async () => {
    const percent = addRequest({ title: 'I understand 50% of it' });
    addRequest({ title: 'No special characters' });
    expect(ids(await other.get(URL).query({ q: '%' }))).toEqual([percent]);
    expect(ids(await other.get(URL).query({ q: '_' }))).toEqual([]);
    expect(ids(await other.get(URL).query({ q: "' OR 1=1 --" }))).toEqual([]);
  });

  test('an invalid filter is 400', async () => {
    for (const query of ['scope=everything', 'category=cooking', `q=${'a'.repeat(101)}`, 'q=a&q=b']) {
      expect((await owner.get(`${URL}?${query}`)).status, query).toBe(400);
    }
  });
});

describe('edit', () => {
  test('the owner can change some or all fields while pending', async () => {
    const id = addRequest({ status: 'pending', category: 'tutoring' });
    const res = await owner.patch(`${URL}/${id}`).send({ title: 'A better title', status: 'open' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: 'A better title', category: 'tutoring', status: 'pending' });
  });

  test('is refused once the request is open, for strangers, and with bad data', async () => {
    const open = addRequest();
    const pending = addRequest({ status: 'pending' });

    const tooLate = await owner.patch(`${URL}/${open}`).send(valid);
    expect(tooLate.status).toBe(409);
    expect(errorCode(tooLate)).toBe('INVALID_TRANSITION');
    expect((await other.patch(`${URL}/${open}`).send(valid)).status).toBe(403);
    expect((await admin.patch(`${URL}/${pending}`).send(valid)).status).toBe(403);
    expect((await other.patch(`${URL}/${pending}`).send(valid)).status).toBe(404);
    expect((await owner.patch(`${URL}/${pending}`).send({ title: 'Hi' })).status).toBe(400);
  });
});

test('a text of invisible characters counts as empty', async () => {
  const invisible = '\u200b\u200b \ufeff\u00ad'.repeat(10);
  const res = await owner.post(URL).send({ ...valid, title: invisible, description: invisible });
  expect(res.status).toBe(400);
  expect(Object.keys(res.body.error.fields)).toEqual(['title', 'description']);
  // Inside a visible text they are fine: this emoji is three characters joined by one of them.
  const family = 'Help for a family 👨\u200d👩\u200d👧';
  expect((await owner.post(URL).send({ ...valid, title: family })).body.title).toBe(family);
});

test('an edit without changes keeps the time of the last change', async () => {
  const id = addRequest({ status: 'pending' });
  db.prepare("UPDATE help_requests SET updated_at = '2026-01-01T00:00:00.000Z' WHERE id = ?").run(id);
  const res = await owner.patch(`${URL}/${id}`).send({});
  expect(res.status).toBe(200);
  expect(res.body.updatedAt).toBe('2026-01-01T00:00:00.000Z');
});

describe('cancel by the owner', () => {
  test.each(['pending', 'open', 'matched'])('works while %s, but only once', async (status) => {
    const id = addRequest({ status });
    const res = await owner.post(`${URL}/${id}/cancel`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');
    expect((await owner.post(`${URL}/${id}/cancel`)).status).toBe(409);
  });

  test('is refused for other people', async () => {
    const id = addRequest();
    expect((await other.post(`${URL}/${id}/cancel`)).status).toBe(403);
    expect((await admin.post(`${URL}/${id}/cancel`)).status).toBe(403);
  });

  test('declines waiting offers', async () => {
    const id = addRequest();
    createOfferRow(db, id, otherUser.id);
    const res = await owner.post(`${URL}/${id}/cancel`);
    expect(res.body.offers.map((offer) => offer.status)).toEqual(['declined']);
  });
});

describe('moderation', () => {
  const moderate = (agent, id, action, body) =>
    agent.post(`/api/admin/help-requests/${id}/${action}`).send(body);

  test('approve puts the request on the board', async () => {
    const id = addRequest({ status: 'pending' });
    expect((await moderate(owner, id, 'approve')).status).toBe(403);

    const res = await moderate(admin, id, 'approve');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('open');
    expect(ids(await other.get(URL))).toEqual([id]);

    const again = await moderate(admin, id, 'approve');
    expect(again.status).toBe(409);
    expect(errorCode(again)).toBe('INVALID_TRANSITION');
  });

  test('reject needs a note, which the owner can read', async () => {
    const id = addRequest({ status: 'pending' });
    const withoutNote = await moderate(admin, id, 'reject', {});
    expect(withoutNote.status).toBe(400);
    expect(withoutNote.body.error.fields.note.rule).toBe('required');

    const res = await moderate(admin, id, 'reject', { note: 'Please add more details.' });
    expect(res.body.status).toBe('rejected');
    const seenByOwner = (await owner.get(`${URL}/${id}`)).body;
    expect(seenByOwner.adminNote).toBe('Please add more details.');
    expect((await owner.post(`${URL}/${id}/cancel`)).status).toBe(409);
  });

  test.each(['pending', 'open', 'matched'])('close works while %s', async (status) => {
    const id = addRequest({ status });
    const res = await moderate(admin, id, 'close', { note: 'Closed by the admin.' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'cancelled', adminNote: 'Closed by the admin.' });
  });

  test('close declines waiting offers, keeps the accepted one and hides the note from volunteers', async () => {
    const id = addRequest({ status: 'matched' });
    createOfferRow(db, id, otherUser.id, 'accepted');
    const waiting = createUser(db, { email: `waiting${id}@example.test` });
    createOfferRow(db, id, waiting.id, 'pending');

    const res = await moderate(admin, id, 'close', { note: 'Closed by the admin.' });
    expect(res.body.offers.map((offer) => offer.status).sort()).toEqual(['accepted', 'declined']);
    expect((await other.get(`${URL}/${id}`)).body.adminNote).toBeNull();
  });

  test.each(['completed', 'rejected', 'cancelled'])('%s is final', async (status) => {
    const id = addRequest({ status });
    expect((await moderate(admin, id, 'approve')).status).toBe(409);
    expect((await moderate(admin, id, 'reject', { note: 'Too late' })).status).toBe(409);
    expect((await moderate(admin, id, 'close', { note: 'Too late' })).status).toBe(409);
    expect((await owner.post(`${URL}/${id}/cancel`)).status).toBe(409);
  });

  test('an unknown request is 404', async () => {
    expect((await moderate(admin, 999, 'approve')).status).toBe(404);
    expect((await moderate(admin, 'abc', 'approve')).status).toBe(404);
  });
});

test('viewer flags for somebody else on an open request', async () => {
  const id = addRequest();
  const flags = async () => (await other.get(`${URL}/${id}`)).body.viewer;
  expect(await flags()).toMatchObject({ isOwner: false, canOffer: true, canEdit: false, canCancel: false });

  createOfferRow(db, id, otherUser.id, 'pending');
  expect(await flags()).toMatchObject({ canOffer: false });
  db.prepare("UPDATE volunteer_offers SET status = 'withdrawn' WHERE request_id = ?").run(id);
  expect(await flags()).toMatchObject({ canOffer: true });
});

test('an admin has normal rights on their own request', async () => {
  const { body } = await admin.post(URL).send(valid);
  expect(body.viewer).toMatchObject({ isOwner: true, isAdmin: true, canEdit: true, canCancel: true });
  expect((await admin.post(`${URL}/${body.id}/cancel`)).body.status).toBe('cancelled');
});

test('works with the demo data and never shows emails or password hashes', async () => {
  const demo = makeTestApp({ seed: true });
  const sara = await loginAgent(demo.app, 'sara@demo.test');
  const demoAdmin = await loginAgent(demo.app, 'admin@demo.test');

  const board = await sara.get(URL);
  expect(board.body.items.map((item) => [item.title, item.offerCount])).toEqual([
    ['Help with my CV for a student internship', 1],
    ['Advice on university enrollment', 0],
  ]);

  const all = await demoAdmin.get(`${URL}?scope=all`);
  expect(all.body.items).toHaveLength(7);
  const details = await Promise.all(ids(all).map((id) => demoAdmin.get(`${URL}/${id}`)));
  const math = details.find((res) => res.body.title.startsWith('Math tutoring')).body;
  expect(math.matchedVolunteer.displayName).toBe('Emir K.');
  for (const res of [board, all, ...details]) {
    expect(res.text).not.toMatch(/password|\$2[aby]\$|@demo\.test|Hadžić|Kovač/);
  }
});
