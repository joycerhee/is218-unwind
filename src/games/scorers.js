// Strategy pattern: one scorer per game.
// Each scorer checks that game's raw result and turns it into one score.
// The save route just calls scorers[game](result), so adding a game means
// adding one entry here, not editing the route.

const isInt = (n) => Number.isInteger(n);

const scorers = {
  // Memory Match: 8 pairs. Score = moves (two flips = one move). Lower is better.
  memory(result) {
    const moves = result && result.moves;
    if (!isInt(moves) || moves < 8 || moves > 500) {
      return { ok: false, error: 'Memory Match moves must be a whole number from 8 to 500.' };
    }
    return { ok: true, score: moves };
  },

  // Bubble Pop: pop all 20. Score = seconds taken, rounded to 0.1.
  bubbles(result) {
    const seconds = result && result.seconds;
    if (typeof seconds !== 'number' || !(seconds > 0) || seconds > 600) {
      return { ok: false, error: 'Bubble Pop time must be more than 0 and at most 600 seconds.' };
    }
    return { ok: true, score: Math.round(seconds * 10) / 10 };
  },

  // Box Breathing: score = full breaths finished (each is 16 seconds).
  breathing(result) {
    const breaths = result && result.breaths;
    if (!isInt(breaths) || breaths < 1 || breaths > 10) {
      return { ok: false, error: 'Box Breathing breaths must be a whole number from 1 to 10.' };
    }
    return { ok: true, score: breaths };
  },
};

module.exports = scorers;
