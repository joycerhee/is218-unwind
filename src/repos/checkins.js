// The only place that reads or writes check_ins and check_in_games.
// Every query starts from user_id, so one user can never read another user's rows.
function createCheckInRepo(db) {
  const insertCheckIn = db.prepare(
    `INSERT OR IGNORE INTO check_ins (user_id, client_run_id, stress_before, stress_after)
     VALUES (?, ?, ?, ?)`,
  );
  const insertGame = db.prepare(
    'INSERT INTO check_in_games (check_in_id, position, game, finished, score) VALUES (?, ?, ?, ?, ?)',
  );
  const byRunId = db.prepare('SELECT * FROM check_ins WHERE user_id = ? AND client_run_id = ?');
  const gamesFor = db.prepare(
    'SELECT game, finished, score FROM check_in_games WHERE check_in_id = ? ORDER BY position',
  );

  const withGames = (row) =>
    row && { ...row, games: gamesFor.all(row.id).map((g) => ({ ...g, finished: g.finished === 1 })) };

  // The check-in and its games are saved together or not at all.
  const saveTx = db.transaction((userId, v) => {
    const info = insertCheckIn.run(userId, v.clientRunId, v.stressBefore, v.stressAfter);
    const row = byRunId.get(userId, v.clientRunId);
    if (info.changes === 1) {
      v.games.forEach((g, i) => insertGame.run(row.id, i, g.game, g.finished ? 1 : 0, g.score));
    }
    return { row: withGames(row), created: info.changes === 1 };
  });

  return {
    // Saving the same clientRunId twice returns the first check-in instead of making a copy.
    save: (userId, v) => saveTx(userId, v),
    listForUser(userId) {
      return db
        .prepare('SELECT * FROM check_ins WHERE user_id = ? ORDER BY created_at DESC, id DESC')
        .all(userId)
        .map(withGames);
    },
    findForUser(id, userId) {
      return withGames(db.prepare('SELECT * FROM check_ins WHERE id = ? AND user_id = ?').get(id, userId));
    },
  };
}

module.exports = { createCheckInRepo };
