// Written before scorers.js existed. Each game has its own scorer (Strategy pattern).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const scorers = require('../../src/games/scorers');

test('memory: score is the number of moves; 8 is a perfect game', () => {
  assert.deepEqual(scorers.memory({ moves: 8 }), { ok: true, score: 8 });
  assert.equal(scorers.memory({ moves: 7 }).ok, false, 'fewer than 8 moves is impossible');
  assert.equal(scorers.memory({ moves: 'lots' }).ok, false);
});

test('bubbles: score is seconds to pop all 20, rounded to 0.1', () => {
  assert.deepEqual(scorers.bubbles({ seconds: 12.345 }), { ok: true, score: 12.3 });
  assert.equal(scorers.bubbles({ seconds: 0 }).ok, false);
  assert.equal(scorers.bubbles({ seconds: 601 }).ok, false);
});

test('breathing: score is breaths finished, 1 to 10', () => {
  assert.deepEqual(scorers.breathing({ breaths: 3 }), { ok: true, score: 3 });
  assert.equal(scorers.breathing({ breaths: 0 }).ok, false);
  assert.equal(scorers.breathing({ breaths: 11 }).ok, false);
});

test('there are exactly three games', () => {
  assert.deepEqual(Object.keys(scorers).sort(), ['breathing', 'bubbles', 'memory']);
});
