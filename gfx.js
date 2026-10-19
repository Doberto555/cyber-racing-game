/* Cyber Run Pro — gfx.js : chaje AVAN pro.js */
(function () {
  'use strict';
  /* Kalite grafik: ba / mwayen / wo -> redui shadowBlur (pi lou sou telefòn fèb) */
  (function () {
    const SH = [0, 0.5, 1];
    let lvl = +(localStorage.getItem('cyber_q') ?? ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 4) <= 2 ? 1 : 2));
    if (!(lvl >= 0 && lvl <= 2)) lvl = 2;
    const Q = window.CRQ = { lvl, shadow: SH[lvl], set(v) { Q.lvl = v; Q.shadow = SH[v]; try { localStorage.setItem('cyber_q', v); } catch (e) {} } };
    const d = typeof CanvasRenderingContext2D !== 'undefined' && Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'shadowBlur');
    if (d && d.set) Object.defineProperty(CanvasRenderingContext2D.prototype, 'shadowBlur', { configurable: true, enumerable: d.enumerable, get: d.get, set(v) { d.set.call(this, v * Q.shadow); } });
  })();
  const TAU = Math.PI * 2, N = drawDistance, CD = 0.84;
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
  function sky(W, H, e) {
    const g = ctx.createLinearGradient(0, 0, 0, H / 2);
    g.addColorStop(0, e.sky[0]); g.addColorStop(1, e.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H / 2 + 2);
    ctx.fillStyle = e.sun; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(W * 0.5, H * 0.2, 40, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ridge(e.m2, 20, 22, 0.011, bg * 0.5 + playerX * 20, H);
    ridge(e.m1, 6, 26, 0.017, bg + playerX * 45, H);
    if (currentEnv === 'cyberpunk') {
      for (const b of skyline) {
        b.tw += 0.05 * rdt; const al = (Math.sin(b.tw) + 1) * 0.5, bx = W / 2 + b.x - playerX * 60 - bg * 0.6;
        ctx.fillStyle = 'rgba(22,8,54,.95)'; ctx.fillRect(bx, H / 2 - b.h, b.w, b.h);
        ctx.fillStyle = 'rgba(255,45,117,' + (0.2 + al * 0.5) + ')'; ctx.fillRect(bx + b.w * 0.2, H / 2 - b.h + 6, b.w * 0.15, 3);
      }
    }
  }

  function vehicle(c, x, y, w, h, type, color, isP) {
    c.save(); c.translate(x, y);
    const glow = isP ? (isNitroActive ? '#ff2d75' : '#00f5ff') : color, brake = isP && keys.brake;
    c.shadowColor = glow; c.shadowBlur = isP ? 16 : 6;
    if (isP) { c.fillStyle = glow; c.globalAlpha = 0.22; c.beginPath(); c.ellipse(0, h * 0.5, w * 0.6, h * 0.1, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
    if (type === 'moto' || type === 'bolt') {
      c.fillStyle = '#0b0b12'; rr(c, -w * 0.14, h * 0.12, w * 0.28, h * 0.38, 4);
      c.fillStyle = color; rr(c, -w * 0.24, -h * 0.1, w * 0.48, h * 0.34, 6);
      c.fillStyle = '#1c2233'; rr(c, -w * 0.22, -h * 0.44, w * 0.44, h * 0.36, 8);
      c.fillStyle = '#e8f0ff'; c.beginPath(); c.arc(0, -h * 0.5, w * 0.2, 0, TAU); c.fill();
      c.fillStyle = '#10182c'; rr(c, -w * 0.15, -h * 0.55, w * 0.3, h * 0.07, 3);
      c.fillStyle = brake ? '#ff4040' : '#d0001c'; c.shadowColor = '#ff0030'; c.shadowBlur = brake ? 18 : 8; rr(c, -w * 0.1, h * 0.02, w * 0.2, h * 0.07, 2);
    } else {
      const tk = type === 'truck', top = tk ? -h * 0.5 : -h * 0.4;
      c.fillStyle = '#07070c'; rr(c, -w / 2 - w * 0.04, h * 0.16, w * 0.13, h * 0.34, 3); rr(c, w / 2 - w * 0.09, h * 0.16, w * 0.13, h * 0.34, 3);
      c.fillStyle = color; rr(c, -w / 2, tk ? -h * 0.5 : -h * 0.14, w, tk ? h * 0.92 : h * 0.6, tk ? 5 : 9);
      const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
      g.addColorStop(0, 'rgba(255,255,255,.38)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.4)');
      c.fillStyle = g; rr(c, -w / 2, tk ? -h * 0.5 : -h * 0.14, w, tk ? h * 0.92 : h * 0.6, tk ? 5 : 9);
      c.shadowBlur = 0;
      if (tk) { c.fillStyle = '#101624'; rr(c, -w * 0.4, -h * 0.4, w * 0.8, h * 0.45, 3); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-w * 0.4, -h * 0.28, w * 0.8, 2); }
      else {
        const gl = c.createLinearGradient(0, top, 0, 0); gl.addColorStop(0, '#1d2f55'); gl.addColorStop(1, '#070b16');
        c.fillStyle = gl; c.beginPath(); c.moveTo(-w * 0.34, -h * 0.12); c.lineTo(-w * 0.24, top); c.lineTo(w * 0.24, top); c.lineTo(w * 0.34, -h * 0.12); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(-w * 0.2, top + 3, w * 0.12, 2);
        c.fillStyle = '#10131f'; rr(c, -w * 0.5, top - h * 0.1, w, h * 0.07, 2); c.fillStyle = color; c.fillRect(-w * 0.5, top - h * 0.1, w, 2);
      }
      c.fillStyle = brake ? '#ff4545' : '#d0001c'; c.shadowColor = '#ff0030'; c.shadowBlur = brake ? 20 : 8;
      rr(c, -w * 0.46, h * 0.04, w * 0.27, h * 0.1, 3); rr(c, w * 0.19, h * 0.04, w * 0.27, h * 0.1, 3);
      c.shadowBlur = 0; c.fillStyle = '#e8e8e8'; c.fillRect(-w * 0.09, h * 0.2, w * 0.18, h * 0.07);
      if (isP && isNitroActive) {
        c.fillStyle = '#ffb347'; c.shadowColor = '#ff2d75'; c.shadowBlur = 14;
        for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * w * 0.3 - w * 0.06, h * 0.48); c.lineTo(s * w * 0.3 + w * 0.06, h * 0.48); c.lineTo(s * w * 0.3, h * 0.48 + h * (0.2 + Math.random() * 0.25)); c.fill(); }
      }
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
    for (let n = N - 1; n >= 0; n--) {
      const a = pr[n], b = pr[n + 1]; if (!a.vis) continue;
      const s = segments[a.idx % 600].color;
      ctx.fillStyle = s.grass; ctx.fillRect(0, b.y, W, a.y - b.y + 1);
      band(a, b, -1, 1, s.road); band(a, b, -1.15, -1, s.rumble); band(a, b, 1, 1.15, s.rumble);
      if (Math.floor(a.idx / 3) % 2 === 0) { band(a, b, -0.345, -0.325, 'rgba(255,255,255,.55)'); band(a, b, 0.325, 0.345, 'rgba(255,255,255,.55)'); }
    }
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
      ctx.save(); ctx.globalAlpha = 0.5; ctx.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        const sx = (i * 73 + distance * 17) % W, sy = (i * 47 + distance * 29) % Math.max(1, H * 0.78);
        ctx.strokeStyle = i % 3 ? '#00f5ff' : '#ff2d75'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - (sx - W / 2) * 0.035, sy + 18 + (i % 5) * 11); ctx.stroke();
      }
      ctx.restore();
    }
    for (const p of particles) {
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 30)); ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill(); ctx.restore();
    }
    const mo = selectedType === 'moto' || selectedType === 'bolt', pw = mo ? 35 : selectedType === 'truck' ? 85 : selectedType === 'phantom' ? 82 : 75, ph = mo ? 65 : selectedType === 'truck' ? 65 : selectedType === 'phantom' ? 48 : 55;
    const px = W / 2, py = H - ph - 10;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(px, py + ph / 2, pw * 0.62, ph * 0.14, 0, 0, TAU); ctx.fill();
    ctx.translate(px, py + ph / 2); ctx.rotate(lean * 0.2); ctx.translate(-px, -(py + ph / 2));
    vehicle(ctx, px, py, pw, ph, selectedType, vehicleColor, true); ctx.restore();
  };
})();
