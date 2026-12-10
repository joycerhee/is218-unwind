# Unwind

IS218-003 creative project: click into a laptop on a messy desk, rate your stress, play as many calming mini games as you want, rate it again, and see if it went up or down. Sign in to keep your check-ins and track them over time.

- **Play it (no install, no account):** https://joycerhee.github.io/is218-unwind/play/. This is the play-only copy. Sign-in and saved history need the full app below.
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

Open **http://localhost:3000** and click the laptop. You can play without an account. Log in (top right) to save your check-ins.

Data is saved in `data/unwind.db` (a SQLite file), so it's still there after you stop and restart the server. To start fresh, stop the server and delete `data/unwind.db`.

## What it does

1. **The desk.** A messy desk with homework and sticky notes. Click the laptop and the page zooms into its screen.
2. **Rate before.** How stressed are you, 1–5.
3. **The games.** Scroll through Box Breathing, Bubble Pop, and Memory Match. Each one says what kind of game it is (destress or just for fun). Play any of them, as many times as you want, and leave a game whenever you want (Exit or Esc).
4. **"Done stressing?"** At the bottom (or the Done button / D key). Rate your stress again.
5. **Results.** Before → after, and a graph. Signed in: the check-in is saved and the graph shows all your check-ins. Not signed in: it shows this one and asks you to sign up or log in; if you do, it gets saved then.
6. **History.** Only your own check-ins: summary, a before/after graph (by check-in or by day), and a table.
7. **Account.** Sign up / sign in / sign out (bcrypt + Passport). Change your display name. Change your password (needs the current one), which signs out your other devices and keeps your history.

## Tests

```bash
npm test                  # 51 unit + integration tests (node:test + supertest)
npx playwright install chromium   # once, for browser tests
npm run test:e2e          # 18 browser tests, desktop + iPhone size (Playwright)
npm run lint              # ESLint
```

The play-only page (`docs/play/index.html`) is built from `public/` with `npm run build:play`. Run it after changing the main page, then commit the result.

GitHub Actions runs lint, `npm test`, and the browser tests on every push (`.github/workflows/ci.yml`).

## Code map

| File | Job |
|---|---|
| `src/server.js` | Starts the server on port 3000 with `data/unwind.db` |
| `src/app.js` | Routes + middleware. Wires everything together. |
| `src/auth.js` | Passport sign-in rules, bcrypt, signing out old devices |
| `src/validate.js` | Checks input before anything is saved |
| `src/games/scorers.js` | One scorer per game (Strategy pattern) |
| `src/repos/users.js`, `src/repos/checkins.js` | The only files with SQL. Every check-in query includes `user_id`. A check-in and its games save together or not at all. |
| `src/stats.js` | Averages and by-day grouping for the dashboard |
| `src/sessionStore.js` | Keeps logins in SQLite so a restart doesn't sign you out |
| `public/index.html`, `public/js/unwind.js`, `public/css/unwind.css` | The desk, zoom, rating, game hub, and results |
| `public/js/games.js` | The three games |
| `public/login.html`, `history.html`, `account.html` | Sign in, private history, account |

Unwind is a class project, not medical advice.
