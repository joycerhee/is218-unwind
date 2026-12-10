// Opens the SQLite file and makes sure the tables exist.
// Tests pass ':memory:' or a temp file so they never touch real data.
const Database = require('better-sqlite3');

function openDb(file) {
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      username        TEXT NOT NULL UNIQUE,
      display_name    TEXT NOT NULL,
      password_hash   TEXT NOT NULL,
      session_version INTEGER NOT NULL DEFAULT 1,
      created_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS check_ins (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id       INTEGER NOT NULL REFERENCES users(id),
      client_run_id TEXT NOT NULL,
      game          TEXT NOT NULL CHECK (game IN ('memory', 'bubbles', 'breathing')),
      score         REAL NOT NULL,
      stress_before INTEGER NOT NULL CHECK (stress_before BETWEEN 1 AND 5),
      stress_after  INTEGER NOT NULL CHECK (stress_after BETWEEN 1 AND 5),
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, client_run_id)
    );

    CREATE TABLE IF NOT EXISTS sessions (
      sid     TEXT PRIMARY KEY,
      data    TEXT NOT NULL,
      expires INTEGER NOT NULL
    );
  `);
  return db;
}

module.exports = { openDb };
