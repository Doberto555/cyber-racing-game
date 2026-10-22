/* Cyber Run Pro — drive.js : ang kamera (6) + kontwòl (flèch / volan / enklinezon). Chaje APRÈ menu.js */
(function () {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gc = document.getElementById('game-container');
  const LS = {
    get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const hexRGB = h => { const n = parseInt((/^#[0-9a-f]{6}$/i.test(h) ? h : '#ff0055').slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, t) => { const A = hexRGB(a), B = hexRGB(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

  /* ---------- CSS + ti mesaj (toast) ---------- */
  const st = document.createElement('style');
  st.textContent = [
    '#cam-btn{position:absolute;right:10px;top:52px;z-index:7;width:38px;height:38px;border-radius:50%;border:1px solid rgba(0,245,255,.5);background:rgba(5,8,24,.78);color:#00f5ff;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;backdrop-filter:blur(6px);touch-action:manipulation}',
    '#cam-btn:active{background:rgba(0,245,255,.25)}',
    '#cam-toast{position:absolute;left:50%;top:94px;transform:translateX(-50%);z-index:12;pointer-events:none;padding:5px 12px;border:1px solid rgba(0,245,255,.55);border-radius:8px;background:rgba(4,8,24,.88);color:#00f5ff;font:800 .68rem monospace;letter-spacing:.12em;white-space:nowrap;opacity:0;transition:opacity .25s}',
    '#wheel-ctl{display:none;pointer-events:auto;position:absolute;left:14px;bottom:4px;width:92px;height:92px;touch-action:none;user-select:none;-webkit-user-select:none;z-index:7;cursor:grab}',
    '#wheel-ctl svg{width:100%;height:100%;display:block;pointer-events:none;filter:drop-shadow(0 3px 8px rgba(0,0,0,.6))}',
    'body.ctl-wheel #wheel-ctl{display:block}',
    'body.ctl-wheel #controls .control-group:first-child,body.ctl-tilt #controls .control-group:first-child{visibility:hidden}',
    '@media (orientation:landscape) and (max-height:520px){#wheel-ctl{width:84px;height:84px;left:max(16px,env(safe-area-inset-left));bottom:8px}#cam-btn{top:44px}}'
  ].join('');
  document.head.appendChild(st);
  const toastEl = document.createElement('div'); toastEl.id = 'cam-toast'; gc.appendChild(toastEl);
  let toastT = 0;
  function say(t) { toastEl.textContent = t; toastEl.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.style.opacity = 0; }, 1700); }

  /* ====================================================================
     1. KAMERA: 6 ang. back>0 = kamera rekile, back<0 = kamera avanse (andedan machin nan).
        back = 1250*h - 1300 pou machin nan rete poze sou wout la.
     ==================================================================== */
  const CAMS = [
    { id: 'chase', name: 'Deyò dèyè', h: 1, x: 0, back: 0, car: true },
    { id: 'far', name: 'Deyò anlè', h: 1.5, x: 0, back: 575, car: true },
    { id: 'top', name: 'Anlè machin', h: 2.4, x: 0, back: 1700, car: true },
    { id: 'side', name: 'Sou kote', h: 1, x: 0.4, back: 0, car: true },
    { id: 'hood', name: 'Sou kapo', h: 0.6, x: 0, back: -550, car: false },
    { id: 'cockpit', name: 'Andedan machin', h: 0.45, x: 0, back: -737, car: false }
  ];
  let ci = Math.max(0, CAMS.findIndex(c => c.id === LS.get('cyber_camera_mode', 'chase')));
  const camSelects = [];
  function setCam(i, quiet) {
    ci = (i + CAMS.length) % CAMS.length; LS.set('cyber_camera_mode', CAMS[ci].id);
    camSelects.forEach(s => { s.value = CAMS[ci].id; });
    if (!quiet) say('KAMERA: ' + CAMS[ci].name.toUpperCase());
  }

  /* ---------- Entèryè machin / moto (dessine sou kanvas la) ---------- */
  function vignette(c, W, H) {
    const v = c.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.9);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.4)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  }
  function gauge(c, x, y, r, S, val, neon, label) {
    const g = c.createRadialGradient(x, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, '#12203a'); g.addColorStop(1, '#04070f');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.lineWidth = 3 * S; c.strokeStyle = '#46546e'; c.stroke();
    c.lineWidth = 1.6 * S; c.strokeStyle = 'rgba(190,215,255,.55)';
    for (let i = 0; i <= 8; i++) { const a = -Math.PI * 1.25 + i * (Math.PI * 1.5 / 8); c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74); c.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9); c.stroke(); }
    c.strokeStyle = '#ff2d55'; c.lineWidth = 2 * S; c.beginPath(); c.moveTo(x + Math.cos(-Math.PI * 1.25 + Math.PI * 1.5 * 0.86) * r * 0.74, y + Math.sin(-Math.PI * 1.25 + Math.PI * 1.5 * 0.86) * r * 0.74); c.lineTo(x + Math.cos(-Math.PI * 1.25 + Math.PI * 1.5 * 0.86) * r * 0.9, y + Math.sin(-Math.PI * 1.25 + Math.PI * 1.5 * 0.86) * r * 0.9); c.stroke();
    const a = -Math.PI * 1.25 + Math.PI * 1.5 * clamp(val, 0, 1);
    c.strokeStyle = neon; c.lineWidth = 2.4 * S; c.lineCap = 'round'; c.shadowColor = neon; c.shadowBlur = 6 * S;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82); c.stroke(); c.shadowBlur = 0;
    c.fillStyle = '#1c2438'; c.beginPath(); c.arc(x, y, r * 0.12, 0, TAU); c.fill();
    c.fillStyle = 'rgba(180,205,240,.7)'; c.font = '700 ' + Math.round(r * 0.26) + 'px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x, y + r * 0.5);
  }
  function carCockpit(c, W, H, S, lean, neon, sp, col) {
    const dashY = H * 0.71;
    for (const sd of [-1, 1]) {                                                    // pilye A
      const X = x => sd < 0 ? x : W - x, g = c.createLinearGradient(X(0), 0, X(W * 0.2), 0);
      g.addColorStop(0, '#04060b'); g.addColorStop(0.7, '#0f1628'); g.addColorStop(1, '#27324d');
      c.fillStyle = g; c.beginPath(); c.moveTo(X(0), 0); c.lineTo(X(W * 0.2), 0); c.lineTo(X(W * 0.075), dashY + 4); c.lineTo(X(0), dashY + 4); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,245,255,.22)'; c.lineWidth = 1.5 * S; c.beginPath(); c.moveTo(X(W * 0.2), 0); c.lineTo(X(W * 0.075), dashY); c.stroke();
      const mg = c.createLinearGradient(0, H * 0.55, 0, H * 0.65); mg.addColorStop(0, '#223052'); mg.addColorStop(1, '#070a14');   // retwovizè kote
      c.fillStyle = mg; c.beginPath(); c.moveTo(X(0), H * 0.545); c.lineTo(X(W * 0.125), H * 0.565); c.lineTo(X(W * 0.125), H * 0.635); c.lineTo(X(0), H * 0.65); c.closePath(); c.fill();
      c.strokeStyle = '#3a4768'; c.lineWidth = 2 * S; c.stroke();
      c.fillStyle = 'rgba(160,200,255,.12)'; c.beginPath(); c.moveTo(X(W * 0.01), H * 0.555); c.lineTo(X(W * 0.07), H * 0.565); c.lineTo(X(W * 0.03), H * 0.6); c.closePath(); c.fill();
    }
    c.fillStyle = '#04060b'; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, H * 0.045); c.quadraticCurveTo(W / 2, H * 0.078, 0, H * 0.045); c.closePath(); c.fill();   // do
    const mw = W * 0.22, mh = H * 0.056, mx = W / 2 - mw / 2, my = H * 0.088;                                             // retwovizè santral
    c.fillStyle = '#0a0e19'; c.fillRect(W / 2 - 2.5 * S, H * 0.055, 5 * S, my - H * 0.055 + 3 * S);
    const rg = c.createLinearGradient(0, my, 0, my + mh); rg.addColorStop(0, '#1d2a48'); rg.addColorStop(1, '#070a14');
    c.fillStyle = rg; rr(c, mx, my, mw, mh, 9 * S); c.fill(); c.strokeStyle = '#3a4768'; c.lineWidth = 2 * S; c.stroke();
    c.fillStyle = 'rgba(160,200,255,.13)'; c.beginPath(); c.moveTo(mx + mw * 0.1, my + 3 * S); c.lineTo(mx + mw * 0.4, my + 3 * S); c.lineTo(mx + mw * 0.22, my + mh - 3 * S); c.lineTo(mx + mw * 0.06, my + mh - 3 * S); c.closePath(); c.fill();
    const dg = c.createLinearGradient(0, dashY - H * 0.04, 0, H);                                                          // tablodbò
    dg.addColorStop(0, '#46557a'); dg.addColorStop(0.07, '#1f2840'); dg.addColorStop(0.3, '#0a0e1a'); dg.addColorStop(1, '#03040a');
    c.fillStyle = dg; c.beginPath(); c.moveTo(0, dashY + H * 0.015); c.quadraticCurveTo(W / 2, dashY - H * 0.045, W, dashY + H * 0.015); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
    c.strokeStyle = neon; c.lineWidth = 2 * S; c.shadowColor = neon; c.shadowBlur = 9 * S;
    c.beginPath(); c.moveTo(0, dashY + H * 0.015); c.quadraticCurveTo(W / 2, dashY - H * 0.045, W, dashY + H * 0.015); c.stroke(); c.shadowBlur = 0;
    const R = W * 0.2, wy = H - 62 * S, gy = wy - R * 0.2, gr = W * 0.083, gear = Math.floor(sp * 5), frac = sp * 5 - gear;
    gauge(c, W / 2 - W * 0.33, gy, gr, S, sp, neon, 'KM/H');
    gauge(c, W / 2 + W * 0.33, gy, gr, S, clamp(0.3 + 0.55 * frac + (isNitroActive ? 0.12 : 0), 0, 1), neon, 'RPM');
    c.fillStyle = '#d8ecff'; c.font = '900 ' + Math.round(W * 0.075) + 'px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = neon; c.shadowBlur = 8 * S; c.fillText(String(Math.round(speed)), W / 2, wy - R - W * 0.045); c.shadowBlur = 0;
    c.fillStyle = 'rgba(160,190,230,.8)'; c.font = '800 ' + Math.round(W * 0.03) + 'px monospace'; c.textAlign = 'left'; c.fillText('G' + Math.min(5, gear + 1), W / 2 + W * 0.095, wy - R - W * 0.045); c.textAlign = 'center';
    const rot = clamp(lean, -1, 1) * 1.05;                                                   // volan
    c.save(); c.translate(W / 2, wy); c.rotate(rot);
    c.lineWidth = R * 0.2; c.strokeStyle = '#080b14'; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
    c.lineWidth = R * 0.03; c.strokeStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.arc(0, 0, R + R * 0.075, Math.PI * 1.08, Math.PI * 1.42); c.stroke();
    c.setLineDash([R * 0.05, R * 0.05]); c.lineWidth = 1.5 * S; c.strokeStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = neon; c.shadowColor = neon; c.shadowBlur = 6 * S; c.fillRect(-R * 0.035, -R - R * 0.11, R * 0.07, R * 0.22); c.shadowBlur = 0;
    for (const a of [Math.PI, 0, Math.PI / 2]) {
      c.save(); c.rotate(a); const sg = c.createLinearGradient(0, -R * 0.08, 0, R * 0.08); sg.addColorStop(0, '#3a4766'); sg.addColorStop(1, '#0d1220');
      c.fillStyle = sg; c.fillRect(R * 0.2, -R * 0.085, R * 0.74, R * 0.17); c.restore();
    }
    const hg = c.createRadialGradient(-R * 0.06, -R * 0.08, R * 0.02, 0, 0, R * 0.32); hg.addColorStop(0, '#34405e'); hg.addColorStop(1, '#0a0e18');
    c.fillStyle = hg; c.beginPath(); c.arc(0, 0, R * 0.3, 0, TAU); c.fill(); c.lineWidth = 2 * S; c.strokeStyle = '#51628a'; c.stroke();
    c.fillStyle = neon; c.font = '900 ' + Math.round(R * 0.22) + 'px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CR', 0, 0);
    c.restore();
    const lg = c.createLinearGradient(0, 0, 0, H * 0.4); lg.addColorStop(0, 'rgba(170,205,255,.07)'); lg.addColorStop(1, 'rgba(170,205,255,0)');
    c.fillStyle = lg; c.beginPath(); c.moveTo(W * 0.12, 0); c.lineTo(W * 0.5, 0); c.lineTo(W * 0.3, H * 0.4); c.lineTo(W * 0.1, H * 0.4); c.closePath(); c.fill();
    vignette(c, W, H);
  }
  function carHood(c, W, H, S, lean, neon, sp, col) {
    const top = H * 0.79;
    const g = c.createLinearGradient(0, top, 0, H); g.addColorStop(0, mix(col, '#ffffff', 0.4)); g.addColorStop(0.16, mix(col, '#ffffff', 0.05)); g.addColorStop(0.6, mix(col, '#000000', 0.55)); g.addColorStop(1, mix(col, '#000000', 0.82));
    c.fillStyle = g; c.beginPath(); c.moveTo(W * 0.3, top); c.lineTo(W * 0.7, top); c.quadraticCurveTo(W * 0.9, H * 0.9, W * 1.04, H); c.lineTo(-W * 0.04, H); c.quadraticCurveTo(W * 0.1, H * 0.9, W * 0.3, top); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(W * 0.34, top + 2 * S); c.lineTo(W * 0.5, top + 2 * S); c.lineTo(W * 0.42, H * 0.86); c.lineTo(W * 0.2, H * 0.9); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2 * S; c.beginPath(); c.moveTo(W * 0.5, top); c.lineTo(W * 0.5, H); c.moveTo(W * 0.4, top); c.lineTo(W * 0.3, H); c.moveTo(W * 0.6, top); c.lineTo(W * 0.7, H); c.stroke();
    c.strokeStyle = neon; c.lineWidth = 2 * S; c.shadowColor = neon; c.shadowBlur = 8 * S;
    c.beginPath(); c.moveTo(W * 0.3, top); c.lineTo(W * 0.7, top); c.stroke(); c.shadowBlur = 0;
    const sh = c.createLinearGradient(0, top - H * 0.05, 0, top); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = sh; c.fillRect(W * 0.28, top - H * 0.05, W * 0.44, H * 0.05);
    vignette(c, W, H);
  }
  function motoView(c, W, H, S, lean, neon, sp, col, cockpit) {
    const cx = W / 2;
    const tg = c.createLinearGradient(0, H * 0.84, 0, H); tg.addColorStop(0, mix(col, '#ffffff', 0.35)); tg.addColorStop(0.3, col); tg.addColorStop(1, mix(col, '#000000', 0.8));
    c.fillStyle = tg; c.beginPath(); c.moveTo(cx - W * 0.27, H + 60 * S); c.quadraticCurveTo(cx - W * 0.2, H * 0.865, cx, H * 0.85); c.quadraticCurveTo(cx + W * 0.2, H * 0.865, cx + W * 0.27, H + 60 * S); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(cx - W * 0.12, H * 0.865); c.quadraticCurveTo(cx - W * 0.03, H * 0.855, cx + W * 0.02, H * 0.86); c.lineTo(cx - W * 0.02, H * 0.9); c.lineTo(cx - W * 0.16, H * 0.92); c.closePath(); c.fill();
    c.save(); c.translate(cx, H * 0.93); c.rotate(clamp(lean, -1, 1) * 0.3);                                               // gidon
    c.lineCap = 'round'; c.strokeStyle = '#0b0f19'; c.lineWidth = 11 * S; c.beginPath(); c.moveTo(-W * 0.45, 0); c.lineTo(W * 0.45, 0); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 2 * S; c.beginPath(); c.moveTo(-W * 0.4, -3 * S); c.lineTo(W * 0.4, -3 * S); c.stroke();
    for (const sd of [-1, 1]) {
      c.strokeStyle = '#151a28'; c.lineWidth = 15 * S; c.beginPath(); c.moveTo(sd * W * 0.36, 0); c.lineTo(sd * W * 0.47, 0); c.stroke();
      c.strokeStyle = '#8d9ab8'; c.lineWidth = 3 * S; c.beginPath(); c.moveTo(sd * W * 0.35, -9 * S); c.lineTo(sd * W * 0.2, -24 * S); c.stroke();
      if (cockpit) {
        c.strokeStyle = '#1c2438'; c.lineWidth = 3.5 * S; c.beginPath(); c.moveTo(sd * W * 0.42, -4 * S); c.lineTo(sd * W * 0.44, -H * 0.16); c.stroke();
        const mx = sd * W * 0.44, my = -H * 0.19, mg = c.createLinearGradient(0, my - 16 * S, 0, my + 16 * S); mg.addColorStop(0, '#2a3a60'); mg.addColorStop(1, '#070a14');
        c.fillStyle = mg; c.beginPath(); c.ellipse(mx, my, W * 0.065, H * 0.028, sd * 0.25, 0, TAU); c.fill(); c.strokeStyle = '#3a4768'; c.lineWidth = 2.5 * S; c.stroke();
        c.fillStyle = 'rgba(170,205,255,.18)'; c.beginPath(); c.ellipse(mx - sd * W * 0.02, my - H * 0.008, W * 0.025, H * 0.01, sd * 0.25, 0, TAU); c.fill();
      }
    }
    c.restore();
    if (cockpit) {                                                                                                         // enstriman
      const r = W * 0.115, y = H * 0.885, g = c.createRadialGradient(cx, y - r * 0.3, r * 0.1, cx, y, r); g.addColorStop(0, '#12203a'); g.addColorStop(1, '#04070f');
      c.fillStyle = g; c.beginPath(); c.arc(cx, y, r, 0, TAU); c.fill(); c.lineWidth = 3 * S; c.strokeStyle = '#46546e'; c.stroke();
      c.lineWidth = 5 * S; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.arc(cx, y, r * 0.8, Math.PI * 0.75, Math.PI * 2.25); c.stroke();
      c.strokeStyle = neon; c.shadowColor = neon; c.shadowBlur = 8 * S; c.beginPath(); c.arc(cx, y, r * 0.8, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * clamp(sp, 0, 1))); c.stroke(); c.shadowBlur = 0;
      c.fillStyle = '#e6f2ff'; c.font = '900 ' + Math.round(r * 0.62) + 'px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(Math.round(speed)), cx, y - r * 0.05);
      c.fillStyle = 'rgba(160,190,230,.7)'; c.font = '700 ' + Math.round(r * 0.2) + 'px monospace'; c.fillText('KM/H', cx, y + r * 0.45);
    }
    vignette(c, W, H);
  }
  function overlay(c, W, H, S, lean) {
    const id = CAMS[ci].id, ty = selectedType, moto = ty === 'moto' || ty === 'bolt', neon = isNitroActive ? '#ff2d75' : '#00f5ff';
    const sp = clamp(speed / Math.max(maxSpeed, 1), 0, 1.25), col = vehicleColor || '#ff0055';
    c.save(); c.shadowBlur = 0; c.globalAlpha = 1; c.lineCap = 'butt';
    if (moto) { c.translate(0, -50 * S); motoView(c, W, H, S, lean, neon, sp, col, id === 'cockpit'); }
    else if (id === 'cockpit') carCockpit(c, W, H, S, lean, neon, sp, col);
    else carHood(c, W, H, S, lean, neon, sp, col);
    c.restore();
  }
  window.CRCAM = { cur: () => CAMS[ci], list: CAMS, index: () => ci, set: setCam, next: () => setCam(ci + 1), overlay };

  /* ---------- Bouton kamera nan HUD ---------- */
  const camBtn = document.createElement('button'); camBtn.id = 'cam-btn'; camBtn.setAttribute('aria-label', 'Chanje kamera');
  camBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg>';
  camBtn.onclick = () => CRCAM.next();
  gc.appendChild(camBtn);
  addEventListener('keydown', e => { if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey && gameState === 'PLAYING') CRCAM.next(); });

  /* ====================================================================
     2. KONTWÒL: flèch (bouton) / volan sou ekran / enklinezon (vire telefòn)
     ==================================================================== */
  let mode = LS.get('cyber_ctrl', LS.get('cyber_tilt', '0') === '1' ? 'tilt' : 'arrows');
  if (!['arrows', 'wheel', 'tilt'].includes(mode)) mode = 'arrows';
  const ctlSelects = [];
  let lastAna = 0;

  /* -- Volan sou ekran -- */
  const wheelEl = document.createElement('div'); wheelEl.id = 'wheel-ctl'; wheelEl.setAttribute('aria-label', 'Volan');
  wheelEl.innerHTML = '<svg viewBox="0 0 100 100"><g id="wheel-rot"><circle cx="50" cy="50" r="42" fill="none" stroke="#0b0f19" stroke-width="12"/><circle cx="50" cy="50" r="42" fill="none" stroke="#4a5a7c" stroke-width="1.5" stroke-dasharray="3 3" opacity=".6"/>' +
    '<rect x="47" y="3" width="6" height="11" rx="2" fill="#00f5ff"/><path d="M10 47h24v6H10zM66 47h24v6H66zM47 66h6v24h-6z" fill="#2a3552"/><circle cx="50" cy="50" r="14" fill="#141b2e" stroke="#51628a" stroke-width="2"/>' +
    '<text x="50" y="54" text-anchor="middle" font-family="monospace" font-weight="900" font-size="11" fill="#00f5ff">CR</text></g></svg>';
  const ctrls = document.getElementById('controls'); if (ctrls) ctrls.appendChild(wheelEl);
  const wrot = wheelEl.querySelector('#wheel-rot');
  const MAXR = 100 * Math.PI / 180;
  let wRot = 0, wDrag = false, wA0 = 0, wR0 = 0, wRaf = 0;
  const paintWheel = () => { wrot.style.transformOrigin = '50% 50%'; wrot.style.transformBox = 'fill-box'; wrot.style.transform = 'rotate(' + (wRot * 180 / Math.PI).toFixed(1) + 'deg)'; };
  const ang = e => { const r = wheelEl.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)); };
  function spring() { wRaf = 0; if (wDrag) return; wRot *= 0.8; if (Math.abs(wRot) < 0.004) wRot = 0; else wRaf = requestAnimationFrame(spring); paintWheel(); }
  wheelEl.addEventListener('pointerdown', e => { e.preventDefault(); wDrag = true; wA0 = ang(e); wR0 = wRot; try { wheelEl.setPointerCapture(e.pointerId); } catch (_) {} });
  wheelEl.addEventListener('pointermove', e => {
    if (!wDrag) return; let d = ang(e) - wA0; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    wRot = clamp(wR0 + d, -MAXR, MAXR); paintWheel();
  });
  const wUp = () => { wDrag = false; if (!wRaf) wRaf = requestAnimationFrame(spring); };
  wheelEl.addEventListener('pointerup', wUp); wheelEl.addEventListener('pointercancel', wUp); wheelEl.addEventListener('lostpointercapture', wUp);
  wheelEl.addEventListener('contextmenu', e => e.preventDefault());

  /* -- Enklinezon: vire telefòn lan tankou yon volan (gravite nan plan ekran an) -- */
  let tZero = null, tSm = 0, tHas = false, tFlip = /iPhone|iPad|iPod/.test(navigator.userAgent), tRaw = null, tGranted = false;
  const screenAngle = () => { const a = screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle : (typeof window.orientation === 'number' ? window.orientation : 0); return ((a % 360) + 360) % 360; };
  function planeAngle(g, flip) {
    let gx = flip ? -g.x : g.x, gy = flip ? -g.y : g.y;
    const a = screenAngle(); let sx, sy;
    if (a === 90) { sx = -gy; sy = gx; } else if (a === 270) { sx = gy; sy = -gx; } else if (a === 180) { sx = -gx; sy = -gy; } else { sx = gx; sy = gy; }
    return { th: Math.atan2(-sx, sy) * 180 / Math.PI, up: sy };
  }
  function onMotion(e) {
    const g = e.accelerationIncludingGravity; if (!g || g.x == null || g.y == null) return;
    tHas = true; tRaw = { x: g.x, y: g.y };
  }
  let tListening = false;
  function listenTilt() { if (!tListening) { tListening = true; addEventListener('devicemotion', onMotion); } }
  async function askTiltPermission() {
    const R = window.DeviceMotionEvent && DeviceMotionEvent.requestPermission;
    if (R) { try { const r = await R.call(DeviceMotionEvent); tGranted = r === 'granted'; } catch (e) { tGranted = false; } }
    else tGranted = true;
    return tGranted;
  }
  function zero() {
    tZero = null; tSm = 0;
    if (tRaw) {                                                                                // sans gravite: fè l konsa "anwo" toujou pozitif
      const f = planeAngle(tRaw, false); tFlip = f.up < 0;
      tZero = planeAngle(tRaw, tFlip).th;
    }
  }
  function readTilt() {
    if (!tRaw) return 0;
    const p = planeAngle(tRaw, tFlip);
    if (tZero == null) { tZero = p.th; }
    let d = p.th - tZero; while (d > 180) d -= 360; while (d < -180) d += 360;
    tSm += (d - tSm) * 0.35;
    const n = clamp(tSm / 28, -1, 1), dz = 0.07;
    if (Math.abs(n) < dz) return 0;
    return Math.sign(n) * Math.pow((Math.abs(n) - dz) / (1 - dz), 1.15);
  }

  function read() {
    if (mode === 'wheel') { const n = clamp(wRot / MAXR * 1.08, -1, 1); lastAna = Math.abs(n) < 0.04 ? 0 : n; return lastAna; }
    if (mode === 'tilt') { lastAna = readTilt(); return lastAna; }
    lastAna = 0; return null;
  }
  Object.defineProperty(window, 'CRSTEER', { configurable: true, get() { return mode !== 'arrows' && !keys.left && !keys.right ? lastAna : null; } });
  window.CRCTRL = { read, zero, mode: () => mode };

  async function setMode(m, quiet) {
    if (m === 'tilt') {
      listenTilt();
      if (!(await askTiltPermission())) { say('PÈMISYON REFIZE'); m = 'arrows'; }
      else {
        tHas = false; tRaw = null;
        setTimeout(() => { if (mode === 'tilt' && !tHas) { say('PA GEN KAPTÈ ENKLINEZON: FLÈCH YO REVINI'); setMode('arrows', true); } }, 1600);
      }
    }
    mode = m; LS.set('cyber_ctrl', mode); LS.set('cyber_tilt', mode === 'tilt' ? '1' : '0');
    document.body.classList.toggle('ctl-wheel', mode === 'wheel'); document.body.classList.toggle('ctl-tilt', mode === 'tilt');
    ctlSelects.forEach(s => { s.value = mode; });
    wRot = 0; paintWheel(); zero();
    if (!quiet) say('KONTWÒL: ' + ({ arrows: 'FLÈCH', wheel: 'VOLAN', tilt: 'VIRE TELEFÒN' })[mode]);
  }
  document.addEventListener('pointerdown', () => { if (mode === 'tilt' && !tGranted) askTiltPermission(); }, true);     // iOS: pèmisyon sou yon jès itilizatè
  if (mode === 'tilt') {                                                                          // mòd sere: pèmisyon iOS mande nan premye tape a
    listenTilt();
    setTimeout(() => { if (mode === 'tilt' && !tHas && !(window.DeviceMotionEvent && DeviceMotionEvent.requestPermission)) { mode = 'arrows'; LS.set('cyber_ctrl', 'arrows'); document.body.classList.remove('ctl-tilt'); ctlSelects.forEach(x => { x.value = 'arrows'; }); } }, 2500);
  }
  document.body.classList.toggle('ctl-wheel', mode === 'wheel'); document.body.classList.toggle('ctl-tilt', mode === 'tilt');

  /* ====================================================================
     3. Opsyon nan Paramèt ak nan meni Pòz
     ==================================================================== */
  function selectBox(label, opts, get, set, bag) {
    const b = document.createElement('div'); b.className = 'option-box';
    const sp = document.createElement('span'); sp.textContent = label;
    const sel = document.createElement('select'); sel.setAttribute('aria-label', label);
    opts.forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; sel.appendChild(o); });
    sel.value = get(); sel.onchange = () => set(sel.value);
    b.append(sp, sel); bag.push(sel); return b;
  }
  const camOpts = CAMS.map(c => [c.id, c.name]);
  const ctlOpts = [['arrows', 'Bouton flèch'], ['wheel', 'Volan sou ekran'], ['tilt', 'Vire telefòn']];
  const ss = document.getElementById('settings-screen'), sback = ss && ss.querySelector('.ss-back'), ps = document.getElementById('pause-screen'), presume = ps && ps.querySelector('.btn');
  const mk = () => [
    selectBox('Ang kamera:', camOpts, () => CAMS[ci].id, v => setCam(CAMS.findIndex(c => c.id === v)), camSelects),
    selectBox('Kontwòl:', ctlOpts, () => mode, v => setMode(v), ctlSelects)
  ];
  if (ss && sback) mk().forEach(b => ss.insertBefore(b, sback));
  if (ps && presume) mk().forEach(b => ps.insertBefore(b, presume));
  paintWheel();
})();
