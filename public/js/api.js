// Small helpers every page uses: talk to the server, show messages, draw the top bar.
const Api = {
  async call(method, url, body) {
    const res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
    });
    let data = {};
    try { data = await res.json(); } catch { /* empty body */ }
    return { ok: res.ok, status: res.status, data };
  },
  get: (url) => Api.call('GET', url),
  post: (url, body = {}) => Api.call('POST', url, body),
  patch: (url, body = {}) => Api.call('PATCH', url, body),
};

function showMsg(el, text, kind = 'error') {
  el.className = `msg ${kind}`;
  el.textContent = text; // textContent, never innerHTML, so user text can't inject HTML
}

// Pages that need you signed in call this first. Not signed in → go to the sign-in page.
// (The main page works signed out, so it doesn't call this.)
async function requireUser() {
  const res = await Api.get('/api/me');
  if (!res.ok) {
    window.location.href = '/login.html?signedOut=1';
    return null;
  }
  drawTopBar(res.data.user);
  return res.data.user;
}

function drawTopBar(user) {
  const who = document.getElementById('who');
  if (who) who.textContent = `Hi, ${user.displayName}`;
  const here = window.location.pathname;
  document.querySelectorAll('nav.main a').forEach((a) => {
    if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page');
  });
  const out = document.getElementById('signout');
  if (out && !out.dataset.wired) {
    out.dataset.wired = '1';
    out.addEventListener('click', async () => {
      await Api.post('/api/logout');
      window.location.href = '/login.html?bye=1';
    });
  }
}

const GAME_NAMES = { memory: 'Memory Match', bubbles: 'Bubble Pop', breathing: 'Box Breathing' };
function scoreText(game, score) {
  if (game === 'memory') return `${score} moves`;
  if (game === 'bubbles') return `${score} sec`;
  return `${score} breath${score === 1 ? '' : 's'}`;
}

// Check-ins played while signed out wait in this tab (sessionStorage) until you sign in.
// Saving is safe to repeat: the server ignores a clientRunId it already has.
async function savePendingRounds() {
  let pending = [];
  try { pending = JSON.parse(sessionStorage.getItem('unwind.pending') || '[]'); } catch { /* bad data: drop it */ }
  let saved = 0;
  for (const round of pending) {
    const res = await Api.post('/api/checkins', round);
    if (res.ok) saved += 1;
  }
  sessionStorage.removeItem('unwind.pending');
  return saved;
}
