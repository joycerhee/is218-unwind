// Starts the real server: opens data/unwind.db and listens on a port.
// Run with: npm start   then open http://localhost:3000
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { openDb } = require('./db');
const { createApp } = require('./app');

const dataDir = path.join(__dirname, '..', 'data');
fs.mkdirSync(dataDir, { recursive: true });

// The secret that signs login cookies. Kept in a file (not in git) so logins survive a restart.
const secretFile = path.join(dataDir, '.session-secret');
if (!process.env.SESSION_SECRET && !fs.existsSync(secretFile)) {
  fs.writeFileSync(secretFile, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
}
const sessionSecret = process.env.SESSION_SECRET || fs.readFileSync(secretFile, 'utf8');

const db = openDb(process.env.DB_FILE || path.join(dataDir, 'unwind.db'));
const app = createApp({ db, sessionSecret });

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`Unwind is running at http://localhost:${port}`));
