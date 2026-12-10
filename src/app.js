// Builds the Express app: middleware + routes. It wires the pieces together;
// the real work happens in validate.js, the repos, stats.js, and auth.js.
const path = require('node:path');
const express = require('express');
const session = require('express-session');
const { Passport } = require('passport');

const { SqliteSessionStore } = require('./sessionStore');
const { createUserRepo } = require('./repos/users');
const { createCheckInRepo } = require('./repos/checkins');
const { configurePassport, hashPassword, checkPassword } = require('./auth');
const { validateCheckIn, validateSignup, validateDisplayName, validatePassword } = require('./validate');
const { summarize, byDay } = require('./stats');

const TWO_HOURS = 2 * 60 * 60 * 1000;

function createApp({ db, sessionSecret, sessionMaxAgeMs = TWO_HOURS, secureCookies = false }) {
  const users = createUserRepo(db);
  const checkIns = createCheckInRepo(db);
  const passport = new Passport();
  configurePassport(passport, users);

  const app = express();
  app.use(express.json({ limit: '10kb' }));
  app.use(
    session({
      store: new SqliteSessionStore(db),
      secret: sessionSecret,
      name: 'unwind.sid',
      resave: false,
      saveUninitialized: false,
      rolling: true, // each request pushes the expiry back; 2 hours idle = signed out
      cookie: { httpOnly: true, sameSite: 'lax', secure: secureCookies, maxAge: sessionMaxAgeMs },
    }),
  );
  app.use(passport.session());

  // Changes must be JSON. A form on another website can't send JSON to us without the
  // browser asking first, so this blocks cross-site form tricks (CSRF) along with sameSite.
  app.use('/api', (req, res, next) => {
    if (req.method !== 'GET' && !req.is('application/json')) {
      return res.status(415).json({ error: 'Send JSON.' });
    }
    next();
  });

  const publicUser = (u) => ({ id: u.id, username: u.username, displayName: u.display_name });
  const requireLogin = (req, res, next) =>
    req.user ? next() : res.status(401).json({ error: 'Please sign in.' });

  // ---------- accounts ----------
  app.post('/api/signup', async (req, res, next) => {
    try {
      const v = validateSignup(req.body);
      if (!v.ok) return res.status(400).json({ error: v.error });
      if (users.findByUsername(v.value.username)) {
        return res.status(409).json({ error: 'That username is taken.' });
      }
      const user = users.create({
        username: v.value.username,
        displayName: v.value.displayName,
        passwordHash: await hashPassword(v.value.password),
      });
      req.login(user, (err) => (err ? next(err) : res.status(201).json({ user: publicUser(user) })));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/login', (req, res, next) => {
    passport.authenticate('local', (err, user) => {
      if (err) return next(err);
      if (!user) return res.status(401).json({ error: 'Username or password is wrong.' });
      req.login(user, (e) => (e ? next(e) : res.json({ user: publicUser(user) })));
    })(req, res, next);
  });

  app.post('/api/logout', (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      req.session.destroy(() => res.json({ ok: true }));
    });
  });

  app.get('/api/me', requireLogin, (req, res) => res.json({ user: publicUser(req.user) }));

  app.patch('/api/account/name', requireLogin, (req, res) => {
    const v = validateDisplayName(req.body && req.body.displayName);
    if (!v.ok) return res.status(400).json({ error: v.error });
    users.updateDisplayName(req.user.id, v.value);
    res.json({ user: publicUser(users.findById(req.user.id)) });
  });

  app.post('/api/account/password', requireLogin, async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body || {};
      if (!(await checkPassword(String(currentPassword || ''), req.user.password_hash))) {
        return res.status(400).json({ error: 'Current password is wrong.' });
      }
      const v = validatePassword(newPassword);
      if (!v.ok) return res.status(400).json({ error: v.error });
      // Bumps session_version: every other device's login stops working.
      const updated = users.updatePassword(req.user.id, await hashPassword(newPassword));
      // Re-login this device with the new version so the person who changed it stays signed in.
      req.login(updated, (err) =>
        err ? next(err) : res.json({ ok: true, message: 'Password changed. Other devices are signed out.' }),
      );
    } catch (err) {
      next(err);
    }
  });

  // ---------- check-ins ----------
  app.post('/api/checkins', requireLogin, (req, res) => {
    const v = validateCheckIn(req.body);
    if (!v.ok) return res.status(400).json({ error: v.error });
    // user id comes from the server session, never from the request body
    const { row, created } = checkIns.save(req.user.id, v.value);
    res.status(created ? 201 : 200).json({ checkIn: row, duplicate: !created });
  });

  app.get('/api/checkins', requireLogin, (req, res) => {
    res.json({ checkIns: checkIns.listForUser(req.user.id) });
  });

  app.get('/api/checkins/:id', requireLogin, (req, res) => {
    const row = checkIns.findForUser(Number(req.params.id), req.user.id);
    // Someone else's check-in looks exactly like one that doesn't exist.
    if (!row) return res.status(404).json({ error: 'Check-in not found.' });
    res.json({ checkIn: row });
  });

  app.get('/api/stats', requireLogin, (req, res) => {
    const list = checkIns.listForUser(req.user.id);
    res.json({ summary: summarize(list), byDay: byDay(list) });
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

  // ---------- pages ----------
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // Last stop for unexpected errors: log it, don't leak details.
  app.use((err, req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });

  return app;
}

module.exports = { createApp };
