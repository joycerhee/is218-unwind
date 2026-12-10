// Box breathing timing: 4 seconds in, 4 hold, 4 out, 4 hold.
// Works in the browser (window.BreathPhases) and in Node tests (require).
(function (root) {
  const PHASES = ['Breathe in', 'Hold', 'Breathe out', 'Hold'];
  const SIDE_MS = 4000;
  const BREATH_MS = SIDE_MS * PHASES.length; // 16 seconds

  function phaseAt(ms) {
    const breath = Math.floor(ms / BREATH_MS);
    const inBreath = ms % BREATH_MS;
    const side = Math.floor(inBreath / SIDE_MS);
    const secondsLeft = Math.ceil((SIDE_MS - (inBreath % SIDE_MS)) / 1000);
    return { breath, phase: PHASES[side], secondsLeft };
  }

  const api = { phaseAt, SIDE_MS, BREATH_MS, side: (ms) => Math.floor((ms % BREATH_MS) / SIDE_MS) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BreathPhases = api;
})(typeof window !== 'undefined' ? window : globalThis);
