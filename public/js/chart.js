// Draws the before/after line graph as plain SVG.
// Each point: left-to-right = check-in (or day) order, height = stress 1–5.
function drawStressChart(container, points) {
  // Narrow screens get a narrower drawing, so the text isn't shrunk down to nothing.
  const W = Math.max(320, Math.min(640, container.clientWidth || 640)), H = 260, padL = 36, padR = 16, padT = 16, padB = 40;
  const n = points.length;
  const x = (i) => (n === 1 ? padL + (W - padL - padR) / 2 : padL + (i * (W - padL - padR)) / (n - 1));
  const y = (stress) => padT + ((5 - stress) * (H - padT - padB)) / 4; // 5 at top, 1 at bottom

  const parts = [];
  // grid lines + 1–5 labels
  for (let s = 1; s <= 5; s += 1) {
    parts.push(`<line x1="${padL}" x2="${W - padR}" y1="${y(s)}" y2="${y(s)}" stroke="#d6e0dd" />`);
    parts.push(`<text x="${padL - 10}" y="${y(s) + 4}" font-size="12" text-anchor="end" fill="#55646a">${s}</text>`);
  }
  // bottom labels (thin them out if there are many)
  const every = Math.ceil(n / 8);
  points.forEach((p, i) => {
    if (i % every === 0 || i === n - 1) {
      parts.push(`<text x="${x(i)}" y="${H - 14}" font-size="11" text-anchor="middle" fill="#55646a">${escapeText(p.label)}</text>`);
    }
  });
  // the two lines
  for (const [key, color] of [['before', '#b5523b'], ['after', '#2f6f62']]) {
    const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(' ');
    parts.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="3" />`);
    points.forEach((p, i) => {
      parts.push(`<circle cx="${x(i).toFixed(1)}" cy="${y(p[key]).toFixed(1)}" r="5" fill="${color}"><title>${key}: ${p[key]}</title></circle>`);
    });
  }

  container.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Line graph of stress before and after, ${n} point${n === 1 ? '' : 's'}. Exact numbers are in the table.">${parts.join('')}</svg>`;
}

function escapeText(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}
