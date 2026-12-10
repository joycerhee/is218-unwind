// The only place that reads or writes check_ins.
// Every query includes user_id, so one user can never read another user's rows.
function createCheckInRepo(db) {
  return {
    // Saving the same clientRunId twice returns the first row instead of making a copy.
    save(userId, v) {
      const info = db
        .prepare(
          `INSERT OR IGNORE INTO check_ins (user_id, client_run_id, game, score, stress_before, stress_after)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(userId, v.clientRunId, v.game, v.score, v.stressBefore, v.stressAfter);
      const row = db
        .prepare('SELECT * FROM check_ins WHERE user_id = ? AND client_run_id = ?')
        .get(userId, v.clientRunId);
      return { row, created: info.changes === 1 };
    },
    listForUser(userId) {
      return db.prepare('SELECT * FROM check_ins WHERE user_id = ? ORDER BY created_at DESC, id DESC').all(userId);
    },
    findForUser(id, userId) {
      return db.prepare('SELECT * FROM check_ins WHERE id = ? AND user_id = ?').get(id, userId);
    },
  };
}

module.exports = { createCheckInRepo };
