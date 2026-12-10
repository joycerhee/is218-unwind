const { test } = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, signUp, request } = require('./helpers');

test('sign up signs you in; /api/me shows your display name', async () => {
  const { app } = makeApp();
  const agent = await signUp(app);
  const me = await agent.get('/api/me').expect(200);
  assert.equal(me.body.user.displayName, 'Demo demo1');
  assert.equal(me.body.user.password_hash, undefined, 'the hash is never sent to the browser');
});

test('a taken username gets a clear 409', async () => {
  const { app } = makeApp();
  await signUp(app);
  const res = await request(app)
    .post('/api/signup')
    .send({ username: 'demo1', displayName: 'Copy', password: 'another-pass' })
    .expect(409);
  assert.equal(res.body.error, 'That username is taken.');
});

test('wrong password: 401, a clear message, and no login', async () => {
  const { app } = makeApp();
  await signUp(app);
  const agent = request.agent(app);
  const res = await agent.post('/api/login').send({ username: 'demo1', password: 'wrong-pass' }).expect(401);
  assert.equal(res.body.error, 'Username or password is wrong.');
  await agent.get('/api/me').expect(401);
});

test('unknown username gets the same message as a wrong password', async () => {
  const { app } = makeApp();
  const res = await request(app).post('/api/login').send({ username: 'nobody', password: 'whatever1' }).expect(401);
  assert.equal(res.body.error, 'Username or password is wrong.');
});

test('sign out, then sign back in', async () => {
  const { app } = makeApp();
  const agent = await signUp(app);
  await agent.post('/api/logout').send({}).expect(200);
  await agent.get('/api/me').expect(401);
  await agent.post('/api/login').send({ username: 'demo1', password: 'calm-pass-1' }).expect(200);
  await agent.get('/api/me').expect(200);
});

test('expired session: after the time limit you are signed out', async () => {
  const { app } = makeApp({ sessionMaxAgeMs: 2000 });
  const agent = await signUp(app);
  await agent.get('/api/me').expect(200);
  await new Promise((r) => setTimeout(r, 2300));
  await agent.get('/api/me').expect(401);
});

test('changes must be sent as JSON (blocks cross-site form posts)', async () => {
  const { app } = makeApp();
  await request(app).post('/api/login').type('form').send('username=demo1&password=x').expect(415);
});
