import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { createOfferRow, createRequestRow, createUser, loginAgent, makeTestApp } from './helpers.js';

let app;
let db;
const users = {};
const as = {}; // logged-in agents

beforeAll(async () => {
  ({ app, db } = makeTestApp());
  const people = { amina: 'Amina Hadžić', emir: 'Emir Kovač', lejla: 'Lejla Mehić', sara: 'Sara Omerović' };
  for (const [key, name] of Object.entries(people)) {
    users[key] = createUser(db, { name, email: `${key}@example.test` });
  }
  users.admin = createUser(db, { name: 'Admin Hub', email: 'admin@example.test', role: 'admin' });
  for (const key of Object.keys(users)) as[key] = await loginAgent(app, `${key}@example.test`);
});

// Amina's request, matched with Emir. Lejla was declined. Sara has nothing to do with it.
let id;
beforeEach(() => {
  db.prepare('DELETE FROM help_requests').run(); // offers and messages go with it
  id = createRequestRow(db, users.amina.id, { status: 'matched' });
  createOfferRow(db, id, users.emir.id, 'accepted');
  createOfferRow(db, id, users.lejla.id, 'declined');
});

const read = (who, requestId = id, query = {}) =>
  as[who].get(`/api/help-requests/${requestId}/messages`).query(query);
const write = (who, body, requestId = id) =>
  as[who].post(`/api/help-requests/${requestId}/messages`).send({ body });
const bodies = (res) => res.body.items.map((message) => message.body);
const viewer = async (who) => (await as[who].get(`/api/help-requests/${id}`)).body.viewer;
const endAs = (status) => db.prepare('UPDATE help_requests SET status = ? WHERE id = ?').run(status, id);

test('the two matched people can talk', async () => {
  const sent = await write('amina', '  Hi Emir!  ');
  expect(sent.status).toBe(201);
  expect(sent.body).toEqual({
    id: expect.any(Number),
    requestId: id,
    sender: { id: users.amina.id, displayName: 'Amina H.' },
    body: 'Hi Emir!',
    createdAt: expect.any(String),
    isMine: true,
  });
  expect((await write('emir', 'Hello Amina.')).status).toBe(201);

  const forAmina = (await read('amina')).body.items;
  const forEmir = (await read('emir')).body.items;
  expect(forAmina.map((m) => [m.body, m.isMine])).toEqual([
    ['Hi Emir!', true],
    ['Hello Amina.', false],
  ]);
  expect(forEmir.map((m) => m.isMine)).toEqual([false, true]);
});

describe('who may read and write', () => {
  test.each([
    ['amina', 200, 201], // asked for help
    ['emir', 200, 201], // the accepted volunteer
    ['lejla', 403, 403], // declined: sees the request, but not the chat
    ['sara', 404, 404], // can't even see the request
    ['admin', 200, 403], // reads along, but doesn't join in
  ])('%s: read %i, write %i', async (who, readStatus, writeStatus) => {
    expect((await read(who)).status).toBe(readStatus);
    expect((await write(who, 'Hello')).status).toBe(writeStatus);
  });

  test('visitors get 401', async () => {
    const url = `/api/help-requests/${id}/messages`;
    expect((await request(app).get(url)).status).toBe(401);
    expect((await request(app).post(url).send({ body: 'Hello' })).status).toBe(401);
  });

  test('a withdrawn volunteer stays out', async () => {
    createOfferRow(db, id, users.sara.id, 'withdrawn');
    expect((await read('sara')).status).toBe(403);
    expect((await write('sara', 'Hello')).status).toBe(403);
  });

  test('an admin who is the accepted volunteer can write', async () => {
    const other = createRequestRow(db, users.amina.id, { status: 'matched' });
    createOfferRow(db, other, users.admin.id, 'accepted');
    expect((await write('admin', 'I can help you with this.', other)).status).toBe(201);
    expect((await read('admin', other)).body.items[0].isMine).toBe(true);
  });

  test('an admin who asked for help can write', async () => {
    const own = createRequestRow(db, users.admin.id, { status: 'matched' });
    createOfferRow(db, own, users.emir.id, 'accepted');
    expect((await write('admin', 'Thank you for helping!', own)).status).toBe(201);
  });

  test('the flags say the same', async () => {
    const flags = async (who) => {
      const { canReadChat, canWriteChat } = await viewer(who);
      return [canReadChat, canWriteChat];
    };
    expect(await flags('amina')).toEqual([true, true]);
    expect(await flags('emir')).toEqual([true, true]);
    expect(await flags('lejla')).toEqual([false, false]);
    expect(await flags('admin')).toEqual([true, false]);
    endAs('completed');
    expect(await flags('amina')).toEqual([true, false]);
    expect(await flags('emir')).toEqual([true, false]);
  });
});

describe('before and after the match', () => {
  test('there is no chat without an accepted volunteer', async () => {
    const open = createRequestRow(db, users.amina.id, { status: 'open' });
    createOfferRow(db, open, users.emir.id, 'pending');
    for (const res of [await read('amina', open), await write('amina', 'Anyone?', open), await read('admin', open)]) {
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INVALID_TRANSITION');
    }
    expect((await read('emir', open)).status).toBe(403);
    expect((await write('emir', 'Pick me', open)).status).toBe(403);
  });

  test.each(['completed', 'cancelled'])('a %s request keeps the chat, but only for reading', async (status) => {
    await write('emir', 'See you on Saturday.');
    endAs(status);
    for (const who of ['amina', 'emir', 'admin']) {
      expect(bodies(await read(who)), who).toEqual(['See you on Saturday.']);
    }
    expect((await write('amina', 'One more thing')).status).toBe(409);
    expect((await write('emir', 'One more thing')).status).toBe(409);
  });

  test('cancelling through the API closes the chat', async () => {
    await write('amina', 'Are you still there?');
    expect((await as.amina.post(`/api/help-requests/${id}/cancel`)).status).toBe(200);
    expect(bodies(await read('emir'))).toEqual(['Are you still there?']);
    expect((await write('emir', 'Sorry, yes')).status).toBe(409);
  });
});

describe('message text', () => {
  test('must have 1 to 2000 characters', async () => {
    const tooLong = await write('amina', 'a'.repeat(2001));
    expect(tooLong.status).toBe(400);
    expect(tooLong.body.error.fields.body).toEqual({ rule: 'length', params: { min: 1, max: 2000 } });
    for (const body of ['', '   \n  ', undefined, 42]) {
      expect((await write('amina', body)).status, String(body)).toBe(400);
    }
    expect((await write('amina', 'a'.repeat(2000))).status).toBe(201);
  });

  test('is stored and returned exactly as written', async () => {
    const texts = ['<script>alert(1)</script>', "Robert'); DROP TABLE messages;--", 'Može 👍\nVidimo se, čao & pozdrav'];
    for (const text of texts) expect((await write('amina', text)).body.body).toBe(text);
    expect(bodies(await read('emir'))).toEqual(texts);
  });
});

describe('polling', () => {
  test('after returns only newer messages, oldest first', async () => {
    const first = (await write('amina', 'One')).body;
    await write('emir', 'Two');
    const third = (await write('amina', 'Three')).body;
    expect(bodies(await read('emir', id, { after: first.id }))).toEqual(['Two', 'Three']);
    expect(bodies(await read('emir', id, { after: third.id }))).toEqual([]);
    expect(bodies(await read('emir', id, { after: 0 }))).toEqual(['One', 'Two', 'Three']);
  });

  test('a wrong after is 400', async () => {
    for (const after of ['abc', '-1', '1.5', '']) {
      expect((await read('amina', id, { after })).status, after).toBe(400);
    }
  });

  test('never mixes in messages from another request', async () => {
    const other = createRequestRow(db, users.sara.id, { status: 'matched' });
    createOfferRow(db, other, users.emir.id, 'accepted');
    await write('sara', 'A different conversation', other);
    await write('amina', 'Our conversation');
    expect(bodies(await read('amina'))).toEqual(['Our conversation']);
    expect(bodies(await read('emir', other, { after: 0 }))).toEqual(['A different conversation']);
  });

  test('a long chat opens at the newest 100 messages', async () => {
    const insert = db.prepare(
      "INSERT INTO messages (request_id, sender_id, body, created_at) VALUES (?, ?, ?, '2026-01-01T00:00:00.000Z')",
    );
    for (let n = 1; n <= 130; n++) insert.run(id, users.amina.id, `Message ${n}`);
    const shown = bodies(await read('emir'));
    expect(shown).toHaveLength(100);
    expect(shown[0]).toBe('Message 31');
    expect(shown.at(-1)).toBe('Message 130');
    expect(bodies(await read('emir', id, { after: 0 }))[0]).toBe('Message 1');
  });
});

test('works with the demo data and never shows emails', async () => {
  const demo = makeTestApp({ seed: true });
  const dino = await loginAgent(demo.app, 'dino@demo.test');
  const [math] = (await dino.get('/api/help-requests?scope=mine&q=math')).body.items;
  const res = await dino.get(`/api/help-requests/${math.id}/messages`);
  expect(res.body.items.map((m) => [m.sender.displayName, m.isMine])).toEqual([
    ['Dino B.', true],
    ['Emir K.', false],
    ['Dino B.', true],
    ['Emir K.', false],
  ]);
  expect(res.text).not.toMatch(/@demo\.test|Kovač|Begić/);
});
