const { test } = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, signUp, checkIn, tempDbFile, request } = require('./helpers');
const { openDb } = require('../../src/db');
const { createApp } = require('../../src/app');

test('change display name', async () => {
  const { app } = makeApp();
  const agent = await signUp(app);
  await agent.patch('/api/account/name').send({ displayName: 'Joyce' }).expect(200);
  assert.equal((await agent.get('/api/me')).body.user.displayName, 'Joyce');
  await agent.patch('/api/account/name').send({ displayName: '   ' }).expect(400);
});

test('password change needs the current password', async () => {
  const { app } = makeApp();
  const agent = await signUp(app);
  const res = await agent
    .post('/api/account/password')
    .send({ currentPassword: 'nope-nope', newPassword: 'brand-new-pass' })
    .expect(400);
  assert.equal(res.body.error, 'Current password is wrong.');
});

test('password change signs out other devices but keeps history and this device', async () => {
  const { app } = makeApp();
  const deviceA = await signUp(app);
  const deviceB = request.agent(app);
  await deviceB.post('/api/login').send({ username: 'demo1', password: 'calm-pass-1' }).expect(200);
  await deviceA.post('/api/checkins').send(checkIn()).expect(201);

  await deviceA
    .post('/api/account/password')
    .send({ currentPassword: 'calm-pass-1', newPassword: 'brand-new-pass' })
    .expect(200);

  await deviceB.get('/api/me').expect(401); // other device signed out
  await deviceA.get('/api/me').expect(200); // this device stays in
  assert.equal((await deviceA.get('/api/checkins')).body.checkIns.length, 1, 'history is still there');

  await request(app).post('/api/login').send({ username: 'demo1', password: 'calm-pass-1' }).expect(401);
  await request(app).post('/api/login').send({ username: 'demo1', password: 'brand-new-pass' }).expect(200);
});

test('restart: check-ins and the login survive closing and reopening the database', async () => {
  const file = tempDbFile();
  const db1 = openDb(file);
  const app1 = createApp({ db: db1, sessionSecret: 's' });
  const agent = await signUp(app1);
  await agent.post('/api/checkins').send(checkIn()).expect(201);
  const cookie = (await agent.get('/api/me')).request.cookies;
  db1.close();

  // "Restart": brand new app on the same file, same secret
  const app2 = createApp({ db: openDb(file), sessionSecret: 's' });
  const again = request.agent(app2);
  again.jar.setCookies(cookie.split('; '));
  await again.get('/api/me').expect(200);
  assert.equal((await again.get('/api/checkins')).body.checkIns.length, 1);
});
