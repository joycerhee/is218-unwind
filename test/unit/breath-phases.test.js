// AI experiment check: box breathing must keep 4 seconds per side.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { phaseAt } = require('../../public/js/breath-phases');

test('each side of the box is 4 seconds: in, hold, out, hold', () => {
  assert.deepEqual(phaseAt(0), { breath: 0, phase: 'Breathe in', secondsLeft: 4 });
  assert.deepEqual(phaseAt(3999), { breath: 0, phase: 'Breathe in', secondsLeft: 1 });
  assert.deepEqual(phaseAt(4000), { breath: 0, phase: 'Hold', secondsLeft: 4 });
  assert.deepEqual(phaseAt(8000), { breath: 0, phase: 'Breathe out', secondsLeft: 4 });
  assert.deepEqual(phaseAt(12000), { breath: 0, phase: 'Hold', secondsLeft: 4 });
});

test('one full breath is 16 seconds, then the next starts', () => {
  assert.deepEqual(phaseAt(16000), { breath: 1, phase: 'Breathe in', secondsLeft: 4 });
});
