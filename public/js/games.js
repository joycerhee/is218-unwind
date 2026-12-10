// The three mini games. Each one draws itself into `area`, calls onStart() the first
// time you actually do something, and when it's finished calls onDone(result) with the
// raw result the server's scorer expects. Each returns a stop() function for leaving early.
const Games = {};
const noop = () => {};

// ---------- Memory Match: 16 cards, 8 pairs ----------
Games.memory = function (area, setStatus, onDone, onStart = noop) {
  const faces = [
    ['🌿', 'leaf'], ['🌊', 'wave'], ['🌙', 'moon'], ['☁️', 'cloud'],
    ['🍵', 'tea'], ['🌸', 'flower'], ['⭐', 'star'], ['🐚', 'shell'],
  ];
  const deck = shuffle([...faces, ...faces]);
  let first = null;
  let busy = false;
  let moves = 0;
  let matched = 0;
  let timer = null;

  const grid = document.createElement('div');
  grid.className = 'memory';
  deck.forEach(([emoji, name], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.name = name;
    b.setAttribute('aria-label', `Card ${i + 1}, face down`);
    b.addEventListener('click', () => flip(b, emoji, name, i));
    grid.appendChild(b);
  });
  area.appendChild(grid);
  setStatus('Moves: 0. Pairs found: 0 of 8.');

  function show(b, emoji, name, i) {
    b.textContent = emoji;
    b.classList.add('up');
    b.setAttribute('aria-label', `Card ${i + 1}, ${name}`);
  }
  function hide(b, i) {
    b.textContent = '';
    b.classList.remove('up');
    b.setAttribute('aria-label', `Card ${i + 1}, face down`);
  }

  function flip(b, emoji, name, i) {
    if (busy || b.classList.contains('up')) return;
    onStart();
    show(b, emoji, name, i);
    if (!first) {
      first = { b, i, name };
      return;
    }
    moves += 1;
    if (first.name === name) {
      [first.b, b].forEach((x) => { x.classList.add('matched'); x.disabled = true; });
      matched += 1;
      first = null;
      setStatus(`Moves: ${moves}. Pairs found: ${matched} of 8.`);
      if (matched === 8) onDone({ moves }, `You found all 8 pairs in ${moves} moves.`);
    } else {
      const prev = first;
      first = null;
      busy = true;
      setStatus(`Moves: ${moves}. Not a match. Pairs found: ${matched} of 8.`);
      timer = setTimeout(() => { hide(prev.b, prev.i); hide(b, i); busy = false; }, 900);
    }
  }
  return () => clearTimeout(timer);
};

// ---------- Bubble Pop: 20 bubbles, timed from the first pop ----------
Games.bubbles = function (area, setStatus, onDone, onStart = noop) {
  let left = 20;
  let started = null;
  const wrap = document.createElement('div');
  wrap.className = 'bubbles';
  for (let i = 1; i <= 20; i += 1) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Bubble ${i}`);
    b.addEventListener('click', () => {
      if (started === null) {
        started = performance.now();
        onStart();
      }
      b.classList.add('popped');
      b.disabled = true;
      left -= 1;
      setStatus(`${left} bubble${left === 1 ? '' : 's'} left.`);
      // keep keyboard focus on the next bubble instead of losing it
      const next = wrap.querySelector('button:not(:disabled)');
      if (next) next.focus();
      if (left === 0) {
        const seconds = Math.max(0.1, (performance.now() - started) / 1000);
        onDone({ seconds }, `You popped all 20 bubbles in ${seconds.toFixed(1)} seconds.`);
      }
    });
    wrap.appendChild(b);
  }
  area.appendChild(wrap);
  setStatus('20 bubbles left. Take your time.');
  return noop;
};

// ---------- Box Breathing: 3 breaths of 16 seconds ----------
Games.breathing = function (area, setStatus, onDone, onStart = noop) {
  const BREATHS = 3;
  const { phaseAt, BREATH_MS, SIDE_MS } = window.BreathPhases;
  area.innerHTML = `
    <div class="breath">
      <div class="box" aria-hidden="true"><div class="dot"></div></div>
      <div class="phase" id="phase" aria-live="assertive"></div>
      <div class="row"><button type="button" id="b-start">Start</button>
      <button type="button" class="secondary" id="b-stop" hidden>Stop early</button></div>
    </div>`;
  const dot = area.querySelector('.dot');
  const phaseEl = area.querySelector('#phase');
  const corners = [['-13px', '-13px'], ['-13px', '167px'], ['167px', '167px'], ['167px', '-13px']]; // [left, bottom]
  let timer = null;
  let t0 = 0;
  let lastSide = -1;

  setStatus(`${BREATHS} breaths, about ${(BREATHS * BREATH_MS) / 1000} seconds. Press Start when ready.`);

  function finish(breaths) {
    clearInterval(timer);
    area.querySelector('#b-stop').hidden = true;
    if (breaths < 1) {
      setStatus('Stopped before one full breath. Press Start to try again.');
      area.querySelector('#b-start').hidden = false;
      return;
    }
    onDone({ breaths }, `You finished ${breaths} full breath${breaths === 1 ? '' : 's'}.`);
  }

  area.querySelector('#b-start').addEventListener('click', (e) => {
    onStart();
    e.target.hidden = true;
    const stop = area.querySelector('#b-stop');
    stop.hidden = false;
    stop.focus();
    t0 = performance.now();
    lastSide = -1;
    timer = setInterval(() => {
      const ms = performance.now() - t0;
      const p = phaseAt(ms);
      if (p.breath >= BREATHS) return finish(BREATHS);
      phaseEl.textContent = `${p.phase} · ${p.secondsLeft}`;
      const side = window.BreathPhases.side(ms);
      if (side !== lastSide) {
        // move the dot to the next corner over exactly one side's time
        const [left, bottom] = corners[(side + 1) % 4];
        dot.style.transition = `left ${SIDE_MS}ms linear, bottom ${SIDE_MS}ms linear`;
        dot.style.left = left;
        dot.style.bottom = bottom;
        lastSide = side;
      }
      setStatus(`Breath ${p.breath + 1} of ${BREATHS}.`);
    }, 100);
    stop.addEventListener('click', () => finish(phaseAt(performance.now() - t0).breath), { once: true });
  });
  return () => clearInterval(timer);
};

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
