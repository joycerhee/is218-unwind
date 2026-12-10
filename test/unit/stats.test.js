// Written before stats.js existed, from the SPEC's worked example.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { summarize, byDay } = require('../../src/stats');

// games can be one name or a list of names played in that check-in
const c = (before, after, games, created_at) => ({
  stress_before: before,
  stress_after: after,
  games: [].concat(games).map((game) => ({ game })),
  created_at,
});

test('average drop matches the SPEC example (4,3,5 -> 2,3,2 = 1.67)', () => {
  const s = summarize([c(4, 2, 'memory'), c(3, 3, 'memory'), c(5, 2, 'memory')]);
  assert.equal(s.count, 3);
  assert.equal(s.avgDrop, 1.67);
  assert.equal(s.avgBefore, 4);
  assert.equal(s.avgAfter, 2.33);
});

test('no check-ins gives an empty summary, not NaN', () => {
  const s = summarize([]);
  assert.equal(s.count, 0);
  assert.equal(s.avgDrop, null);
  assert.equal(s.bestGame, null);
});

test('stress going up counts as a negative drop', () => {
  assert.equal(summarize([c(2, 4, 'bubbles')]).avgDrop, -2);
});

test('best game is the one with the biggest average drop', () => {
  const s = summarize([c(5, 1, 'breathing'), c(4, 3, 'memory'), c(4, 4, 'memory')]);
  assert.equal(s.bestGame, 'breathing');
});

test('a check-in with two games counts toward both games', () => {
  // memory: drops 3 and 0 -> 1.5. bubbles: drop 3 -> 3. bubbles wins.
  const s = summarize([c(5, 2, ['memory', 'bubbles']), c(4, 4, 'memory')]);
  assert.equal(s.bestGame, 'bubbles');
});

test('playing the same game twice in one check-in counts once', () => {
  const s = summarize([c(5, 1, ['memory', 'memory']), c(3, 3, 'memory'), c(4, 2, 'bubbles')]);
  // memory: (4 + 0) / 2 = 2, bubbles: 2 -> tie keeps the first one found (memory)
  assert.equal(s.bestGame, 'memory');
});

test('byDay averages check-ins from the same day and keeps days in order', () => {
  const days = byDay([
    c(4, 2, 'memory', '2026-12-09 10:00:00'),
    c(2, 2, 'memory', '2026-12-09 18:00:00'),
    c(5, 1, 'memory', '2026-12-10 09:00:00'),
  ]);
  assert.deepEqual(days, [
    { day: '2026-12-09', before: 3, after: 2, count: 2 },
    { day: '2026-12-10', before: 5, after: 1, count: 1 },
  ]);
});

test('byDay of nothing is an empty list', () => {
  assert.deepEqual(byDay([]), []);
});
