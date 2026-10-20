/* Cyber Run Pro — menu.js : meni prensipal stil jwèt videyo + ajisteman wotè ekran (chaje APRÈ pro.js) */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const menu = document.getElementById('menu-screen'), cv = document.getElementById('menu-bg'), c = cv.getContext('2d');
  const show = menu.querySelector('.mm-show');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Wotè vizib: swiv ba navigatè telefòn lan pou bouton yo pa disparèt ---------- */
  const root = document.documentElement;
  let lastH = 0;
  function fit() {
    const vv = window.visualViewport, h = Math.round(vv ? vv.height * vv.scale : innerHeight);
    if (h && h !== lastH) { lastH = h; root.style.setProperty('--app-h', h + 'px'); }
    if (typeof resize === 'function') resize();
    sizeBg(); kick();
  }
  addEventListener('resize', fit);
  addEventListener('orientationchange', () => setTimeout(fit, 120));
  if (window.visualViewport) visualViewport.addEventListener('resize', fit);

  /* ---------- 2. Enfòmasyon veyikil ---------- */
  const NAMES = { moto: 'Moto Pro', machin: 'Hypercar', truck: 'Cyber Truck', phantom: 'Phantom GT', buggy: 'Cyber Buggy', bolt: 'Bolt X' };
  const TOP = { moto: 340, machin: 290, truck: 310, phantom: 330, buggy: 315, bolt: 360 };          // menm baz ak startGame()
  const STEER = { moto: 0.05, machin: 0.04, truck: 0.04, phantom: 0.045, buggy: 0.048, bolt: 0.062 };  // menm baz ak update() + pro.js
  const pct = (v, a, b) => Math.max(12, Math.min(100, Math.round(100 * (v - a) / (b - a))));
  function info() {
    const t = selectedType;
    document.getElementById('mm-veh-name').textContent = NAMES[t] || t;
    document.getElementById('mm-b-spd').style.width = pct(TOP[t] || 320, 270, 370) + '%';
    document.getElementById('mm-b-ctl').style.width = pct(STEER[t] || 0.04, 0.032, 0.065) + '%';
  }
  const _sv = selectVehicle;
  selectVehicle = function (t) { _sv(t); info(); kick(); };
  info();

  /* ---------- 3. Dekò anime: ciel, solèy, mòn, grid pèspektiv, wout ---------- */
  const PAL = {
    cyberpunk: { grid: '#ff2d75', edge: '#00f5ff' },
    desert: { grid: '#ffaa00', edge: '#ffd166' },
    snow: { grid: '#8ac6ff', edge: '#e8f4ff' },
    rain: { grid: '#2bb4d8', edge: '#38d6ff' }
  };
  const FALLBACK = { sky: ['#10002b', '#ff0055'], sun: '#00ffff', m1: '#2a0a4a', m2: '#150633' };
  let W = 0, H = 0, S = 1, R = { x: 0, y: 0, w: 0, h: 0 }, raf = 0, frame = 0;
  const stars = Array.from({ length: 50 }, (_, i) => [((i * 97) % 100) / 100, ((i * 53) % 100) / 100, 0.4 + (i % 4) * 0.25]);
  const bld = Array.from({ length: 28 }, (_, i) => [i / 28, 0.35 + ((i * 37) % 10) / 14, 0.018 + ((i * 17) % 5) / 160]);

  function sizeBg() {
    S = (window.CRQ && CRQ.s) || 1;
    const w = menu.clientWidth, h = menu.clientHeight;
    if (!w || !h) return;
    cv.width = Math.round(w * S); cv.height = Math.round(h * S); W = cv.width; H = cv.height;
    const mr = menu.getBoundingClientRect(), sr = show.getBoundingClientRect();
    R = { x: (sr.left - mr.left) * S, y: (sr.top - mr.top) * S, w: sr.width * S, h: sr.height * S };
  }

  function scene(t) {
    const E = (window.CRENV && CRENV[currentEnv]) || FALLBACK, P = PAL[currentEnv] || PAL.cyberpunk;
    const hz = H * 0.46, cx = W / 2, sec = t / 1000;
    // ciel
    let g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, E.sky[0]); g.addColorStop(1, E.sky[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, hz + 1);
    if (currentEnv !== 'desert' && currentEnv !== 'rain') {
      c.fillStyle = '#fff';
      for (const s of stars) { c.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(sec + s[0] * 9)); c.fillRect(s[0] * W, s[1] * hz * 0.8, s[2] * 1.6 * S, s[2] * 1.6 * S); }
      c.globalAlpha = 1;
    }
    // solèy ak liy
    const r = Math.min(W * 0.3, hz * 0.52), sy = hz - r * 0.28;
    c.save(); c.beginPath(); c.arc(cx, sy, r, 0, TAU); c.clip();
    g = c.createLinearGradient(0, sy - r, 0, sy + r); g.addColorStop(0, E.sun); g.addColorStop(1, E.sky[1]);
    c.fillStyle = g; c.fillRect(cx - r, sy - r, r * 2, r * 2);
    c.fillStyle = E.sky[1]; for (let j = 0; j < 6; j++) c.fillRect(cx - r, sy + r * (0.02 + 0.17 * j), r * 2, (1 + j * 1.2) * S);
    c.restore();
    // mòn / bilding
    c.fillStyle = E.m2; c.beginPath(); c.moveTo(0, hz);
    for (let x = 0; x <= W; x += 8 * S) c.lineTo(x, hz - (Math.sin(x / S * 0.013 + 1) * 0.5 + 0.5) * hz * 0.12 - hz * 0.04 - Math.sin(x / S * 0.05) * hz * 0.012);
    c.lineTo(W, hz); c.fill();
    if (currentEnv === 'cyberpunk') {
      c.fillStyle = '#12052a';
      for (const b of bld) { const bw = b[2] * W, bh = b[1] * hz * 0.3; c.fillRect(b[0] * W, hz - bh, bw, bh); }
      c.fillStyle = 'rgba(255,214,150,.5)';
      for (const b of bld) { const bw = b[2] * W, bh = b[1] * hz * 0.3; for (let k = 1; k < 4; k++) c.fillRect(b[0] * W + bw * 0.3, hz - bh + bh * k / 4.4, Math.max(1, bw * 0.12), Math.max(1, S)); }
    } else {
      c.fillStyle = E.m1; c.beginPath(); c.moveTo(0, hz);
      for (let x = 0; x <= W; x += 10 * S) c.lineTo(x, hz - (Math.sin(x / S * 0.021 + 3) * 0.5 + 0.5) * hz * 0.09);
      c.lineTo(W, hz); c.fill();
    }
    // sol
    g = c.createLinearGradient(0, hz, 0, H); g.addColorStop(0, '#0a0620'); g.addColorStop(1, '#03030a');
    c.fillStyle = g; c.fillRect(0, hz, W, H - hz);
    c.strokeStyle = P.grid; c.lineWidth = Math.max(1, S);
    const off = reduce ? 0 : (sec * 0.55) % 1;
    c.globalAlpha = 0.55;
    for (let i = 0; i < 14; i++) { const z = (i + off) / 14, y = hz + (H - hz) * z * z; c.globalAlpha = 0.12 + 0.5 * z; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.globalAlpha = 0.4;
    for (let k = -14; k <= 14; k++) { c.beginPath(); c.moveTo(cx + k * W * 0.012, hz); c.lineTo(cx + k * W * 0.17, H); c.stroke(); }
    c.globalAlpha = 1;
    // wout
    c.fillStyle = '#0b0b1c'; c.beginPath(); c.moveTo(cx - W * 0.035, hz); c.lineTo(cx + W * 0.035, hz); c.lineTo(cx + W * 0.5, H); c.lineTo(cx - W * 0.5, H); c.fill();
    c.strokeStyle = P.edge; c.lineWidth = 2 * S; c.shadowColor = P.edge; c.shadowBlur = 10;
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx + sd * W * 0.035, hz); c.lineTo(cx + sd * W * 0.5, H); c.stroke(); }
    c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 9; i++) {
      const z0 = (i + off) / 9, z1 = z0 + 0.05, y0 = hz + (H - hz) * z0 * z0, y1 = hz + (H - hz) * z1 * z1, w0 = W * (0.003 + 0.011 * z0), w1 = W * (0.003 + 0.011 * z1);
      c.beginPath(); c.moveTo(cx - w0, y0); c.lineTo(cx + w0, y0); c.lineTo(cx + w1, y1); c.lineTo(cx - w1, y1); c.fill();
    }
    // lapli / nèj
    if (currentEnv === 'rain') {
      c.strokeStyle = 'rgba(170,215,255,.4)'; c.lineWidth = Math.max(1, S); c.beginPath();
      for (let i = 0; i < 60; i++) { const rx = ((i * 131.3 + sec * 40) % (W + 60)) - 20, ry = (i * 57.1 + sec * (520 + (i % 5) * 90)) % H; c.moveTo(rx, ry); c.lineTo(rx - 4 * S, ry + 16 * S); }
      c.stroke();
    } else if (currentEnv === 'snow') {
      c.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < 60; i++) { const fx = ((i * 127.1 + sec * (10 + (i % 5) * 7) + i * i) % (W + 40)) - 20, fy = (i * 53.7 + sec * (40 + (i % 7) * 12)) % H, fr = (0.8 + (i % 3) * 0.6) * S; c.fillRect(fx, fy, fr, fr); }
    }
  }

  function vehicleShot(t) {
    if (!window.CRVeh || R.w < 10 || R.h < 10) return;
    const ty = selectedType, mo = ty === 'moto' || ty === 'bolt';
    const ratio = mo ? 60 / 88 : ty === 'truck' ? 1 / 0.8 : ty === 'phantom' ? 1 / 0.55 : ty === 'buggy' ? 1 / 0.7 : 1 / 0.66;   // lajè / wotè (menm pwopòsyon ak jwèt la)
    const TOPF = ty === 'phantom' ? -0.32 : mo ? -0.54 : ty === 'buggy' ? -0.55 : -0.5, vis = 0.49 - TOPF;       // (x,y) = sant bwat desen an; sa nou mezire: veyikil la ranpli [TOPF .. 0.49] x wotè
    const h = Math.min(R.h * 0.94 / vis, R.w * 0.8 / ratio), w = h * ratio, cx = R.x + R.w / 2;
    const gy = R.y + R.h - 3 * S, bob = reduce ? 0 : Math.sin(t / 600) * 1.5 * S, top = gy - h * 0.49 + bob;
    c.save(); c.globalAlpha = 0.55; c.fillStyle = '#000'; c.beginPath(); c.ellipse(cx, gy, w * 0.55, Math.max(3 * S, h * 0.05), 0, 0, TAU); c.fill(); c.restore();
    CRVeh(c, cx, top, w, h, ty, vehicleColor, true, mo ? { front: true } : undefined);
  }

  function paint(t) {
    if (!W || !H) return;
    try {
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
      scene(t); vehicleShot(t);
      const v = c.createRadialGradient(W / 2, H * 0.5, H * 0.25, W / 2, H * 0.5, H * 0.85);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
    } catch (e) { /* pa kraze meni an si yon desen echwe */ }
  }

  const visible = () => !menu.classList.contains('hidden') && !document.hidden;
  function tick(t) {
    raf = 0; if (!visible()) return;
    if (!(window.CRQ && CRQ.lvl === 0 && (frame++ & 1))) paint(t);   // grafik ba: 30 fps
    if (!reduce) raf = requestAnimationFrame(tick);
  }
  function kick() {
    if (!visible()) return;
    if (reduce) { sizeBg(); paint(performance.now()); return; }
    if (!raf) { sizeBg(); raf = requestAnimationFrame(tick); }
  }
  new MutationObserver(kick).observe(menu, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', kick);

  fit(); sizeBg(); kick();
})();
