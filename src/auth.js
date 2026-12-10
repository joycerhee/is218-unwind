// Sign-in rules, using Passport (a maintained login library) with a username + password.
const LocalStrategy = require('passport-local').Strategy;
const bcrypt = require('bcryptjs');

const BCRYPT_COST = 12;
// Compared against when the username doesn't exist, so a wrong username takes
// about as long as a wrong password (harder to guess which usernames are real).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_COST);

const hashPassword = (pw) => bcrypt.hash(pw, BCRYPT_COST);
const checkPassword = (pw, hash) => bcrypt.compare(pw, hash);

function configurePassport(passport, users) {
  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = users.findByUsername(String(username).trim());
        const ok = await checkPassword(String(password), user ? user.password_hash : DUMMY_HASH);
        if (!user || !ok) return done(null, false);
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }),
  );

  // The login cookie remembers the user id AND which password "version" it was made with.
  passport.serializeUser((user, done) => done(null, { id: user.id, v: user.session_version }));

  // On every request: if the password changed since this login, the version won't match,
  // so this device counts as signed out.
  passport.deserializeUser((saved, done) => {
    try {
      const user = users.findById(saved.id);
      if (!user || user.session_version !== saved.v) return done(null, false);
      return done(null, user);
    } catch (err) {
      return done(err);
    }
  });
}

module.exports = { configurePassport, hashPassword, checkPassword };
