/* Cyber Run Pro — gfx.js : chaje AVAN pro.js */
(function () {
  'use strict';
  /* Kalite grafik: ba / mwayen / wo -> redui shadowBlur (pi lou sou telefòn fèb) */
  (function () {
    const SH = [0, 0.5, 1];
    const weak = /Android/i.test(navigator.userAgent) && ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3);
    let lvl = +(localStorage.getItem('cyber_q') ?? (weak ? 1 : 2));   // Wo pa defo sou tout aparèy (itilizatè a ka bese l nan Paramèt)
    if (!(lvl >= 0 && lvl <= 2)) lvl = 2;
    const CAP = [1, 1.5, 2], BUD = [0.45e6, 0.8e6, 1.25e6];      // plafon rezolisyon + bidjè pixel (mwens pixel = pi fliyid sou Android)
    const dpr = () => {
      const cw = canvas.clientWidth || window.innerWidth, ch = canvas.clientHeight || window.innerHeight;
      const s = Math.min(window.devicePixelRatio || 1, CAP[Q.lvl], Math.sqrt(BUD[Q.lvl] / Math.max(1, cw * ch)));
      return Math.max(0.5, s * Q.dyn);
    };
    const Q = window.CRQ = { lvl, shadow: SH[lvl], s: 1, dyn: Math.min(1, Math.max(0.55, parseFloat(localStorage.getItem('cyber_dyn')) || 1)), set(v) { Q.lvl = v; Q.shadow = SH[v]; Q.dyn = 1; try { localStorage.removeItem('cyber_dyn'); } catch (e) {} Q.s = dpr(); try { localStorage.setItem('cyber_q', v); } catch (e) {} if (typeof resize === 'function') resize(); } };
    Q.s = dpr();
    const d = typeof CanvasRenderingContext2D !== 'undefined' && Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'shadowBlur');
    if (d && d.set) Object.defineProperty(CanvasRenderingContext2D.prototype, 'shadowBlur', { configurable: true, enumerable: d.enumerable, get: d.get, set(v) { d.set.call(this, v * Q.shadow * Math.min(Q.s, 1.25)); } });
    if (typeof resize === 'function') resize();
  })();
  const Q = window.CRQ, TAU = Math.PI * 2, CD = 0.84, DDN = [140, 190, 215];
  let N = drawDistance, cut = 0;                       // N = distans desen: pi kout sou telefòn fèb (se li ki pi chè pou GPU/CPU)
  const hexA = h => { const n = parseInt(h.slice(1), 16); return a => 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
  const hill = i => Math.sin(i * TAU * 3 / 600) * 430 + Math.sin(i * TAU * 8 / 600) * 160;
  const ENV = {
    cyberpunk: { sky: ['#10002b', '#ff0055'], sun: '#00ffff', m1: '#2a0a4a', m2: '#150633' },
    desert: { sky: ['#2c0b0e', '#ff7a1a'], sun: '#ffcc00', m1: '#7a2e12', m2: '#4a1a0c' },
    snow: { sky: ['#0b1d3a', '#6aa0c8'], sun: '#ffffff', m1: '#9db8d4', m2: '#6d8aa8' },
    rain: { sky: ['#030a14', '#1b3a55'], sun: '#8fb8d8', m1: '#0d2231', m2: '#07141e' }
  };
  let bg = 0, lean = 0, rdt = 1, lastR = performance.now();
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

  function band(a, b, l, r, col) {
    ctx.fillStyle = col; ctx.beginPath();
    ctx.moveTo(a.x + a.w * l, a.y); ctx.lineTo(a.x + a.w * r, a.y);
    ctx.lineTo(b.x + b.w * r, b.y); ctx.lineTo(b.x + b.w * l, b.y); ctx.closePath(); ctx.fill();
  }
  function ridge(col, base, amp, fr, off, H) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H / 2);
    for (let x = 0; x <= canvas.width; x += 6) {
      const u = (x + off) * fr;
      ctx.lineTo(x, H / 2 - base - amp * (Math.sin(u) + 0.5 * Math.sin(u * 2.3 + 1) + 0.3 * Math.sin(u * 5.1)));
    }
    ctx.lineTo(canvas.width, H / 2); ctx.closePath(); ctx.fill();
  }
  /* ---------- Vil reyalis: 3 plan, bilding ak etaj, fenèt, antèn, limyè (kache nan yon kanvas ofsèn) ---------- */
  const city = { key: '', layers: [] };
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const CDEF = [
    { f: 0.16, pf: 12, c0: '#4b1146', c1: '#2a0c3a', lit: 0.14, cw: 5, ch: 7, ww: 1.5, wh: 2.4, wa: 0.4, w: [18, 38], h: [40, 90], haze: 0.55, seed: 11 },
    { f: 0.38, pf: 28, c0: '#2b0b40', c1: '#150622', lit: 0.26, cw: 6, ch: 8, ww: 2, wh: 3, wa: 0.55, w: [26, 54], h: [60, 130], haze: 0.3, seed: 23 },
    { f: 0.7, pf: 52, c0: '#170829', c1: '#08030f', lit: 0.34, cw: 7, ch: 10, ww: 2.6, wh: 4, wa: 0.7, w: [40, 84], h: [90, 175], haze: 0, seed: 37 }
  ];

  function buildCity(W, H, S) {
    const key = W + 'x' + H + '@' + S; if (city.key === key) return; city.key = key; city.layers = [];
    const hs = Math.min(1.4, Math.max(0.7, H / S / 560)), T = 1100;
    CDEF.forEach((D, li) => {
      const rnd = rng(D.seed), maxH = D.h[1] * hs * 1.5 + 60, cv = document.createElement('canvas');
      cv.width = Math.ceil(T * S); cv.height = Math.ceil(maxH * S);
      const t = cv.getContext('2d'), base = cv.height, lights = [], win = { w: [], c: [], p: [] };
      let x = rnd() * 10;
      while (x < T - D.w[1] - 4) {
        const kr = rnd(), ar = li === 0 ? (kr < 0.6 ? 'block' : 'glass') : kr < 0.34 ? 'glass' : kr < 0.62 ? 'block' : kr < 0.82 ? 'deco' : 'low';
        let w = D.w[0] + rnd() * (D.w[1] - D.w[0]), h = (D.h[0] + rnd() * (D.h[1] - D.h[0])) * hs;
        if (ar === 'low') { h *= 0.5; w *= 1.15; } else if (ar === 'glass') { h *= 1.08; }
        w = Math.min(w, T - x - 2);
        const tint = (rnd() - 0.5) * 0.14, tiers = [{ x, w, h }];
        if (rnd() < (ar === 'deco' ? 0.95 : ar === 'glass' ? 0.2 : ar === 'low' ? 0 : 0.4)) { const iw = w * (0.55 + rnd() * 0.2); tiers.push({ x: x + (w - iw) / 2 + (rnd() - 0.5) * w * 0.12, w: iw, h: h * (1.14 + rnd() * 0.22) }); }
        if (rnd() < (ar === 'deco' ? 0.75 : 0.15)) { const p = tiers[tiers.length - 1], iw = p.w * 0.45; tiers.push({ x: p.x + (p.w - iw) / 2, w: iw, h: p.h * (1.08 + rnd() * 0.12) }); }
        for (const r of tiers) {
          const X = r.x * S, Y = base - r.h * S, Wd = r.w * S, Hh = r.h * S;
          const gx = t.createLinearGradient(0, Y, 0, base); gx.addColorStop(0, D.c0); gx.addColorStop(1, D.c1);
          t.fillStyle = gx; t.fillRect(X, Y, Wd, Hh);
          t.fillStyle = tint > 0 ? 'rgba(255,255,255,' + tint.toFixed(3) + ')' : 'rgba(0,0,0,' + (-tint).toFixed(3) + ')'; t.fillRect(X, Y, Wd, Hh);
          t.fillStyle = 'rgba(0,0,0,.3)'; t.fillRect(X + Wd * 0.78, Y, Wd * 0.22, Hh);                                       // bò nan lonbraj
          t.fillStyle = 'rgba(255,120,200,.22)'; t.fillRect(X, Y, Math.max(1, S), Hh);                                       // rim limyè
          const cols = Math.floor((r.w - 4) / D.cw), rows = Math.floor((r.h - 10) / D.ch), ox = (r.w - cols * D.cw) / 2, fh = D.ch * 2 * S;
          if (ar === 'glass') {                                                                                           // miray vit: refleksyon, kadriyaj, etaj limine
            const sg = t.createLinearGradient(X, Y, X + Wd, Y + Hh * 0.7); sg.addColorStop(0, 'rgba(140,210,255,0)'); sg.addColorStop(0.35, 'rgba(140,210,255,.11)'); sg.addColorStop(0.5, 'rgba(255,160,220,.08)'); sg.addColorStop(1, 'rgba(140,210,255,0)');
            t.fillStyle = sg; t.fillRect(X, Y, Wd, Hh);
            t.fillStyle = 'rgba(0,0,0,.3)'; for (let ly = fh; ly < Hh; ly += fh) t.fillRect(X, Y + ly, Wd, Math.max(1, S * 0.7));
            t.fillStyle = 'rgba(0,0,0,.18)'; for (let lx = D.cw * 3 * S; lx < Wd; lx += D.cw * 3 * S) t.fillRect(X + lx, Y, Math.max(1, S * 0.6), Hh);
            for (let f = 1; f < Math.floor(Hh / fh); f++) if (rnd() < D.lit * 0.95) (rnd() < 0.6 ? win.w : win.c).push(X + Wd * 0.06, Y + f * fh + fh * 0.2, Wd * (0.45 + rnd() * 0.49), fh * 0.55);
          } else if (ar === 'deco') {                                                                                     // art deco: pilye vètikal + kouwòn néon
            const pw = Math.max(3 * S, Wd / Math.max(3, Math.round(r.w / 9)));
            t.fillStyle = 'rgba(255,255,255,.08)'; for (let px = pw; px < Wd - 1; px += pw) t.fillRect(X + px, Y, Math.max(1, S * 0.9), Hh);
            for (let px = pw * 0.35; px < Wd - pw * 0.5; px += pw) for (let ly = D.ch * 2 * S; ly < Hh - 8 * S; ly += D.ch * 2.2 * S) if (rnd() < D.lit) (rnd() < 0.7 ? win.w : win.c).push(X + px, Y + ly, 1.5 * S, D.ch * 1.4 * S);
            t.save(); t.shadowColor = '#ff2d75'; t.shadowBlur = 6; t.fillStyle = 'rgba(255,80,150,.9)'; t.fillRect(X, Y, Wd, Math.max(1.5, S * 1.4)); t.restore();
          } else {                                                                                                        // blòk beton / ba: fenèt etenn + limine, balkon
            t.fillStyle = 'rgba(10,5,25,.35)'; t.beginPath();
            for (let rr = 1; rr < rows; rr++) for (let cc = 0; cc < cols; cc++) t.rect((r.x + ox + cc * D.cw + 1) * S, base - (r.h - 6 - rr * D.ch) * S, D.ww * S, D.wh * S);
            t.fill();
            t.fillStyle = 'rgba(255,255,255,.07)'; for (let ly = D.ch * 3; ly < r.h; ly += D.ch * 3) t.fillRect(X, base - ly * S, Wd, Math.max(1, S * 0.8));
            for (let rr = 1; rr < rows; rr++) for (let cc = 0; cc < cols; cc++) {
              if (rnd() > D.lit) continue;
              const k = rnd() < 0.62 ? win.w : rnd() < 0.7 ? win.c : win.p;
              k.push((r.x + ox + cc * D.cw + 1) * S, base - (r.h - 6 - rr * D.ch) * S, D.ww * S, D.wh * S);
            }
            if (ar === 'low' || li === 2) { const sh = t.createLinearGradient(0, base - 7 * S, 0, base); sh.addColorStop(0, 'rgba(255,190,120,0)'); sh.addColorStop(1, 'rgba(255,190,120,.3)'); t.fillStyle = sh; t.fillRect(X, base - 7 * S, Wd, 7 * S); }   // vitrin boutik
          }
        }
        const roof = tiers[tiers.length - 1];
        if (ar === 'low') { const bw2 = roof.w * 0.5, bx = (roof.x + roof.w * 0.2) * S, by = base - roof.h * S - 12 * S, sc = rnd() < 0.5 ? '#00f5ff' : '#ff2d75';
          t.fillStyle = '#0a0612'; t.fillRect(bx, by, bw2 * S, 10 * S); t.save(); t.shadowColor = sc; t.shadowBlur = 7; t.fillStyle = sc; for (let q = 0; q < 3; q++) t.fillRect(bx + (2 + q * bw2 * 0.3) * S, by + 3 * S, bw2 * 0.22 * S, 3 * S); t.restore(); }
        else if (ar === 'block') { t.fillStyle = 'rgba(8,3,16,.9)'; for (let q = 0; q < 3; q++) t.fillRect((roof.x + roof.w * (0.12 + q * 0.28)) * S, base - roof.h * S - 4 * S, roof.w * 0.16 * S, 4 * S); }
        const top = tiers[tiers.length - 1];
        if (rnd() < (ar === 'deco' ? 0.8 : ar === 'low' ? 0.1 : 0.4)) { const ax = (top.x + top.w / 2) * S, ah = (10 + rnd() * 26) * S; t.strokeStyle = 'rgba(20,10,30,.95)'; t.lineWidth = Math.max(1, S); t.beginPath(); t.moveTo(ax, base - top.h * S); t.lineTo(ax, base - top.h * S - ah); t.stroke(); lights.push(ax, base - top.h * S - ah); }
        else if (rnd() < 0.5) { t.fillStyle = D.c1; t.fillRect((top.x + top.w * 0.2) * S, base - top.h * S - 5 * S, top.w * 0.25 * S, 5 * S); }
        if (li > 0 && rnd() < 0.2) {                                                                                         // ansèy néon vètikal
          const sc = rnd() < 0.5 ? '#00f5ff' : '#ff2d75'; t.save(); t.shadowColor = sc; t.shadowBlur = 8; t.fillStyle = sc;
          t.fillRect((top.x + top.w * 0.1) * S, base - top.h * S * 0.8, Math.max(2, 2.5 * S), top.h * S * 0.3); t.restore();
        }
        x += w + 1 + rnd() * 9;
      }
      for (const [arr, col] of [[win.w, 'rgba(255,214,150,' + D.wa + ')'], [win.c, 'rgba(160,232,255,' + D.wa + ')'], [win.p, 'rgba(255,110,190,' + D.wa + ')']]) {
        t.fillStyle = col; t.beginPath(); for (let i = 0; i < arr.length; i += 4) t.rect(arr[i], arr[i + 1], arr[i + 2], arr[i + 3]); t.fill();
      }
      if (D.haze) { t.globalCompositeOperation = 'source-atop'; const hg = t.createLinearGradient(0, base - maxH * S * 0.6, 0, base); hg.addColorStop(0, 'rgba(255,45,117,0)'); hg.addColorStop(1, 'rgba(255,45,117,' + D.haze + ')'); t.fillStyle = hg; t.fillRect(0, 0, cv.width, cv.height); t.globalCompositeOperation = 'source-over'; }
      city.layers.push({ cv, lights, f: D.f, pf: D.pf });
    });
  }
  function drawCity(W, H, S) {
    buildCity(W, H, S); const tm = performance.now() / 1000;
    for (const L of city.layers) {
      const T = L.cv.width, off = ((-(bg * L.f + playerX * L.pf) * S) % T + T) % T, y0 = H / 2 - L.cv.height + 2 * S;
      for (let x = off - T; x < W; x += T) {
        ctx.drawImage(L.cv, x, y0);
        for (let i = 0; i < L.lights.length; i += 2) {
          const sx = x + L.lights[i]; if (sx < -4 || sx > W + 4) continue;
          ctx.fillStyle = 'rgba(255,50,70,' + (0.35 + 0.65 * Math.max(0, Math.sin(tm * 2.2 + L.lights[i]))) + ')';
          ctx.fillRect(sx - 1.2 * S, y0 + L.lights[i + 1] - 1.2 * S, 2.4 * S, 2.4 * S);
        }
      }
    }
  }

  /* ---------- Dezè (mesa) ak Nèj (pik ak pye pen): 3 plan kache nan kanvas ofsèn ---------- */
  const scn = { key: '', layers: [] };
  const SD = {
    desert: [{ f: .12, pf: 8, c0: '#9a4420', c1: '#6e2c14', haze: .5, w: [90, 200], h: [26, 56], seed: 5 }, { f: .3, pf: 22, c0: '#74301a', c1: '#4a1c0e', haze: .28, w: [80, 180], h: [36, 78], seed: 9 }, { f: .55, pf: 40, c0: '#4a2112', c1: '#2a1008', haze: 0, w: [70, 150], h: [46, 96], seed: 17 }],
    snow: [{ f: .12, pf: 8, c0: '#8fa9c6', c1: '#6d89a8', haze: .45, w: [90, 190], h: [40, 90], seed: 3 }, { f: .3, pf: 22, c0: '#607c9a', c1: '#455f7c', haze: .22, w: [80, 170], h: [60, 120], seed: 8 }, { f: .55, pf: 40, c0: '#34506b', c1: '#1f3349', haze: 0, w: [70, 150], h: [70, 140], seed: 14 }]
  };
  /* Lapli Lannwit: mòn fonse ble-vèt, san kapuchon nèj */
  SD.rain = [
    { f: .12, pf: 8, c0: '#1a3a52', c1: '#0f2536', haze: .5, w: [90, 190], h: [40, 90], seed: 13 },
    { f: .3, pf: 22, c0: '#122c40', c1: '#0a1c2a', haze: .26, w: [80, 170], h: [58, 116], seed: 17 },
    { f: .55, pf: 40, c0: '#0b1f2e', c1: '#050f18', haze: 0, w: [70, 150], h: [76, 150], seed: 29 }
  ];
  function buildScn(W, H, S, e) {
    const key = currentEnv + W + 'x' + H + '@' + S; if (scn.key === key) return; scn.key = key; scn.layers = [];
    const hs = Math.min(1.4, Math.max(0.7, H / S / 560)), T = 1100, fc = hexA(e.sky[1]);
    SD[currentEnv].forEach((D, li) => {
      const rnd = rng(D.seed), maxH = D.h[1] * hs * 1.3 + 30, cv = document.createElement('canvas'); cv.width = Math.ceil(T * S); cv.height = Math.ceil(maxH * S);
      const t = cv.getContext('2d'), base = cv.height; let x = -20 + rnd() * 20;
      while (x < T) {
        const w = D.w[0] + rnd() * (D.w[1] - D.w[0]), h = (D.h[0] + rnd() * (D.h[1] - D.h[0])) * hs, X = x * S, Wd = w * S, Hh = h * S;
        const gx = t.createLinearGradient(0, base - Hh, 0, base); gx.addColorStop(0, D.c0); gx.addColorStop(1, D.c1);
        t.fillStyle = gx; t.beginPath();
        if (currentEnv === 'desert') {
          t.moveTo(X, base); t.lineTo(X + Wd * 0.1, base - Hh * 0.72); t.lineTo(X + Wd * 0.16, base - Hh); t.lineTo(X + Wd * 0.84, base - Hh); t.lineTo(X + Wd * 0.9, base - Hh * 0.74); t.lineTo(X + Wd, base);
        } else {
          t.moveTo(X, base); t.lineTo(X + Wd * 0.28, base - Hh * 0.7); t.lineTo(X + Wd * 0.4, base - Hh * 0.6); t.lineTo(X + Wd * 0.54, base - Hh); t.lineTo(X + Wd * 0.68, base - Hh * 0.56); t.lineTo(X + Wd * 0.82, base - Hh * 0.7); t.lineTo(X + Wd, base);
        }
        t.closePath(); t.fill();
        t.fillStyle = 'rgba(0,0,0,.25)'; t.beginPath(); t.moveTo(X + Wd * 0.62, base); t.lineTo(X + Wd * (currentEnv === 'desert' ? 0.84 : 0.54), base - Hh); t.lineTo(X + Wd, base); if (currentEnv === 'desert') t.lineTo(X + Wd * 0.9, base - Hh * 0.74); t.closePath(); t.fill();
        if (currentEnv === 'desert') { t.fillStyle = 'rgba(255,200,140,.09)'; for (let k = 1; k < 6; k++) t.fillRect(X + Wd * 0.04, base - Hh * (k / 6.2), Wd * 0.92, Math.max(1, S)); }
        else if (currentEnv !== 'rain') {
          t.fillStyle = 'rgba(240,248,255,.92)'; t.beginPath(); t.moveTo(X + Wd * 0.54, base - Hh); t.lineTo(X + Wd * 0.4, base - Hh * 0.6); t.lineTo(X + Wd * 0.47, base - Hh * 0.66); t.lineTo(X + Wd * 0.52, base - Hh * 0.58); t.lineTo(X + Wd * 0.58, base - Hh * 0.68); t.lineTo(X + Wd * 0.68, base - Hh * 0.56); t.closePath(); t.fill();
        }
        x += w * (0.55 + rnd() * 0.5);
      }
      if (currentEnv === 'snow' && li === 2) { t.fillStyle = '#10251f'; for (let k = 0; k < 120; k++) { const px = rnd() * T * S, ph = (14 + rnd() * 22) * S, pw = ph * 0.42; t.beginPath(); t.moveTo(px, base); t.lineTo(px + pw / 2, base - ph); t.lineTo(px + pw, base); t.fill(); } }
      if (D.haze) { t.globalCompositeOperation = 'source-atop'; const hg = t.createLinearGradient(0, base - maxH * S * 0.7, 0, base); hg.addColorStop(0, fc(0)); hg.addColorStop(1, fc(D.haze)); t.fillStyle = hg; t.fillRect(0, 0, cv.width, cv.height); t.globalCompositeOperation = 'source-over'; }
      scn.layers.push({ cv, f: D.f, pf: D.pf });
    });
  }
  function drawScn(W, H, S, e) {
    buildScn(W, H, S, e);
    for (const L of scn.layers) { const T = L.cv.width, off = ((-(bg * L.f + playerX * L.pf) * S) % T + T) % T, y0 = H / 2 - L.cv.height + 2 * S; for (let x = off - T; x < W; x += T) ctx.drawImage(L.cv, x, y0); }
  }

  function sky(W, H, e) {
    const S = Q.s, g = ctx.createLinearGradient(0, 0, 0, H / 2);
    g.addColorStop(0, e.sky[0]); g.addColorStop(1, e.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H / 2 + 2);
    if (currentEnv !== 'desert' && currentEnv !== 'rain' && Q.lvl > 0) {
      const t = performance.now() / 700;
      for (let i = 0; i < 46; i++) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.5 * Math.abs(Math.sin(t + i))) + ')';
        const z = (i % 3 === 0 ? 1.8 : 1) * S; ctx.fillRect(((i * 97) % 100) / 100 * W, ((i * 53) % 100) / 100 * H * 0.3, z, z);
      }
    }
    const cx = W * 0.5, cy = H * 0.2, r = 46 * S, sg = ctx.createLinearGradient(0, cy - r, 0, cy + r);
    sg.addColorStop(0, e.sun); sg.addColorStop(1, e.sky[1]);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip(); ctx.fillStyle = sg; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.fillStyle = g; for (let j = 0; j < 5; j++) ctx.fillRect(cx - r, cy + r * (0.05 + 0.19 * j), r * 2, (1 + j * 1.1) * S);
    ctx.restore();
    ridge(e.m2, 20 * S, 22 * S, 0.011 / S, (bg * 0.5 + playerX * 20) * S, H);
    if (currentEnv === 'cyberpunk') drawCity(W, H, S);
    else drawScn(W, H, S, e);
  }

  /* Moto vi dèyè: koulè, kavalye, kas, echapman, limyè dèyè */
  function motoRear(c, h, color, brake) {
    const s = h / 110, R = (x, y, w, hh, r) => { c.beginPath(); c.roundRect(x, y, w, hh, r); c.fill(); };
    c.save(); c.scale(s, s); c.translate(0, 4); c.shadowBlur = 0;
    c.fillStyle = '#07070c'; R(-9, 15, 18, 36, 7);
    const fd = c.createLinearGradient(0, 10, 0, 26); fd.addColorStop(0, color); fd.addColorStop(1, '#0a0a14'); c.fillStyle = fd; R(-12, 11, 24, 14, 6); c.fillStyle = '#07070c';                                   // rodarè
    c.fillStyle = '#272c42'; c.save(); c.beginPath(); c.roundRect(-9, 15, 18, 36, 7); c.clip(); { const tp = (distance * 0.0075) % 1; for (let j = 0; j < 6; j++) c.fillRect(-9, 15 + ((j + tp) % 6) * 6, 18, 1.6); } c.restore();   // tread k ap woule
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(-7.5, 17, 2, 32);
    for (const sd of [-1, 1]) {                                                       // echapman kwòm
      const x0 = sd > 0 ? 19 : -27, gx = c.createLinearGradient(x0, 0, x0 + 8, 0); gx.addColorStop(0, '#eef3ff'); gx.addColorStop(1, '#5a617c');
      c.fillStyle = gx; R(x0, 22, 8, 22, 4); c.fillStyle = '#0b0b12'; c.beginPath(); c.ellipse(x0 + 4, 44, 3.2, 1.6, 0, 0, TAU); c.fill();
    }
    c.fillStyle = '#0f1220'; R(-27, -4, 12, 28, 6); R(15, -4, 12, 28, 6);             // kwis
    c.strokeStyle = color; c.lineWidth = 1.4; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(-27, 4); c.lineTo(-27, 20); c.moveTo(27, 4); c.lineTo(27, 20); c.stroke(); c.globalAlpha = 1;
    const bg2 = c.createLinearGradient(0, -6, 0, 18); bg2.addColorStop(0, color); bg2.addColorStop(1, '#090912');   // ke
    c.fillStyle = bg2; c.beginPath(); c.moveTo(-17, 18); c.lineTo(-11, -6); c.lineTo(11, -6); c.lineTo(17, 18); c.closePath(); c.fill();
    c.shadowColor = '#ff1a40'; c.shadowBlur = brake ? 22 : 10; c.fillStyle = brake ? '#ff6060' : '#e0002a'; R(-11.5, 8.5, 23, 4.5, 2.2);
    c.shadowBlur = 0; c.fillStyle = '#ffb347'; for (const sd of [-1, 1]) { c.beginPath(); c.arc(sd * 19, 13, 2, 0, TAU); c.fill(); }
    c.fillStyle = '#e9edf5'; R(-6, 15.5, 12, 5, 1);                                   // plak
    c.fillStyle = '#141829'; R(-14, -14, 28, 18, 8);                                  // chèz
    const jg = c.createLinearGradient(-17, 0, 17, 0); jg.addColorStop(0, '#2a3362'); jg.addColorStop(0.5, '#151a36'); jg.addColorStop(1, '#2a3362');
    c.fillStyle = jg; R(-17, -38, 34, 30, 12);                                        // jakèt
    c.fillStyle = color; c.fillRect(-1.6, -38, 3.2, 27);
    c.fillStyle = '#2f3a70'; for (const sd of [-1, 1]) { c.beginPath(); c.arc(sd * 17, -33, 7, 0, TAU); c.fill(); }
    c.strokeStyle = '#1b2142'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-16, -31); c.lineTo(-31, -27); c.moveTo(16, -31); c.lineTo(31, -27); c.stroke();
    c.strokeStyle = '#08080e'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-39, -26); c.lineTo(-27, -26); c.moveTo(27, -26); c.lineTo(39, -26); c.stroke();
    c.lineWidth = 2; c.beginPath(); c.moveTo(-35, -28); c.lineTo(-37, -38); c.moveTo(35, -28); c.lineTo(37, -38); c.stroke();
    c.fillStyle = color; R(-42, -43, 8, 5, 2.5); R(34, -43, 8, 5, 2.5);                   // retwovizè
    c.fillStyle = '#0b0e1c'; c.beginPath(); c.ellipse(0, -34, 8, 3.5, 0, 0, TAU); c.fill();  // kou
    const hg = c.createRadialGradient(-4, -52, 2, 0, -46, 15); hg.addColorStop(0, '#ffffff'); hg.addColorStop(1, '#8794bd');   // kas
    c.fillStyle = hg; c.beginPath(); c.arc(0, -46, 13, 0, TAU); c.fill();
    c.fillStyle = color; c.fillRect(-2.2, -59, 4.4, 13);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-5, -52, 2.6, 4.5, -0.4, 0, TAU); c.fill();
    c.restore();
  }

  /* Kawotchou: tread ki woule swiv distans la + yon ti kwochi lè w ap vire (jwè a sèlman) */
  function tire(c, x, y, w, h, r, P) {
    const st = P ? lean : 0, ph = P ? (distance * 0.0075) % 1 : 0, n = Math.max(3, Math.round(h / 5.2)), step = h / n;
    c.save(); c.translate(x + w / 2, y + h / 2);
    if (st) c.transform(1, 0, st * 0.16, 1, 0, 0);
    c.fillStyle = '#07070c'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, r); c.fill();
    c.save(); c.clip(); c.fillStyle = '#242a40';
    for (let k = 0; k < n; k++) c.fillRect(-w / 2 + 1, -h / 2 + ((k + ph) % n) * step, w - 2, Math.max(1, step * 0.3));
    c.restore();
    c.fillStyle = 'rgba(255,255,255,.09)'; c.fillRect(-w / 2 + 1.5, -h / 2 + 3, 1.5, h - 6);
    c.restore();
  }

  /* Machin / kamyon vi dèyè (kò, vit, ke, limyè LED, difizè, echapman) */
  function carRear(c, w, h, type, color, brake, flame, P) {
    const R = (x, y, ww, hh, r) => { c.beginPath(); c.roundRect(x, y, ww, hh, r); c.fill(); }, tk = type === 'truck', ph = type === 'phantom', bg = type === 'buggy';
    c.save(); c.scale(w / 100, h / 70); c.shadowBlur = 0;
    if (bg) { tire(c, -57, 2, 21, 34, 6, P); tire(c, 36, 2, 21, 34, 6, P); } else { tire(c, -56, 8, 18, 28, 5, P); tire(c, 38, 8, 18, 28, 5, P); }   // kawotchou k ap woule
    if (P) c.translate(-lean * 2.4, 0);                                                          // kò a panche deyò nan viraj
    const body = c.createLinearGradient(0, -34, 0, 30); body.addColorStop(0, color); body.addColorStop(0.55, color); body.addColorStop(1, '#07070e');
    if (bg) {                                                                                         // Cyber Buggy: kaj sekirite, ba limyè, kawotchou laj, woulèt rechany
      c.fillStyle = body; R(-33, 2, 66, 26, 8);                                                    // kò ba
      c.fillStyle = '#10131f'; R(-23, -17, 16, 19, 4); R(7, -17, 16, 19, 4);                        // do chèz
      c.fillStyle = color; c.fillRect(-23, -17, 16, 2.2); c.fillRect(7, -17, 16, 2.2);
      c.strokeStyle = '#c9ccd6'; c.lineWidth = 3.4; c.lineCap = 'round'; c.lineJoin = 'round';        // kaj sekirite
      c.beginPath(); c.moveTo(-30, 4); c.lineTo(-26, -30); c.lineTo(26, -30); c.lineTo(30, 4); c.moveTo(-28, -14); c.lineTo(28, -14); c.moveTo(0, -30); c.lineTo(0, -14); c.stroke();
      c.shadowColor = '#ffe14d'; c.shadowBlur = 12; c.fillStyle = '#fff3b0'; R(-24, -38, 48, 6, 2.5);   // ba limyè
      c.shadowBlur = 0; c.fillStyle = '#ffe14d'; for (let i = -20; i <= 20; i += 10) c.fillRect(i - 2, -37, 4, 4);
      c.fillStyle = '#0d1020'; c.beginPath(); c.arc(0, 15, 9, 0, TAU); c.fill();                      // woulèt rechany
      c.fillStyle = '#2a2f45'; c.beginPath(); c.arc(0, 15, 5.5, 0, TAU); c.fill();
      c.fillStyle = color; c.beginPath(); c.arc(0, 15, 2, 0, TAU); c.fill();
      c.fillStyle = '#090a12'; R(-33, 24, 66, 8, 3);                                                // pachòk
    } else if (tk) {
      c.fillStyle = '#0a0c16'; R(-40, -40, 80, 8, 3);                                              // do kabin ki parèt anwo kago a
      c.fillStyle = color; c.globalAlpha = 0.55; R(-36, -40, 72, 3, 2); c.globalAlpha = 1;
      c.fillStyle = '#10131f'; R(-52, -26, 7, 11, 2); R(45, -26, 7, 11, 2);                           // retwovizè
      const bx = c.createLinearGradient(-46, 0, 46, 0); bx.addColorStop(0, '#05050a'); bx.addColorStop(0.08, color); bx.addColorStop(0.5, color); bx.addColorStop(0.92, color); bx.addColorStop(1, '#05050a');
      c.fillStyle = bx; R(-46, -35, 92, 52, 5);                                                    // bwat kago
      c.fillStyle = body; c.globalAlpha = 0.85; R(-46, -35, 92, 52, 5); c.globalAlpha = 1;
      c.fillStyle = 'rgba(255,255,255,.2)'; R(-45, -34, 90, 5, 3);                                  // limyè anwo
      c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(-0.9, -30, 1.8, 46);                                // pòt dèyè
      c.fillStyle = 'rgba(255,255,255,.07)'; for (let i = -40; i <= 40; i += 10) if (i) c.fillRect(i - 0.6, -30, 1.2, 44);   // ranfò tòl
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-46, -8, 92, 1.4); c.fillRect(-46, 6, 92, 1.4);
      c.fillStyle = '#c9ccd6'; R(-6, -9, 4, 12, 1.5); R(2, -9, 4, 12, 1.5);                         // manch pòt
      c.fillStyle = '#ffd23d'; for (let i = -44; i < 44; i += 12) { c.beginPath(); c.moveTo(i, 11); c.lineTo(i + 6, 11); c.lineTo(i + 2, 17); c.lineTo(i - 4, 17); c.fill(); }   // bann danje
      c.fillStyle = '#0d1020'; R(-48, 15, 96, 11, 3);                                              // pachòk
      c.fillStyle = '#e8e8e8'; R(-9, 17, 18, 7, 1.5); c.fillStyle = '#222'; c.fillRect(-6, 19.5, 12, 1.4);
      c.fillStyle = '#ffb000'; c.fillRect(-44, -33, 4, 2.4); c.fillRect(-38, -33, 4, 2.4); c.fillRect(34, -33, 4, 2.4); c.fillRect(40, -33, 4, 2.4);   // limyè pozisyon
    } else {
      c.fillStyle = body; R(-48, -4, 96, 32, ph ? 12 : 10);                                         // kò
      const gl = c.createLinearGradient(0, -26, 0, -2); gl.addColorStop(0, '#26407a'); gl.addColorStop(1, '#070b16');
      c.fillStyle = gl; c.beginPath(); c.moveTo(-32, -3); c.lineTo(-23, ph ? -19 : -25); c.lineTo(23, ph ? -19 : -25); c.lineTo(32, -3); c.closePath(); c.fill();   // vit dèyè
      c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(-20, -22); c.lineTo(-8, -22); c.lineTo(-14, -5); c.lineTo(-24, -5); c.fill();
      c.fillStyle = color; R(-26, ph ? -22 : -28, 52, 4, 2);                                        // do
      if (!ph) {                                                                                      // spwaye
        c.fillStyle = '#10131f'; R(-47, -34, 94, 5, 2); c.fillStyle = color; c.fillRect(-47, -34, 94, 1.6);
        c.fillStyle = '#10131f'; R(-46, -34, 4, 18, 2); R(42, -34, 4, 18, 2); c.fillRect(-14, -29, 3, 10); c.fillRect(11, -29, 3, 10);
      }
      c.fillStyle = '#090a12'; R(-36, 24, 72, 9, 3); c.fillStyle = '#1d2133'; for (let i = -30; i <= 30; i += 10) c.fillRect(i, 25, 2, 7);   // difizè
      c.fillStyle = '#e8e8e8'; R(-9, 14, 18, 7, 1.5); c.fillStyle = '#222'; c.fillRect(-6, 16.5, 12, 1.4);
    }
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 31, 52, 5, 0, 0, TAU); c.fill();   // lonbraj anba machin nan
    if (ph) { c.fillStyle = 'rgba(8,4,12,.9)'; R(-46, 3.5, 92, 9, 4); } else if (!tk && !bg) { c.fillStyle = 'rgba(8,4,12,.9)'; R(-46.5, 3, 93, 10, 4); }
    c.shadowColor = '#ff1a40'; c.shadowBlur = brake ? 22 : 10; c.fillStyle = brake ? '#ff6464' : '#e6002a';                          // limyè LED
    if (bg) { R(-31, 8, 11, 8, 2.5); R(20, 8, 11, 8, 2.5); } else if (ph) R(-45, 6, 90, 4.5, 2.2); else if (tk) { R(-45, 2, 10, 8, 2); R(35, 2, 10, 8, 2); } else { R(-45, 5, 31, 5, 2.5); R(14, 5, 31, 5, 2.5); c.globalAlpha = 0.55; R(-14, 7, 28, 2, 1); c.globalAlpha = 1; }
    c.shadowBlur = 0; c.fillStyle = 'rgba(255,225,225,.85)';
    if (ph) c.fillRect(-42, 7.6, 84, 1.3); else if (!tk && !bg) { c.fillRect(-41, 6.8, 23, 1.3); c.fillRect(18, 6.8, 23, 1.3); }
    if (!tk && !bg) for (const sx of [-19, 19]) { c.fillStyle = '#d7dcea'; c.beginPath(); c.arc(sx, 29, 4.6, 0, TAU); c.fill(); c.fillStyle = '#05050a'; c.beginPath(); c.arc(sx, 29, 3, 0, TAU); c.fill(); }
    if (flame) {
      c.fillStyle = '#ffb347'; c.shadowColor = '#ff2d75'; c.shadowBlur = 14;
      for (const sx of [-19, 19]) { c.beginPath(); c.moveTo(sx - 4, 32); c.lineTo(sx + 4, 32); c.lineTo(sx, 32 + 12 + Math.random() * 14); c.fill(); }
    }
    c.restore();
  }

  const KD = { sedan: { w: .34, a: .6 }, taxi: { w: .34, a: .6 }, sport: { w: .36, a: .5 }, suv: { w: .38, a: .74 }, van: { w: .4, a: .86 }, lorry: { w: .46, a: 1.02 }, bus: { w: .5, a: 1.02 }, moto: { w: .13, a: 1.46 } };

  /* Machin trafik: sedan, taksi, sport, SUV, van, kamyon, bis; vi devan (kont-sans, ak limyè devan) oswa vi dèyè */
  function trafficView(c, w, h, kind, color, o) {
    const front = !!(o && o.front), tm = (o && o.tm) || 0, box = kind === 'van' || kind === 'lorry' || kind === 'bus';
    const R = (x, y, ww, hh, r) => { c.beginPath(); c.roundRect(x, y, ww, hh, r); c.fill(); };
    c.save(); c.scale(w / 100, h / 70); c.shadowBlur = 0;
    c.fillStyle = '#07070c'; R(-49, 14, 15, 21, 4); R(34, 14, 15, 21, 4);
    const body = c.createLinearGradient(0, -34, 0, 30); body.addColorStop(0, color); body.addColorStop(0.6, color); body.addColorStop(1, '#07070e');
    const glass = (x, y, ww, hh, r) => { const gl = c.createLinearGradient(0, y, 0, y + hh); gl.addColorStop(0, front ? '#3d5c9c' : '#2a447f'); gl.addColorStop(1, '#070b16'); c.fillStyle = gl; R(x, y, ww, hh, r); c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(x + ww * 0.12, y + 1); c.lineTo(x + ww * 0.3, y + 1); c.lineTo(x + ww * 0.18, y + hh - 1); c.lineTo(x + 2, y + hh - 1); c.fill(); };
    let bt = 0;                                                        // y wotè kò a (pou limyè devan)
    if (!box) {
      bt = { sedan: -4, taxi: -4, sport: 0, suv: -12 }[kind]; const ct = { sedan: -27, taxi: -27, sport: -19, suv: -32 }[kind], ci = { sedan: 10, taxi: 10, sport: 15, suv: 5 }[kind];
      c.fillStyle = body; R(-48, bt, 96, 29 - bt, 11);
      const gl = c.createLinearGradient(0, ct, 0, bt); gl.addColorStop(0, front ? '#3d5c9c' : '#2a447f'); gl.addColorStop(1, '#070b16');
      c.fillStyle = gl; c.beginPath(); c.moveTo(-34, bt + 1); c.lineTo(-34 + ci, ct); c.lineTo(34 - ci, ct); c.lineTo(34, bt + 1); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.17)'; c.beginPath(); c.moveTo(-24, ct + 2); c.lineTo(-10, ct + 2); c.lineTo(-16, bt - 2); c.lineTo(-28, bt - 2); c.fill();
      c.fillStyle = color; R(-30 + ci * 0.6, ct - 3, 60 - ci * 1.2, 4, 2);
      if (kind === 'taxi') { c.shadowColor = '#ffd23a'; c.shadowBlur = 8; c.fillStyle = '#fff3b0'; R(-9, ct - 9, 18, 6, 2); c.shadowBlur = 0; c.fillStyle = '#111'; for (let i = -46; i < 46; i += 8) c.fillRect(i, 11, 4, 3); }
      if (kind === 'suv') { c.fillStyle = '#10131f'; c.fillRect(-30, ct - 5, 4, 3); c.fillRect(26, ct - 5, 4, 3); }
    } else {
      const bx = kind === 'bus' ? -49 : -46, bw = -2 * bx, t0 = kind === 'bus' ? -34 : kind === 'van' ? -26 : -35; bt = t0;
      c.fillStyle = body;
      if (kind === 'lorry' && front) { R(-46, -35, 92, 14, 3); R(-43, -24, 86, 53, 8); bt = -24; } else R(bx, t0, bw, 29 - t0, kind === 'lorry' ? 4 : 7);
      c.fillStyle = 'rgba(255,255,255,.12)'; R(bx, t0, bw, 7, 5);
      if (kind === 'lorry') { if (front) glass(-35, -20, 70, 20, 5); else { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-0.8, -33, 1.6, 58); c.fillRect(-47, -8, 94, 1.5); } }
      else if (kind === 'van') glass(front ? -40 : -38, front ? -22 : -20, front ? 80 : 76, front ? 21 : 13, front ? 6 : 3);
      else { glass(front ? -45 : -41, front ? -29 : -28, front ? 90 : 82, front ? 24 : 18, 4); c.fillStyle = color === '#f2c200' ? '#b8860b' : '#0d1530'; c.fillRect(-49, 6, 98, 3);
        if (front) { c.shadowColor = '#ffb000'; c.shadowBlur = 8; c.fillStyle = '#ffb000'; R(-22, -33, 44, 5, 2); c.shadowBlur = 0; } }
    }
    const car = !box;
    if (front) {
      const hy = box ? 8 : bt + 6;
      c.shadowColor = '#fff0b0'; c.shadowBlur = 18; c.fillStyle = '#f7fbff';
      if (box) { R(-43, hy, 14, 9, 3); R(29, hy, 14, 9, 3); } else { R(-45, hy, 28, 8, 4); R(17, hy, 28, 8, 4); }
      c.shadowBlur = 0; c.fillStyle = '#080a12'; if (box) R(-22, 10, 44, 14, 3); else R(-24, bt + 9, 48, 11, 3);
      c.fillStyle = '#1d2133'; for (let i = 0; i < 4; i++) c.fillRect(-20, (box ? 12 : bt + 11) + i * 2.8, 40, 1);
      c.fillStyle = '#e9edf5'; R(-9, 19, 18, 6, 1.5); c.fillStyle = '#0a0b12'; R(box ? -46 : -38, 24, box ? 92 : 76, 7, 3);
      c.globalCompositeOperation = 'lighter';
      for (const sx of [-31, 31]) { const rg = c.createRadialGradient(sx, hy + 4, 0, sx, hy + 4, 36); rg.addColorStop(0, 'rgba(255,240,200,.3)'); rg.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = rg; c.fillRect(sx - 36, hy - 32, 72, 72); }
      c.globalCompositeOperation = 'source-over';
    } else {
      c.fillStyle = 'rgba(8,4,12,.9)';
      c.shadowColor = '#ff1a40'; c.shadowBlur = 8; c.fillStyle = '#e6002a';
      if (box) { R(-47, 8, 6, 13, 2); R(41, 8, 6, 13, 2); } else { c.shadowBlur = 0; c.fillStyle = 'rgba(8,4,12,.9)'; R(-46.5, 3, 93, 10, 4); c.shadowBlur = 8; c.fillStyle = '#e6002a'; R(-45, 5, 31, 5, 2.5); R(14, 5, 31, 5, 2.5); }
      c.shadowBlur = 0; c.fillStyle = 'rgba(255,225,225,.8)'; if (car) { c.fillRect(-41, 6.8, 23, 1.2); c.fillRect(18, 6.8, 23, 1.2); }
      c.fillStyle = '#e9edf5'; R(-9, 15, 18, 7, 1.5); c.fillStyle = '#0a0b12'; R(box ? -48 : -36, 24, box ? 96 : 72, 7, 3);
    }
    if (o && o.sig && ((tm * 3) % 1) < 0.5) { c.shadowColor = '#ffb000'; c.shadowBlur = 10; c.fillStyle = '#ffb000'; R(o.sig < 0 ? -49 : 41, front ? bt + 14 : 14, 8, 5, 2); }
    c.restore();
  }

  /* Moto vi devan (pou trafik kont-sans) */
  function motoFront(c, h, color) {
    const s = h / 120, R = (x, y, w, hh, r) => { c.beginPath(); c.roundRect(x, y, w, hh, r); c.fill(); };
    c.save(); c.scale(s, s); c.translate(0, 9); c.shadowBlur = 0;
    c.fillStyle = '#07070c'; R(-8, 16, 16, 34, 7); c.fillStyle = '#1d2030'; for (let j = 0; j < 4; j++) c.fillRect(-8, 21 + j * 7, 16, 1.4);
    c.strokeStyle = '#9aa3b8'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-8, 16); c.lineTo(-6, -14); c.moveTo(8, 16); c.lineTo(6, -14); c.stroke();
    c.fillStyle = '#0f1220'; R(-27, -6, 11, 28, 5); R(16, -6, 11, 28, 5);
    const bg = c.createLinearGradient(0, -26, 0, 12); bg.addColorStop(0, color); bg.addColorStop(1, '#0a0a14'); c.fillStyle = bg; R(-15, -26, 30, 36, 12);
    c.shadowColor = '#fff0b0'; c.shadowBlur = 16; c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(0, -13, 8.5, 0, TAU); c.fill(); c.shadowBlur = 0;
    const jg = c.createLinearGradient(-17, 0, 17, 0); jg.addColorStop(0, '#2a3362'); jg.addColorStop(0.5, '#151a36'); jg.addColorStop(1, '#2a3362'); c.fillStyle = jg; R(-17, -54, 34, 30, 12);
    c.fillStyle = color; c.fillRect(-1.5, -54, 3, 18);
    c.strokeStyle = '#1b2142'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-16, -48); c.lineTo(-31, -31); c.moveTo(16, -48); c.lineTo(31, -31); c.stroke();
    c.strokeStyle = '#08080e'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-39, -29); c.lineTo(-27, -29); c.moveTo(27, -29); c.lineTo(39, -29); c.stroke();
    c.fillStyle = color; R(-42, -40, 8, 5, 2.5); R(34, -40, 8, 5, 2.5);
    const hg = c.createRadialGradient(-4, -66, 2, 0, -60, 15); hg.addColorStop(0, '#ffffff'); hg.addColorStop(1, '#8794bd'); c.fillStyle = hg; c.beginPath(); c.arc(0, -61, 13, 0, TAU); c.fill();
    c.fillStyle = '#0a1226'; R(-10, -65, 20, 9, 4); c.fillStyle = 'rgba(120,200,255,.5)'; c.fillRect(-8, -63, 16, 1.4);
    c.globalCompositeOperation = 'lighter'; const rg = c.createRadialGradient(0, -13, 0, 0, -13, 40); rg.addColorStop(0, 'rgba(255,240,200,.3)'); rg.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = rg; c.fillRect(-40, -53, 80, 80);
    c.restore();
  }

  function vehicle(c, x, y, w, h, type, color, isP, opt) {
    c.save(); c.translate(x, y);
    const glow = isP ? (isNitroActive ? '#ff2d75' : '#00f5ff') : color, brake = isP && keys.brake;
    c.shadowColor = glow; c.shadowBlur = isP ? 16 : 0;
    if (isP) { c.fillStyle = glow; c.globalAlpha = 0.16; c.beginPath(); c.ellipse(0, h * 0.5, w * (type === 'moto' || type === 'bolt' ? 0.4 : 0.6), h * 0.08, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
    if (type === 'moto' || type === 'bolt') {
      if (opt && opt.front) motoFront(c, h, color); else motoRear(c, h, color, brake);
    } else if (KD[type]) {
      trafficView(c, w, h, type, color, opt);
    } else {
      carRear(c, w, h, type, color, brake, isP && isNitroActive, isP);
    }
    c.restore();
  }

  /* Bilding bò wout (cyberpunk): fasad ak fenèt, limyè sou do */
  function bld(s, o, W, H, S) {
    const u = s.u, ar = u < 0.3 ? 'glass' : u < 0.6 ? 'block' : u < 0.85 ? 'deco' : 'low';
    const bw = o.w * (0.7 + u * 0.6) * (ar === 'low' ? 1.2 : 1), bh = o.k * (3000 + u * 5000) * W / 2 * (ar === 'low' ? 0.45 : 1), x0 = s.x - bw / 2, y0 = o.y - bh;
    const vx = W / 2, vy = H / 2, ex = s.sd > 0 ? x0 : x0 + bw, dp = 0.17, fx = ex + (vx - ex) * dp, fyT = y0 + (vy - y0) * dp, fyB = o.y + (vy - o.y) * dp;
    ctx.globalAlpha = Math.max(0.3, 1 - o.z / 52000);
    const sg = ctx.createLinearGradient(0, y0, 0, o.y); sg.addColorStop(0, '#12051f'); sg.addColorStop(1, '#040208');                // fas kote (fonse)
    ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(ex, y0); ctx.lineTo(fx, fyT); ctx.lineTo(fx, fyB); ctx.lineTo(ex, o.y); ctx.closePath(); ctx.fill();
    const cell = Math.max(7 * S, Math.sqrt(bw * bh / 380)), rows = Math.floor(bh / (cell * 1.25)), seed = Math.floor(u * 1000);
    ctx.lineWidth = Math.max(1, cell * 0.38); ctx.strokeStyle = 'rgba(255,205,140,.45)'; ctx.beginPath();                              // fenèt sou fas kote a (liy pèspektiv)
    for (let r = 1; r < rows; r++) { if ((((r * 19349663) ^ (seed * 83492791)) >>> 0) % 100 > 26) continue; const tt = (r * cell * 1.25) / bh; ctx.moveTo(ex + (fx - ex) * 0.15, y0 + bh * tt + (fyT - y0) * 0.15 * (1 - tt) + (fyB - o.y) * 0.15 * tt); ctx.lineTo(ex + (fx - ex) * 0.85, y0 + bh * tt + (fyT - y0) * 0.85 * (1 - tt) + (fyB - o.y) * 0.85 * tt); }
    ctx.stroke();
    const gx = ctx.createLinearGradient(0, y0, 0, o.y); gx.addColorStop(0, ar === 'glass' ? '#1d0a3c' : u > 0.5 ? '#26093a' : '#1a0a30'); gx.addColorStop(1, '#07030f');    // fas devan
    ctx.fillStyle = gx; ctx.fillRect(x0, y0, bw, bh);
    if (ar === 'deco') { const iw = bw * 0.62, ih = bh * 0.14; ctx.fillStyle = gx; ctx.fillRect(x0 + (bw - iw) / 2, y0 - ih, iw, ih); }
    if (ar === 'glass') { const sh = ctx.createLinearGradient(x0, y0, x0 + bw, y0 + bh * 0.6); sh.addColorStop(0.3, 'rgba(140,210,255,0)'); sh.addColorStop(0.45, 'rgba(140,210,255,.13)'); sh.addColorStop(0.6, 'rgba(255,150,220,.09)'); sh.addColorStop(0.8, 'rgba(140,210,255,0)'); ctx.fillStyle = sh; ctx.fillRect(x0, y0, bw, bh); }
    ctx.fillStyle = 'rgba(255,120,200,.2)'; ctx.fillRect(s.sd > 0 ? x0 : x0 + bw - Math.max(1, S), y0, Math.max(1, S), bh);
    ctx.fillStyle = 'rgba(0,0,0,.22)'; for (let q = 1; q < 4; q++) ctx.fillRect(x0 + bw * q / 4 - Math.max(1, S * 0.6), y0, Math.max(1.2, S * 1.2), bh);   // pilye vètikal
    ctx.fillStyle = 'rgba(190,230,255,.4)'; ctx.fillRect(x0, y0, bw, Math.max(1, S * 1.4));   // bò anwo ki klere
    const cols = Math.floor(bw / cell), ww = cell * 0.42, wh = cell * 0.58;
    if (cols > 0 && rows > 0) {
      const wA = [], wC = [];
      for (let r = 1; r < rows; r++) {
        if (ar === 'glass') { const hv = (((r * 73856093) ^ (seed * 83492791)) >>> 0) % 100; if (hv < 34) (hv % 2 ? wA : wC).push(x0 + bw * 0.05, y0 + r * cell * 1.25, bw * (0.5 + (hv % 5) * 0.09), cell * 0.62); continue; }
        for (let c = 0; c < cols; c++) {
          const hv = (((c * 73856093) ^ (r * 19349663) ^ (seed * 83492791)) >>> 0) % 100; if (hv > 30) continue;
          (hv % 3 ? wA : wC).push(x0 + (c + 0.5) * bw / cols - ww / 2, y0 + r * cell * 1.25, ww, wh);
        }
      }
      for (const [arr, col] of [[wA, 'rgba(255,214,150,.75)'], [wC, 'rgba(160,232,255,.7)']]) { ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i < arr.length; i += 4) ctx.rect(arr[i], arr[i + 1], arr[i + 2], arr[i + 3]); ctx.fill(); }
      ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = Math.max(1, S * 0.7); ctx.beginPath(); for (let r = 3; r < rows; r += 3) { ctx.moveTo(x0, y0 + r * cell * 1.25 - cell * 0.1); ctx.lineTo(x0 + bw, y0 + r * cell * 1.25 - cell * 0.1); } ctx.stroke();   // balkon / etaj
    }
    const sf = Math.min(cell * 1.7, bh * 0.2), stg = ctx.createLinearGradient(0, o.y - sf, 0, o.y); stg.addColorStop(0, 'rgba(255,185,110,0)'); stg.addColorStop(1, 'rgba(255,185,110,.38)');   // vitrin boutik
    ctx.fillStyle = stg; ctx.fillRect(x0, o.y - sf, bw, sf); ctx.fillStyle = u * 7 % 1 < 0.5 ? 'rgba(0,245,255,.55)' : 'rgba(255,45,117,.55)'; ctx.fillRect(x0, o.y - sf, bw, Math.max(1, S * 1.5));
    if (u * 11 % 1 < 0.3) { const sc = u * 13 % 1 < 0.5 ? '#00f5ff' : '#ff2d75'; ctx.save(); ctx.shadowColor = sc; ctx.shadowBlur = 8; ctx.fillStyle = sc; ctx.fillRect(s.sd > 0 ? x0 + bw * 0.04 : x0 + bw * 0.9, y0 + bh * 0.25, Math.max(2, 3 * S), bh * 0.3); ctx.restore(); }   // ansèy néon vètikal
    ctx.fillStyle = 'rgba(255,50,70,' + (0.4 + 0.6 * Math.max(0, Math.sin(performance.now() / 450 + u * 9))) + ')'; ctx.fillRect(s.x - 1.5 * S, y0 - (ar === 'deco' ? bh * 0.14 : 0) - 3 * S, 3 * S, 3 * S);
    ctx.globalAlpha = 1;
  }

  function prop(s, o, W) {
    const h = o.k * 1500 * W / 2, bw = Math.max(1, o.k * 70 * W / 2), sx = s.x, y = o.y, top = y - h;
    if (currentEnv === 'cyberpunk') {
      const dir = -(s.sd || 1), armL = h * 0.2, hx = sx + dir * armL, hy = top - armL * 0.06;
      ctx.shadowBlur = 0; const pg = ctx.createLinearGradient(sx - bw / 2, 0, sx + bw / 2, 0); pg.addColorStop(0, '#3a4052'); pg.addColorStop(1, '#14161f');
      ctx.fillStyle = pg; ctx.fillRect(sx - bw * 0.35, top, bw * 0.7, h); ctx.fillStyle = '#10121a'; ctx.fillRect(sx - bw * 0.7, y - h * 0.03, bw * 1.4, h * 0.03);
      ctx.strokeStyle = '#2a2f3d'; ctx.lineWidth = Math.max(1, bw * 0.55); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx, top + h * 0.02); ctx.quadraticCurveTo(sx, top - armL * 0.25, hx, hy); ctx.stroke();
      ctx.fillStyle = '#1b1e2a'; ctx.fillRect(hx - bw * 1.3, hy - bw * 0.3, bw * 2.6, bw * 0.9);
      ctx.globalCompositeOperation = 'lighter'; const lg = ctx.createRadialGradient(hx, hy + bw * 0.4, 0, hx, hy + bw * 0.4, h * 0.2); lg.addColorStop(0, 'rgba(255,214,150,.3)'); lg.addColorStop(1, 'rgba(255,214,150,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(hx, hy + bw * 0.4, h * 0.2, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(hx, y); ctx.scale(1, 0.22); const pl = ctx.createRadialGradient(0, 0, 0, 0, 0, h * 0.32); pl.addColorStop(0, 'rgba(255,214,150,.15)'); pl.addColorStop(1, 'rgba(255,214,150,0)'); ctx.fillStyle = pl; ctx.beginPath(); ctx.arc(0, 0, h * 0.32, 0, TAU); ctx.fill(); ctx.restore();
    } else if (currentEnv === 'desert') {
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(sx, y, bw * 3, bw * 0.7, 0, 0, TAU); ctx.fill();
      if (s.alt) {
        const r = h * 0.075, rg = ctx.createLinearGradient(0, y - r * 1.2, 0, y); rg.addColorStop(0, '#9a7a60'); rg.addColorStop(1, '#4a3526');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(sx - r * 1.1, y); ctx.lineTo(sx - r * 0.8, y - r * 0.8); ctx.lineTo(sx - r * 0.1, y - r * 1.15); ctx.lineTo(sx + r * 0.7, y - r * 0.7); ctx.lineTo(sx + r * 1.1, y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.moveTo(sx + r * 0.2, y); ctx.lineTo(sx + r * 0.7, y - r * 0.7); ctx.lineTo(sx + r * 1.1, y); ctx.fill();
      } else {
        const tw = bw * 1.5, hh = h * 0.8, tp = y - hh, cg = ctx.createLinearGradient(sx - tw / 2, 0, sx + tw / 2, 0); cg.addColorStop(0, '#3f8a47'); cg.addColorStop(1, '#1b4a26');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.roundRect(sx - tw / 2, tp, tw, hh, tw / 2); ctx.fill();
        ctx.strokeStyle = '#2d6a38'; ctx.lineWidth = tw * 0.62; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(sx - tw * 0.2, tp + hh * 0.55); ctx.lineTo(sx - tw * 1.7, tp + hh * 0.55); ctx.lineTo(sx - tw * 1.7, tp + hh * 0.28); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx + tw * 0.2, tp + hh * 0.42); ctx.lineTo(sx + tw * 1.6, tp + hh * 0.42); ctx.lineTo(sx + tw * 1.6, tp + hh * 0.18); ctx.stroke();
        ctx.strokeStyle = 'rgba(160,230,150,.25)'; ctx.lineWidth = Math.max(1, tw * 0.1); ctx.beginPath(); ctx.moveTo(sx - tw * 0.22, tp + tw * 0.4); ctx.lineTo(sx - tw * 0.22, y); ctx.stroke();
      }
    } else {
      const th = h * 0.85, tw = bw * 0.9, base = y - th * 0.16;
      ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(sx, y, th * 0.2, th * 0.04, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3b2a1e'; ctx.fillRect(sx - tw / 2, base, tw, th * 0.16);
      for (let i = 0; i < 4; i++) {
        const bwid = th * (0.36 - i * 0.07), bb = base - i * th * 0.17, tip = bb - th * 0.3, gg = ctx.createLinearGradient(sx - bwid / 2, 0, sx + bwid / 2, 0); gg.addColorStop(0, '#2a6a48'); gg.addColorStop(1, '#0f3322');
        ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(sx, tip); ctx.lineTo(sx + bwid / 2, bb); ctx.lineTo(sx - bwid / 2, bb); ctx.closePath(); ctx.fill();
        ctx.fillStyle = currentEnv === 'snow' ? 'rgba(236,246,255,.92)' : 'rgba(0,0,0,0)'; ctx.beginPath(); ctx.moveTo(sx, tip); ctx.lineTo(sx + bwid * 0.3, tip + (bb - tip) * 0.55); ctx.lineTo(sx + bwid * 0.12, tip + (bb - tip) * 0.5); ctx.lineTo(sx, tip + (bb - tip) * 0.66); ctx.lineTo(sx - bwid * 0.14, tip + (bb - tip) * 0.5); ctx.lineTo(sx - bwid * 0.3, tip + (bb - tip) * 0.55); ctx.closePath(); ctx.fill();
      }
    }
  }


  /* Rezolisyon dinamik: si jwèt la dèyè (< ~47 fps), li bese rezolisyon an otomatikman, epi li sonje l pou pwochen fwa */
  let ema = 16.7, cool = 60, slowN = 0;
  function adaptRes(ms) {
    if (gameState !== 'PLAYING' || !(ms > 0) || ms > 200) return;
    ema += (ms - ema) * 0.06;
    if (cool > 0) { cool--; return; }
    if (ema > 21.5 && Q.dyn > 0.56) {
      Q.dyn = Math.max(0.55, Q.dyn * 0.88); try { localStorage.setItem('cyber_dyn', Q.dyn.toFixed(2)); } catch (e) {}
      Q.s = Math.min(window.devicePixelRatio || 1, [1, 1.5, 2][Q.lvl]) * Q.dyn; Q.s = Math.max(0.5, Math.min(Q.s, Math.sqrt([0.45e6, 0.8e6, 1.25e6][Q.lvl] / Math.max(1, canvas.clientWidth * canvas.clientHeight)) * Q.dyn));
      resize(); ema = 16.7; cool = 90;
    } else if (ema > 24 && Q.dyn <= 0.56 && cut < 100) { if (++slowN > 90) { slowN = 0; cut += 20; ema = 17; cool = 60; } }   // rezolisyon an rive nan limit: koupe distans desen an
    else slowN = 0;
  }
  window.CRVeh = vehicle; window.CRENV = ENV;
  render = function () {
    const nowR = performance.now(), dtMs = nowR - lastR;
    if (dtMs < 13 && gameState === 'PLAYING') return;      // pa desine pi vit pase ~75 fps (ekran 90/120 Hz): ekonomize batri ak chalè
    N = Math.max(100, Math.min(drawDistance, DDN[Q.lvl] - cut)); rdt = Math.min(3, Math.max(0, dtMs / 16.667)); lastR = nowR;
    adaptRes(dtMs);
    const W = canvas.width, H = canvas.height, e = ENV[currentEnv] || ENV.cyberpunk;
    ctx.fillStyle = '#05050f'; ctx.fillRect(0, 0, W, H); sky(W, H, e);
    if (!segments.length || (gameState !== 'PLAYING' && gameState !== 'PAUSED' && gameState !== 'GAMEOVER')) return;
    const LAPD = 600 * segLength, CM = (window.CRCAM && CRCAM.cur()) || { h: 1, x: 0, back: 0, car: true };
    const pz = (((distance - (CM.back || 0)) % LAPD) + LAPD) % LAPD, base = Math.floor(pz / segLength), bp = (pz % segLength) / segLength;   // kamera ka rekile (back>0) oswa avanse (back<0)
    if (gameState === 'PLAYING') {
      bg += segments[base % 600].curve * speed * 0.004 * rdt;
      lean += (((window.CRSTEER != null ? CRSTEER : (keys.right ? 1 : 0) - (keys.left ? 1 : 0))) - lean) * (1 - Math.pow(0.8, rdt));
    }
    const cpx = playerX + CM.x, camH = 1250 * CM.h + hill(pz / segLength), pr = [];   // kamera: wotè, desantre, ak machin vizib oswa pa
    let x = 0, dx = -segments[base % 600].curve * bp, maxY = H;
    for (let n = 0; n <= N; n++) {
      const idx = base + n, z = idx * segLength - pz, k = z > CD ? CD / z : 0;
      pr.push({ k, ok: k > 0, idx, z, x: W / 2 + k * (-cpx * roadWidth - x) * W / 2, y: H / 2 + k * (camH - hill(idx)) * H / 2, w: k * roadWidth * W / 2, clip: H, vis: false });
      x += dx; dx += segments[idx % 600].curve;
    }
    for (let n = 0; n < N; n++) {
      const a = pr[n], b = pr[n + 1]; a.clip = maxY;
      if (!a.ok || !b.ok || b.y >= a.y || b.y >= maxY) continue;
      a.vis = true; maxY = a.y;
    }
    const S = Q.s, cyb = currentEnv === 'cyberpunk', GK = !cyb ? [] : Q.lvl === 2 ? [-8, -4, -2.4, 2.4, 4, 8] : Q.lvl === 1 ? [-4.5, -2.4, 2.4, 4.5] : [];
    const gl = [], trk = [], wet = [], hq = Q.lvl >= 1, sd0 = Q.lvl === 2, wetRoad = currentEnv === 'rain' || cyb, SHD = { desert: '#a47a4c', snow: '#dfe9f4', rain: '#27333d' }[currentEnv] || '#3a3a44';
    for (let n = N - 1; n >= 0; n--) {
      const a = pr[n], b = pr[n + 1]; if (!a.vis) continue;
      const s = segments[a.idx % 600].color;
      ctx.fillStyle = s.grass; ctx.fillRect(0, b.y, W, a.y - b.y + 1);
      for (const sd of [-1, 1]) {
        const wx = cyb ? 1.2 : 1.38, hf = cyb ? 1 : 0.42, xa = a.x + a.w * sd * wx, xb = b.x + b.w * sd * wx, hA = a.k * 115 * hf * H / 2, hB = b.k * 115 * hf * H / 2;
        ctx.fillStyle = cyb ? (a.idx % 2 ? '#9aa4c0' : '#7f8aa8') : (a.idx % 2 ? '#9ba1ac' : '#8a909c'); ctx.beginPath(); ctx.moveTo(xa, a.y); ctx.lineTo(xb, b.y); ctx.lineTo(xb, b.y - hB); ctx.lineTo(xa, a.y - hA); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.moveTo(xa, a.y); ctx.lineTo(xb, b.y); ctx.lineTo(xb, b.y - hB * 0.3); ctx.lineTo(xa, a.y - hA * 0.3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = cyb ? (a.idx % 4 < 2 ? '#00f5ff' : '#ff2d75') : 'rgba(225,230,240,.85)'; ctx.beginPath(); ctx.moveTo(xa, a.y - hA); ctx.lineTo(xb, b.y - hB); ctx.lineTo(xb, b.y - hB * 0.82); ctx.lineTo(xa, a.y - hA * 0.82); ctx.closePath(); ctx.fill();
        if (cyb && a.idx % 3 === 0) { ctx.fillStyle = '#161927'; ctx.fillRect(xa - Math.max(1, a.k * 14 * W / 2), a.y - hA, Math.max(2, a.k * 28 * W / 2), hA); }
        else if (!cyb && a.idx % 3 === 0) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(xa - Math.max(1, a.k * 5 * W / 2), a.y - hA, Math.max(1, a.k * 10 * W / 2), hA); }   // jwenti beton
      }
      if (cyb && a.w > 2) {
        if (a.idx % 4 === 0) { ctx.fillStyle = 'rgba(255,45,117,.3)'; ctx.fillRect(0, a.y, W, Math.max(1, Q.s)); }
        for (const k of GK) gl.push(a.x + a.w * k, a.y, b.x + b.w * k, b.y);
      }
      const hsh = ((a.idx * 2654435761) >>> 0) % 97;
      if (!cyb) band(a, b, -1.36, 1.36, SHD);                                                                          // zepòl wout (gravye / nèj / labou)
      band(a, b, -1, 1, s.road);
      if (hq) band(a, b, -1, 1, hsh % 4 === 0 ? 'rgba(255,255,255,.015)' : hsh % 4 === 1 ? 'rgba(0,0,0,.038)' : hsh % 4 === 2 ? 'rgba(255,255,255,.01)' : 'rgba(0,0,0,.025)');   // grenn asfalt
      const rum = cyb ? s.rumble : (a.idx % 6 < 3 ? '#ececf1' : '#c3202c');                                           // kòdon wouj/blan sou wout nòmal
      band(a, b, -1.15, -1, rum); band(a, b, 1, 1.15, rum);
      if (hq && hsh < 4) { const u0 = -0.85 + (hsh % 4) * 0.4; band(a, b, u0, u0 + 0.28, 'rgba(0,0,0,.2)'); band(a, b, u0 + 0.02, u0 + 0.26, 'rgba(255,255,255,.03)'); }   // pyès asfalt
      band(a, b, -0.034, -0.012, '#e0b020'); band(a, b, 0.012, 0.034, '#e0b020');
      band(a, b, -0.96, -0.935, 'rgba(255,255,255,.7)'); band(a, b, 0.935, 0.96, 'rgba(255,255,255,.7)');
      if (Math.floor(a.idx / 3) % 2 === 0) { band(a, b, 0.485, 0.515, 'rgba(255,255,255,.62)'); band(a, b, -0.515, -0.485, 'rgba(255,255,255,.62)'); }
      const zebra = a.idx % 200 < 3 && a.idx > 5;
      if (zebra) for (let k = 0; k < 12; k++) band(a, b, -0.94 + k * 0.157, -0.94 + k * 0.157 + 0.085, 'rgba(240,240,246,.72)');   // kwazman pyeton
      if (hq && !zebra && a.w > 5) {
        const LC = sd0 ? [-0.8, -0.64, -0.36, -0.2, 0.2, 0.36, 0.64, 0.8] : [-0.72, -0.28, 0.28, 0.72], hw = sd0 ? 0.04 : 0.075;      // pis kawo (wou wou machin yo kite)
        for (const c0 of LC) trk.push(a.x + a.w * (c0 - hw), a.y, a.x + a.w * (c0 + hw), a.y, b.x + b.w * (c0 + hw), b.y, b.x + b.w * (c0 - hw), b.y);
        if (wetRoad) for (const c0 of [-0.5, 0, 0.5]) wet.push(a.x + a.w * (c0 - 0.1), a.y, a.x + a.w * (c0 + 0.1), a.y, b.x + b.w * (c0 + 0.1), b.y, b.x + b.w * (c0 - 0.1), b.y);
      }
    }
    if (trk.length) { ctx.beginPath(); for (let i = 0; i < trk.length; i += 8) { ctx.moveTo(trk[i], trk[i + 1]); ctx.lineTo(trk[i + 2], trk[i + 3]); ctx.lineTo(trk[i + 4], trk[i + 5]); ctx.lineTo(trk[i + 6], trk[i + 7]); ctx.closePath(); } ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fill(); }
    if (wet.length) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); for (let i = 0; i < wet.length; i += 8) { ctx.moveTo(wet[i], wet[i + 1]); ctx.lineTo(wet[i + 2], wet[i + 3]); ctx.lineTo(wet[i + 4], wet[i + 5]); ctx.lineTo(wet[i + 6], wet[i + 7]); ctx.closePath(); } ctx.fillStyle = cyb ? 'rgba(255,60,150,.05)' : 'rgba(110,170,255,.07)'; ctx.fill(); ctx.restore(); }
    if (gl.length) { ctx.save(); ctx.beginPath(); for (let i = 0; i < gl.length; i += 4) { ctx.moveTo(gl[i], gl[i + 1]); ctx.lineTo(gl[i + 2], gl[i + 3]); } ctx.strokeStyle = 'rgba(0,245,255,.28)'; ctx.lineWidth = Math.max(1, S); ctx.stroke(); ctx.restore(); }
    { const vg = ctx.createLinearGradient(0, H * 0.55, 0, H); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,8,.32)'); ctx.fillStyle = vg; ctx.fillRect(0, H * 0.55, W, H * 0.45); }   // pwofondè: devan an pi fonse
    const fc = hexA(e.sky[1]), fg = ctx.createLinearGradient(0, H / 2 - 6 * S, 0, H / 2 + H * 0.16);
    fg.addColorStop(0, fc(0.8)); fg.addColorStop(0.5, fc(0.28)); fg.addColorStop(1, fc(0));
    ctx.fillStyle = fg; ctx.fillRect(0, H / 2 - 6 * S, W, H * 0.16 + 6 * S);
    const LAP = 600 * segLength, sp = [], at = oz => {
      const rel = (((oz - pz) % LAP) + LAP) % LAP; if (rel <= CD * 2 || rel > N * segLength) return null;
      const ez = pz + rel, n = Math.floor(ez / segLength) - base; if (n < 1 || n >= N) return null;
      const t = (ez % segLength) / segLength, a = pr[n], b = pr[n + 1]; if (!a.ok || !b.ok) return null;
      return { z: rel, k: CD / rel, xc: a.x + (b.x - a.x) * t, wc: a.w + (b.w - a.w) * t, y: a.y + (b.y - a.y) * t, clip: a.clip };
    };
    for (let n = 1; n < N; n++) {
      const a = pr[n]; if (!a.ok || !a.vis || a.idx % 6) continue;
      for (const sd of [-1, 1]) sp.push({ t: 'prop', o: a, x: a.x + sd * a.w * 1.35, sd, alt: ((a.idx / 6) + (sd > 0 ? 1 : 0)) % 2 });
    }
    if (cyb) for (let n = 2; n < N; n++) {
      const a = pr[n]; if (!a.ok || !a.vis || a.idx % 9 !== 4) continue;
      for (const sd of [-1, 1]) { const u = ((a.idx * 2654435761 + (sd > 0 ? 977 : 0)) >>> 0) % 100 / 100; sp.push({ t: 'bld', o: a, x: a.x + sd * a.w * (2.3 + (Math.floor(a.idx / 9) % 3) * 0.9), sd, u }); }
    }
    for (const c of cars) { const o = at(c.z); if (o) sp.push({ t: 'car', o, x: o.xc + c.offset * o.wc, c }); }
    for (const c of gameCoins) if (!c.collected) { const o = at(c.z); if (o) sp.push({ t: 'coin', o, x: o.xc + c.offset * o.wc, v: c.value }); }
    for (const p of powerups) if (!p.collected) { const o = at(p.z); if (o) sp.push({ t: 'pu', o, x: o.xc + p.offset * o.wc, p }); }
    sp.sort((a, b) => b.o.z - a.o.z);
    const tm = performance.now() / 1000;
    for (const s of sp) {
      const o = s.o; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, o.clip + 2); ctx.clip();
      if (s.t === 'car') {
        const K = KD[s.c.kind] || KD.sedan, cw = o.wc * K.w, ch = cw * K.a;
        if (o.y - ch > H + 60) { ctx.restore(); continue; }
        ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(s.x, o.y, cw * 0.56, Math.max(1, ch * 0.09), 0, 0, TAU); ctx.fill();
        vehicle(ctx, s.x, o.y - ch / 2, cw, ch, s.c.kind, s.c.color, false, { front: s.c.dir < 0, sig: s.c.sig, tm });
      } else if (s.t === 'coin') {
        const r = o.k * 95 * W / 2 * (s.v > 1 ? 1.2 : 1), cy = o.y - r * 1.5, ph = tm * 4 + s.x * 0.013, cs = Math.cos(ph), rx = Math.max(r * 0.14, r * Math.abs(cs));
        const [c0, c1, c2, ed] = s.v > 1 ? ['#e6fdff', '#00e5ff', '#006b8f', '#004a66'] : ['#fff6b0', '#ffcc00', '#a86a00', '#7a4a00'];
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(s.x, o.y, r * 0.7, r * 0.16, 0, 0, TAU); ctx.fill();
        ctx.shadowColor = c1; ctx.shadowBlur = 12; ctx.fillStyle = ed; ctx.beginPath(); ctx.ellipse(s.x + r * 0.1 * (cs < 0 ? -1 : 1), cy, rx, r, 0, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
        const gr = ctx.createRadialGradient(s.x - rx * 0.3, cy - r * 0.35, r * 0.1, s.x, cy, r); gr.addColorStop(0, c0); gr.addColorStop(0.55, c1); gr.addColorStop(1, c2);
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(s.x, cy, rx, r, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = ed; ctx.globalAlpha = 0.7; ctx.lineWidth = Math.max(1, r * 0.09); ctx.beginPath(); ctx.ellipse(s.x, cy, rx * 0.74, r * 0.74, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
        if (rx > r * 0.4) { ctx.save(); ctx.translate(s.x, cy); ctx.scale(rx / r, 1); ctx.fillStyle = ed; ctx.beginPath(); ctx.moveTo(r * 0.12, -r * 0.5); ctx.lineTo(-r * 0.28, r * 0.06); ctx.lineTo(0, r * 0.06); ctx.lineTo(-r * 0.12, r * 0.5); ctx.lineTo(r * 0.28, -r * 0.08); ctx.lineTo(0, -r * 0.08); ctx.closePath(); ctx.fill(); ctx.restore(); }
        ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = Math.max(1, r * 0.07); ctx.beginPath(); ctx.ellipse(s.x, cy, rx * 0.88, r * 0.88, 0, Math.PI * 1.05, Math.PI * 1.4); ctx.stroke();
      } else if (s.t === 'bld') {
        bld(s, o, W, H, S);
      } else if (s.t === 'pu') {
        const r = o.k * 115 * W / 2, col = s.p.type === 'shield' ? '#00ffff' : '#ff0055', cy = o.y - r - Math.sin(tm * 4) * r * 0.2;
        ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.beginPath(); ctx.arc(s.x, cy, r, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0; ctx.fillStyle = '#000'; ctx.font = 'bold ' + Math.max(6, (r * 1.1) | 0) + 'px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(s.p.type === 'shield' ? 'S' : 'N', s.x, cy);
      } else prop(s, o, W);
      ctx.restore();
    }
    if (isNitroActive && gameState === 'PLAYING') {
      ctx.save(); ctx.globalAlpha = 0.5; ctx.lineWidth = 2 * S;
      for (let i = 0; i < 16; i++) {
        const sx = (i * 73 + distance * 17) % W, sy = (i * 47 + distance * 29) % Math.max(1, H * 0.78);
        ctx.strokeStyle = i % 3 ? '#00f5ff' : '#ff2d75'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - (sx - W / 2) * 0.035, sy + (18 + (i % 5) * 11) * S); ctx.stroke();
      }
      ctx.restore();
    }
    if (currentEnv === 'snow' && Q.lvl > 0) {
      const tt = performance.now() / 1000; ctx.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < 90; i++) { const fx = ((i * 127.1 + tt * (10 + (i % 5) * 7) + i * i) % (W + 40)) - 20, fy = (i * 53.7 + tt * (46 + (i % 7) * 14)) % H, fr = (0.8 + (i % 3) * 0.6) * S; ctx.fillRect(fx, fy, fr, fr); }
    }
    if (currentEnv === 'rain' && Q.lvl > 0) {
      const tt = performance.now() / 1000, nr = Q.lvl === 2 ? 70 : 36, fl = tt % 11;
      ctx.save(); ctx.strokeStyle = 'rgba(170,215,255,.42)'; ctx.lineWidth = Math.max(1, S); ctx.beginPath();
      for (let i = 0; i < nr; i++) {
        const rx = ((i * 131.3 + tt * 40) % (W + 60)) - 20, ry = (i * 57.1 + tt * (520 + (i % 5) * 90)) % H;
        ctx.moveTo(rx, ry); ctx.lineTo(rx - 4 * S, ry + 16 * S);
      }
      ctx.stroke();
      if (fl < 0.14) { ctx.fillStyle = 'rgba(200,225,255,' + (0.1 * (1 - fl / 0.14)).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }   // lèklè piti, pa twò fò
      ctx.restore();
    }
    for (const p of particles) {
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 30)); ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * S, 0, TAU); ctx.fill(); ctx.restore();
    }
    const mo = selectedType === 'moto' || selectedType === 'bolt', pw = mo ? 60 * S : W * (selectedType === 'truck' ? 0.31 : selectedType === 'phantom' ? 0.29 : selectedType === 'buggy' ? 0.3 : 0.27), ph = mo ? 88 * S : pw * (selectedType === 'truck' ? 0.8 : selectedType === 'phantom' ? 0.55 : selectedType === 'buggy' ? 0.7 : 0.66);
    const cs = 1 / Math.max(1, CM.h), px = W / 2 + (playerX - cpx) * W * 0.79 * cs, py = H - ph - 58 * S;
    if (!CM.car) { if (window.CRCAM && CRCAM.overlay) CRCAM.overlay(ctx, W, H, S, lean); return; }       // kamera andedan / kapo: pa dessinen machin nan
    ctx.save(); ctx.translate(px, py + ph); ctx.scale(cs, cs); ctx.translate(-px, -(py + ph)); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(px, py + ph / 2, pw * 0.62, ph * 0.14, 0, 0, TAU); ctx.fill();
    ctx.translate(px, py + ph / 2); ctx.rotate(lean * (mo ? 0.2 : 0.06)); ctx.translate(-px, -(py + ph / 2));
    vehicle(ctx, px, py, pw, ph, selectedType, vehicleColor, true); ctx.restore();
  };
})();
