// Written before validate.js existed: typical, invalid, and boundary cases from the SPEC.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateCheckIn, validateSignup } = require('../../src/validate');

const good = {
  games: [{ game: 'memory', finished: true, result: { moves: 12 } }],
  stressBefore: 4,
  stressAfter: 2,
  clientRunId: 'run-abc12345',
};

test('a typical check-in is valid and each finished game gets a score', () => {
  const r = validateCheckIn(good);
  assert.equal(r.ok, true);
  assert.equal(r.value.games[0].score, 12);
});

test('several games in one check-in, including one left early', () => {
  const r = validateCheckIn({
    ...good,
    games: [
      { game: 'bubbles', finished: true, result: { seconds: 9.34 } },
      { game: 'breathing', finished: false },
      { game: 'memory', finished: true, result: { moves: 20 } },
    ],
  });
  assert.equal(r.ok, true);
  assert.deepEqual(r.value.games.map((g) => g.score), [9.3, null, 20]);
  assert.equal(r.value.games[1].finished, false);
});

test('no games played is rejected', () => {
  assert.equal(validateCheckIn({ ...good, games: [] }).ok, false);
  assert.equal(validateCheckIn({ ...good, games: undefined }).ok, false);
});

test('a finished game with a bad result is rejected', () => {
  const r = validateCheckIn({ ...good, games: [{ game: 'memory', finished: true, result: { moves: 2 } }] });
  assert.equal(r.ok, false);
  assert.match(r.error, /Memory Match/);
});

test('more than 30 games is rejected', () => {
  const games = Array.from({ length: 31 }, () => ({ game: 'bubbles', finished: false }));
  assert.equal(validateCheckIn({ ...good, games }).ok, false);
});

test('stress 1 and 5 are allowed (boundaries)', () => {
  assert.equal(validateCheckIn({ ...good, stressBefore: 1, stressAfter: 5 }).ok, true);
});

for (const bad of [0, 6, 3.5, 'abc', null, undefined]) {
  test(`stress ${JSON.stringify(bad)} is rejected`, () => {
    const r = validateCheckIn({ ...good, stressBefore: bad });
    assert.equal(r.ok, false);
    assert.match(r.error, /stress/i);
  });
}

test('an unknown game is rejected', () => {
  assert.equal(validateCheckIn({ ...good, games: [{ game: 'poker', finished: false }] }).ok, false);
  assert.equal(validateCheckIn({ ...good, games: [{ game: '__proto__', finished: false }] }).ok, false);
});

test('a missing or weird client run id is rejected', () => {
  assert.equal(validateCheckIn({ ...good, clientRunId: undefined }).ok, false);
  assert.equal(validateCheckIn({ ...good, clientRunId: 'x' }).ok, false);
  assert.equal(validateCheckIn({ ...good, clientRunId: '<script>' }).ok, false);
});

test('signup: typical username/name/password is fine', () => {
  assert.equal(validateSignup({ username: 'demo1', displayName: 'Demo One', password: 'calm-pass-1' }).ok, true);
});

test('signup: password must be 8 to 72 characters', () => {
  assert.equal(validateSignup({ username: 'demo1', displayName: 'D', password: '1234567' }).ok, false);
  assert.equal(validateSignup({ username: 'demo1', displayName: 'D', password: '12345678' }).ok, true);
  assert.equal(validateSignup({ username: 'demo1', displayName: 'D', password: 'a'.repeat(72) }).ok, true);
  assert.equal(validateSignup({ username: 'demo1', displayName: 'D', password: 'a'.repeat(73) }).ok, false);
});

test('signup: username is 3-20 lowercase letters, numbers, or _', () => {
  assert.equal(validateSignup({ username: 'ab', displayName: 'D', password: '12345678' }).ok, false);
  assert.equal(validateSignup({ username: 'Has Space', displayName: 'D', password: '12345678' }).ok, false);
});
