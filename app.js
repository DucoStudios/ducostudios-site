// Duco Studios säljsida: nav, tjänsteindex, avslöjanden och det modulära rutnätet i hero.
document.documentElement.classList.add('js');

// Nav blir blå när man lämnat hero
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('solid', window.scrollY > 40);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Tjänsteindex: en rad öppen åt gången
const rows = [...document.querySelectorAll('#serviceIndex .row')];
const setOpen = (row, open) => {
  row.classList.toggle('open', open);
  row.querySelector('.row-head').setAttribute('aria-expanded', String(open));
};
rows.forEach(row => {
  row.querySelector('.row-head').addEventListener('click', () => {
    const open = !row.classList.contains('open');
    rows.forEach(r => setOpen(r, false));
    setOpen(row, open);
  });
});
if (rows[0]) setOpen(rows[0], true);

// Avslöjanden: block klickar på plats när de kommer in i bild
const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { rootMargin: '0px 0px -10% 0px' });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// Hero: modulärt rutnät som tänds under pekaren, i loggans färger
(() => {
  const cv = document.getElementById('heroGrid');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, S, cols, rows, cells, dpr, visible = true;
  let px = -999, py = -999, lastMove = 0, t0 = performance.now();

  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S = W < 640 ? 40 : 64;
    cols = Math.ceil(W / S) + 1; rows = Math.ceil(H / S) + 1;
    cells = new Float32Array(cols * rows);
    reds = new Map();
  };
  let reds = new Map();

  const light = (x, y) => {
    const c = Math.floor(x / S), r = Math.floor(y / S);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const cc = c + dx, rr = r + dy;
      if (cc < 0 || rr < 0 || cc >= cols || rr >= rows) continue;
      const i = rr * cols + cc;
      const v = dx === 0 && dy === 0 ? 1 : 0.45;
      if (cells[i] < v) cells[i] = v;
    }
    if (Math.random() < 0.06) reds.set(r * cols + c, 1);
  };

  const hero = cv.parentElement;
  hero.addEventListener('pointermove', e => {
    const b = cv.getBoundingClientRect();
    px = e.clientX - b.left; py = e.clientY - b.top; lastMove = performance.now();
    light(px, py);
  });

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) requestAnimationFrame(draw); }).observe(cv);

  function draw(now) {
    if (!visible) return;
    ctx.clearRect(0, 0, W, H);
    // Fast rutnät
    ctx.strokeStyle = 'rgba(251,240,220,0.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c <= cols; c++) { ctx.moveTo(c * S + .5, 0); ctx.lineTo(c * S + .5, H); }
    for (let r = 0; r <= rows; r++) { ctx.moveTo(0, r * S + .5); ctx.lineTo(W, r * S + .5); }
    ctx.stroke();

    // Ingen pekare (mobil, eller stilla): en osynlig "byggare" vandrar i trappsteg
    if (!reduce && now - lastMove > 2500) {
      const k = Math.floor((now - t0) / 140);
      const ax = ((k * 1.7) % (cols + 6)) * S - 3 * S;
      const ay = (Math.sin(k / 9) * 0.32 + 0.38) * H;
      if (k !== draw.k) { light(ax, ay); draw.k = k; }
    }

    for (let i = 0; i < cells.length; i++) {
      const v = cells[i];
      if (v <= 0.01) continue;
      const c = i % cols, r = (i / cols) | 0;
      // trappstegsavtoning, inte mjuk
      const q = Math.ceil(v * 4) / 4;
      ctx.fillStyle = `rgba(251,240,220,${q * 0.16})`;
      ctx.fillRect(c * S + 1, r * S + 1, S - 1, S - 1);
      cells[i] = v - 0.012;
    }
    reds.forEach((v, i) => {
      const c = i % cols, r = (i / cols) | 0;
      const q = Math.ceil(v * 3) / 3;
      ctx.fillStyle = `rgba(255,80,60,${q * 0.9})`;
      const m = S * 0.28;
      ctx.fillRect(c * S + m, r * S + m, S - 2 * m, S - 2 * m);
      v -= 0.01;
      if (v <= 0) reds.delete(i); else reds.set(i, v);
    });
    if (!reduce) requestAnimationFrame(draw);
  }

  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(draw);
})();
