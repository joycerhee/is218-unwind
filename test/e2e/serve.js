// Starts the app on port 3100 with a brand new temp database for browser tests.
const os = require('node:os');
const fs = require('node:fs');
const path = require('node:path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unwind-e2e-'));
process.env.DB_FILE = path.join(dir, 'e2e.db');
process.env.PORT = '3100';
process.env.SESSION_SECRET = 'e2e-secret';
require('../../src/server');
