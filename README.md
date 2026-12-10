# Unwind

IS218-003 creative project: sign in, play a short calming mini game, rate your stress before and after, and track it over time in a private history.

- Research site + SPEC: https://joycerhee.github.io/is218-unwind/
- Project record: [PROJECT_RECORD.md](PROJECT_RECORD.md)
- Career research: https://joycerhee.github.io/is218-career-research/

## Run it (Mac or Windows)

You need **Node.js 20 or newer** (`node -v` to check; get it from https://nodejs.org, LTS).

```bash
git clone https://github.com/joycerhee/is218-unwind
cd is218-unwind
npm install
npm start
```

Open **http://localhost:3000**, create an account (make up a username), and check in.

Data is saved in `data/unwind.db` (a SQLite file), so it's still there after you stop and restart the server. To start fresh, stop the server and delete `data/unwind.db`.

## What it does

1. **Sign up / sign in / sign out.** Passwords are hashed with bcrypt. Logins are handled by Passport.
2. **Check in.** Rate stress 1–5 → play Memory Match, Bubble Pop, or Box Breathing → rate again → save.
3. **History.** Only your own check-ins: summary, a before/after graph (by check-in or by day), and a table.
4. **Account.** Change your display name. Change your password (needs the current one). That signs out your other devices and keeps your history.

## Tests

```bash
npm test                  # 43 unit + integration tests (node:test + supertest)
npx playwright install chromium   # once, for browser tests
npm run test:e2e          # 12 browser tests, desktop + iPhone size (Playwright)
npm run lint              # ESLint
```

GitHub Actions runs lint, `npm test`, and the browser tests on every push (`.github/workflows/ci.yml`).

## Code map

| File | Job |
|---|---|
| `src/server.js` | Starts the server on port 3000 with `data/unwind.db` |
| `src/app.js` | Routes + middleware. Wires everything together. |
| `src/auth.js` | Passport sign-in rules, bcrypt, signing out old devices |
| `src/validate.js` | Checks input before anything is saved |
| `src/games/scorers.js` | One scorer per game (Strategy pattern) |
| `src/repos/users.js`, `src/repos/checkins.js` | The only files with SQL. Every check-in query includes `user_id`. |
| `src/stats.js` | Averages and by-day grouping for the dashboard |
| `src/sessionStore.js` | Keeps logins in SQLite so a restart doesn't sign you out |
| `public/` | The pages and the three games |

Unwind is a class project, not medical advice.
