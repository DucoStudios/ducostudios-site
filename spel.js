// Stapla: släpp blocket i rätt läge och bygg tornet så högt du kan.
// Det som hamnar utanför kapas av. Pricka exakt tre gånger i rad så växer blocket tillbaka.
(() => {
  const root = document.getElementById('game');
  const dock = document.getElementById('gameDock');
  const panel = document.getElementById('gamePanel');
  const closeBtn = document.getElementById('gameClose');
  const cv = document.getElementById('gCanvas');
  const ctx = cv.getContext('2d');
  const elScore = document.getElementById('gScore');
  const elBest = document.getElementById('gBest');
  const elDockBest = document.getElementById('dockBest');
  const over = document.getElementById('gOver');
  const goN = document.getElementById('goN');
  const goMsg = document.getElementById('goMsg');
  const again = document.getElementById('gAgain');
  const talk = document.getElementById('gTalk');

  const W = 320, H = 400, BH = 22, MAXW = 168;
  const C = { blue: '#1737c4', cream: '#fbf0dc', cream2: '#efe0c2', red: '#ff503c', ink: '#0a0e24' };
  const KEY = 'duco-stapla-best';

  let best = +(localStorage.getItem(KEY) || 0);
  let state = 'start'; // start | play | over
  let tower, cur, debris, score, perfectRun, camY, camTarget, flash, raf = 0, open = false, last = 0;

  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const showBest = () => {
    elBest.textContent = best;
    elDockBest.textContent = best ? `Rekord: ${best} våningar` : 'Bygg ett torn';
  };
  showBest();

  function reset() {
    tower = [{ x: (W - MAXW) / 2, w: MAXW, lvl: 0 }];
    score = 0; perfectRun = 0; debris = []; flash = 0;
    camY = 0; camTarget = 0;
    spawn();
    elScore.textContent = '0';
    over.hidden = true;
  }

  function spawn() {
    const top = tower[tower.length - 1];
    const speed = Math.min(1.6 + score * 0.09, 5.2);
    const fromLeft = score % 2 === 0;
    cur = { x: fromLeft ? 0 : W - top.w, w: top.w, lvl: top.lvl + 1, v: fromLeft ? speed : -speed };
  }

  // världs-y (nivå) till skärm-y
  const yOf = lvl => H - 40 - (lvl + 1) * BH + camY;

  function drop() {
    if (state === 'start') { state = 'play'; return; }
    if (state !== 'play') return;
    const top = tower[tower.length - 1];
    const left = Math.max(cur.x, top.x);
    const right = Math.min(cur.x + cur.w, top.x + top.w);
    const overlap = right - left;

    if (overlap <= 0) {
      debris.push({ x: cur.x, w: cur.w, y: yOf(cur.lvl), vy: 0, vr: (cur.v > 0 ? 1 : -1) * 0.04, r: 0, c: C.red });
      return end();
    }

    if (Math.abs(cur.x - top.x) <= 4) {
      // Perfekt: lås till blocket under, tre i rad ger tillbaka bredd
      perfectRun++;
      let w = top.w, x = top.x;
      if (perfectRun >= 3 && w < MAXW) { const g = Math.min(12, MAXW - w); x -= g / 2; w += g; }
      tower.push({ x, w, lvl: cur.lvl, perfect: true });
      flash = 1;
    } else {
      perfectRun = 0;
      const cutX = cur.x < top.x ? cur.x : right;
      const cutW = cur.w - overlap;
      debris.push({ x: cutX, w: cutW, y: yOf(cur.lvl), vy: 0, vr: (cur.x < top.x ? -1 : 1) * 0.03, r: 0, c: C.cream });
      tower.push({ x: left, w: overlap, lvl: cur.lvl });
    }
    score++;
    elScore.textContent = score;
    // kameran följer i hela våningssteg
    const lift = Math.max(0, (tower.length - 8) * BH);
    camTarget = lift;
    spawn();
  }

  function end() {
    state = 'over';
    if (score > best) { best = score; localStorage.setItem(KEY, best); showBest(); }
    goN.textContent = score;
    goMsg.textContent =
      score < 5 ? 'Bra grund. Resten bygger vi.' :
      score < 12 ? 'Stabilt. Ungefär som en bra säljsida.' :
      score < 25 ? 'Det där är en hel plattform.' :
      'Du borde bygga med oss. Hör av dig.';
    setTimeout(() => { over.hidden = false; again.focus({ preventScroll: true }); }, 650);
  }

  function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), h); }

  function frame(now) {
    if (!open) return;
    const dt = Math.min(2, (now - last) / 16.67 || 1); last = now;

    if (state === 'play') {
      cur.x += cur.v * dt;
      const top = tower[tower.length - 1];
      if (cur.x > W - cur.w * 0.15 && cur.v > 0) cur.v *= -1;
      if (cur.x < -cur.w * 0.85 && cur.v < 0) cur.v *= -1;
      void top;
    }
    camY += (camTarget - camY) * Math.min(1, 0.18 * dt);

    // bakgrund
    rect(0, 0, W, H, C.blue);
    ctx.strokeStyle = 'rgba(251,240,220,0.08)'; ctx.lineWidth = 1; ctx.beginPath();
    const off = (camY % 32);
    for (let x = 0; x <= W; x += 32) { ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, H); }
    for (let y = -32; y <= H; y += 32) { ctx.moveTo(0, y + off + .5); ctx.lineTo(W, y + off + .5); }
    ctx.stroke();

    // mark
    const groundY = H - 40 + camY;
    if (groundY < H) rect(0, groundY, W, H - groundY, C.ink);

    // tornet
    tower.forEach((b, i) => {
      const y = yOf(b.lvl);
      if (y > H || y < -BH) return;
      rect(b.x, y, b.w, BH - 2, i % 2 ? C.cream : C.cream2);
      if (b.perfect) rect(b.x, y + BH - 5, b.w, 3, C.red);
    });

    // aktivt block
    if (state !== 'over' && cur) {
      const y = yOf(cur.lvl);
      rect(cur.x, y, cur.w, BH - 2, C.red);
    }

    // avkapade bitar faller och snurrar
    debris = debris.filter(d => d.y < H + 60);
    debris.forEach(d => {
      d.vy += 0.5 * dt; d.y += d.vy * dt; d.r += d.vr * dt;
      ctx.save(); ctx.translate(d.x + d.w / 2, d.y + BH / 2); ctx.rotate(d.r);
      ctx.fillStyle = d.c; ctx.globalAlpha = 0.85; ctx.fillRect(-d.w / 2, -BH / 2, d.w, BH - 2);
      ctx.restore();
    });

    // perfekt-blink
    if (flash > 0) {
      const top = tower[tower.length - 1];
      ctx.strokeStyle = `rgba(255,80,60,${flash})`; ctx.lineWidth = 3;
      const g = (1 - flash) * 14;
      ctx.strokeRect(top.x - g, yOf(top.lvl) - g, top.w + g * 2, BH - 2 + g * 2);
      ctx.fillStyle = `rgba(251,240,220,${flash})`;
      ctx.font = '800 15px Archivo, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(perfectRun >= 3 ? 'Perfekt, blocket växer' : 'Perfekt', W / 2, yOf(top.lvl) - 18 - g);
      flash = Math.max(0, flash - 0.03 * dt);
    }

    if (state === 'start') {
      ctx.fillStyle = 'rgba(10,14,36,0.55)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = C.cream; ctx.textAlign = 'center';
      ctx.font = '900 34px Archivo, sans-serif';
      ctx.fillText('STAPLA', W / 2, H / 2 - 18);
      ctx.font = '500 14px "Schibsted Grotesk", sans-serif';
      ctx.fillText('Tryck för att börja', W / 2, H / 2 + 12);
      rect(W / 2 - 8, H / 2 + 34, 16, 16, C.red);
    }

    raf = requestAnimationFrame(frame);
  }

  function setOpen(v) {
    open = v;
    root.dataset.open = String(v);
    panel.hidden = !v;
    dock.setAttribute('aria-expanded', String(v));
    if (v) {
      if (!tower || state === 'over') { state = 'start'; reset(); }
      last = performance.now();
      cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    } else {
      cancelAnimationFrame(raf);
      dock.focus({ preventScroll: true });
    }
  }

  dock.addEventListener('click', () => setOpen(true));
  closeBtn.addEventListener('click', () => setOpen(false));
  cv.addEventListener('pointerdown', e => { e.preventDefault(); drop(); });
  again.addEventListener('click', () => { reset(); state = 'play'; cv.focus?.(); });
  talk.addEventListener('click', () => setOpen(false));
  addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') return setOpen(false);
    if (e.code === 'Space' && !/^(INPUT|TEXTAREA|BUTTON|A)$/.test(document.activeElement?.tagName || '')) {
      e.preventDefault(); drop();
    }
  });
  // Mellanslag ska funka även direkt efter att man öppnat via knappen
  cv.tabIndex = 0;
  cv.addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); e.stopPropagation(); drop(); } });
  dock.addEventListener('click', () => setTimeout(() => cv.focus({ preventScroll: true }), 0));
})();
