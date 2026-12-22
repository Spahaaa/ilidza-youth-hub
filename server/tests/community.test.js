import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { createInitiativeRow, createParticipantRow, createUser, loginAgent, makeTestApp } from './helpers.js';

// Skill offers, ideas, reports, opportunities, anonymous requests, thank-you notes and the confirmation

let app;
let db;
const users = {};
const as = {};

beforeAll(async () => {
  ({ app, db } = makeTestApp());
  const people = { amina: 'Amina Hadžić', emir: 'Emir Kovač', lejla: 'Lejla Mehić' };
  for (const [key, name] of Object.entries(people)) {
    users[key] = createUser(db, { name, email: `${key}@example.test` });
  }
  users.admin = createUser(db, { name: 'Admin Hub', email: 'admin@example.test', role: 'admin' });
  for (const key of Object.keys(users)) as[key] = await loginAgent(app, `${key}@example.test`);
  as.visitor = request(app);
});
beforeEach(() => {
  for (const table of ['reports', 'help_requests', 'initiatives', 'ideas', 'skill_offers', 'opportunities']) {
    db.prepare(`DELETE FROM ${table}`).run();
  }
});

const help = { title: 'Help with my CV', category: 'cv_career', description: 'I need somebody to look at my first CV.' };
const skill = {
  title: 'Maths for high school',
  category: 'tutoring',
  description: 'I can explain functions and equations.',
  availability: 'Weekends',
};
const idea = { title: 'A quiet place to study', description: 'There is nowhere to study in the evening.' };
const list = async (who, path) => (await as[who].get(`/api/${path}`)).body.items;
const detail = async (who, id) => (await as[who].get(`/api/help-requests/${id}`)).body;

async function addPost(who, path, body, { approve = true } = {}) {
  expect((await as[who].post(`/api/${path}`).send(body)).status).toBe(201);
  const [{ id }] = await list('admin', `${path}?scope=pending`);
  if (approve) await as.admin.post(`/api/admin/${path}/${id}/approve`);
  return id;
}

async function addRequest(body = help) {
  const { id } = (await as.amina.post('/api/help-requests').send(body)).body;
  await as.admin.post(`/api/admin/help-requests/${id}/approve`);
  return id;
}

async function match(id) {
  const offer = (await as.emir.post(`/api/help-requests/${id}/offers`).send({})).body;
  await as.amina.post(`/api/offers/${offer.id}/accept`);
  await as.admin.post(`/api/admin/offers/${offer.id}/approve`);
}

describe('anonymous requests', () => {
  test('only the owner, admins and the matched volunteer learn the name', async () => {
    const id = await addRequest({ ...help, isAnonymous: true });
    for (const who of ['emir', 'lejla']) {
      expect((await detail(who, id)).requester).toBeNull();
      const board = await as[who].get('/api/help-requests');
      expect(board.body.items[0].requester).toBeNull();
      expect(JSON.stringify(board.body)).not.toContain('Amina');
    }
    expect((await detail('amina', id)).requester.displayName).toBe('Amina H.');
    expect((await detail('admin', id)).requester.displayName).toBe('Amina H.');

    await as.lejla.post(`/api/help-requests/${id}/offers`).send({});
    await match(id);
    expect((await detail('emir', id)).requester.displayName).toBe('Amina H.');
    expect((await detail('lejla', id)).requester).toBeNull(); // declined
    expect((await list('lejla', 'help-requests?scope=volunteering'))[0].requester).toBeNull();
    expect((await list('emir', 'help-requests?scope=volunteering'))[0].requester.displayName).toBe('Amina H.');
  });

  test('an edit without the field keeps it anonymous', async () => {
    const { id } = (await as.amina.post('/api/help-requests').send({ ...help, isAnonymous: true })).body;
    const res = await as.amina.patch(`/api/help-requests/${id}`).send({ title: 'Another title' });
    expect(res.body).toMatchObject({ title: 'Another title', isAnonymous: true });
    expect((await as.amina.patch(`/api/help-requests/${id}`).send({ isAnonymous: false })).body.isAnonymous).toBe(false);
  });
});

describe('thank-you note and confirmation', () => {
  test('the volunteer gets the note, the hours and no names', async () => {
    const id = await addRequest();
    await match(id);
    await as.amina.post(`/api/help-requests/${id}/complete`).send({ hours: 2.5, thankYou: ' Thank you! ' });
    expect((await detail('emir', id)).thankYou).toBe('Thank you!');

    const action = createInitiativeRow(db, users.lejla.id, { title: 'Clean-up', status: 'completed', eventInDays: -3 });
    createParticipantRow(db, action, users.emir.id);
    expect((await as.emir.get('/api/volunteering')).body.actions).toEqual([]); // attendance unknown
    db.prepare('UPDATE initiative_participants SET attended = 1').run();

    const res = await as.emir.get('/api/volunteering');
    expect(res.body).toMatchObject({
      name: 'Emir Kovač',
      totalHours: 2.5,
      help: [{ category: 'cv_career', hours: 2.5, thankYou: 'Thank you!' }],
      actions: [{ title: 'Clean-up', isOrganizer: false }],
    });
    expect(JSON.stringify(res.body)).not.toContain('Amina');
    expect((await as.lejla.get('/api/volunteering')).body.actions).toMatchObject([{ isOrganizer: true }]);
    expect((await as.visitor.get('/api/volunteering')).status).toBe(401);
  });

  test('an admin who completes a request cannot say thank you for the owner', async () => {
    const id = await addRequest();
    await match(id);
    const res = await as.admin.post(`/api/help-requests/${id}/complete`).send({ hours: 1, thankYou: 'Thanks' });
    expect(res.body).toMatchObject({ status: 'completed', thankYou: null });
  });
});

describe.each([
  ['skills', skill],
  ['ideas', idea],
])('%s: moderation', (path, body) => {
  test('are public only after an admin approves them', async () => {
    const id = await addPost('emir', path, body, { approve: false });
    expect(await list('visitor', path)).toEqual([]);
    expect(await list('emir', `${path}?scope=mine`)).toMatchObject([{ id, status: 'pending', isMine: true }]);
    expect((await as.emir.post(`/api/admin/${path}/${id}/approve`)).status).toBe(403);
    expect((await as.admin.post(`/api/admin/${path}/${id}/approve`)).status).toBe(200);
    expect((await as.admin.post(`/api/admin/${path}/${id}/approve`)).status).toBe(409);
    expect(await list('visitor', path)).toMatchObject([{ id, title: body.title, isMine: false, adminNote: null }]);
  });

  test('a rejection needs a reason, which only the author sees', async () => {
    const id = await addPost('emir', path, body, { approve: false });
    expect((await as.admin.post(`/api/admin/${path}/${id}/reject`).send({})).status).toBe(400);
    await as.admin.post(`/api/admin/${path}/${id}/reject`).send({ note: 'Please say more.' });
    expect((await list('emir', `${path}?scope=mine`))[0].adminNote).toBe('Please say more.');
  });

  test('only the author can take it down', async () => {
    const id = await addPost('emir', path, body);
    expect((await as.lejla.post(`/api/${path}/${id}/close`)).status).toBe(404);
    expect((await as.emir.post(`/api/${path}/${id}/close`)).status).toBe(200);
    expect(await list('visitor', path)).toEqual([]);
  });

  test('visitors and users have no access to the other lists', async () => {
    expect((await as.visitor.get(`/api/${path}?scope=mine`)).status).toBe(401);
    expect((await as.emir.get(`/api/${path}?scope=pending`)).status).toBe(403);
    expect((await as.visitor.post(`/api/${path}`).send(body)).status).toBe(401);
    expect((await as.emir.post(`/api/${path}`).send({ title: 'Hi' })).status).toBe(400);
  });
});

describe('asking a volunteer directly', () => {
  const question = { title: 'Functions before Friday', description: 'I have a test on Friday and I am lost.' };

  test('one approval opens the chat, and the request is never on the board', async () => {
    const skillId = await addPost('emir', 'skills', skill);
    const asked = await as.amina.post(`/api/skills/${skillId}/ask`).send(question);
    expect(asked.status).toBe(201);
    const { id } = asked.body;
    expect(asked.body).toMatchObject({ status: 'pending', category: 'tutoring', askedVolunteer: 'Emir K.' });
    expect(await list('emir', 'help-requests?scope=volunteering')).toEqual([]);
    expect((await as.emir.get(`/api/help-requests/${id}`)).status).toBe(404);

    const approved = await as.admin.post(`/api/admin/help-requests/${id}/approve`);
    expect(approved.body).toMatchObject({ status: 'matched', matchedVolunteer: { displayName: 'Emir K.' } });
    expect(await list('lejla', 'help-requests')).toEqual([]);
    expect((await detail('emir', id)).viewer.canWriteChat).toBe(true);
  });

  test('not yourself, and not an offer that is not public', async () => {
    const skillId = await addPost('emir', 'skills', skill, { approve: false });
    expect((await as.amina.post(`/api/skills/${skillId}/ask`).send(question)).status).toBe(404);
    await as.admin.post(`/api/admin/skills/${skillId}/approve`);
    expect((await as.emir.post(`/api/skills/${skillId}/ask`).send(question)).status).toBe(403);
    expect((await as.visitor.post(`/api/skills/${skillId}/ask`).send(question)).status).toBe(401);
  });

  test('a rejected request declines the volunteer', async () => {
    const skillId = await addPost('emir', 'skills', skill);
    const { id } = (await as.amina.post(`/api/skills/${skillId}/ask`).send(question)).body;
    const res = await as.admin.post(`/api/admin/help-requests/${id}/reject`).send({ note: 'Not suitable.' });
    expect(res.body).toMatchObject({ status: 'rejected', offers: [{ status: 'declined' }] });
    expect(await list('emir', 'help-requests?scope=volunteering')).toEqual([]);
  });
});

describe('ideas', () => {
  test('each person counts once, and the most supported idea is first', async () => {
    const first = await addPost('emir', 'ideas', idea);
    await addPost('emir', 'ideas', { ...idea, title: 'A second idea' });
    for (const who of ['amina', 'amina', 'lejla']) await as[who].post(`/api/ideas/${first}/support`);
    expect((await list('amina', 'ideas'))[0]).toMatchObject({ id: first, supportCount: 2, isSupported: true });
    await as.amina.delete(`/api/ideas/${first}/support`);
    expect((await list('amina', 'ideas'))[0]).toMatchObject({ supportCount: 1, isSupported: false });
    expect((await as.visitor.post(`/api/ideas/${first}/support`)).status).toBe(401);
  });

  test('an action that grew out of an idea is linked once it is public', async () => {
    const ideaId = await addPost('emir', 'ideas', idea);
    const body = {
      ...idea,
      location: 'Ilidža',
      eventDate: new Date(Date.now() + 86_400_000 * 5).toISOString(),
      ideaId,
    };
    const { id } = (await as.amina.post('/api/initiatives').send(body)).body;
    expect((await list('visitor', 'ideas'))[0].initiativeId).toBeNull();
    await as.admin.post(`/api/admin/initiatives/${id}/approve`);
    expect((await list('visitor', 'ideas'))[0].initiativeId).toBe(id);
    expect((await as.amina.post('/api/initiatives').send({ ...body, ideaId: 9999 })).status).toBe(404);
  });
});

describe('reports', () => {
  test('reach the admin, who marks them as resolved', async () => {
    const id = await addRequest();
    const report = { kind: 'request', targetId: id, reason: 'This looks like spam.' };
    expect((await as.emir.post('/api/reports').send(report)).status).toBe(201);
    expect((await as.emir.get('/api/admin/reports')).status).toBe(403);
    const [found] = await list('admin', 'admin/reports');
    expect(found).toMatchObject({ kind: 'request', targetId: id, targetTitle: help.title, status: 'open' });
    expect((await as.admin.post(`/api/admin/reports/${found.id}/resolve`)).status).toBe(200);
    expect((await as.admin.post(`/api/admin/reports/${found.id}/resolve`)).status).toBe(409);
  });

  test('you can report only what you can see', async () => {
    const id = await addRequest();
    await match(id);
    const send = (who, kind, targetId) => as[who].post('/api/reports').send({ kind, targetId, reason: 'Not okay.' });
    expect((await send('lejla', 'request', id)).status).toBe(404);
    expect((await send('lejla', 'chat', id)).status).toBe(404);
    expect((await send('emir', 'chat', id)).status).toBe(201);
    expect((await send('emir', 'idea', 9999)).status).toBe(404);
    expect((await send('visitor', 'chat', id)).status).toBe(401);
  });
});

describe('opportunities', () => {
  const opportunity = {
    title: 'Scholarship',
    kind: 'scholarship',
    organizer: 'A foundation',
    description: 'For first-year students.',
    deadline: null,
    sourceUrl: 'https://example.org/a',
    isSample: false,
  };

  test('what is over disappears from the page, but the admin still has it', async () => {
    const add = (changes) => as.admin.post('/api/admin/opportunities').send({ ...opportunity, ...changes });
    await add({ title: 'Always open' });
    await add({ title: 'Much later', deadline: '2999-12-31' });
    await add({ title: 'Is over', deadline: '2020-01-01' });
    expect((await list('visitor', 'opportunities')).map((item) => item.title)).toEqual(['Much later', 'Always open']);
    expect(await list('admin', 'admin/opportunities')).toHaveLength(3);
  });

  test('only an admin can change them, and links must be web links', async () => {
    expect((await as.emir.post('/api/admin/opportunities').send(opportunity)).status).toBe(403);
    const unsafe = await as.admin.post('/api/admin/opportunities').send({ ...opportunity, sourceUrl: 'javascript:alert(1)' });
    expect(unsafe.status).toBe(400);
    const { id } = (await as.admin.post('/api/admin/opportunities').send(opportunity)).body;
    const changed = await as.admin.put(`/api/admin/opportunities/${id}`).send({ ...opportunity, title: 'New title' });
    expect(changed.body.title).toBe('New title');
    expect((await as.admin.delete(`/api/admin/opportunities/${id}`)).status).toBe(204);
    expect((await as.admin.delete(`/api/admin/opportunities/${id}`)).status).toBe(404);
  });
});
