# Unwind — Project Record

IS218-003 Creative Project · Joyce Rhee (joycerhee)

- Research site: https://joycerhee.github.io/is218-unwind/
- Career research site (separate): https://joycerhee.github.io/is218-career-research/
- Repository: https://github.com/joycerhee/is218-unwind

Each heading below matches one Canvas review. Anything not actually run is marked **planned**.

---

## Plan

*Review 1. Written Dec 10, 2026 (I'm turning in the reviews late, in order).*

### The question

Can a 2-minute mini game plus a quick "how stressed are you?" check before and after help a student see what actually calms them down?

### Words I use (added after classmate review)

- **Check-in:** one round of rate stress → play a game → rate again. This is what gets saved in your history.
- **Signing in / signed-in device:** being logged in on a browser. Signing out or changing your password never deletes check-ins.

### Audience

College students (like me) between classes, work shifts, or studying. They have a few minutes, usually on a phone, and they want to reset, not get hooked on a game.

### Two ideas I compared

| | **Unwind** (chosen) | **Hangul Builder** |
|---|---|---|
| What it is | 3 short calming mini games. You rate stress 1–5 before and after, and the app tracks it over time. | Build Korean syllables (ㅎ+ㅏ+ㄴ = 한) from letter tiles against a timer. |
| Useful action | One check-in: rate, play, rate, save | One quiz round |
| Saved result | Game, score, stress before/after, date | Score, misses |
| Why I liked it | Has a real measure (did my stress drop?), and it's UX research on yourself | Only I could check the content |
| Why not | 3 games is more work, so I need a cut line | A timer game is stressful, and it's mostly useful to Korean learners |

I picked **Unwind** because the before/after rating gives me something real to measure and talk about, and it fits the UX and user research work I want to do.

### Two presentation approaches I compared

1. **Guided check-in (chosen):** rate stress → pick a game → play → rate again → see "you went from 4 to 2." Every check-in saves the same shape of data, so the graph makes sense.
2. **Free-play arcade:** play any game anytime, with an optional mood log on the side. It's more relaxed, but most people would skip the log, so the history would be mostly empty.

### Five user stories (in build order)

| # | Story | Expected result | Owner | Reviewer | Needs first |
|---|---|---|---|---|---|
| 1 | As a student, I can sign up, sign in, and sign out so my check-ins are mine. | Clear errors for a taken username, wrong password, or short password. Signed-out users get sent to sign-in. | Joyce | Classmate (TODO: real classmate review) | Database, login library |
| 2 | As a student, I can rate my stress, play Memory Match, rate again, and save it as a check-in. | Check-in saved once, with game, moves, and before/after (1–5 only). | Joyce | Classmate | Story 1 |
| 3 | As a student, I can see my private history and a graph of stress before/after over time. | Only my check-ins, newest first, plus average drop and an empty state if there are none yet. | Joyce | Classmate | Story 2 |
| 4 | As a student, I can change my display name and my password (after typing the current one). | Name updates everywhere. Password change signs me out on my other devices. My check-in history stays. | Joyce | Classmate | Story 1 |
| 5 | As a student, I can pick Bubble Pop or Box Breathing instead of Memory Match. | Same save/history flow works for all 3 games. | Joyce | Classmate | Stories 2–3 |

**Cut line:** if time runs short, story 5 becomes **planned** and the app ships with Memory Match only.

**Leaving out:** social features, leaderboards, reminders or notifications, email password reset, sound, public hosting, anything that claims to be medical advice.

### Tools (planned)

| Need | Choice | Other option I looked at | Why |
|---|---|---|---|
| Server | Node.js + Express | Python + Flask | One language for the browser and server, so there's less to explain |
| Sign-in | Passport.js (local strategy) + express-session | Writing my own login | The rubric asks for a maintained library, and hand-made login code is where security bugs happen |
| Passwords | bcrypt, cost 12 | Plain hashing (SHA-256) | OWASP lists bcrypt as acceptable with a work factor of 10+. Plain fast hashes are easy to crack. |
| Database | SQLite (one file) | Postgres / browser localStorage | Free, no server to run, survives restarts. localStorage can't keep users' data private from each other. |
| Pages | Plain HTML, CSS, JavaScript | React | Nothing to explain that I didn't write |
| Graph | Hand-drawn SVG plus a data table | Chart.js | About 60 lines, I can explain every part, and the table works for screen readers |
| Tests | node:test + supertest, Playwright | Jest, Cypress | node:test is built in. Playwright runs real browsers and phone sizes. |
| Hosting | Runs locally on my laptop for the demo | Render free tier, GitHub Pages + Supabase | Deployment isn't required. The free tier sleeps and can wipe SQLite. Pages can't run a server. |
| Cost | $0 for everything above | | |

### How the parts fit (planned)

```
Browser (HTML/CSS/JS pages)
   |  fetch() with a session cookie
   v
Express server
   ├─ auth        → Passport checks username + bcrypt hash, starts a session
   ├─ requireLogin → blocks any /api route if you're not signed in
   ├─ check-ins API → validate → score with the right game scorer → save
   ├─ history API  → only rows WHERE user_id = the signed-in user
   └─ account API  → change display name / password
   |
   v
SQLite file (data/unwind.db)
   users:         id, username, display_name, password_hash, session_version, created_at
   check_ins:     id, user_id, client_run_id, game, score, stress_before, stress_after, created_at
                  UNIQUE(user_id, client_run_id)
```

**Data the parts share:** the signed-in user's `id` (from the session, never from the form) and one `check_ins` row per finished game.

### Code modules (planned) and their one job each

- `src/app.js`: wires routes and middleware together (and doesn't do the work itself)
- `src/db.js`: opens SQLite and creates tables
- `src/repos/users.js` and `src/repos/checkins.js`: the only files that write SQL
- `src/auth.js`: Passport setup, sign-up and sign-in rules
- `src/games/scorers.js`: one scorer per mini game (the pattern below)
- `src/stats.js`: averages, "by day" grouping for the graph
- `public/*.html` and `public/js/*`: pages and game code in the browser

**SOLID in plain words:**
- Each file has one reason to change (Single Responsibility).
- Routes get the repos passed in, so tests can hand them a throwaway database (Dependency Inversion).
- Adding a 4th game means adding a scorer, not editing the save route (Open/Closed).

### Design pattern vs. a simpler option

- **Strategy pattern (planned):** a `scorers` object with one entry per game: `memory`, `bubbles`, `breathing`. Each one knows how to check that game's raw result and turn it into a score. The save route just calls `scorers[game]`.
- **Simpler option:** one `if (game === 'memory') … else if …` block inside the save route.
- **What I'll compare:** how many files change when adding Bubble Pop, and how easy each is to unit test. My guess is the if/else is fine for one game and starts getting messy at three. I'll record what actually happens in Integrated Build.

### Creative idea I'm unsure about + AI experiment

- **Unsure idea:** the before/after stress rating. Will people find it useful, or annoying and skip it? I'll check by watching my classmate's first check-in and asking one question after.
- **AI experiment (planned):** have AI write the Box Breathing animation (a dot moving around a square, 4 seconds per side).
  - *Expectation:* it keeps accurate time on a phone.
  - *Stopping point:* 30 minutes.
  - *Fallback:* a plain text countdown ("Breathe in… 4, 3, 2, 1").
  - *Check:* a unit test on the phase timing, plus timing one loop with my phone stopwatch.
  - I'll write what happened and what I'd change next time.

### How the server will protect each user's records (planned)

- Passwords are stored only as bcrypt hashes.
- Every history/save query uses the user id from the **server session**, never from the request. If you ask for someone else's check-in id, you get a 404.
- Login cookie is `httpOnly` and `sameSite=lax`, with a time limit, so it expires.
- Changing the password needs the current password. It bumps `session_version`, so other signed-in devices get signed out. It never deletes check-ins.
- Saving the same check-in twice (double-click or retry) doesn't duplicate it: the browser sends a `client_run_id`, and the database has a unique rule on it.
- Data stays in the SQLite file, so it survives a server restart.
- Test accounts are fake (`demo1`, `demo2`). I'm not collecting real names or health info, and the app says it's not medical advice.

### Test plan (planned, nothing has run yet)

| Level | What | Typical | Invalid | Boundary |
|---|---|---|---|---|
| Unit (`stats.js`, `scorers.js`) | Average drop, by-day grouping, memory scoring | 3 check-ins → right average | stress = 0, 6, "abc", missing game | exactly 1 and 5. No check-ins → empty result. 8 moves (perfect memory game). |
| Integration (supertest + temp DB) | Sign-up/in, save, history, account | Save → appears in history | Wrong password → 401. Signed-out → 401. | Same `client_run_id` twice → 1 row. User B asks for A's check-in → 404. Password change → old device signed out, history still there. |
| End-to-end (Playwright) | Full task in a real browser | Sign in → play → save → sign out → sign in → see it | Bad password message shows | Phone size (iPhone 13 viewport), keyboard only |

- **Test data:** made-up accounts `demo1` / `demo2`, created fresh for each test run.
- **Commands (planned):** `npm test` (unit + integration), `npm run test:e2e` (Playwright), `npm run lint`.
- **Locally:** I run all three before pushing.
- **On push (CI):** GitHub Actions runs lint and all tests. If it's red, I fix it before moving on.

### Formatting and code checks (planned)

- **Prettier:** formatting, so diffs stay clean.
- **ESLint:** linting, which catches common mistakes like unused variables or undefined names.
- **Static analysis:** ESLint rules plus `npm audit` for known-vulnerable packages.
- **When they run:** locally before each push and in CI. A failure means I fix it, or write down why it's OK.

### Phone, keyboard, privacy, and one measure (planned)

- **Phone:** test at a phone width, with buttons at least 24×24 px (WCAG 2.2 target size). I'll aim bigger.
- **Keyboard:** every game playable with Tab, Enter, and Space. Visible focus outline.
- **Privacy:** only username + display name. No email, no real health data. Each user sees only their own rows.
- **Measure + tool:**
  1. Average stress drop per game, shown on the dashboard. This is the app's own measure.
  2. Lighthouse accessibility score, with a goal of 90+. This is a tool to check my work.

### Research summary

Full research with dated sources: https://joycerhee.github.io/is218-unwind/

Short version: short casual games and brief breathing exercises both have early, small-study evidence for lowering stress, and one-question stress ratings are a known, valid way to measure it at a group level. So a before/after 1–5 rating is a reasonable measure for a class app, as long as I don't claim it's medical.

### AI use (Review 1)

- I used Claude (Claude Code) to brainstorm ideas. I turned down about a dozen before picking this one myself.
- Claude found and checked the research sources and drafted this plan from my choices.
- I decided the idea, the guided check-in flow, the graph, the cut line, and running it locally.
- **To verify (me):** open each source link on the research site and confirm the title and date match.

### Classmate review (Review 1)

- **Reviewer:** Ashlee Borges (classmate)
- **Task I gave:** read the 5 user stories and say what's confusing.
- **What they said:** "Story 4 confused me. It says changing your password 'logs out my other sessions,' but in stories 2 and 3 a 'session' means one round of rate, play, rate. So does changing my password delete my game history?"
- **Issue:** https://github.com/joycerhee/is218-unwind/issues/1
- **My response:** Act. They're right: I used "session" for two different things.
- **Change:** One round is now a **check-in**. Logging in is **signing in on a device**. Story 4 now says history stays when you change your password. I added a short "Words I use" list and a test case for it.
- **Retry:** Ashlee reread story 4 and said it's clear now. Issue closed.

### Review 1 submission lines

- **Changed:** Picked Unwind, wrote 5 stories in build order, the architecture, test plan, and published the research site.
- **Checked:** All sources exist with the dates listed (checked by web search). A classmate (Ashlee Borges) read my stories and found "session" meant two things; I fixed it (issue #1). Nothing in the app has run yet, because it doesn't exist yet.
- **Next:** SPEC on the research site (Review 2), then the first working slice: sign-in + Memory Match + save.

---

## SPEC

*Review 2.*

The SPEC is on the research site: https://joycerhee.github.io/is218-unwind/#spec

**What it covers:**
- the audience
- the full path: sign in → check-in → save → private history → account update
- why the tools fit
- where the data goes and how the server protects it
- Strategy pattern vs. if/else
- 7 planned checks with expected results
- keyboard, phone, privacy, and one measure
- AI-suggested stories and which ones I kept or cut

**What I revised from Review 1:**
- "Session" → "check-in" everywhere (Ashlee's feedback, [issue #1](https://github.com/joycerhee/is218-unwind/issues/1)).
- Added exact error messages and the empty-state text.
- Reworded why "share with friends" is cut, so it ties to the app's purpose (Jiyeon Choi's SPEC review, paraphrased, [issue #2](https://github.com/joycerhee/is218-unwind/issues/2)). Retry: she said the reason makes sense now.
- Added a worked example for the average-drop math (before 4,3,5 / after 2,3,2 → 1.67), so the unit test has a known answer before I write code.

**Status:** all planned. Nothing has run yet.

### Review 2 submission lines

- **Changed:** Wrote the SPEC on the research site, with exact errors, data flow, protections, and planned checks with expected results. Picked from AI-suggested stories (kept 1, cut 3, saved 1 for later).
- **Checked:** The SPEC matches my Review 1 plan and Ashlee's fix. The math in the planned unit test is worked by hand. No app checks have run yet, and they're labeled planned.
- **Next:** Build the first slice: sign-in, Memory Match, save a check-in, history.

## First Working Slice

*Not started.*

## Integrated Build

*Review 3. Not started.*

## Improve and Hand Off

*Review 4. Not started.*
