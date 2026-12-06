(() => {
  const $ = (sel) => document.querySelector(sel),
    room = document.body.className;
  const url = new URL(location.href);
  let mix = url.searchParams.get('light') === 'amber' ? 100 : 0;
  const range = $('input[type=range]'),
    canvas = $('canvas');
  function draw() {
    if (!canvas) return;
    const r = canvas.getBoundingClientRect(),
      ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * ratio);
    canvas.height = Math.round(r.height * ratio);
    const c = canvas.getContext('2d');
    c.scale(ratio, ratio);
    const unit = Math.min(r.width / 710, r.height / 375);
    c.translate((r.width - 710 * unit) / 2, (r.height - 375 * unit) / 2);
    c.scale(unit, unit);
    const line = (pts, color = '#dfe6e6', width = 1.5) => {
      c.beginPath();
      c.strokeStyle = color;
      c.lineWidth = width;
      pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
    };
    const ellipse = (x, y, rx, ry, fill, lineColor = '#e6e6d6') => {
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      c.fillStyle = fill;
      c.fill();
      c.lineWidth = 1.7;
      c.strokeStyle = lineColor;
      c.stroke();
    };
    const rgb = [
      159 + Math.round(0.9 * mix),
      224 - Math.round(0.63 * mix),
      252 - Math.round(1.63 * mix),
    ].join(',');
    const glow = c.createLinearGradient(0, 112, 0, 320);
    glow.addColorStop(0, 'rgba(' + rgb + ',.06)');
    glow.addColorStop(1, 'rgba(' + rgb + ',.57)');
    c.beginPath();
    c.moveTo(228, 108);
    c.lineTo(334, 108);
    c.lineTo(427, 312);
    c.lineTo(123, 312);
    c.closePath();
    c.fillStyle = glow;
    c.fill();
    line(
      [
        [206, 106],
        [123, 312],
        [426, 312],
        [348, 106],
      ],
      'rgba(' + rgb + ',.7)',
    );
    ellipse(492, 305, 54, 9, '#20375a');
    line([
      [438, 305],
      [438, 291],
      [546, 291],
      [546, 305],
    ]);
    ellipse(492, 291, 54, 10, '#284469');
    line(
      [
        [491, 290],
        [331, 91],
      ],
      '#e3e5d8',
      6,
    );
    line(
      [
        [496, 287],
        [335, 88],
      ],
      '#8aa1ba',
      2,
    );
    ellipse(492, 287, 10, 10, '#1a2e4c');
    ellipse(281, 93, 68, 12, '#335275');
    line([
      [213, 93],
      [213, 105],
      [349, 105],
      [349, 93],
    ]);
    ellipse(281, 106, 68, 11, '#253b61');
    line(
      [
        [109, 314],
        [184, 298],
        [243, 313],
        [290, 301],
        [377, 311],
        [426, 306],
      ],
      '#f9e2b8',
      3,
    );
    line(
      [
        [92, 329],
        [576, 329],
      ],
      '#8aa1ba',
    );
    line(
      [
        [342, 88],
        [399, 55],
        [498, 55],
      ],
      '#a6bcd4',
    );
    line(
      [
        [465, 223],
        [538, 179],
        [645, 179],
      ],
      '#a6bcd4',
    );
    c.font = '12px monospace';
    c.fillStyle = '#e3e9de';
    c.fillText('Disc head', 420, 49);
    c.fillText('Pivot arm', 553, 173);
  }
  function paint() {
    const amber = mix >= 50,
      state = amber ? 'amber' : 'daylight',
      label = amber ? 'Amber' : 'Daylight';
    document.body.dataset.light = state;
    document
      .querySelectorAll('[data-state]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.state === state)));
    document
      .querySelectorAll('[data-label]')
      .forEach((n) => (n.textContent = room === 'bench' && mix > 0 && mix < 100 ? 'Mixed field' : label));
    const pic = $('[data-picture]');
    if (pic) {
      const path =
        room === 'folio' ? (amber ? 'luma-room-amber' : 'luma-room') : amber ? 'luma-amber' : 'luma-studio';
      pic.src = '../../assets/' + path + '.webp';
    }
    if (room === 'folio') {
      $('[data-folio-title]').textContent = amber ? 'After the light.' : 'Beside the book.';
      $('[data-folio-page]').textContent = amber ? 'Leaf 02 / 02' : 'Leaf 01 / 02';
      $('[data-folio-copy]').textContent = amber
        ? 'The room draws in. Under the disc, the last lines of a chapter turn amber.'
        : 'On the corner of a reading table, a brushed edge catches the afternoon.';
      $('[data-turn]').textContent = amber ? '← Previous leaf' : 'Turn the page →';
    }
    if (range) {
      range.value = mix;
      $('[data-pct]').textContent = mix + '%';
      draw();
    }
    url.searchParams.set('light', state);
    try {
      history.replaceState(null, '', url);
    } catch {}
  }
  document.querySelectorAll('[data-state]').forEach(
    (b) =>
      (b.onclick = () => {
        mix = b.dataset.state === 'amber' ? 100 : 0;
        paint();
      }),
  );
  if ($('[data-turn]')) {
    const turn = () => {
      mix = 100 - mix;
      paint();
    };
    $('[data-turn]').onclick = turn;
    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        turn();
      }
    });
  }
  if (range) {
    range.oninput = () => {
      mix = Number(range.value);
      paint();
    };
    new ResizeObserver(draw).observe(canvas);
  }
  paint();
})();
