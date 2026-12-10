// The main Unwind page: desk → zoom into laptop → rate before → game hub
// (play any games, as many times as you want) → "Done stressing?" → rate after → results graph.
// Works signed out too. Signed-out check-ins wait in sessionStorage until you log in.
(() => {
  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduceMotion ? 0 : ms));
  const GAME_TAGS = { breathing: 'Destress', bubbles: 'Destress', memory: 'Just for fun' };
  const GAME_ORDER = ['breathing', 'bubbles', 'memory'];

  let user = null;
  let round = null; // { clientRunId, stressBefore, games: [{ game, finished, result }] }

  function newRound() {
    round = { clientRunId: crypto.randomUUID(), stressBefore: null, games: [] };
    updateHud();
  }

  // ---------- who is signed in ----------
  Api.get('/api/me').then((res) => {
    if (!res.ok) return;
    user = res.data.user;
    $('who').textContent = `Hi, ${user.displayName}`;
    $('nav-history').hidden = false;
    $('nav-login').textContent = 'Account';
    $('nav-login').href = '/account.html';
  });

  // ---------- moving between screens ----------
  let current = $('stage-desk');
  async function go(nextId, direction = 'up') {
    const next = $(nextId);
    if (next === current) return;
    document.body.className = `at-${nextId.replace('stage-', '')}`;
    next.hidden = false;
    next.classList.add('is-on', `enter-${direction}`);
    current.classList.add(`leave-${direction}`);
    const prev = current;
    current = next;
    await wait(750);
    prev.hidden = true;
    prev.classList.remove('is-on', 'leave-up', 'leave-down');
    next.classList.remove('enter-up', 'enter-down');
    const heading = next.querySelector('h2[tabindex]');
    if (heading) heading.focus({ preventScroll: true });
  }

  // ---------- 0. desk: notes drift with the mouse, laptop zooms in ----------
  const desk = $('desk');
  const clutter = [...desk.querySelectorAll('[data-depth]')];
  if (!reduceMotion) {
    window.addEventListener('pointermove', (e) => {
      if (current.id !== 'stage-desk') return;
      const dx = e.clientX / window.innerWidth - 0.5;
      const dy = e.clientY / window.innerHeight - 0.5;
      for (const el of clutter) {
        const d = Number(el.dataset.depth);
        el.style.translate = `${(-dx * d).toFixed(1)}px ${(-dy * d).toFixed(1)}px`;
      }
    });
  }

  $('laptop').addEventListener('click', async () => {
    newRound();
    const screen = $('screen').getBoundingClientRect();
    const box = desk.getBoundingClientRect();
    const cx = screen.left + screen.width / 2 - box.left;
    const cy = screen.top + screen.height / 2 - box.top;
    const scale = Math.max(window.innerWidth / screen.width, window.innerHeight / screen.height) * 1.15;
    desk.style.transformOrigin = `${cx}px ${cy}px`;
    desk.style.setProperty('--zoom', scale.toFixed(2));
    document.body.classList.add('zooming');
    await wait(1050);
    document.body.classList.remove('zooming');
    await go('stage-before', 'fade');
    desk.style.removeProperty('--zoom');
  });

  // ---------- 1 & 3. the 1–5 scales ----------
  for (const scale of document.querySelectorAll('.scale')) {
    const when = scale.dataset.when;
    for (let n = 1; n <= 5; n += 1) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dot-btn';
      b.textContent = n;
      b.id = `${when}-${n}`;
      b.setAttribute('aria-label', `${n}${n === 1 ? ', calm' : n === 5 ? ', very stressed' : ''}`);
      b.style.setProperty('--i', n);
      b.addEventListener('click', () => pickStress(when, n, b));
      scale.appendChild(b);
    }
  }

  async function pickStress(when, n, button) {
    button.closest('.scale').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === button)));
    await wait(350);
    if (when === 'before') {
      round.stressBefore = n;
      await go('stage-hub', 'up');
      $('hub').scrollTo({ top: 0 });
    } else {
      round.stressAfter = n;
      await showResults();
    }
  }

  // ---------- 2. hub: scroll reveal, ghost text parallax, HUD ----------
  const hub = $('hub');
  const panels = [...hub.querySelectorAll('.panel')];
  const seen = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.target.classList.toggle('in-view', e.isIntersecting)),
    { root: hub, threshold: 0.45 },
  );
  panels.forEach((p) => seen.observe(p));
  hub.addEventListener('scroll', () => {
    for (const p of panels) {
      const progress = (p.offsetTop - hub.scrollTop) / hub.clientHeight; // 1 below → 0 here → -1 above
      p.style.setProperty('--p', progress.toFixed(3));
    }
  }, { passive: true });

  function triedGames() {
    return new Set(round ? round.games.map((g) => g.game) : []);
  }

  function updateHud() {
    const tried = triedGames();
    $('hud-count').textContent = tried.size;
    document.querySelectorAll('[data-dot]').forEach((d) => d.classList.toggle('on', tried.has(d.dataset.dot)));
    for (const p of hub.querySelectorAll('.game-panel')) {
      p.querySelector('.played-badge').hidden = !tried.has(p.dataset.game);
    }
    const n = round ? round.games.length : 0;
    $('hud').classList.toggle('all', tried.size === 3);
    $('done-text').textContent =
      n === 0
        ? 'Play at least one game first. Then rate how you feel and see your graph.'
        : tried.size === 3
          ? "You've tried all three. Nice. Ready to see if it helped?"
          : `You've played ${n} game${n === 1 ? '' : 's'}. Keep going, or check out and see if it helped.`;
  }

  function toDone() {
    $('done-panel').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  }
  $('hud-done').addEventListener('click', toDone);

  $('done-btn').addEventListener('click', async () => {
    if (!round || round.games.length === 0) {
      showMsg($('done-msg'), 'Play at least one game first, even a short one.');
      return;
    }
    $('done-msg').textContent = '';
    $('stage-after').querySelectorAll('button[aria-pressed]').forEach((b) => b.removeAttribute('aria-pressed'));
    await go('stage-after', 'up');
  });

  $('after-back').addEventListener('click', () => go('stage-hub', 'down'));

  // ---------- game overlay ----------
  const overlay = $('overlay');
  let stopGame = null;
  let openedFrom = null;
  let entry = null; // this play's row in round.games, created on your first move

  function openGame(game, fromButton) {
    openedFrom = fromButton;
    const panel = hub.querySelector(`.game-panel[data-game="${game}"]`);
    overlay.style.setProperty('--g1', panel.style.getPropertyValue('--g1'));
    overlay.style.setProperty('--g2', panel.style.getPropertyValue('--g2'));
    const r = fromButton.getBoundingClientRect();
    overlay.style.setProperty('--ox', `${r.left + r.width / 2}px`);
    overlay.style.setProperty('--oy', `${r.top + r.height / 2}px`);

    $('ov-eyebrow').textContent = `${GAME_TAGS[game]} · Game 0${GAME_ORDER.indexOf(game) + 1}`;
    $('ov-title').textContent = GAME_NAMES[game];
    $('ov-done').hidden = true;
    $('game-area').innerHTML = '';
    $('game-area').hidden = false;
    entry = null;

    overlay.hidden = false;
    overlay.classList.remove('closing');
    void overlay.offsetWidth; // restart the circle animation
    overlay.classList.add('opening');
    document.body.classList.add('overlay-open');

    const started = () => {
      if (entry) return;
      entry = { game, finished: false };
      round.games.push(entry);
      updateHud();
      $('hud-live').textContent = `${GAME_NAMES[game]} counted as played.`;
    };
    stopGame = Games[game](
      $('game-area'),
      (text) => { $('game-status').textContent = text; },
      (result, message) => {
        started();
        entry.finished = true;
        entry.result = result;
        stopGame = null;
        updateHud();
        $('ov-result').textContent = message;
        if (game === 'bubbles') $('game-area').hidden = true; // nothing left to look at
        $('ov-done').hidden = false;
        $('ov-back').focus();
      },
      started,
    );
    $('ov-title').focus();
  }

  async function closeGame() {
    if (overlay.hidden) return;
    if (stopGame) stopGame();
    stopGame = null;
    overlay.classList.remove('opening');
    overlay.classList.add('closing');
    await wait(450);
    overlay.hidden = true;
    overlay.classList.remove('closing');
    document.body.classList.remove('overlay-open');
    if (openedFrom) openedFrom.focus({ preventScroll: true });
  }

  hub.querySelectorAll('[data-play]').forEach((b) => b.addEventListener('click', () => openGame(b.dataset.play, b)));
  $('ov-exit').addEventListener('click', closeGame);
  $('ov-back').addEventListener('click', closeGame);
  $('ov-again').addEventListener('click', () => {
    const game = openedFrom.dataset.play;
    overlay.hidden = true;
    openGame(game, openedFrom);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overlay.hidden) {
      e.preventDefault();
      closeGame();
    } else if ((e.key === 'd' || e.key === 'D') && current.id === 'stage-hub' && overlay.hidden &&
      !e.metaKey && !e.ctrlKey && !e.altKey) {
      toDone();
    }
  });
  // keep Tab inside the game while it's open
  overlay.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const items = [...overlay.querySelectorAll('button:not(:disabled):not([hidden]), [tabindex="-1"]')]
      .filter((el) => el.offsetParent !== null && el.tabIndex >= 0);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // ---------- 4. results ----------
  function body() {
    return {
      clientRunId: round.clientRunId,
      stressBefore: round.stressBefore,
      stressAfter: round.stressAfter,
      games: round.games.map(({ game, finished, result }) => (finished ? { game, finished, result } : { game, finished })),
    };
  }

  function playedList() {
    const counts = {};
    for (const g of round.games) counts[g.game] = (counts[g.game] || 0) + 1;
    return Object.entries(counts).map(([g, n]) => `${GAME_NAMES[g]}${n > 1 ? ` ×${n}` : ''}`).join(' · ');
  }

  async function showResults() {
    const { stressBefore: b, stressAfter: a } = round;
    $('res-before').textContent = b;
    $('res-after').textContent = a;
    const diff = b - a;
    $('res-line').textContent =
      diff > 0 ? `Your stress went down ${diff} point${diff === 1 ? '' : 's'}.`
        : diff < 0 ? `Your stress went up ${-diff} point${diff === -1 ? '' : 's'}. That happens. Try a different game next time.`
          : 'Your stress stayed the same this time.';
    $('stage-results').dataset.trend = diff > 0 ? 'down' : diff < 0 ? 'up' : 'same';
    $('res-games').textContent = `You played: ${playedList()}`;
    $('save-msg').textContent = '';
    $('res-empty').hidden = true;
    $('res-note').textContent = '';
    $('chart').innerHTML = '';

    await go('stage-results', 'up');

    if (!user) {
      // Guest: show this round only, keep it so logging in can save it.
      const pending = JSON.parse(sessionStorage.getItem('unwind.pending') || '[]').slice(-9);
      if (!pending.some((p) => p.clientRunId === round.clientRunId)) pending.push(body());
      sessionStorage.setItem('unwind.pending', JSON.stringify(pending));
      $('trend-h').textContent = 'This check-in';
      drawRoundChart($('chart'), b, a);
      $('res-note').textContent = 'Just this check-in. Nothing has been saved yet.';
      $('res-empty').hidden = false;
      return;
    }

    const res = await Api.post('/api/checkins', body());
    if (res.status === 401) {
      user = null;
      return showResults();
    }
    if (!res.ok) {
      showMsg($('save-msg'), res.data.error || 'Could not save. Try again.');
      return;
    }
    $('res-history').hidden = false;
    const list = (await Api.get('/api/checkins')).data.checkIns || [];
    const points = [...list].reverse().map((c, i) => ({ label: `#${i + 1}`, before: c.stress_before, after: c.stress_after }));
    $('trend-h').textContent = points.length === 1 ? 'This check-in' : 'Stress over time';
    if (points.length === 1) drawRoundChart($('chart'), b, a);
    else drawStressChart($('chart'), points);
    showMsg($('save-msg'), 'Saved to your history.', 'ok');
    $('res-note').textContent = points.length === 1
      ? 'This is your first saved check-in. Come back after another one to see a trend.'
      : `${points.length} saved check-ins. The last dot is this one.`;
  }

  $('again').addEventListener('click', async () => {
    newRound();
    document.querySelectorAll('.scale button').forEach((x) => x.removeAttribute('aria-pressed'));
    await go('stage-before', 'down');
  });
})();
