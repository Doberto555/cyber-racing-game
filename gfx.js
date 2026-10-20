/* Cyber Run Pro — gfx.js : chaje AVAN pro.js */
(function () {
  'use strict';
  /* Kalite grafik: ba / mwayen / wo -> redui shadowBlur (pi lou sou telefòn fèb) */
  (function () {
    const SH = [0, 0.5, 1];
    let lvl = +(localStorage.getItem('cyber_q') ?? ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 4) <= 2 ? 1 : 2));
    if (!(lvl >= 0 && lvl <= 2)) lvl = 2;
    const CAP = [1, 1.5, 2], dpr = () => Math.min(window.devicePixelRatio || 1, CAP[Q.lvl]);
    const Q = window.CRQ = { lvl, shadow: SH[lvl], s: 1, set(v) { Q.lvl = v; Q.shadow = SH[v]; Q.s = dpr(); try { localStorage.setItem('cyber_q', v); } catch (e) {} if (typeof resize === 'function') resize(); } };
    Q.s = dpr();
    const d = typeof CanvasRenderingContext2D !== 'undefined' && Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'shadowBlur');
    if (d && d.set) Object.defineProperty(CanvasRenderingContext2D.prototype, 'shadowBlur', { configurable: true, enumerable: d.enumerable, get: d.get, set(v) { d.set.call(this, v * Q.shadow * Q.s); } });
    if (typeof resize === 'function') resize();
  })();
  const Q = window.CRQ, TAU = Math.PI * 2, N = drawDistance, CD = 0.84;
  const hexA = h => { const n = parseInt(h.slice(1), 16); return a => 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
  const hill = i => Math.sin(i * TAU * 3 / 600) * 430 + Math.sin(i * TAU * 8 / 600) * 160;
  const ENV = {
    cyberpunk: { sky: ['#10002b', '#ff0055'], sun: '#00ffff', m1: '#2a0a4a', m2: '#150633' },
    desert: { sky: ['#2c0b0e', '#ff7a1a'], sun: '#ffcc00', m1: '#7a2e12', m2: '#4a1a0c' },
    snow: { sky: ['#0b1d3a', '#6aa0c8'], sun: '#ffffff', m1: '#9db8d4', m2: '#6d8aa8' }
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
        const w = D.w[0] + rnd() * (D.w[1] - D.w[0]), h = (D.h[0] + rnd() * (D.h[1] - D.h[0])) * hs;
        const tiers = [{ x, w, h }];
        if (rnd() < 0.55) { const iw = w * (0.55 + rnd() * 0.2); tiers.push({ x: x + (w - iw) / 2 + (rnd() - 0.5) * w * 0.12, w: iw, h: h * (1.14 + rnd() * 0.22) }); }
        if (rnd() < 0.3) { const p = tiers[tiers.length - 1], iw = p.w * 0.45; tiers.push({ x: p.x + (p.w - iw) / 2, w: iw, h: p.h * (1.08 + rnd() * 0.12) }); }
        for (const r of tiers) {
          const gx = t.createLinearGradient(0, base - r.h * S, 0, base); gx.addColorStop(0, D.c0); gx.addColorStop(1, D.c1);
          t.fillStyle = gx; t.fillRect(r.x * S, base - r.h * S, r.w * S, r.h * S);
          t.fillStyle = 'rgba(0,0,0,.3)'; t.fillRect((r.x + r.w * 0.78) * S, base - r.h * S, r.w * 0.22 * S, r.h * S);       // bò nan lonbraj
          t.fillStyle = 'rgba(255,120,200,.22)'; t.fillRect(r.x * S, base - r.h * S, Math.max(1, S), r.h * S);               // rim limyè
          t.fillStyle = 'rgba(255,255,255,.05)'; for (let ly = r.h - 28; ly > 8; ly -= 28) t.fillRect(r.x * S, base - ly * S, r.w * S, Math.max(1, S * 0.8));   // kònich
          const cols = Math.floor((r.w - 4) / D.cw), rows = Math.floor((r.h - 10) / D.ch), ox = (r.w - cols * D.cw) / 2;
          for (let rr = 1; rr < rows; rr++) for (let cc = 0; cc < cols; cc++) {
            const hsh = rnd(); if (hsh > D.lit) continue;
            const k = rnd() < 0.62 ? win.w : rnd() < 0.7 ? win.c : win.p;
            k.push((r.x + ox + cc * D.cw + 1) * S, base - (r.h - 6 - rr * D.ch) * S, D.ww * S, D.wh * S);
          }
        }
        const top = tiers[tiers.length - 1];
        if (rnd() < 0.4) { const ax = (top.x + top.w / 2) * S, ah = (10 + rnd() * 26) * S; t.strokeStyle = 'rgba(20,10,30,.95)'; t.lineWidth = Math.max(1, S); t.beginPath(); t.moveTo(ax, base - top.h * S); t.lineTo(ax, base - top.h * S - ah); t.stroke(); lights.push(ax, base - top.h * S - ah); }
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

  function sky(W, H, e) {
    const S = Q.s, g = ctx.createLinearGradient(0, 0, 0, H / 2);
    g.addColorStop(0, e.sky[0]); g.addColorStop(1, e.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H / 2 + 2);
    if (currentEnv !== 'desert' && Q.lvl > 0) {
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
    else ridge(e.m1, 6 * S, 26 * S, 0.017 / S, (bg + playerX * 45) * S, H);
  }

  /* Moto vi dèyè: koulè, kavalye, kas, echapman, limyè dèyè */
  function motoRear(c, h, color, brake) {
    const s = h / 110, R = (x, y, w, hh, r) => { c.beginPath(); c.roundRect(x, y, w, hh, r); c.fill(); };
    c.save(); c.scale(s, s); c.translate(0, 4); c.shadowBlur = 0;
    c.fillStyle = '#07070c'; R(-9, 15, 18, 36, 7);
    const fd = c.createLinearGradient(0, 10, 0, 26); fd.addColorStop(0, color); fd.addColorStop(1, '#0a0a14'); c.fillStyle = fd; R(-12, 11, 24, 14, 6); c.fillStyle = '#07070c';                                   // rodarè
    c.fillStyle = '#1d2030'; for (let j = 0; j < 5; j++) c.fillRect(-9, 20 + j * 6.5, 18, 1.5);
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

  /* Machin / kamyon vi dèyè (kò, vit, ke, limyè LED, difizè, echapman) */
  function carRear(c, w, h, type, color, brake, flame) {
    const R = (x, y, ww, hh, r) => { c.beginPath(); c.roundRect(x, y, ww, hh, r); c.fill(); }, tk = type === 'truck', ph = type === 'phantom';
    c.save(); c.scale(w / 100, h / 70); c.shadowBlur = 0;
    c.fillStyle = '#07070c'; R(-49, 12, 15, 23, 4); R(34, 12, 15, 23, 4);                      // kawotchou
    c.fillStyle = '#1a1d2b'; c.fillRect(-47, 16, 2, 14); c.fillRect(45, 16, 2, 14);
    const body = c.createLinearGradient(0, -34, 0, 30); body.addColorStop(0, color); body.addColorStop(0.55, color); body.addColorStop(1, '#07070e');
    if (tk) {
      c.fillStyle = body; R(-46, -35, 92, 52, 4);                                                  // bwat kago
      c.fillStyle = 'rgba(255,255,255,.14)'; R(-46, -35, 92, 8, 3);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-0.8, -33, 1.6, 48); c.fillRect(-46, -8, 92, 1.5); c.fillRect(-46, 6, 92, 1.5);
      c.fillStyle = '#0d1020'; R(-48, 15, 96, 11, 3);                                              // pachòk
      c.fillStyle = '#e8e8e8'; R(-9, 17, 18, 7, 1.5);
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
    if (ph) { c.fillStyle = 'rgba(8,4,12,.9)'; R(-46, 3.5, 92, 9, 4); } else if (!tk) { c.fillStyle = 'rgba(8,4,12,.9)'; R(-46.5, 3, 93, 10, 4); }
    c.shadowColor = '#ff1a40'; c.shadowBlur = brake ? 22 : 10; c.fillStyle = brake ? '#ff6464' : '#e6002a';                          // limyè LED
    if (ph) R(-45, 6, 90, 4.5, 2.2); else if (tk) { R(-45, 2, 10, 8, 2); R(35, 2, 10, 8, 2); } else { R(-45, 5, 31, 5, 2.5); R(14, 5, 31, 5, 2.5); c.globalAlpha = 0.55; R(-14, 7, 28, 2, 1); c.globalAlpha = 1; }
    c.shadowBlur = 0; c.fillStyle = 'rgba(255,225,225,.85)';
    if (ph) c.fillRect(-42, 7.6, 84, 1.3); else if (!tk) { c.fillRect(-41, 6.8, 23, 1.3); c.fillRect(18, 6.8, 23, 1.3); }
    if (!tk) for (const sx of [-19, 19]) { c.fillStyle = '#d7dcea'; c.beginPath(); c.arc(sx, 29, 4.6, 0, TAU); c.fill(); c.fillStyle = '#05050a'; c.beginPath(); c.arc(sx, 29, 3, 0, TAU); c.fill(); }
    if (flame) {
      c.fillStyle = '#ffb347'; c.shadowColor = '#ff2d75'; c.shadowBlur = 14;
      for (const sx of [-19, 19]) { c.beginPath(); c.moveTo(sx - 4, 32); c.lineTo(sx + 4, 32); c.lineTo(sx, 32 + 12 + Math.random() * 14); c.fill(); }
    }
    c.restore();
  }

  function vehicle(c, x, y, w, h, type, color, isP) {
    c.save(); c.translate(x, y);
    const glow = isP ? (isNitroActive ? '#ff2d75' : '#00f5ff') : color, brake = isP && keys.brake;
    c.shadowColor = glow; c.shadowBlur = isP ? 16 : 6;
    if (isP) { c.fillStyle = glow; c.globalAlpha = 0.16; c.beginPath(); c.ellipse(0, h * 0.5, w * (type === 'moto' || type === 'bolt' ? 0.4 : 0.6), h * 0.08, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
    if (type === 'moto' || type === 'bolt') {
      motoRear(c, h, color, brake);
    } else {
      carRear(c, w, h, type, color, brake, isP && isNitroActive);
    }
    c.restore();
  }

  function prop(s, o, W) {
    const h = o.k * 1500 * W / 2, bw = Math.max(1, o.k * 70 * W / 2), sx = s.x, y = o.y, top = y - h;
    if (currentEnv === 'cyberpunk') {
      const c = s.alt ? '#ff2d75' : '#00f5ff';
      ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 6; ctx.fillRect(sx - bw / 2, top, bw, h);
      ctx.beginPath(); ctx.arc(sx, top, bw * 1.6, 0, TAU); ctx.fill();
    } else if (currentEnv === 'desert') {
      ctx.fillStyle = '#3d8b3d'; ctx.fillRect(sx - bw, top, bw * 2, h);
      ctx.fillRect(sx - bw * 3, top + h * 0.3, bw * 2, bw); ctx.fillRect(sx - bw * 3, top + h * 0.1, bw, h * 0.22);
      ctx.fillRect(sx + bw, top + h * 0.45, bw * 2, bw); ctx.fillRect(sx + bw * 2, top + h * 0.25, bw, h * 0.22);
    } else {
      ctx.fillStyle = '#4a3320'; ctx.fillRect(sx - bw / 2, y - h * 0.2, bw, h * 0.2);
      ctx.fillStyle = '#e8f2ff'; ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(sx - h * 0.18, y - h * 0.15); ctx.lineTo(sx + h * 0.18, y - h * 0.15); ctx.closePath(); ctx.fill();
    }
  }

  render = function () {
    const nowR = performance.now(); rdt = Math.min(3, Math.max(0, (nowR - lastR) / 16.667)); lastR = nowR;
    const W = canvas.width, H = canvas.height, e = ENV[currentEnv] || ENV.cyberpunk;
    ctx.fillStyle = '#05050f'; ctx.fillRect(0, 0, W, H); sky(W, H, e);
    if (!segments.length || (gameState !== 'PLAYING' && gameState !== 'PAUSED' && gameState !== 'GAMEOVER')) return;
    const pz = distance % (600 * segLength), base = Math.floor(pz / segLength), bp = (pz % segLength) / segLength;
    if (gameState === 'PLAYING') {
      bg += segments[base % 600].curve * speed * 0.004 * rdt;
      lean += (((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) - lean) * (1 - Math.pow(0.8, rdt));
    }
    const camH = 1250 + hill(pz / segLength), pr = [];
    let x = 0, dx = -segments[base % 600].curve * bp, maxY = H;
    for (let n = 0; n <= N; n++) {
      const idx = base + n, z = idx * segLength - pz, k = z > CD ? CD / z : 0;
      pr.push({ k, ok: k > 0, idx, z, x: W / 2 + k * (-playerX * roadWidth - x) * W / 2, y: H / 2 + k * (camH - hill(idx)) * H / 2, w: k * roadWidth * W / 2, clip: H, vis: false });
      x += dx; dx += segments[idx % 600].curve;
    }
    for (let n = 0; n < N; n++) {
      const a = pr[n], b = pr[n + 1]; a.clip = maxY;
      if (!a.ok || !b.ok || b.y >= a.y || b.y >= maxY) continue;
      a.vis = true; maxY = a.y;
    }
    const S = Q.s, cyb = currentEnv === 'cyberpunk', GK = !cyb ? [] : Q.lvl === 2 ? [-9, -6, -4, -2.7, -1.9, 1.9, 2.7, 4, 6, 9] : Q.lvl === 1 ? [-4.5, -2.4, 2.4, 4.5] : [];
    const gl = [];
    for (let n = N - 1; n >= 0; n--) {
      const a = pr[n], b = pr[n + 1]; if (!a.vis) continue;
      const s = segments[a.idx % 600].color;
      ctx.fillStyle = s.grass; ctx.fillRect(0, b.y, W, a.y - b.y + 1);
      for (const sd of [-1, 1]) {
        const xa = a.x + a.w * sd * 1.2, xb = b.x + b.w * sd * 1.2, hA = a.k * 115 * H / 2, hB = b.k * 115 * H / 2;
        ctx.fillStyle = a.idx % 2 ? '#9aa4c0' : '#7f8aa8'; ctx.beginPath(); ctx.moveTo(xa, a.y); ctx.lineTo(xb, b.y); ctx.lineTo(xb, b.y - hB); ctx.lineTo(xa, a.y - hA); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.moveTo(xa, a.y); ctx.lineTo(xb, b.y); ctx.lineTo(xb, b.y - hB * 0.3); ctx.lineTo(xa, a.y - hA * 0.3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = a.idx % 4 < 2 ? '#00f5ff' : '#ff2d75'; ctx.beginPath(); ctx.moveTo(xa, a.y - hA); ctx.lineTo(xb, b.y - hB); ctx.lineTo(xb, b.y - hB * 0.82); ctx.lineTo(xa, a.y - hA * 0.82); ctx.closePath(); ctx.fill();
        if (a.idx % 3 === 0) { ctx.fillStyle = '#161927'; ctx.fillRect(xa - Math.max(1, a.k * 14 * W / 2), a.y - hA, Math.max(2, a.k * 28 * W / 2), hA); }
      }
      if (cyb && a.w > 2) {
        if (a.idx % 4 === 0) { ctx.fillStyle = 'rgba(255,45,117,.3)'; ctx.fillRect(0, a.y, W, Math.max(1, Q.s)); }
        for (const k of GK) gl.push(a.x + a.w * k, a.y, b.x + b.w * k, b.y);
      }
      band(a, b, -1, 1, s.road); band(a, b, -1.15, -1, s.rumble); band(a, b, 1, 1.15, s.rumble);
      if (Math.floor(a.idx / 3) % 2 === 0) { band(a, b, -0.345, -0.325, 'rgba(255,255,255,.55)'); band(a, b, 0.325, 0.345, 'rgba(255,255,255,.55)'); }
    }
    if (gl.length) { ctx.save(); ctx.beginPath(); for (let i = 0; i < gl.length; i += 4) { ctx.moveTo(gl[i], gl[i + 1]); ctx.lineTo(gl[i + 2], gl[i + 3]); } ctx.strokeStyle = 'rgba(0,245,255,.28)'; ctx.lineWidth = Math.max(1, S); ctx.stroke(); ctx.restore(); }
    const fc = hexA(e.sky[1]), fg = ctx.createLinearGradient(0, H / 2 - 6 * S, 0, H / 2 + H * 0.16);
    fg.addColorStop(0, fc(0.8)); fg.addColorStop(0.5, fc(0.28)); fg.addColorStop(1, fc(0));
    ctx.fillStyle = fg; ctx.fillRect(0, H / 2 - 6 * S, W, H * 0.16 + 6 * S);
    const sp = [], at = oz => {
      const rel = oz - pz; if (rel <= CD * 2 || rel > N * segLength) return null;
      const n = Math.floor(oz / segLength) - base; if (n < 1 || n >= N) return null;
      const t = (oz % segLength) / segLength, a = pr[n], b = pr[n + 1]; if (!a.ok || !b.ok) return null;
      return { z: rel, k: CD / rel, xc: a.x + (b.x - a.x) * t, wc: a.w + (b.w - a.w) * t, y: a.y + (b.y - a.y) * t, clip: a.clip };
    };
    for (let n = 1; n < N; n++) {
      const a = pr[n]; if (!a.ok || !a.vis || a.idx % 6) continue;
      for (const sd of [-1, 1]) sp.push({ t: 'prop', o: a, x: a.x + sd * a.w * 1.35, alt: ((a.idx / 6) + (sd > 0 ? 1 : 0)) % 2 });
    }
    for (const c of cars) { const o = at(c.z); if (o) sp.push({ t: 'car', o, x: o.xc + c.offset * o.wc, c }); }
    for (const c of gameCoins) if (!c.collected) { const o = at(c.z); if (o) sp.push({ t: 'coin', o, x: o.xc + c.offset * o.wc }); }
    for (const p of powerups) if (!p.collected) { const o = at(p.z); if (o) sp.push({ t: 'pu', o, x: o.xc + p.offset * o.wc, p }); }
    sp.sort((a, b) => b.o.z - a.o.z);
    const tm = performance.now() / 1000;
    for (const s of sp) {
      const o = s.o; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, o.clip + 2); ctx.clip();
      if (s.t === 'car') {
        const cw = o.k * 240 * W / 2, ch = o.k * 150 * W / 2;
        vehicle(ctx, s.x, o.y - ch / 2, cw, ch, ['machin', 'truck', 'moto'][Math.floor(s.c.speed) % 3], s.c.color, false);
      } else if (s.t === 'coin') {
        const r = o.k * 25 * W / 2;
        ctx.fillStyle = '#ffcc00'; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 12; ctx.beginPath();
        ctx.ellipse(s.x, o.y - r, Math.max(0.5, r * Math.abs(Math.cos(tm * 5 + s.x * 0.01))), r, 0, 0, TAU); ctx.fill();
      } else if (s.t === 'pu') {
        const r = o.k * 28 * W / 2, col = s.p.type === 'shield' ? '#00ffff' : '#ff0055', cy = o.y - r - Math.sin(tm * 4) * r * 0.2;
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
    for (const p of particles) {
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 30)); ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * S, 0, TAU); ctx.fill(); ctx.restore();
    }
    const mo = selectedType === 'moto' || selectedType === 'bolt', pw = (mo ? 60 : selectedType === 'truck' ? 85 : selectedType === 'phantom' ? 82 : 75) * S, ph = (mo ? 88 : selectedType === 'truck' ? 65 : selectedType === 'phantom' ? 48 : 55) * S;
    const px = W / 2, py = H - ph - 58 * S;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(px, py + ph / 2, pw * 0.62, ph * 0.14, 0, 0, TAU); ctx.fill();
    ctx.translate(px, py + ph / 2); ctx.rotate(lean * 0.2); ctx.translate(-px, -(py + ph / 2));
    vehicle(ctx, px, py, pw, ph, selectedType, vehicleColor, true); ctx.restore();
  };
})();
