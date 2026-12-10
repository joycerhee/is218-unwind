// Checks what the browser sends before anything touches the database.
const scorers = require('./games/scorers');

const isStress = (n) => Number.isInteger(n) && n >= 1 && n <= 5;
const RUN_ID = /^[A-Za-z0-9-]{8,64}$/;

function validateCheckIn(body) {
  const b = body || {};
  if (!isStress(b.stressBefore) || !isStress(b.stressAfter)) {
    return { ok: false, error: 'Stress ratings must be whole numbers from 1 to 5.' };
  }
  if (!Object.hasOwn(scorers, b.game)) {
    return { ok: false, error: 'Unknown game.' };
  }
  if (typeof b.clientRunId !== 'string' || !RUN_ID.test(b.clientRunId)) {
    return { ok: false, error: 'Missing or invalid check-in id.' };
  }
  const scored = scorers[b.game](b.result);
  if (!scored.ok) return { ok: false, error: scored.error };

  return {
    ok: true,
    value: {
      game: b.game,
      score: scored.score,
      stressBefore: b.stressBefore,
      stressAfter: b.stressAfter,
      clientRunId: b.clientRunId,
    },
  };
}

const USERNAME = /^[a-z0-9_]{3,20}$/;

function validateDisplayName(name) {
  const n = typeof name === 'string' ? name.trim() : '';
  if (n.length < 1 || n.length > 40) return { ok: false, error: 'Display name must be 1 to 40 characters.' };
  return { ok: true, value: n };
}

function validatePassword(pw) {
  // bcrypt only uses the first 72 bytes, so longer passwords are refused instead of silently cut.
  if (typeof pw !== 'string' || pw.length < 8 || Buffer.byteLength(pw) > 72) {
    return { ok: false, error: 'Password must be 8 to 72 characters.' };
  }
  return { ok: true, value: pw };
}

function validateSignup(body) {
  const b = body || {};
  const username = typeof b.username === 'string' ? b.username.trim() : '';
  if (!USERNAME.test(username)) {
    return { ok: false, error: 'Username must be 3 to 20 lowercase letters, numbers, or _.' };
  }
  const name = validateDisplayName(b.displayName);
  if (!name.ok) return name;
  const pw = validatePassword(b.password);
  if (!pw.ok) return pw;
  return { ok: true, value: { username, displayName: name.value, password: b.password } };
}

module.exports = { validateCheckIn, validateSignup, validateDisplayName, validatePassword };
