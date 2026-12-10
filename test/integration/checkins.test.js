const { test } = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, signUp, checkIn, request } = require('./helpers');

test('save a check-in and find it in history and stats', async () => {
  const { app } = makeApp();
  const agent = await signUp(app);
  const saved = await agent.post('/api/checkins').send(checkIn()).expect(201);
  assert.equal(saved.body.checkIn.score, 12);

  const list = await agent.get('/api/checkins').expect(200);
  assert.equal(list.body.checkIns.length, 1);

  const stats = await agent.get('/api/stats').expect(200);
  assert.equal(stats.body.summary.avgDrop, 2);
});

test('signed out: cannot save or read', async () => {
  const { app } = makeApp();
  await request(app).post('/api/checkins').send(checkIn()).expect(401);
  await request(app).get('/api/checkins').expect(401);
});

test('repeated save with the same id makes only one row', async () => {
  const { app, db } = makeApp();
  const agent = await signUp(app);
  const body = checkIn();
  await agent.post('/api/checkins').send(body).expect(201);
  const again = await agent.post('/api/checkins').send(body).expect(200);
  assert.equal(again.body.duplicate, true);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM check_ins').get().n, 1);
});

test('invalid stress is rejected and nothing is saved', async () => {
  const { app, db } = makeApp();
  const agent = await signUp(app);
  const res = await agent.post('/api/checkins').send(checkIn({ stressBefore: 6 })).expect(400);
  assert.match(res.body.error, /1 to 5/);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM check_ins').get().n, 0);
});

test('a second user cannot see or open the first user\'s check-ins', async () => {
  const { app } = makeApp();
  const demo1 = await signUp(app, 'demo1');
  const demo2 = await signUp(app, 'demo2');

  const saved = await demo1.post('/api/checkins').send(checkIn()).expect(201);
  const id = saved.body.checkIn.id;

  await demo2.get(`/api/checkins/${id}`).expect(404);
  const list = await demo2.get('/api/checkins').expect(200);
  assert.equal(list.body.checkIns.length, 0);

  await demo1.get(`/api/checkins/${id}`).expect(200);
});

test('user_id in the request body is ignored (the server uses the session)', async () => {
  const { app } = makeApp();
  const demo1 = await signUp(app, 'demo1');
  const demo2 = await signUp(app, 'demo2');
  const me1 = (await demo1.get('/api/me')).body.user.id;

  await demo2.post('/api/checkins').send({ ...checkIn(), userId: me1, user_id: me1 }).expect(201);
  assert.equal((await demo1.get('/api/checkins')).body.checkIns.length, 0);
});

test('empty history returns an empty list and an empty summary', async () => {
  const { app } = makeApp();
  const agent = await signUp(app);
  const stats = await agent.get('/api/stats').expect(200);
  assert.equal(stats.body.summary.count, 0);
  assert.deepEqual(stats.body.byDay, []);
});
