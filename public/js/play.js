// One check-in: rate before → play → rate after → save.
(async () => {
  if (!(await requireUser())) return;

  const LABELS = ['', 'Calm', 'A little', 'Some', 'A lot', 'Very'];
  const $ = (id) => document.getElementById(id);
  const state = { game: null, result: null, clientRunId: null };

  // Build the two 1–5 rating scales.
  for (const id of ['before', 'after']) {
    const scale = document.createElement('div');
    scale.className = 'scale';
    for (let n = 1; n <= 5; n += 1) {
      const input = document.createElement('input');
      Object.assign(input, { type: 'radio', name: id, value: String(n), id: `${id}-${n}` });
      const label = document.createElement('label');
      label.htmlFor = input.id;
      label.textContent = n;
      const span = document.createElement('span');
      span.textContent = LABELS[n];
      label.appendChild(span);
      scale.append(input, label);
    }
    $(id).appendChild(scale);
  }
  const rating = (id) => {
    const picked = document.querySelector(`input[name="${id}"]:checked`);
    return picked ? Number(picked.value) : null;
  };

  // Step 1 → 2: pick a game (only after rating "before").
  document.querySelectorAll('[data-game]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!rating('before')) {
        showMsg($('before-msg'), 'Pick how stressed you are (1–5) first.');
        $('before-1').focus();
        return;
      }
      state.game = btn.dataset.game;
      // One id per check-in. If Save is pressed twice, the server sees the same id and saves once.
      state.clientRunId = crypto.randomUUID();
      $('step-before').hidden = true;
      $('step-game').hidden = false;
      $('step-label').textContent = 'Step 2 of 3: play';
      $('game-title').textContent = GAME_NAMES[state.game];
      Games[state.game]($('game-area'), (t) => { $('game-status').textContent = t; }, gameDone);
      const firstButton = $('game-area').querySelector('button');
      if (firstButton) firstButton.focus();
    });
  });

  // Step 2 → 3
  function gameDone(result, summary) {
    state.result = result;
    $('step-game').hidden = true;
    $('step-after').hidden = false;
    $('step-label').textContent = 'Step 3 of 3: how do you feel now?';
    $('game-result').textContent = summary;
    $('after-1').focus();
  }

  // Save
  $('save').addEventListener('click', async () => {
    const after = rating('after');
    if (!after) return showMsg($('save-msg'), 'Pick how stressed you are now (1–5).');
    $('save').disabled = true;
    const res = await Api.post('/api/checkins', {
      game: state.game,
      result: state.result,
      stressBefore: rating('before'),
      stressAfter: after,
      clientRunId: state.clientRunId,
    });
    if (res.ok) {
      const before = rating('before');
      const change = before - after;
      const how = change > 0 ? `down ${change}` : change < 0 ? `up ${-change}` : 'the same';
      showMsg($('save-msg'), `Saved. Your stress went from ${before} to ${after} (${how}).`, 'ok');
      $('next').hidden = false;
      document.querySelectorAll('input[name="after"]').forEach((i) => { i.disabled = true; });
    } else if (res.status === 401) {
      showMsg($('save-msg'), 'Your sign-in expired. Sign in again, then check in again.');
    } else {
      $('save').disabled = false; // same clientRunId, so trying again can't double-save
      showMsg($('save-msg'), res.data.error || 'Could not save. Try again.');
    }
  });
})();
