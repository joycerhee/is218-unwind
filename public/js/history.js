// Private dashboard: summary, graph, and table of this user's check-ins only.
(async () => {
  if (!(await requireUser())) return;
  const $ = (id) => document.getElementById(id);
  const saved = Number(new URLSearchParams(location.search).get('saved'));
  if (saved > 0) showMsg($('notice'), `Saved ${saved} check-in${saved === 1 ? '' : 's'} you played before signing in.`, 'ok');

  const [list, stats] = await Promise.all([Api.get('/api/checkins'), Api.get('/api/stats')]);
  const checkIns = list.data.checkIns || [];
  const { summary, byDay } = stats.data;

  if (checkIns.length === 0) {
    $('empty').hidden = false;
    return;
  }
  $('filled').hidden = false;

  // Headline in plain words
  const drop = summary.avgDrop;
  $('headline').textContent =
    drop > 0
      ? `Over your ${summary.count} check-in${summary.count === 1 ? '' : 's'}, your stress dropped by ${drop} point${drop === 1 ? '' : 's'} on average.`
      : drop < 0
        ? `Over your ${summary.count} check-ins, your stress went up by ${-drop} on average. Maybe try a different game.`
        : `Over your ${summary.count} check-ins, your stress stayed about the same on average.`;
  $('s-count').textContent = summary.count;
  $('s-before').textContent = summary.avgBefore;
  $('s-after').textContent = summary.avgAfter;
  $('s-best').textContent = GAME_NAMES[summary.bestGame];
  $('s-best-tile').dataset.game = summary.bestGame;
  // Big number up top: minus = stress went down (good)
  $('big-change').textContent = drop > 0 ? `−${drop}` : drop < 0 ? `+${-drop}` : '±0';
  $('big-change').dataset.trend = drop > 0 ? 'down' : drop < 0 ? 'up' : 'same';

  // List: newest first. Text only (textContent), never HTML from the server.
  const when = (s) => new Date(`${s.replace(' ', 'T')}Z`).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const cell = (tr, text, className) => {
    const td = document.createElement('td');
    if (className) td.className = className;
    if (text !== undefined) td.textContent = text;
    tr.appendChild(td);
    return td;
  };
  for (const c of checkIns) {
    const tr = document.createElement('tr');
    cell(tr, when(c.created_at), 'when');
    const gamesTd = cell(tr, undefined, 'games');
    for (const g of c.games) {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.dataset.game = g.game;
      chip.textContent = `${GAME_NAMES[g.game]} (${g.finished ? scoreText(g.game, g.score) : 'left early'})`;
      gamesTd.appendChild(chip);
    }
    cell(tr, c.stress_before, 'num before');
    cell(tr, c.stress_after, 'num after');
    const d = c.stress_before - c.stress_after;
    const badge = document.createElement('span');
    badge.className = `badge ${d > 0 ? 'down' : d < 0 ? 'up' : 'same'}`;
    badge.textContent = d > 0 ? `↓ ${d}` : d < 0 ? `↑ ${-d}` : 'same';
    badge.setAttribute('aria-label', d > 0 ? `down ${d}` : d < 0 ? `up ${-d}` : 'no change');
    cell(tr, undefined, 'change').appendChild(badge);
    $('rows').appendChild(tr);
  }

  // Graph: oldest → newest, by check-in or by day
  const perCheckIn = [...checkIns].reverse().map((c, i) => ({ label: `#${i + 1}`, before: c.stress_before, after: c.stress_after }));
  const perDay = byDay.map((d) => ({ label: d.day.slice(5), before: d.before, after: d.after }));
  const show = (which) => {
    $('by-checkin').setAttribute('aria-pressed', String(which === 'checkin'));
    $('by-day').setAttribute('aria-pressed', String(which === 'day'));
    drawStressChart($('chart'), which === 'checkin' ? perCheckIn : perDay);
  };
  $('by-checkin').addEventListener('click', () => show('checkin'));
  $('by-day').addEventListener('click', () => show('day'));
  show('checkin');
})();
