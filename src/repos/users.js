// The only place that reads or writes the users table.
function createUserRepo(db) {
  return {
    create({ username, displayName, passwordHash }) {
      const info = db
        .prepare('INSERT INTO users (username, display_name, password_hash) VALUES (?, ?, ?)')
        .run(username, displayName, passwordHash);
      return this.findById(info.lastInsertRowid);
    },
    findByUsername(username) {
      return db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    },
    findById(id) {
      return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    },
    updateDisplayName(id, displayName) {
      db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(displayName, id);
    },
    // New hash + bump session_version, so logins made with the old version stop working.
    updatePassword(id, passwordHash) {
      db.prepare('UPDATE users SET password_hash = ?, session_version = session_version + 1 WHERE id = ?').run(
        passwordHash,
        id,
      );
      return this.findById(id);
    },
  };
}

module.exports = { createUserRepo };
