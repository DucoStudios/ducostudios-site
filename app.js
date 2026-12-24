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

// Hero: modulärt rutnät som tänds under pekaren, i loggans färger.
// Allt räknas i tid (inte per bildruta), rutorna tonas in och ut mjukt och pekarens väg fylls i mellan händelserna.
(() => {
  const cv = document.getElementById('heroGrid');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H, S, cols, rows, mal, ljus, dpr, visible = true, reds = new Map();
  let px = null, py = null, lastMove = -1e9, t0 = performance.now(), forra = 0, bx = null, by = null;
  const FADE = 0.8, IN = 16; // avtoning per sekund, intoningens fart

  const resize = () => {
    // Mobilens adressfält ändrar höjden vid scroll: börja inte om då, bara när bredden ändras.
    if (cv.clientWidth === W && cells()) { H = cv.clientHeight; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return; }
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S = W < 640 ? 40 : 64;
    cols = Math.ceil(W / S) + 1; rows = Math.ceil(H / S) + 8;
    mal = new Float32Array(cols * rows); ljus = new Float32Array(cols * rows);
    reds = new Map();
  };
  const cells = () => mal && mal.length;

  const light = (x, y, rod = 0.05) => {
    const c = Math.floor(x / S), r = Math.floor(y / S);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const cc = c + dx, rr = r + dy;
      if (cc < 0 || rr < 0 || cc >= cols || rr >= rows) continue;
      const i = rr * cols + cc, v = dx === 0 && dy === 0 ? 1 : 0.45;
      if (mal[i] < v) mal[i] = v;
    }
    const i = r * cols + c;
    if (c >= 0 && r >= 0 && c < cols && r < rows && !reds.has(i) && Math.random() < rod) reds.set(i, { v: 0, mal: 1 });
  };
  // Fyll i vägen mellan två punkter så att snabba rörelser inte lämnar hål.
  const linje = (x0, y0, x1, y1, rod) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (S / 2)));
    for (let k = 1; k <= n; k++) light(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, rod / n);
  };

  const hero = cv.parentElement;
  hero.addEventListener('pointermove', e => {
    const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (px === null || performance.now() - lastMove > 300) light(x, y); else linje(px, py, x, y, 0.06);
    px = x; py = y; lastMove = performance.now();
  }, { passive: true });

  new IntersectionObserver(([e]) => { const fore = visible; visible = e.isIntersecting; if (visible && !fore) { forra = 0; requestAnimationFrame(draw); } }).observe(cv);

  function draw(now) {
    if (!visible) return;
    const dt = forra ? Math.min(0.05, (now - forra) / 1000) : 1 / 60;
    forra = now;
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(251,240,220,0.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c <= cols; c++) { ctx.moveTo(c * S + .5, 0); ctx.lineTo(c * S + .5, H); }
    for (let r = 0; r <= rows; r++) { ctx.moveTo(0, r * S + .5); ctx.lineTo(W, r * S + .5); }
    ctx.stroke();

    // Ingen pekare (mobil, eller stilla): en osynlig "byggare" glider jämnt över rutnätet.
    if (!reduce && now - lastMove > 2500) {
      const t = (now - t0) / 1000;
      const span = W + 6 * S;
      const x = ((t * S * 2.2) % span) - 3 * S;
      const y = (Math.sin(t * 0.75) * 0.3 + 0.4) * H;
      if (bx === null || x < bx) light(x, y, 0.04); else linje(bx, by, x, y, 0.04);
      bx = x; by = y;
    } else bx = null;

    const ut = 1 - Math.exp(-dt * IN);
    for (let i = 0; i < mal.length; i++) {
      if (mal[i] > 0) mal[i] = Math.max(0, mal[i] - dt * FADE);
      const v = (ljus[i] += (mal[i] - ljus[i]) * ut);
      if (v <= 0.004) continue;
      const c = i % cols, r = (i / cols) | 0;
      ctx.fillStyle = `rgba(251,240,220,${(v * v * (3 - 2 * v)) * 0.16})`;
      ctx.fillRect(c * S + 1, r * S + 1, S - 1, S - 1);
    }
    const m = S * 0.28;
    reds.forEach((o, i) => {
      o.mal = Math.max(0, o.mal - dt * 0.6);
      o.v += (o.mal - o.v) * (1 - Math.exp(-dt * 12));
      if (o.mal === 0 && o.v < 0.01) { reds.delete(i); return; }
      const c = i % cols, r = (i / cols) | 0;
      ctx.fillStyle = `rgba(255,80,60,${o.v * 0.9})`;
      ctx.fillRect(c * S + m, r * S + m, S - 2 * m, S - 2 * m);
    });
    if (!reduce) requestAnimationFrame(draw);
  }

  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(draw);
})();
