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

*The creative project goes Plan → SPEC → Integrated Build. The first working slice is part of Integrated Build below.*

## Integrated Build

*Review 3.*

### What works now (checked)

- **The desk:** the home page is a messy desk (homework, sticky notes, a mug). Click the laptop and the page zooms into its screen.
- **A check-in:** rate stress 1–5 → scroll through the 3 games → play any of them, as many times as you want, and leave whenever (Exit or Esc) → "Done stressing?" → rate again → results.
- Each game page says what kind of game it is: **Box Breathing** and **Bubble Pop** are "destress," **Memory Match** is "just for fun."
- A bar at the bottom shows which games you've tried (like "Tried 2/3") and has a Done button.
- **Results:** before → after, whether it went up or down, and a graph.
  - Signed in: the check-in is saved and the graph shows all your check-ins.
  - Not signed in: it shows just this one, says nothing is saved yet, and asks you to sign up or log in. If you do, it gets saved then.
- Results are stored on the server in SQLite, with each check-in tied to the signed-in user.
- **Private history:**
  - summary ("your stress dropped by 1.6 points on average")
  - which game helps most
  - before/after graph (by check-in or by day) plus a table with the same numbers
  - empty state when there are no check-ins yet
- **Account:** sign up / sign in / sign out with clear errors. Change display name, and change password (needs the current one; signs out other devices; history stays).
- The cut line wasn't needed: all 3 games made it.

### Changed from the SPEC

After the first working version, I thought it looked too plain, so I redesigned the flow:

- **Before:** sign in first → rate → pick one game → rate → save.
- **Now:** you can play without an account. One check-in can now have **several games**, and you only rate again when you say you're done.
- **Data change:** a check-in is now one before rating, one after rating, and a list of the games played. Games you left early are saved as "left early" with no score. The check-in and its games save together or not at all.
- I kept the word "check-in" everywhere, so Ashlee's fix from Review 1 still holds.
- The four Review 3 checks below were run again after the redesign.

**How to run it:** see the [README](README.md) (`npm install`, `npm start`, open http://localhost:3000).

**Try it without installing:** https://joycerhee.github.io/is218-unwind/play/ is a play-only copy on GitHub Pages (deployment isn't required, but it's an easy link to share). GitHub Pages can't run the server, so there's no sign-in or saved history there; the results screen says so and links to the setup steps. It's built from the real page files by `npm run build:play`, and a browser test plays a full check-in on it.

### The four checks Review 3 asks for: what happened

All of these ran on Dec 10, 2026, as automated tests (`npm test`, `npm run test:e2e`), before and after the redesign. They all passed.

| Check | What happened | Test |
|---|---|---|
| **Wrong password** | 401, "Username or password is wrong.", no login created. An unknown username gets the same message, so you can't tell which usernames exist. | `test/integration/auth.test.js`, `test/e2e/flow.spec.js` |
| **Second user's access** | demo2 asking for demo1's check-in → 404. demo2's history is empty. Sending someone else's `user_id` in the request is ignored. | `test/integration/checkins.test.js`, e2e "second user" |
| **Expired session** | After the time limit, `/api/me` → 401 and the pages send you to sign in. The test uses a 2-second limit; the real one is 2 hours of no activity. | `auth.test.js` "expired session" |
| **Repeated save** | Same check-in sent twice → 1 row (and its games saved once), and the second reply says `duplicate: true`. Double-clicking the after rating in the browser → 1 row in history. | `checkins.test.js`, e2e "pressing the after rating twice" |

**Also checked:**
- a check-in with 3 games (one left early) keeps all 3 in order
- a check-in with one bad game result saves nothing at all
- "I'm done" before playing any game asks you to play one first
- playing signed out, then signing up, saves that check-in to the new account
- password change signs out device B but keeps device A and the history
- data and login survive a restart (closing and reopening the database file)
- stress 0/6/"abc" rejected with nothing saved
- non-JSON posts rejected (blocks cross-site forms)
- keyboard-only: open the laptop, rate, start a game, leave with Esc (focus goes back to the button you came from)
- no sideways scrolling at iPhone size on every page

### Tests run

| Command | Result (Dec 10, 2026) |
|---|---|
| `npm test` | **51 passed**, 0 failed (31 unit + 20 integration). Before the redesign: 43 passed. |
| `npm run test:e2e` | **18 passed**, 2 skipped on purpose (keyboard runs on desktop only, the phone-width check on phone only). Desktop Chrome + iPhone 13 size. |
| `npm run lint` | Clean |
| `npm audit --omit=dev` | 0 vulnerabilities |

- **Unit tests first:** the unit tests were written and committed before the code. You can see it in the commit "Write unit tests before the code (they fail on purpose)."
- **Tests that failed at first, and why:**
  1. The expired-session test used a 0.3-second limit, which was shorter than the password hashing itself, so the session expired before the first request. I gave it a realistic 2 seconds.
  2. A browser test matched both the "Display name" heading and its input box. I made it target the input box.
  3. *(Redesign)* The test tool couldn't click the bubbles because they were floating the whole time. A moving target is harder for people to tap too, so now only the bubble picture floats and the button stays still.
  4. *(Redesign)* The keyboard test pressed Tab before focus had moved into the game. The game now moves focus right away.
  5. *(Redesign)* The phone check opened the log-in page while already signed in, which sends you to the home page. I check that page before signing in now.

  Only #3 and #4 changed the app.

**CI:** `.github/workflows/ci.yml` runs lint, `npm test`, and the browser tests on every push. **First CI run: passed** on Dec 10, 2026 (lint, unit/integration, and browser tests): https://github.com/joycerhee/is218-unwind/actions/runs/48543958779

### Design pattern result (Strategy vs. if/else)

- **What I built:** `src/games/scorers.js` has one scorer per game. Validation calls `scorers[game](result)` for each finished game in a check-in, and the save route has **no game-specific code**. Adding Bubble Pop and Box Breathing meant adding one entry each to `scorers.js` (plus their browser code). The route and validation didn't change.
- **With if/else:** the route would hold three blocks of checks (about 25 lines) and grow with every game.
- **Testing:** each scorer is unit tested by itself without starting a server (`test/unit/scorers.test.js`).
- **Keeping it:** for 3 games the pattern is worth it. For 1 game, if/else would have been fine.

### AI experiment result (Box Breathing timing)

- **Expectation:** AI-written animation keeps 4 seconds per side.
- **What happened:** the timing is worked out from the real elapsed time (`performance.now()`), not by counting timer ticks, so it can't slowly drift. The phase logic is in its own file (`public/js/breath-phases.js`), and a unit test checks every side is exactly 4 seconds and one breath is 16. **Passed.**
- **Fallback:** the text countdown ("Breathe in · 3") shows the whole time, so if the animation lags, the text is still right. The dot also stops animating if the phone has "reduce motion" on.
- **Still planned:** timing one loop with my phone stopwatch.
- **Next time:** I'd split the timing logic out first and test it before writing the animation, like I ended up doing.

### How I'll present it

I'll run it locally on my laptop (deployment isn't required) and show it live:
1. click the laptop, rate, play a couple of games, leave one early, then "Done stressing?"
2. show the results, with "nothing saved yet" because I'm not signed in
3. sign up from there and show the check-in saved in history
4. sign out, sign back in, and show it's still there
5. sign in as a second demo account and show its empty history

The portfolio case study will link the code and these tests.

### AI use (Review 3)

- Claude wrote most of the code from my SPEC, and the tests from my planned checks.
- **How the work was checked:**
  - the unit tests were written first and seen failing
  - every Review 3 check is an automated test that ran and passed
  - Claude looked at screenshots of every page at desktop and phone size, and fixed tiny graph labels on phones
- **Redesign:** the desk, zoom, scrolling game pages, and results were my idea (I showed Claude example screenshots of the look I wanted). Claude built it, reran every test, and looked at screenshots of each screen. Those screenshots caught the laptop sitting too low on the desk and empty preview cards, which got fixed.
- **Planned:** I'll click through the whole flow myself on my Mac before the demo.

### Still planned (not checked yet)

- Lighthouse accessibility score (goal 90+)
- the phone stopwatch check on Box Breathing
- my own run-through on my laptop

### Review 3 submission lines

- **Changed:** Built Unwind: click into a laptop on a messy desk, rate your stress, play any of 3 calming games, rate again, and see a graph. Check-ins save to a private history when you're signed in.
- **Checked:** Wrong password, a second user's access, an expired session, and a repeated save all behave correctly (51 unit/integration + 18 browser tests passed).
- **Next:** A classmate tries the full task uncoached (Review 4), then I fix what they hit.

## Improve and Hand Off

*Review 4.*

### The task I gave my classmate

**Reviewer:** Jiyeon Choi, Dec 10, 2026. TODO: how she ran it (her laptop from the README, or mine).

The task, with no coaching:

> Open Unwind. Sign up with a made-up username. Rate your stress, play at least one game, and finish. Sign out. Sign back in and find what you just saved in your history. Then change your display name and your password on the Account page.

- **What happened** (my summary of what Jiyeon told me, not her exact words): she got through all of it. Sign-up, the game, saving, signing out and back in, finding the check-in in history, and changing her display name and password all worked.
- **Her suggestions** (paraphrased):
  1. The history page could look more visually appealing.
  2. The small body text was in a plain default font.
- **Her issue:** [issue #3](https://github.com/joycerhee/is218-unwind/issues/3). I wrote it up from what she told me, and it says so.

### The fix and the retry

- **What I changed:**
  1. **History page redesign** (`public/history.html`, `public/js/history.js`, `public/css/app.css`). My first try used boxes, pill tags, and spaced-out capital labels. When I looked at it, it felt like a generic template, so I redid it in the same style as the main page:
     - no boxes or shadows, just big type and thin lines
     - the summary sentence is the headline, with the change in green (down) or red (up)
     - four numbers in a row: check-ins, average before (red), average after (green), and the game that helps most
     - the graph and the check-in list sit under simple ruled headings
     - before/after numbers in the list use the same red and green as the graph
     - on phones, the numbers go 2 by 2 and each check-in stacks, so nothing gets cut off
  2. **Font:** the CSS asked for Inter, but most Macs don't have it installed, so the browser fell back to a default font. Inter is now bundled with the app (`public/fonts/`, SIL Open Font License), so it looks the same on every computer and works offline. The play-only page embeds it too.
- **Checked after the fix:** lint clean, `npm test` 51 passed, `npm run test:e2e` 18 passed (2 skipped on purpose). Screenshots of the history page with 5 check-ins and with none, on desktop and phone: no sideways scrolling, and the browser reports Inter as loaded.
- **Retry:** Jiyeon did the task again on the new version and said it looks better now (Dec 10, 2026; my summary of what she told me). Her result is on [issue #3](https://github.com/joycerhee/is218-unwind/issues/3), and the issue is closed.
- **Swap:** TODO: I try Jiyeon's app without coaching and leave my notes in her repo.

### Setup someone can follow

The [README](README.md#run-it-mac-or-windows) has the steps: install Node 20+, then `npm install` and `npm start`, and open http://localhost:3000. My classmate's run is the test of whether these steps work (above).

There's also a play-only copy with no install: https://joycerhee.github.io/is218-unwind/play/ (no sign-in or saved history there).

### Tests I actually ran

| Command | Result |
|---|---|
| `npm test` | 51 passed, 0 failed (Dec 10, 2026) |
| `npm run test:e2e` | 18 passed, 2 skipped on purpose (Dec 10, 2026) |
| `npm run lint` | Clean |
| **CI on GitHub** | Passed on every push today. Latest run: https://github.com/joycerhee/is218-unwind/actions |

These ran again after Jiyeon's fix (history redesign and font) and all passed.

### Design pattern, AI, and how I checked it

- **Pattern:** Strategy. Each game has its own scorer in `src/games/scorers.js`, and the save code just calls `scorers[game](result)`. Adding a game means adding one scorer, not editing the save route. Details in [Integrated Build](#design-pattern-result-strategy-vs-ifelse).
- **What AI helped with:** Claude wrote most of the code and tests from my SPEC, and built the desk/laptop redesign from my idea and example screenshots.
- **How I checked it:** unit tests written first and seen failing, automated tests for every Review 3 check, CI on every push, and screenshots of every screen on desktop and phone. TODO: my own full run-through on my Mac.

### Checked vs. still planned

- **Checked:** everything in the tests table above, CI, Jiyeon's run-through, and her retry.
- **Still planned:** my test of Jiyeon's app (above), Lighthouse accessibility score, timing Box Breathing with my phone stopwatch, my own full run-through on my Mac.

### Links

- Research site: https://joycerhee.github.io/is218-unwind/
- Career research site: https://joycerhee.github.io/is218-career-research/

### Review 4 submission lines

- **Changed:** Redesigned the history page and bundled the Inter font after Jiyeon's review ([issue #3](https://github.com/joycerhee/is218-unwind/issues/3)).
- **Checked:** Jiyeon did the full task uncoached and it all worked; after the fix, 51 unit/integration + 18 browser tests and CI pass.
- **Next:** Jiyeon retried and said it looks better; next is the final demo.
