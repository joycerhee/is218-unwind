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

  // Headline in plain words, with the number in color
  const drop = summary.avgDrop;
  const n = summary.count;
  const head = $('headline');
  const em = document.createElement('em');
  if (drop > 0) {
    em.className = 'after';
    em.textContent = `dropped by ${drop} point${drop === 1 ? '' : 's'}`;
    head.append(`Over your ${n} check-in${n === 1 ? '' : 's'}, your stress `, em, ' on average.');
  } else if (drop < 0) {
    em.className = 'before';
    em.textContent = `went up by ${-drop}`;
    head.append(`Over your ${n} check-in${n === 1 ? '' : 's'}, your stress `, em, ' on average. Maybe try a different game.');
  } else {
    head.append(`Over your ${n} check-in${n === 1 ? '' : 's'}, your stress stayed about the same on average.`);
  }
  $('s-count').textContent = n;
  $('s-before').textContent = summary.avgBefore;
  $('s-after').textContent = summary.avgAfter;
  $('s-best').textContent = GAME_NAMES[summary.bestGame];

  // List: newest first. Text only (textContent), never HTML from the server.
  const when = (s) => new Date(`${s.replace(' ', 'T')}Z`).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  for (const c of checkIns) {
    const tr = document.createElement('tr');
    const add = (text, className) => {
      const td = document.createElement('td');
      td.className = className;
      td.textContent = text;
      tr.appendChild(td);
    };
    add(when(c.created_at), 'when');
    add(c.games.map((g) => `${GAME_NAMES[g.game]} (${g.finished ? scoreText(g.game, g.score) : 'left early'})`).join(', '), 'games');
    add(c.stress_before, 'num before');
    add(c.stress_after, 'num after');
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
