// Turns a list of check-ins into the numbers on the dashboard.
// Pure functions: no database, no web server, so they're easy to unit test.

const round2 = (n) => Math.round(n * 100) / 100;
const avg = (nums) => (nums.length ? round2(nums.reduce((a, b) => a + b, 0) / nums.length) : null);

function summarize(checkIns) {
  if (checkIns.length === 0) {
    return { count: 0, avgBefore: null, avgAfter: null, avgDrop: null, bestGame: null };
  }
  const drops = checkIns.map((c) => c.stress_before - c.stress_after);

  // For each game: the average drop of the check-ins that included it. Then pick the biggest.
  // A game played twice in one check-in still counts that check-in once.
  const perGame = {};
  for (const c of checkIns) {
    for (const game of new Set((c.games || []).map((g) => g.game))) {
      (perGame[game] ||= []).push(c.stress_before - c.stress_after);
    }
  }
  let bestGame = null;
  let bestDrop = -Infinity;
  for (const [game, gameDrops] of Object.entries(perGame)) {
    const d = avg(gameDrops);
    if (d > bestDrop) {
      bestDrop = d;
      bestGame = game;
    }
  }

  return {
    count: checkIns.length,
    avgBefore: avg(checkIns.map((c) => c.stress_before)),
    avgAfter: avg(checkIns.map((c) => c.stress_after)),
    avgDrop: avg(drops),
    bestGame,
  };
}

// Groups check-ins by calendar day (from "YYYY-MM-DD hh:mm:ss") and averages each day.
function byDay(checkIns) {
  const days = new Map();
  for (const c of checkIns) {
    const day = String(c.created_at).slice(0, 10);
    if (!days.has(day)) days.set(day, []);
    days.get(day).push(c);
  }
  return [...days.keys()].sort().map((day) => {
    const list = days.get(day);
    return {
      day,
      before: avg(list.map((c) => c.stress_before)),
      after: avg(list.map((c) => c.stress_after)),
      count: list.length,
    };
  });
}

module.exports = { summarize, byDay };
