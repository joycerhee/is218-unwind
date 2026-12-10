// Shared setup: a fresh app + database for each test, and fake accounts.
const os = require('node:os');
const fs = require('node:fs');
const path = require('node:path');
const request = require('supertest');
const { openDb } = require('../../src/db');
const { createApp } = require('../../src/app');

function tempDbFile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unwind-test-'));
  return path.join(dir, 'test.db');
}

function makeApp({ file = ':memory:', sessionMaxAgeMs } = {}) {
  const db = openDb(file);
  const app = createApp({ db, sessionSecret: 'test-secret', sessionMaxAgeMs });
  return { app, db };
}

async function signUp(app, username = 'demo1', password = 'calm-pass-1') {
  const agent = request.agent(app); // keeps the login cookie between requests, like a browser
  await agent.post('/api/signup').send({ username, displayName: `Demo ${username}`, password }).expect(201);
  return agent;
}

let runCounter = 0;
const checkIn = (overrides = {}) => ({
  games: [{ game: 'memory', finished: true, result: { moves: 12 } }],
  stressBefore: 4,
  stressAfter: 2,
  clientRunId: `test-run-${Date.now()}-${runCounter++}`,
  ...overrides,
});

module.exports = { makeApp, signUp, checkIn, tempDbFile, request };
