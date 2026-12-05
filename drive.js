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
    if (!quiet) say(T('KAMERA: {n}', { n: T(CAMS[ci].name).toUpperCase() }));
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
    const R = W * 0.2, wy = H - 62 * S, gy = wy - R * 0.2, gr = W * 0.083, PH = window.CRPHYS && CRPHYS.ready, gear = PH ? CRPHYS.gear - 1 : Math.floor(sp * 5), frac = sp * 5 - gear, rpmF = PH ? CRPHYS.rpmFrac : clamp(0.3 + 0.55 * frac + (isNitroActive ? 0.12 : 0), 0, 1), gTxt = PH ? (CRPHYS.ev ? 'EV' : 'G' + CRPHYS.gear) : 'G' + Math.min(5, gear + 1);
    gauge(c, W / 2 - W * 0.33, gy, gr, S, sp, neon, 'KM/H');
    gauge(c, W / 2 + W * 0.33, gy, gr, S, rpmF, neon, 'RPM');
    c.fillStyle = '#d8ecff'; c.font = '900 ' + Math.round(W * 0.075) + 'px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = neon; c.shadowBlur = 8 * S; c.fillText(String(Math.round(speed)), W / 2, wy - R - W * 0.045); c.shadowBlur = 0;
    c.fillStyle = 'rgba(160,190,230,.8)'; c.font = '800 ' + Math.round(W * 0.03) + 'px monospace'; c.textAlign = 'left'; c.fillText(gTxt, W / 2 + W * 0.095, wy - R - W * 0.045); c.textAlign = 'center';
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
  /* ---------- Kokpit pwòp pou chak machin ---------- */
  const lin = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(s => g.addColorStop(s[0], s[1])); return g; };
  const txt = (c, s, x, y, px, col, al) => { c.fillStyle = col; c.font = '800 ' + Math.round(px) + 'px monospace'; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); };
  const nitroPct = () => clamp((typeof nitro === 'number' ? nitro : 0) / 100, 0, 1);
  const sgn = (c, W, S, sd, f) => f(sd < 0 ? (x => x) : (x => W - x));

  /* CYBER TRUCK: asye bwòs, ang dwat, gwo ekran, volan kare (yoke) */
  function truckCockpit(c, W, H, S, lean, neon, sp, col) {
    const dashY = H * 0.74;
    c.fillStyle = lin(c, 0, 0, 0, H * 0.1, [[0, '#04060a'], [1, '#121824']]);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W * 0.93, H * 0.075); c.lineTo(W * 0.07, H * 0.075); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(190,210,235,.4)'; c.lineWidth = 2 * S; c.beginPath(); c.moveTo(W * 0.07, H * 0.075); c.lineTo(W * 0.93, H * 0.075); c.stroke();
    for (const sd of [-1, 1]) {
      const X = x => sd < 0 ? x : W - x;
      c.fillStyle = lin(c, X(0), 0, X(W * 0.2), 0, [[0, '#14171f'], [0.55, '#4a515f'], [1, '#98a1b3']]);
      c.beginPath(); c.moveTo(X(0), 0); c.lineTo(X(W * 0.2), 0); c.lineTo(X(W * 0.1), dashY + 2); c.lineTo(X(0), dashY + 2); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.32)'; c.lineWidth = 1.6 * S; c.beginPath(); c.moveTo(X(W * 0.2), 0); c.lineTo(X(W * 0.1), dashY); c.stroke();
      c.fillStyle = '#080b12'; c.beginPath(); c.moveTo(X(0), H * 0.52); c.lineTo(X(W * 0.1), H * 0.535); c.lineTo(X(W * 0.1), H * 0.62); c.lineTo(X(0), H * 0.64); c.closePath(); c.fill();
      c.strokeStyle = '#6b7488'; c.lineWidth = 2 * S; c.stroke();
      c.fillStyle = 'rgba(170,205,255,.14)'; c.beginPath(); c.moveTo(X(W * 0.01), H * 0.54); c.lineTo(X(W * 0.07), H * 0.55); c.lineTo(X(W * 0.02), H * 0.58); c.closePath(); c.fill();
    }
    const mw = W * 0.34, mh = H * 0.038, mx = W / 2 - mw / 2, my = H * 0.092;                         // retwovizè laj
    c.fillStyle = '#0b0f18'; c.fillRect(W / 2 - 3 * S, H * 0.075, 6 * S, my - H * 0.075);
    c.fillStyle = lin(c, 0, my, 0, my + mh, [[0, '#26324f'], [1, '#05070d']]); c.fillRect(mx, my, mw, mh);
    c.strokeStyle = '#5d6780'; c.lineWidth = 2 * S; c.strokeRect(mx, my, mw, mh);
    c.fillStyle = lin(c, 0, dashY, 0, H, [[0, '#343b4a'], [0.03, '#141821'], [0.35, '#090b11'], [1, '#020306']]); c.fillRect(0, dashY, W, H - dashY);
    c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(0, dashY - H * 0.012, W, H * 0.012);
    c.strokeStyle = neon; c.lineWidth = 2.5 * S; c.shadowColor = neon; c.shadowBlur = 9 * S; c.beginPath(); c.moveTo(0, dashY + 1.5 * S); c.lineTo(W, dashY + 1.5 * S); c.stroke(); c.shadowBlur = 0;
    c.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 9; i++) c.fillRect(W * (0.08 + i * 0.015), dashY + H * 0.012, 2 * S, H * 0.012);   // ouvèti lè
    const sw = W * 0.5, sh = H * 0.118, sx = W / 2 - sw / 2, sy = dashY + H * 0.03;                  // gwo ekran
    c.fillStyle = '#03050a'; rr(c, sx, sy, sw, sh, 7 * S); c.fill(); c.strokeStyle = '#2d3546'; c.lineWidth = 3 * S; c.stroke();
    c.shadowColor = neon; c.shadowBlur = 8 * S; txt(c, String(Math.round(speed)), sx + sw * 0.27, sy + sh * 0.46, sh * 0.62, '#e8f4ff'); c.shadowBlur = 0;
    txt(c, 'KM/H', sx + sw * 0.27, sy + sh * 0.86, sh * 0.15, 'rgba(160,190,230,.7)'); txt(c, 'D', sx + sw * 0.06, sy + sh * 0.2, sh * 0.22, neon);
    const bx = sx + sw * 0.55, bw = sw * 0.38;
    txt(c, 'POWER', bx, sy + sh * 0.2, sh * 0.13, 'rgba(170,195,230,.75)', 'left'); c.fillStyle = 'rgba(255,255,255,.1)'; rr(c, bx, sy + sh * 0.3, bw, sh * 0.14, 3 * S); c.fill(); c.fillStyle = neon; rr(c, bx, sy + sh * 0.3, Math.max(2, bw * clamp(sp, 0, 1)), sh * 0.14, 3 * S); c.fill();
    txt(c, 'NITRO', bx, sy + sh * 0.62, sh * 0.13, 'rgba(170,195,230,.75)', 'left'); c.fillStyle = 'rgba(255,255,255,.1)'; rr(c, bx, sy + sh * 0.72, bw, sh * 0.14, 3 * S); c.fill(); c.fillStyle = '#ff2d75'; rr(c, bx, sy + sh * 0.72, Math.max(2, bw * nitroPct()), sh * 0.14, 3 * S); c.fill();
    const R = W * 0.2, wy = H - 62 * S;                                                                // yoke
    c.save(); c.translate(W / 2, wy); c.rotate(clamp(lean, -1, 1) * 1.05);
    const gw = R * 0.27, gh = R * 1.05;
    c.fillStyle = lin(c, 0, R * 0.05, 0, R * 0.32, [[0, '#2a3040'], [1, '#07090f']]); rr(c, -R * 1.02, R * 0.06, R * 2.04, R * 0.24, R * 0.1); c.fill();
    for (const sd of [-1, 1]) {
      c.fillStyle = lin(c, sd * R, 0, sd * R + gw, 0, [[0, '#0a0d14'], [0.5, '#262d3d'], [1, '#080a10']]);
      rr(c, sd < 0 ? -R * 1.02 : R * 1.02 - gw, -R * 0.66, gw, gh, gw * 0.45); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1.4 * S; c.setLineDash([4 * S, 4 * S]); c.beginPath(); const gx = sd < 0 ? -R * 1.02 + gw * 0.2 : R * 1.02 - gw * 0.2; c.moveTo(gx, -R * 0.55); c.lineTo(gx, R * 0.3); c.stroke(); c.setLineDash([]);
    }
    c.fillStyle = neon; c.shadowColor = neon; c.shadowBlur = 6 * S; c.fillRect(-R * 1.0, -R * 0.68, gw * 0.5, R * 0.05); c.shadowBlur = 0;
    c.fillStyle = lin(c, -R * 0.3, -R * 0.1, R * 0.3, R * 0.3, [[0, '#4a556f'], [1, '#0e1320']]); rr(c, -R * 0.3, -R * 0.12, R * 0.6, R * 0.44, R * 0.08); c.fill(); c.strokeStyle = '#6a7894'; c.lineWidth = 2 * S; c.stroke();
    txt(c, 'CT', 0, R * 0.1, R * 0.2, neon); c.restore(); vignette(c, W, H);
  }
  function truckHood(c, W, H, S, lean, neon, sp, col) {
    const top = H * 0.78;
    c.fillStyle = lin(c, 0, top, 0, H, [[0, '#b4bccb'], [0.2, '#70788a'], [0.7, '#2a2f3a'], [1, '#0e1117']]);
    c.beginPath(); c.moveTo(W * 0.22, top); c.lineTo(W * 0.78, top); c.lineTo(W * 1.03, H); c.lineTo(-W * 0.03, H); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(W * 0.22, top); c.lineTo(W * 0.5, top); c.lineTo(W * 0.38, H); c.lineTo(-W * 0.03, H); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.moveTo(W * 0.78, top); c.lineTo(W * 0.5, top); c.lineTo(W * 0.62, H); c.lineTo(W * 1.03, H); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2 * S; c.beginPath(); c.moveTo(W * 0.5, top); c.lineTo(W * 0.38, H); c.moveTo(W * 0.5, top); c.lineTo(W * 0.62, H); c.stroke();
    c.strokeStyle = '#e8f6ff'; c.lineWidth = 3.5 * S; c.shadowColor = '#9fe8ff'; c.shadowBlur = 14 * S; c.beginPath(); c.moveTo(W * 0.22, top); c.lineTo(W * 0.78, top); c.stroke(); c.shadowBlur = 0;
    c.fillStyle = col; c.globalAlpha = 0.7; c.fillRect(W * 0.12, H * 0.96, W * 0.76, 3 * S); c.globalAlpha = 1; vignette(c, W, H);
  }

  /* PHANTOM GT: kwi + bwa, kadran kwòm analojik, ti pilye, laj vòlan an bwa */
  function dial(c, x, y, r, S, val, labels, label, acc) {
    c.fillStyle = lin(c, x - r, y - r, x + r, y + r, [[0, '#f7f9fc'], [0.5, '#7b8497'], [1, '#e9edf4']]); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    const fg = c.createRadialGradient(x, y - r * 0.25, r * 0.1, x, y, r * 0.88); fg.addColorStop(0, '#1d1712'); fg.addColorStop(1, '#040302'); c.fillStyle = fg; c.beginPath(); c.arc(x, y, r * 0.88, 0, TAU); c.fill();
    const a0 = -Math.PI * 1.25, span = Math.PI * 1.5;
    c.lineCap = 'butt'; c.strokeStyle = 'rgba(210,50,40,.85)'; c.lineWidth = r * 0.06; c.beginPath(); c.arc(x, y, r * 0.8, a0 + span * 0.86, a0 + span); c.stroke();
    for (let i = 0; i <= 24; i++) { const a = a0 + span * i / 24, mj = i % 4 === 0, r1 = r * (mj ? 0.66 : 0.74), r2 = r * 0.83; c.strokeStyle = mj ? '#f3e8d0' : 'rgba(243,232,208,.5)'; c.lineWidth = (mj ? 2 : 1) * S; c.beginPath(); c.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); c.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2); c.stroke(); }
    labels.forEach((t, i) => { const a = a0 + span * i / (labels.length - 1); txt(c, t, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.14, '#f3e8d0'); });
    txt(c, label, x, y + r * 0.42, r * 0.13, acc);
    const a = a0 + span * clamp(val, 0, 1); c.strokeStyle = '#ff4a3a'; c.lineWidth = 2.4 * S; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - Math.cos(a) * r * 0.14, y - Math.sin(a) * r * 0.14); c.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); c.stroke();
    c.fillStyle = lin(c, x - r * 0.1, y - r * 0.1, x + r * 0.1, y + r * 0.1, [[0, '#f4f6fa'], [1, '#6e7689']]); c.beginPath(); c.arc(x, y, r * 0.09, 0, TAU); c.fill();
  }
  function phantomCockpit(c, W, H, S, lean, neon, sp, col) {
    const acc = isNitroActive ? '#ff6b95' : '#ffbf5e', dashY = H * 0.7;
    c.fillStyle = lin(c, 0, 0, 0, H * 0.09, [[0, '#0a0705'], [1, '#2a1c13']]);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, H * 0.04); c.quadraticCurveTo(W / 2, H * 0.07, 0, H * 0.04); c.closePath(); c.fill();
    c.setLineDash([6 * S, 5 * S]); c.strokeStyle = 'rgba(240,225,195,.45)'; c.lineWidth = 1.4 * S; c.beginPath(); c.moveTo(0, H * 0.032); c.quadraticCurveTo(W / 2, H * 0.06, W, H * 0.032); c.stroke(); c.setLineDash([]);
    for (const sd of [-1, 1]) {
      const X = x => sd < 0 ? x : W - x;
      c.fillStyle = lin(c, X(0), 0, X(W * 0.12), 0, [[0, '#080504'], [1, '#2c1e15']]);
      c.beginPath(); c.moveTo(X(0), 0); c.lineTo(X(W * 0.12), 0); c.lineTo(X(W * 0.05), dashY + 4); c.lineTo(X(0), dashY + 4); c.closePath(); c.fill();
      c.strokeStyle = '#c9cfdb'; c.lineWidth = 2.2 * S; c.beginPath(); c.moveTo(X(W * 0.12), 0); c.lineTo(X(W * 0.05), dashY); c.stroke();
      c.fillStyle = lin(c, 0, H * 0.54, 0, H * 0.62, [[0, '#2a3b60'], [1, '#05070d']]); c.beginPath(); c.ellipse(X(W * 0.065), H * 0.58, W * 0.048, H * 0.032, sd * 0.12, 0, TAU); c.fill(); c.strokeStyle = '#d6dbe6'; c.lineWidth = 3 * S; c.stroke();
    }
    c.fillStyle = lin(c, 0, H * 0.075, 0, H * 0.115, [[0, '#26335a'], [1, '#05070d']]); c.beginPath(); c.ellipse(W / 2, H * 0.095, W * 0.1, H * 0.026, 0, 0, TAU); c.fill(); c.strokeStyle = '#d6dbe6'; c.lineWidth = 3 * S; c.stroke();
    c.fillStyle = '#0a0705'; c.fillRect(W / 2 - 2.5 * S, H * 0.04, 5 * S, H * 0.03);
    const dg = lin(c, 0, dashY - H * 0.04, 0, H, [[0, '#5a4130'], [0.07, '#2a1c13'], [0.3, '#0f0a07'], [1, '#030201']]);
    c.fillStyle = dg; c.beginPath(); c.moveTo(0, dashY + H * 0.015); c.quadraticCurveTo(W / 2, dashY - H * 0.045, W, dashY + H * 0.015); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
    c.setLineDash([6 * S, 5 * S]); c.strokeStyle = 'rgba(240,225,195,.5)'; c.lineWidth = 1.4 * S; c.beginPath(); c.moveTo(0, dashY + H * 0.03); c.quadraticCurveTo(W / 2, dashY - H * 0.03, W, dashY + H * 0.03); c.stroke(); c.setLineDash([]);
    c.strokeStyle = acc; c.lineWidth = 2 * S; c.shadowColor = acc; c.shadowBlur = 8 * S; c.beginPath(); c.moveTo(0, dashY + H * 0.015); c.quadraticCurveTo(W / 2, dashY - H * 0.045, W, dashY + H * 0.015); c.stroke(); c.shadowBlur = 0;
    const wt = dashY + H * 0.045, wb = dashY + H * 0.078;                                                // bann bwa
    c.fillStyle = lin(c, 0, 0, W, 0, [[0, '#7a4a28'], [0.35, '#4a2c16'], [0.65, '#8a5a32'], [1, '#4a2c16']]);
    c.beginPath(); c.moveTo(0, wt + H * 0.012); c.quadraticCurveTo(W / 2, wt - H * 0.04, W, wt + H * 0.012); c.lineTo(W, wb + H * 0.012); c.quadraticCurveTo(W / 2, wb - H * 0.04, 0, wb + H * 0.012); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(25,12,4,.35)'; c.lineWidth = 1 * S; for (let i = 0; i < 18; i++) { const x = W * (i + 0.5) / 18; c.beginPath(); c.moveTo(x, wt - H * 0.03 * Math.sin(Math.PI * x / W) + H * 0.012); c.lineTo(x + W * 0.02, wb - H * 0.03 * Math.sin(Math.PI * x / W) + H * 0.012); c.stroke(); }
    c.strokeStyle = '#c9cfdb'; c.lineWidth = 1.6 * S; c.beginPath(); c.moveTo(0, wt + H * 0.012); c.quadraticCurveTo(W / 2, wt - H * 0.04, W, wt + H * 0.012); c.stroke();
    const R = W * 0.2, wy = H - 62 * S, gy = wy - R * 0.2, gr = W * 0.098, PH = window.CRPHYS && CRPHYS.ready, gear = PH ? CRPHYS.gear - 1 : Math.floor(sp * 5), frac = sp * 5 - gear, rpmF = PH ? CRPHYS.rpmFrac : clamp(0.3 + 0.55 * frac + (isNitroActive ? 0.12 : 0), 0, 1), gTxt = PH ? (CRPHYS.ev ? 'EV' : 'G' + CRPHYS.gear) : 'G' + Math.min(5, gear + 1);
    dial(c, W / 2 - W * 0.31, gy, gr, S, sp, ['0', '60', '120', '180', '240', '300'], 'KM/H', acc);
    dial(c, W / 2 + W * 0.31, gy, gr, S, rpmF, ['0', '1', '2', '3', '4', '5', '6', '7', '8'], 'x1000', acc);
    const cr = W * 0.042, cy = dashY + H * 0.02, d = new Date(), hh = ((d.getHours() % 12) + d.getMinutes() / 60) / 12 * TAU, mm = d.getMinutes() / 60 * TAU;   // revèy analojik
    c.fillStyle = lin(c, 0, cy - cr, 0, cy + cr, [[0, '#f4f6fa'], [1, '#6e7689']]); c.beginPath(); c.arc(W / 2, cy, cr, 0, TAU); c.fill(); c.fillStyle = '#efe5cf'; c.beginPath(); c.arc(W / 2, cy, cr * 0.84, 0, TAU); c.fill();
    c.strokeStyle = '#2a1c13'; c.lineCap = 'round'; c.lineWidth = 2 * S; c.beginPath(); c.moveTo(W / 2, cy); c.lineTo(W / 2 + Math.sin(hh) * cr * 0.45, cy - Math.cos(hh) * cr * 0.45); c.stroke(); c.lineWidth = 1.4 * S; c.beginPath(); c.moveTo(W / 2, cy); c.lineTo(W / 2 + Math.sin(mm) * cr * 0.68, cy - Math.cos(mm) * cr * 0.68); c.stroke();
    txt(c, gTxt, W / 2, wy - R - W * 0.04, W * 0.03, 'rgba(255,230,190,.8)');
    c.save(); c.translate(W / 2, wy); c.rotate(clamp(lean, -1, 1) * 1.05);                                // vòlan 3 bra, rebò an bwa
    c.lineWidth = R * 0.17; c.strokeStyle = lin(c, -R, -R, R, R, [[0, '#8a5a32'], [0.5, '#3a2214'], [1, '#8a5a32']]); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
    c.lineWidth = R * 0.03; c.strokeStyle = '#d9dde6'; c.beginPath(); c.arc(0, 0, R * 0.91, 0, TAU); c.stroke();
    for (const a of [Math.PI, 0, Math.PI / 2]) { c.save(); c.rotate(a); c.fillStyle = lin(c, 0, -R * 0.08, 0, R * 0.08, [[0, '#2b2018'], [1, '#0a0705']]); c.fillRect(R * 0.2, -R * 0.075, R * 0.7, R * 0.15); c.strokeStyle = '#c9cfdb'; c.lineWidth = 1.5 * S; c.strokeRect(R * 0.2, -R * 0.075, R * 0.7, R * 0.15); c.restore(); }
    c.fillStyle = lin(c, -R * 0.3, -R * 0.3, R * 0.3, R * 0.3, [[0, '#f4f6fa'], [1, '#69718a']]); c.beginPath(); c.arc(0, 0, R * 0.3, 0, TAU); c.fill(); c.fillStyle = '#0d0907'; c.beginPath(); c.arc(0, 0, R * 0.22, 0, TAU); c.fill();
    c.fillStyle = acc; c.font = '700 ' + Math.round(R * 0.26) + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', 0, 0);
    c.fillStyle = acc; c.fillRect(-R * 0.03, -R - R * 0.09, R * 0.06, R * 0.18); c.restore(); vignette(c, W, H);
  }
  function phantomHood(c, W, H, S, lean, neon, sp, col) {
    const top = H * 0.73;
    c.fillStyle = lin(c, 0, top, 0, H, [[0, mix(col, '#ffffff', 0.5)], [0.15, mix(col, '#ffffff', 0.08)], [0.6, mix(col, '#000000', 0.55)], [1, mix(col, '#000000', 0.85)]]);
    c.beginPath(); c.moveTo(W * 0.37, top); c.lineTo(W * 0.63, top); c.quadraticCurveTo(W * 0.92, H * 0.88, W * 1.05, H); c.lineTo(-W * 0.05, H); c.quadraticCurveTo(W * 0.08, H * 0.88, W * 0.37, top); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.12)'; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(W / 2 + sd * W * 0.03, top + 2 * S); c.lineTo(W / 2 + sd * W * 0.1, top + 2 * S); c.lineTo(W / 2 + sd * W * 0.25, H); c.lineTo(W / 2 + sd * W * 0.12, H); c.closePath(); c.fill(); }
    c.strokeStyle = 'rgba(235,240,250,.9)'; c.lineWidth = 3 * S; c.beginPath(); c.moveTo(W / 2, top); c.lineTo(W / 2, H); c.stroke(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1.5 * S; c.beginPath(); c.moveTo(W / 2 - 4 * S, top); c.lineTo(W / 2 - 4 * S, H); c.moveTo(W / 2 + 4 * S, top); c.lineTo(W / 2 + 4 * S, H); c.stroke();
    c.fillStyle = lin(c, W / 2 - W * 0.03, 0, W / 2 + W * 0.03, 0, [[0, '#fafbfd'], [1, '#7a8398']]); c.beginPath(); c.moveTo(W / 2, top - H * 0.04); c.lineTo(W / 2 + W * 0.012, top); c.lineTo(W / 2 + W * 0.032, top + H * 0.014); c.lineTo(W / 2, top + H * 0.007); c.lineTo(W / 2 - W * 0.032, top + H * 0.014); c.lineTo(W / 2 - W * 0.012, top); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2 * S; c.beginPath(); c.moveTo(W * 0.37, top); c.lineTo(W * 0.63, top); c.stroke(); vignette(c, W, H);
  }

  /* CYBER BUGGY: kaj sekirite ouvè, ti volan kous, ti ekran dijital, labou */
  function buggyCockpit(c, W, H, S, lean, neon, sp, col) {
    const dashY = H * 0.77, tw = W * 0.022, tc = mix(col, '#000000', 0.32);
    const tube = (x0, y0, x1, y1, w) => { c.lineCap = 'round'; c.strokeStyle = '#07090d'; c.lineWidth = w + 3 * S; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = tc; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = w * 0.2; c.beginPath(); c.moveTo(x0 - w * 0.2, y0); c.lineTo(x1 - w * 0.2, y1); c.stroke(); };
    for (const sd of [-1, 1]) {                                                                          // senti sekirite
      const X = x => sd < 0 ? x : W - x; c.fillStyle = 'rgba(8,10,14,.88)'; c.beginPath(); c.moveTo(X(W * 0.07), 0); c.lineTo(X(W * 0.125), 0); c.lineTo(X(W * 0.3), H * 0.8); c.lineTo(X(W * 0.245), H * 0.8); c.closePath(); c.fill();
      c.strokeStyle = col; c.lineWidth = 1.4 * S; c.setLineDash([5 * S, 5 * S]); c.beginPath(); c.moveTo(X(W * 0.075), 0); c.lineTo(X(W * 0.25), H * 0.8); c.stroke(); c.setLineDash([]);
    }
    tube(W * 0.035, dashY + H * 0.03, W * 0.17, -H * 0.02, tw * 1.25); tube(W * 0.965, dashY + H * 0.03, W * 0.83, -H * 0.02, tw * 1.25);
    tube(W * 0.17, H * 0.035, W * 0.83, H * 0.035, tw); tube(W * 0.1, H * 0.22, 0, H * 0.42, tw * 0.85); tube(W * 0.9, H * 0.22, W, H * 0.42, tw * 0.85);
    c.fillStyle = lin(c, 0, dashY, 0, H, [[0, '#3a404c'], [0.05, '#161a22'], [1, '#050609']]); c.fillRect(0, dashY, W, H - dashY);
    c.strokeStyle = col; c.lineWidth = 3 * S; c.shadowColor = col; c.shadowBlur = 7 * S; c.beginPath(); c.moveTo(0, dashY + 1.5 * S); c.lineTo(W, dashY + 1.5 * S); c.stroke(); c.shadowBlur = 0;
    c.fillStyle = '#9aa3b6'; for (let i = 0; i < 13; i++) { c.beginPath(); c.arc(W * (0.05 + i * 0.075), dashY + H * 0.018, 2.2 * S, 0, TAU); c.fill(); }
    const pw = W * 0.32, ph = H * 0.07, px = W / 2 - pw / 2, py = dashY + H * 0.026;                    // ekran dijital
    c.fillStyle = '#03050a'; rr(c, px, py, pw, ph, 5 * S); c.fill(); c.strokeStyle = '#3a4252'; c.lineWidth = 2.5 * S; c.stroke();
    const nseg = 20, on = Math.round(clamp(sp, 0, 1) * nseg);
    for (let i = 0; i < nseg; i++) { c.fillStyle = i < on ? (i > nseg - 5 ? '#ff3b3b' : neon) : 'rgba(255,255,255,.1)'; c.fillRect(px + pw * 0.05 + i * (pw * 0.9 / nseg), py + ph * 0.12, pw * 0.9 / nseg - 2 * S, ph * 0.22); }
    txt(c, String(Math.round(speed)), px + pw * 0.3, py + ph * 0.68, ph * 0.46, '#e8f4ff'); txt(c, 'KM/H', px + pw * 0.56, py + ph * 0.74, ph * 0.15, 'rgba(160,190,230,.7)', 'left'); txt(c, 'N' + Math.round(nitroPct() * 100), px + pw * 0.8, py + ph * 0.68, ph * 0.22, '#ff2d75', 'left');
    for (let i = 0; i < 5; i++) { c.fillStyle = '#1a1f2a'; rr(c, W * 0.08 + i * W * 0.05, dashY + H * 0.05, W * 0.03, H * 0.016, 3 * S); c.fill(); c.fillStyle = i === 2 ? '#ffcc00' : '#8892a8'; c.beginPath(); c.arc(W * 0.095 + i * W * 0.05 + (i % 2 ? W * 0.008 : -W * 0.008), dashY + H * 0.058, W * 0.007, 0, TAU); c.fill(); }
    c.fillStyle = '#c0182b'; c.beginPath(); c.arc(W * 0.86, dashY + H * 0.058, W * 0.018, 0, TAU); c.fill(); c.strokeStyle = '#ffd5d5'; c.lineWidth = 1.5 * S; c.stroke();
    const R = W * 0.14, wy = H - 52 * S;                                                                // ti volan kous, fon plat
    c.save(); c.translate(W / 2, wy); c.rotate(clamp(lean, -1, 1) * 1.05);
    c.lineJoin = 'round'; c.lineWidth = R * 0.17; c.strokeStyle = '#0a0b10'; c.beginPath(); c.arc(0, 0, R, Math.PI * 0.62, Math.PI * 2.38); c.closePath(); c.stroke();
    c.lineWidth = R * 0.035; c.strokeStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(0, 0, R * 0.93, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    c.fillStyle = col; c.fillRect(-R * 0.04, -R - R * 0.1, R * 0.08, R * 0.2);
    for (const sd of [-1, 1]) { c.fillStyle = '#15181f'; c.fillRect(sd < 0 ? -R : R * 0.2, -R * 0.06, R * 0.8, R * 0.12); }
    c.fillStyle = lin(c, -R * 0.3, 0, R * 0.3, 0, [[0, '#d4dae8'], [1, '#5c657a']]); c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5; c.lineTo(Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3); } c.closePath(); c.fill();
    c.fillStyle = '#10131a'; c.beginPath(); c.arc(0, 0, R * 0.12, 0, TAU); c.fill(); c.restore();
    let sd2 = 7; const rn = () => (sd2 = (sd2 * 16807) % 2147483647) / 2147483647;                         // labou
    c.fillStyle = 'rgba(88,60,36,.55)'; for (let i = 0; i < 46; i++) { const side = rn() < 0.5, x = side ? rn() * W * 0.22 : W - rn() * W * 0.22, y = H * (0.5 + rn() * 0.5); c.beginPath(); c.arc(x, y, (1 + rn() * 3.2) * S, 0, TAU); c.fill(); }
    vignette(c, W, H);
  }
  function buggyHood(c, W, H, S, lean, neon, sp, col) {
    const steer = clamp(lean, -1, 1) * 0.35;
    for (const sd of [-1, 1]) {
      c.save(); c.translate(W / 2 + sd * W * 0.36, H * 0.9); c.rotate(sd * 0.1 + steer * 0.5);
      c.fillStyle = '#08090c'; rr(c, -W * 0.1, -H * 0.1, W * 0.2, H * 0.24, W * 0.04); c.fill(); c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 2 * S;
      for (let i = 0; i < 8; i++) { const y = -H * 0.09 + i * H * 0.03; c.beginPath(); c.moveTo(-W * 0.09, y); c.lineTo(W * 0.09, y + H * 0.008); c.stroke(); }
      c.restore();
      c.fillStyle = mix(col, '#000000', 0.25); c.beginPath(); c.moveTo(W / 2 + sd * W * 0.26, H * 0.8); c.lineTo(W / 2 + sd * W * 0.47, H * 0.84); c.lineTo(W / 2 + sd * W * 0.5, H * 0.88); c.lineTo(W / 2 + sd * W * 0.3, H * 0.84); c.closePath(); c.fill();
    }
    c.fillStyle = lin(c, 0, H * 0.84, 0, H, [[0, mix(col, '#ffffff', 0.35)], [0.3, col], [1, mix(col, '#000000', 0.75)]]);
    c.beginPath(); c.moveTo(W * 0.36, H * 0.82); c.lineTo(W * 0.64, H * 0.82); c.lineTo(W * 0.72, H); c.lineTo(W * 0.28, H); c.closePath(); c.fill();
    c.strokeStyle = '#9aa3b6'; c.lineCap = 'round'; c.lineWidth = 9 * S; c.beginPath(); c.moveTo(W * 0.18, H * 0.93); c.lineTo(W * 0.82, H * 0.93); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2 * S; c.beginPath(); c.moveTo(W * 0.18, H * 0.925); c.lineTo(W * 0.82, H * 0.925); c.stroke(); vignette(c, W, H);
  }

  /* BOLT X: moto espòtif — kapo kare, vit transparan, gidon ba, ekran TFT */
  function boltView(c, W, H, S, lean, neon, sp, col, cockpit) {
    const cx = W / 2;
    c.fillStyle = lin(c, 0, H * 0.8, 0, H, [[0, mix(col, '#ffffff', 0.3)], [0.35, col], [1, mix(col, '#000000', 0.8)]]);
    c.beginPath(); c.moveTo(cx - W * 0.36, H + 60 * S); c.quadraticCurveTo(cx - W * 0.3, H * 0.85, cx - W * 0.1, H * 0.81); c.lineTo(cx + W * 0.1, H * 0.81); c.quadraticCurveTo(cx + W * 0.3, H * 0.85, cx + W * 0.36, H + 60 * S); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2 * S; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(cx + sd * W * 0.2, H * 0.86); c.lineTo(cx + sd * W * 0.29, H * 0.93); c.moveTo(cx + sd * W * 0.17, H * 0.89); c.lineTo(cx + sd * W * 0.27, H * 0.96); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(cx - W * 0.09, H * 0.815); c.lineTo(cx + W * 0.02, H * 0.815); c.lineTo(cx - W * 0.03, H * 0.86); c.lineTo(cx - W * 0.15, H * 0.87); c.closePath(); c.fill();
    c.fillStyle = 'rgba(150,205,255,.09)'; c.beginPath(); c.moveTo(cx - W * 0.2, H * 0.83); c.quadraticCurveTo(cx - W * 0.19, H * 0.66, cx - W * 0.08, H * 0.6); c.lineTo(cx + W * 0.08, H * 0.6); c.quadraticCurveTo(cx + W * 0.19, H * 0.66, cx + W * 0.2, H * 0.83); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(200,230,255,.5)'; c.lineWidth = 2.5 * S; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 2 * S; c.beginPath(); c.moveTo(cx - W * 0.12, H * 0.74); c.lineTo(cx - W * 0.06, H * 0.64); c.stroke();
    for (const sd of [-1, 1]) {
      c.strokeStyle = '#1c2230'; c.lineWidth = 4 * S; c.beginPath(); c.moveTo(cx + sd * W * 0.2, H * 0.83); c.lineTo(cx + sd * W * 0.31, H * 0.72); c.stroke();
      const mx = cx + sd * W * 0.33, my = H * 0.7; c.fillStyle = lin(c, 0, my - 14 * S, 0, my + 14 * S, [[0, '#2a3a60'], [1, '#070a14']]); c.beginPath(); c.ellipse(mx, my, W * 0.05, H * 0.022, sd * 0.4, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = 2.5 * S; c.stroke();
    }
    c.save(); c.translate(cx, H * 0.93); c.rotate(clamp(lean, -1, 1) * 0.22);
    c.lineCap = 'round'; for (const sd of [-1, 1]) {
      c.strokeStyle = '#0b0f19'; c.lineWidth = 9 * S; c.beginPath(); c.moveTo(sd * W * 0.14, -H * 0.02); c.lineTo(sd * W * 0.34, H * 0.012); c.stroke();
      c.strokeStyle = '#151a28'; c.lineWidth = 14 * S; c.beginPath(); c.moveTo(sd * W * 0.3, H * 0.008); c.lineTo(sd * W * 0.4, H * 0.016); c.stroke();
      c.strokeStyle = '#8d9ab8'; c.lineWidth = 3 * S; c.beginPath(); c.moveTo(sd * W * 0.29, -H * 0.004); c.lineTo(sd * W * 0.2, -H * 0.03); c.stroke();
    }
    c.restore();
    if (cockpit) {
      const dw = W * 0.34, dh = H * 0.088, dx = cx - dw / 2, dy = H * 0.755;
      c.fillStyle = '#03060d'; rr(c, dx, dy, dw, dh, 6 * S); c.fill(); c.strokeStyle = '#2f3b58'; c.lineWidth = 2.5 * S; c.stroke();
      const nseg = 24, on = Math.round(clamp(sp, 0, 1) * nseg);
      for (let i = 0; i < nseg; i++) { c.fillStyle = i < on ? (i > nseg - 5 ? '#ff3b3b' : neon) : 'rgba(255,255,255,.09)'; c.fillRect(dx + dw * 0.05 + i * (dw * 0.9 / nseg), dy + dh * 0.1, dw * 0.9 / nseg - 1.5 * S, dh * 0.2); }
      c.shadowColor = neon; c.shadowBlur = 7 * S; txt(c, String(Math.round(speed)), dx + dw * 0.32, dy + dh * 0.66, dh * 0.52, '#e6f2ff'); c.shadowBlur = 0;
      txt(c, 'KM/H', dx + dw * 0.5, dy + dh * 0.78, dh * 0.15, 'rgba(160,190,230,.7)', 'left'); txt(c, 'SPORT', dx + dw * 0.7, dy + dh * 0.5, dh * 0.15, neon, 'left');
      c.fillStyle = 'rgba(255,255,255,.1)'; rr(c, dx + dw * 0.7, dy + dh * 0.64, dw * 0.24, dh * 0.14, 2 * S); c.fill(); c.fillStyle = '#ff2d75'; rr(c, dx + dw * 0.7, dy + dh * 0.64, Math.max(2, dw * 0.24 * nitroPct()), dh * 0.14, 2 * S); c.fill();
    }
    vignette(c, W, H);
  }
  function overlay(c, W, H, S, lean) {
    const id = CAMS[ci].id, ty = selectedType, neon = isNitroActive ? '#ff2d75' : '#00f5ff';
    const sp = clamp(speed / Math.max(maxSpeed, 1), 0, 1.25), col = vehicleColor || '#ff0055';
    c.save(); c.shadowBlur = 0; c.globalAlpha = 1; c.lineCap = 'butt';
    if (ty === 'moto') { c.translate(0, -50 * S); motoView(c, W, H, S, lean, neon, sp, col, id === 'cockpit'); }
    else if (ty === 'bolt') { c.translate(0, -50 * S); boltView(c, W, H, S, lean, neon, sp, col, id === 'cockpit'); }
    else if (id === 'cockpit') ({ truck: truckCockpit, phantom: phantomCockpit, buggy: buggyCockpit }[ty] || carCockpit)(c, W, H, S, lean, neon, sp, col);
    else ({ truck: truckHood, phantom: phantomHood, buggy: buggyHood }[ty] || carHood)(c, W, H, S, lean, neon, sp, col);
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
      if (!(await askTiltPermission())) { say(T('PÈMISYON REFIZE')); m = 'arrows'; }
      else {
        tHas = false; tRaw = null;
        setTimeout(() => { if (mode === 'tilt' && !tHas) { say(T('PA GEN KAPTÈ ENKLINEZON: FLÈCH YO REVINI')); setMode('arrows', true); } }, 1600);
      }
    }
    mode = m; LS.set('cyber_ctrl', mode); LS.set('cyber_tilt', mode === 'tilt' ? '1' : '0');
    document.body.classList.toggle('ctl-wheel', mode === 'wheel'); document.body.classList.toggle('ctl-tilt', mode === 'tilt');
    ctlSelects.forEach(s => { s.value = mode; });
    wRot = 0; paintWheel(); zero();
    if (!quiet) say(T('KONTWÒL: {m}', { m: T(({ arrows: 'FLÈCH', wheel: 'VOLAN', tilt: 'VIRE TELEFÒN' })[mode]) }));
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
  const langSelects = []; CRLANG.onChange(l => langSelects.forEach(s => { s.value = l; }));
  const mk = () => [
    selectBox('Ang kamera:', camOpts, () => CAMS[ci].id, v => setCam(CAMS.findIndex(c => c.id === v)), camSelects),
    selectBox('Kontwòl:', ctlOpts, () => mode, v => setMode(v), ctlSelects),
    selectBox('Lang:', CRLANG.list, () => CRLANG.get(), v => CRLANG.set(v), langSelects)
  ];
  if (ss && sback) mk().forEach(b => ss.insertBefore(b, sback));
  if (ps && presume) mk().forEach(b => ps.insertBefore(b, presume));
  paintWheel();
})();
