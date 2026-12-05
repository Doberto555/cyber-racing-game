/* Cyber Run Pro — pro.js : chaje APRÈ script prensipal la (</body>) */
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const vib = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

  /* ---------- Ikòn SVG (ranplase emoji) ---------- */
  const ICONS = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5h-3.2a1.8 1.8 0 000 3.6h1.4a1.8 1.8 0 010 3.6H9.5M12 7v2.5M12 16.7V19"/>'
  };
  const icon = (n, size, color) => '<svg width="' + (size || 16) + '" height="' + (size || 16) + '" viewBox="0 0 24 24" fill="none" stroke="' + (color || 'currentColor') + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;flex:none">' + ICONS[n] + '</svg>';

  /* ---------- Modal (ranplase alert/confirm) ---------- */
  function ask(title, text, okLabel, cancelLabel) {
    return new Promise(res => {
      const box = document.createElement('div'); box.className = 'screen'; box.style.zIndex = 40;
      box.style.background = 'rgba(5,5,15,.94)'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
      const h = document.createElement('h1'); h.style.fontSize = '1.3rem'; h.textContent = title;
      const p = document.createElement('p'); p.style.cssText = 'max-width:300px;line-height:1.5'; p.textContent = text;
      const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:8px';
      const done = v => { box.remove(); res(v); };
      const ok = document.createElement('button'); ok.className = 'btn'; ok.textContent = okLabel || 'OK'; ok.onclick = () => done(true);
      row.appendChild(ok);
      if (cancelLabel) { const no = document.createElement('button'); no.className = 'btn btn-secondary'; no.textContent = cancelLabel; no.onclick = () => done(false); row.appendChild(no); }
      box.append(h, p, row);
      document.getElementById('game-container').appendChild(box); ok.focus();
    });
  }

  let autoOn = (localStorage.getItem('cyber_auto') ?? ('ontouchstart' in window ? '1' : '0')) === '1';
  let lean = 0, shakeAmt = 0, sdir = 0;
  let fr = 0, eng2 = null, eng2g = null, flt = null;
  let diff = +(localStorage.getItem('cyber_diff') ?? 1);
  let prev = { playing: false, coins: 0, shield: false, nitro: 100, lvl: 1, nit: false, speed: 0 };

  /* ---------- SFX ---------- */
  function tone(f, d, type, vol, slide) {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const t = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime((vol || 0.06) * masterVolume, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + d);
  }
  function noise(d, v) {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const n = (audioCtx.sampleRate * d) | 0, b = audioCtx.createBuffer(1, n, audioCtx.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = audioCtx.createBufferSource(), g = audioCtx.createGain();
    s.buffer = b; g.gain.value = v * masterVolume; s.connect(g); g.connect(audioCtx.destination); s.start();
  }

  /* ---------- Hook render: shake + vignette vitès ---------- */
  const _render = render;
  render = function () {
    ctx.save();
    if (gameState === 'PLAYING') {
      const a = (isNitroActive ? 3 : 0) + (speed / maxSpeed > 0.85 ? 1 : 0) + shakeAmt;
      if (a) { const k = a * (window.CRQ ? CRQ.s : 1); ctx.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k); }
      shakeAmt = 0;
      // Transfè pwa: kamera a bese lè w ap frene, li leve lè w ap akselere (sispansyon)
      if (window.CRPHYS && CRPHYS.ready && CRPHYS.st) {
        const S = window.CRQ ? CRQ.s : 1, W = canvas.width, H = canvas.height, pz = clamp(CRPHYS.st.accel * 0.45, -5, 5) * S;
        ctx.translate(W / 2, H / 2); ctx.scale(1.015, 1.015); ctx.translate(-W / 2, -H / 2 + pz);
      }
    }
    _render(); ctx.restore();
    const s = speed / maxSpeed;
    if (gameState === 'PLAYING' && s > 0.55) {
      const W = canvas.width, H = canvas.height, g = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.3, W / 2, H * 0.55, H * 0.85);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, (isNitroActive ? 'rgba(255,45,117,' : 'rgba(0,0,0,') + Math.min(0.55, s * 0.5) + ')');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  };

  /* ---------- Hook update: fizik + son + vibrasyon ---------- */

  let wasHit = false, steerSm = 0;
  const STEER_BASE = { moto: 0.05, machin: 0.04, truck: 0.04, phantom: 0.045, buggy: 0.048, bolt: 0.062 };
  const _update = update;
  const stepUpdate = function () {
    const playing = gameState === 'PLAYING';
    fr++; if (!playing) engineMute();
    if (playing && cdLeft > 0) {                                              // kontè 3-2-1 anvan kous la
      countdownStep(); engineMute(); lastDist = distance;
      prev = { playing: false, coins: 0, shield: false, nitro, lvl: gameLevel, nit: false, speed: 0 };
      return;
    }
    const g = keys.gas, l = keys.left, r = keys.right;
    const ctl = window.CRCTRL, ana = ctl && !l && !r ? ctl.read() : null;      // null = bouton flèch / klavye (dijital)
    if (playing) { if (autoOn && !keys.brake) keys.gas = true; }
    const px0 = playerX;
    _update();
    if (playing && gameState === 'PLAYING') modeStep();
    keys.gas = g; keys.left = l; keys.right = r;
    if (playing && gameState === 'PLAYING') {
      const seg = segments[Math.floor(distance / segLength) % segments.length];
      // Direksyon: dou, lise, epi li vin pi mou kou machin lan ap vit (pou ou ka kontwole l a gwo vitès)
      const auth = clamp(speed / 90, 0.15, 1);
      const turnLoad = Math.min(speed / Math.max(maxSpeed, 1), 1.15);
      const steerDir = ana !== null ? ana : (r ? 1 : 0) - (l ? 1 : 0);
      steerSm += (steerDir - steerSm) * 0.24;                                 // lise: machin lan pa vire sèk
      if (steerDir === 0 && Math.abs(steerSm) < 0.01) steerSm = 0;
      const steerStrength = selectedType === 'bolt' ? 0.010 : selectedType === 'phantom' ? 0.0045 : selectedType === 'buggy' ? 0.0065 : selectedType === 'moto' ? 0.006 : 0.0055;
      const grip = 1 / (1 + 0.9 * turnLoad * turnLoad);                       // a vitès maksimòm, direksyon an gen apeprè 50% sansibilite
      playerX = px0 + steerSm * ((STEER_BASE[selectedType] || 0.04) + steerStrength) * auth * grip;
      // Fòs viraj la monte ak kare vitès la, men li pi dou (te 0.0042) pou ou ka kenbe wout la
      playerX += seg.curve * turnLoad * turnLoad * 0.0034;
      // Anplitid viraj la chanje piti piti (pa regenere wout la) pou pa gen okenn "sote"
      if (window.CRAMP != null) { const tg = ampFor(gameLevel); if (Math.abs(tg - CRAMP) > 0.003) { CRAMP += (tg - CRAMP) * 0.03; for (const sg of segments) sg.curve = sg.u * CRAMP; } }
      playerX = clamp(playerX, -0.93, 0.93);
      const hit = Math.abs(playerX) > 0.925;                                    // bò wout (guardrail): ou pa ka kite wout la
      if (hit) {
        if (speed > 80) speed = Math.max(80, speed * 0.99);
        shakeAmt = Math.max(shakeAmt, 2.5);
        if (!wasHit) vib(15);
        if (fr % 2 === 0) { const S = window.CRQ ? CRQ.s : 1, sd = Math.sign(playerX); for (let i = 0; i < 2; i++) particles.push({ x: canvas.width / 2 + sd * (22 + Math.random() * 10) * S, y: canvas.height - (80 + Math.random() * 30) * S, vx: -sd * (1 + Math.random() * 3), vy: -Math.random() * 3, size: 1.2 + Math.random() * 2, color: ['#ffd166', '#ffffff', '#ff8a3c'][Math.floor(Math.random() * 3)], life: 12 }); }
      }
      wasHit = hit;
      if (keys.brake && speed > 150 && fr % 6 === 0) noise(0.1, 0.04);
      if (window.CRPHYS && CRPHYS.ready) {
        const P = CRPHYS.st;
        // Kawoutchou yo glise lè w vire fò a gwo vitès: sa manje yon ti vitès (pa gen vire gratis)
        speed = Math.max(0, speed - Math.abs(steerSm) * turnLoad * turnLoad * 0.22);
        if (P.shiftEvent > 0) { noise(0.045, 0.05); tone(95, 0.06, 'sawtooth', 0.035, 60); }   // chanjman vitès: ti koupe motè
        if (P.slip && fr % 2 === 0) {                                          // patinaj nan demaraj: lafimen kawoutchou
          const S = window.CRQ ? CRQ.s : 1;
          for (let i = 0; i < 2; i++) particles.push({ x: canvas.width / 2 + (i ? 1 : -1) * (26 + Math.random() * 12) * S, y: canvas.height - (60 + Math.random() * 14) * S, vx: (i ? 1 : -1) * Math.random() * 1.5, vy: 0.5 + Math.random() * 1.5, size: 4 + Math.random() * 6, color: 'rgba(210,210,220,0.55)', life: 22 });
          if (fr % 8 === 0) noise(0.08, 0.035);
        }
      }
      if (Math.abs(lean) > 0.7 && speed / maxSpeed > 0.6 && fr % 9 === 0) noise(0.07, 0.03);
      if (Math.abs(playerX) > 1.05 && fr % 4 === 0) noise(0.08, 0.05);
      const dir = ana !== null ? ana : (r ? 1 : 0) - (l ? 1 : 0);
      lean += (dir - lean) * 0.2;
    } else { lean *= 0.8; steerSm = 0; }
    if (playing && prev.playing) {
      bump('dist', Math.floor(distance), 'max'); bump('coins', sessionCoins, 'max'); bump('lvl', gameLevel, 'max');
      bump('total', Math.max(0, distance - lastDist), 'add'); if (isNitroActive) bump('nitro', 1 / 60, 'add');
      if ((hasShield && !prev.shield) || nitro > prev.nitro + 20) bump('pu', 1, 'add');
      if (fr % 120 === 0) sv('cyber_missions', M);
      if (sessionCoins > prev.coins) { tone(1200, 0.09, 'square', 0.05, 1800); vib(8); }
      if ((hasShield && !prev.shield) || nitro > prev.nitro + 20) { tone(500, 0.18, 'triangle', 0.08, 1000); vib(15); }
      if (!hasShield && prev.shield) { noise(0.2, 0.12); tone(300, 0.2, 'sawtooth', 0.06, 80); vib(40); }
      if (isNitroActive && !prev.nit) noise(0.35, 0.07);
      if (gameLevel > prev.lvl) [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.15, 'square', 0.05), i * 110));
      if (gameState === 'GAMEOVER') { noise(0.7, 0.25); tone(140, 0.6, 'sawtooth', 0.1, 30); vib([90, 40, 160]); }
      else if (prev.speed > 100 && speed < prev.speed * 0.4) { noise(0.25, 0.15); vib(60); shakeAmt = 8; }
    }
    lastDist = distance;
    prev = { playing, coins: sessionCoins, shield: hasShield, nitro, lvl: gameLevel, nit: isNitroActive, speed };
  };

  /* ---------- Pa tan fiks: menm vitès sou PC (60/120/144 Hz) ak telefòn ----------
     update() ap kouri 60 fwa pa segonn, kèlkeswa FPS ekran an. Si telefòn nan dèyè, li rattrape (max 4 pa). */
  const STEP = 1000 / 60;
  let acc = 0, lastT = performance.now();
  update = function () {
    const now = performance.now();
    let dt = now - lastT; lastT = now;
    if (dt > 250) dt = STEP;                              // tab te nan background
    else if (dt > 15.2 && dt < 18.2) dt = STEP;           // ekran 60 Hz: evite jitter
    acc += dt;
    let n = 0;
    while (acc >= STEP - 0.01 && n < 4) { acc -= STEP; n++; stepUpdate(); }
    if (n === 4) acc = 0;                                 // twò dèyè: pa fè boul nèj
    window.CRSTEPPED = n > 0;
  };

  /* Pa dessinen frame ki pa gen okenn chanjman fizik (ekran 90/120 Hz): mwens chaj pou Android */
  const _renderCap = render;
  render = function () { if (window.CRSTEPPED === false) return; _renderCap(); };

  /* ---------- Opsyon nan meni + lòt ---------- */
  document.addEventListener('visibilitychange', () => { if (document.hidden && gameState === 'PLAYING') pauseGame(); });
  const st = document.createElement('style');
  st.textContent = 'html,body{overscroll-behavior:none}.pro-t{background:#070714;color:#00f5ff;border:1px solid #00f5ff;border-radius:6px;padding:4px 12px;font:700 .8rem monospace}.pro-t.off{color:#667;border-color:#445}';
  document.head.appendChild(st);
  const menu = document.getElementById('menu-screen'), ss = document.getElementById('settings-screen'), sback = ss.querySelector('.ss-back');
  const addSetting = el => ss.insertBefore(el, sback);
  function toggle(label, key, get, set) {
    const b = document.createElement('div'); b.className = 'option-box';
    b.innerHTML = '<span>' + label + '</span><button class="pro-t"></button>';
    const bt = b.querySelector('button');
    const paint = () => { bt.textContent = get() ? T('WI') : T('NON'); bt.classList.toggle('off', !get()); }; CRLANG.onChange(paint);
    bt.onclick = async () => { await set(!get()); localStorage.setItem(key, get() ? '1' : '0'); paint(); };
    paint(); addSetting(b);
  }
  toggle('Gaz otomatik', 'cyber_auto', () => autoOn, v => { autoOn = v; });
  /* ---------- Mizik synthwave (kick, bas, arp, hat) ---------- */
  const BASS = [55, 43.65, 65.41, 49], CH = [[220, 261.63, 329.63], [174.61, 220, 261.63], [261.63, 329.63, 392], [196, 246.94, 293.66]];
  startBackgroundMusic = function () {
    if (!audioCtx || musicInterval) return;
    let st = 0;
    const tick = () => {
      if (gameState === 'PLAYING' && audioCtx && audioCtx.state === 'running') {
        const bar = (st >> 4) & 3, s = st & 15, ch = CH[bar];
        if (s % 4 === 0) tone(130, 0.14, 'sine', 0.2, 38);
        if (s === 4 || s === 12) noise(0.09, 0.07);
        if (s % 2 === 1) noise(0.025, 0.03);
        if ([0, 3, 6, 8, 11, 14].includes(s)) tone(BASS[bar], 0.2, 'sawtooth', 0.09, BASS[bar] * 0.97);
        tone(ch[[0, 1, 2, 1][s & 3]] * 2, 0.11, 'square', 0.025);
        if (s === 0 || s === 8) tone(ch[0], 0.5, 'triangle', 0.04);
        st++;
      }
      musicInterval = setTimeout(tick, Math.max(95, 140 - gameLevel * 7));
    };
    musicInterval = setTimeout(tick, 50);
  };

  /* ---------- Son motè pa veyikil ---------- */
  function engineMute() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    if (engineGain) engineGain.gain.setTargetAtTime(0, t, 0.05);
    if (eng2g) eng2g.gain.setTargetAtTime(0, t, 0.05);
  }
  updateAudio = function (spd, nit) {
    if (!audioCtx || !engineOsc) return;
    if (!eng2) {
      eng2 = audioCtx.createOscillator(); eng2g = audioCtx.createGain(); flt = audioCtx.createBiquadFilter();
      eng2.type = 'sawtooth'; flt.type = 'lowpass'; eng2.connect(flt); flt.connect(eng2g); eng2g.connect(audioCtx.destination); eng2.start();
    }
    const isM = selectedType === 'moto' || selectedType === 'bolt', m = isM ? 1.9 : selectedType === 'truck' ? 0.6 : 1, r = clamp(spd / maxSpeed, 0, 1.4);
    const base = (40 + spd * 0.55) * m * (nit ? 1.25 : 1), t = audioCtx.currentTime;
    engineOsc.type = isM ? 'square' : 'triangle';
    engineOsc.frequency.setTargetAtTime(base, t, 0.08); eng2.frequency.setTargetAtTime(base * 2.01, t, 0.08);
    flt.frequency.setTargetAtTime(300 + r * 1400 + (nit ? 800 : 0), t, 0.1);
    engineGain.gain.setTargetAtTime(0.035 * masterVolume, t, 0.1); eng2g.gain.setTargetAtTime(0.02 * masterVolume, t, 0.1);
  };

  /* ---------- Difikilte + bonis pyès ---------- */
  const MUL = [1, 1.5, 2], NAMES = ['Fasil (×1 pyès)', 'Nòmal (×1.5 pyès)', 'Difisil (×2 pyès)'];
  const _rc = resetCarsAndCoins;
  resetCarsAndCoins = function () {
    _rc();
    if (diff === 0) { cars = cars.filter((c, i) => i % 3 !== 0); cars.forEach(c => { c.speed *= 0.9; }); }
    else if (diff === 2) {
      const ex = cars.filter((c, i) => i % 2 === 0).map(c => { const o = Math.random() * 1.5 - 0.75; return { ...c, z: (c.z + 1500) % (600 * segLength), offset: o, targetOffset: o, laneTimer: 0 }; });
      cars = cars.concat(ex); cars.forEach(c => { c.speed *= 1.08; });
    }
  };
  const _go = gameOver;
  gameOver = function () {
    if (gameState === 'PLAYING') sessionCoins = Math.round(sessionCoins * MUL[diff]);
    _go();
    if (timeUp) setTimeout(() => { const m = document.getElementById('high-score-msg'); if (m && !m.textContent.trim()) m.textContent = T('TAN FINI!'); }, 700);
  };
  const dbox = document.createElement('div'); dbox.className = 'option-box';
  dbox.innerHTML = '<span>Difikilte:</span><select>' + NAMES.map((n, i) => '<option value="' + i + '">' + n + '</option>').join('') + '</select>';
  const dsel = dbox.querySelector('select'); dsel.value = String(diff);
  dsel.onchange = () => { diff = +dsel.value; localStorage.setItem('cyber_diff', diff); };
  addSetting(dbox);
  const QN = ['Ba (pi rapid)', 'Mwayen', 'Wo (pi bèl)'];
  const qbox = document.createElement('div'); qbox.className = 'option-box';
  qbox.innerHTML = '<span>Grafik:</span><select>' + QN.map((n, i) => '<option value="' + i + '">' + n + '</option>').join('') + '</select>';
  const qsel = qbox.querySelector('select'); qsel.value = String(window.CRQ ? window.CRQ.lvl : 2);
  qsel.onchange = () => { if (window.CRQ) window.CRQ.set(+qsel.value); };
  addSetting(qbox);
  /* ---------- Mòd jwèt: Klasik / Kont la Mont (chwonomèt + chekpwen) ---------- */
  let mode = localStorage.getItem('cyber_mode') === 'time' ? 1 : 0;
  const T0 = [30, 25, 20], CPD = 14000, CPB = 8;          // tan depa pa difikilte, distans chekpwen, segonn bonis (distans la kouri vit: ~2400/s a vitès maksimòm)
  let timeLeft = 0, nextCp = CPD, timeUp = false, lastTxt = '';
  const hudT = document.createElement('div'); hudT.className = 'hud-item'; hudT.id = 'hud-time'; hudT.style.cssText = 'color:#ffd166;display:none';
  document.getElementById('hud-level').after(hudT);
  function renderTime() {
    const t = 'TAN: ' + Math.ceil(timeLeft) + 's';
    if (t === lastTxt) return; lastTxt = t; hudT.textContent = t; hudT.style.color = timeLeft <= 10 ? '#ff4d4d' : '#ffd166';
  }
  function modeStep() {
    if (mode !== 1) return;
    timeLeft -= 1 / 60;
    if (distance >= nextCp) { nextCp += CPD; timeLeft += CPB; toast(T('CHEKPWEN +{n}s', { n: CPB })); tone(880, 0.12, 'square', 0.06, 1320); }
    if (timeLeft <= 0) { timeLeft = 0; timeUp = true; renderTime(); gameOver(); return; }
    renderTime();
  }
  const modeBtn = document.createElement('button'); modeBtn.className = 'btn btn-secondary';
  const paintMode = () => { modeBtn.textContent = T(mode === 1 ? 'MÒD: KONT LA MONT' : 'MÒD: KLASIK'); };
  CRLANG.onChange(() => paintMode());
  modeBtn.onclick = () => { mode = mode === 1 ? 0 : 1; localStorage.setItem('cyber_mode', mode === 1 ? 'time' : 'classic'); paintMode(); };
  paintMode();
  { const slot = document.getElementById('mode-slot'), sb = menu.querySelector('.btn[onclick="startGame()"]'); if (slot) slot.appendChild(modeBtn); else if (sb) menu.insertBefore(modeBtn, sb); }
  /* ---------- Misyon chak jou + rekonpans + nouvo veyikil ---------- */
  const today = () => new Date().toLocaleDateString('en-CA');
  const ld = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const gc = document.getElementById('game-container');
  let lastDist = 0;
  const POOL = [
    { k: 'dist', t: 'Kouri {g} m nan yon sèl kous', g: [2000, 3500, 5000], r: [8, 14, 22] },
    { k: 'coins', t: 'Ranmase {g} pyès nan yon kous', g: [8, 15, 25], r: [8, 14, 22] },
    { k: 'total', t: 'Kouri {g} m an total jodi a', g: [6000, 10000, 16000], r: [8, 14, 22] },
    { k: 'pu', t: 'Pran {g} powerup', g: [2, 4, 6], r: [8, 14, 22] },
    { k: 'lvl', t: 'Rive nivo {g}', g: [3, 5, 8], r: [8, 14, 22] },
    { k: 'nitro', t: 'Sèvi ak nitro pandan {g} segonn', g: [8, 15, 25], r: [8, 14, 22] }
  ];
  const mText = m => { const q = POOL.find(x => x.k === m.k); return q ? T(q.t, { g: m.goal }) : m.text; };
  let M = ld('cyber_missions', null);
  function newMissions() {
    const d = today(); let h = 0; for (const ch of d) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const R = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; }, ids = POOL.map((_, i) => i), list = [];
    for (let n = 0; n < 3; n++) {
      const p = POOL[ids.splice(Math.floor(R() * ids.length), 1)[0]], lv = Math.floor(R() * 3);
      list.push({ k: p.k, text: p.t.replace('{g}', p.g[lv]), goal: p.g[lv], reward: p.r[lv], prog: 0, claimed: false });
    }
    M = { date: d, list }; sv('cyber_missions', M);
  }
  if (!M || M.date !== today() || !Array.isArray(M.list)) newMissions();
  window.nearMiss = n => toast(T('NEAR MISS +{n}', { n }));
  function toast(t) {
    const d = document.createElement('div'); d.innerHTML = icon('check', 14) + ' ';  d.appendChild(document.createTextNode(t));
    d.style.cssText = 'position:absolute;top:48px;left:50%;transform:translateX(-50%);z-index:30;background:rgba(5,8,24,.92);border:1px solid #00f5ff;color:#00f5ff;padding:8px 12px;border-radius:10px;font:700 .72rem monospace;max-width:90%;text-align:center;pointer-events:none';
    gc.appendChild(d); setTimeout(() => d.remove(), 2800);
  }
  function bump(k, v, mode) {
    for (const m of M.list) if (m.k === k && m.prog < m.goal) {
      m.prog = Math.min(m.goal, mode === 'max' ? Math.max(m.prog, v) : m.prog + v);
      if (m.prog >= m.goal) { toast(T('Misyon fini: {t}', { t: mText(m) })); sv('cyber_missions', M); refreshBadge(); }
    }
  }
  const ms = document.createElement('div'); ms.id = 'missions-screen'; ms.className = 'screen hidden'; gc.appendChild(ms);
  function renderMissions() {
    ms.innerHTML = '<h1>' + T('MISYON JODI A') + '</h1><p style="color:#ffcc00">' + T('Pyès:') + ' <b>' + totalCoins + '</b></p><div class="ms-list" style="width:100%;max-width:360px"></div><button class="btn btn-secondary ms-back">' + T('Tounen nan Meni') + '</button>';
    const L = ms.querySelector('.ms-list');
    M.list.forEach(m => {
      const done = m.prog >= m.goal, row = document.createElement('div');
      row.className = 'option-box'; row.style.cssText = 'flex-direction:column;align-items:stretch;gap:6px;width:100%';
      row.innerHTML = '<div style="text-align:left;font-size:.8rem">' + mText(m) + '</div><div style="height:6px;background:#1a2140;border-radius:6px;overflow:hidden"><div style="height:100%;width:' + Math.floor(100 * m.prog / m.goal) + '%;background:linear-gradient(90deg,#00f5ff,#ff2d75)"></div></div><div class="ms-r" style="display:flex;justify-content:space-between;align-items:center;font-size:.7rem"><span>' + Math.floor(m.prog) + ' / ' + m.goal + '</span></div>';
      const r = row.querySelector('.ms-r');
      if (m.claimed) r.insertAdjacentHTML('beforeend', '<span style="color:#00ff66">' + icon('check', 13) + ' Rekòlte</span>');
      else if (done) {
        const b = document.createElement('button'); b.className = 'btn'; b.style.cssText = 'padding:4px 10px;font-size:.7rem;min-height:0'; b.textContent = T('Rekòlte +{n}', { n: m.reward });
        b.onclick = () => { totalCoins += m.reward; localStorage.setItem('cyber_total_coins', totalCoins); m.claimed = true; sv('cyber_missions', M); updateMenuCoins(); refreshBadge(); renderMissions(); };
        r.appendChild(b);
      } else r.insertAdjacentHTML('beforeend', '<span style="color:#ffd166">+' + m.reward + ' pyès</span>');
      L.appendChild(row);
    });
    ms.querySelector('.ms-back').onclick = () => { ms.classList.add('hidden'); menu.classList.remove('hidden'); };
  }
  const mb = document.createElement('button'); mb.className = 'btn'; mb.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:8px;'; mb.style.background = 'linear-gradient(135deg,#ffd166,#ff9f1c)';
  mb.onclick = () => { renderMissions(); menu.classList.add('hidden'); ms.classList.remove('hidden'); };
  { const row = document.getElementById('menu-row'); row.insertBefore(mb, row.firstChild); }
  CRLANG.onChange(() => refreshBadge());
  function refreshBadge() { const n = M.list.filter(m => m.prog >= m.goal && !m.claimed).length; mb.innerHTML = icon('target', 18) + ' ' + T('MISYON') + (n ? ' (' + T('{n} pare', { n }) + ')' : ''); }
  refreshBadge();
  document.addEventListener('visibilitychange', () => { if (document.hidden) sv('cyber_missions', M); });

  /* Rekonpans chak jou (seri 7 jou) */
  (function () {
    const d = today(), st = ld('cyber_daily', { last: '', streak: 0 }); if (st.last === d) return;
    const y = new Date(Date.now() - 864e5).toLocaleDateString('en-CA'), streak = st.last === y ? Math.min(7, st.streak + 1) : 1, r = [5, 10, 15, 20, 30, 40, 60][streak - 1];
    const box = document.createElement('div'); box.className = 'screen'; box.style.zIndex = 20;
    box.innerHTML = '<div class="brand-kicker">' + T('REKONPANS CHAK JOU') + '</div><h1>' + T('JOU {n} / 7', { n: streak }) + '</h1><p style="font-size:1.4rem;color:#ffd166">' + T('+{n} pyès', { n: r }) + '</p><p>' + T('Tounen chak jou pou plis. Si w sote yon jou, ou rekòmanse nan jou 1.') + '</p><button class="btn">' + T('REKÒLTE') + '</button>';
    gc.appendChild(box);
    box.querySelector('.btn').onclick = () => { totalCoins += r; localStorage.setItem('cyber_total_coins', totalCoins); sv('cyber_daily', { last: d, streak }); updateMenuCoins(); box.remove(); };
  })();

  /* Nouvo veyikil: Phantom GT ak Bolt X (debloke ak pyès) */
  const CARSVG = '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18 10l-3-4H9L6 10l-2.5 1.1C2.7 11.3 2 12.1 2 13v3c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M5 11h14"/>';
  const MOTOSVG = '<circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="M12 18V6l4 3m-4 5H7l3-6h5"/>';
  const BUGGYSVG = '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M4 13h16M6 13l2-8h8l2 8M12 5v8"/>';
  const VEH = [{ id: 'phantom', name: 'Phantom GT', price: 120, col: '#b46bff', svg: CARSVG }, { id: 'buggy', name: 'Cyber Buggy', price: 180, col: '#ff8c1a', svg: BUGGYSVG }, { id: 'bolt', name: 'Bolt X', price: 250, col: '#ffe14d', svg: MOTOSVG }];
  let unlocked = ld('cyber_unlocked', []);
    const vrow = menu.querySelector('.vehicle-select');
  function refreshCards() { VEH.forEach(v => { const c = document.getElementById('card-' + v.id); if (!c) return; c.classList.toggle('selected', selectedType === v.id); c.querySelector('small').innerHTML = unlocked.includes(v.id) ? '' : icon('lock', 11) + ' ' + v.price; }); }
  VEH.forEach(v => {
    const c = document.createElement('div'); c.className = 'vehicle-card'; c.id = 'card-' + v.id;
    c.innerHTML = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="' + v.col + '" stroke-width="2">' + v.svg + '</svg><h3 style="margin:2px 0;font-size:.7rem">' + v.name + '</h3><small></small>';
    c.onclick = async () => {
      if (!unlocked.includes(v.id)) {
        if (totalCoins < v.price) { await ask(T('Pa gen ase pyès'), T('{v} koute {p} pyès. Ou genyen {c}.', { v: v.name, p: v.price, c: totalCoins }), 'OK'); return; }
        if (!(await ask(T('Achte {v}', { v: v.name }), T('Peye {p} pyès pou debloke veyikil sa a?', { p: v.price }), T('ACHTE'), T('ANILE')))) return;
        totalCoins -= v.price; localStorage.setItem('cyber_total_coins', totalCoins); unlocked.push(v.id); sv('cyber_unlocked', unlocked); updateMenuCoins();
      }
      selectVehicle(v.id);
    };
    vrow.appendChild(c);
  });

  /* ---------- Kontè 3-2-1-GO (jwèt la pa pati vit: ou gen tan pare) ---------- */
  let cdLeft = 0, cdN = 0, cdTimer = 0;
  const cdEl = document.createElement('div'); cdEl.id = 'cd';
  cdEl.style.cssText = 'position:absolute;left:0;right:0;top:30%;z-index:14;pointer-events:none;text-align:center;font:900 5rem monospace;font-style:italic;color:#00f5ff;text-shadow:0 0 22px #00f5ff,0 4px 0 #000;opacity:0;transform:scale(1)';
  gc.appendChild(cdEl);
  function cdShow(t, col) {
    cdEl.textContent = t; cdEl.style.color = col || '#00f5ff'; cdEl.style.textShadow = '0 0 22px ' + (col || '#00f5ff') + ',0 4px 0 #000';
    cdEl.style.transition = 'none'; cdEl.style.opacity = 1; cdEl.style.transform = 'scale(1.35)';
    void cdEl.offsetWidth; cdEl.style.transition = 'transform .7s ease-out, opacity .25s ease .55s'; cdEl.style.transform = 'scale(.85)'; cdEl.style.opacity = 0.0;
  }
  function countdownStep() {
    cdLeft -= 1 / 60; speed = 0;
    const n = Math.ceil(Math.max(cdLeft, 0) / 0.8);
    if (cdLeft <= 0) { cdLeft = 0; cdN = 0; cdShow('GO!', '#55ff55'); tone(880, 0.25, 'square', 0.07, 1320); vib(30); if (window.CRCTRL) CRCTRL.zero(); }
    else if (n !== cdN) { cdN = n; cdShow(String(n), n === 1 ? '#ffd166' : '#00f5ff'); tone(440, 0.14, 'square', 0.06); }
  }

  /* ---------- Tutorial premye kous (7 segonn, pa bloke kontwòl) ---------- */
  function showTutorial() {
    try { if (localStorage.getItem('cyber_tut')) return; localStorage.setItem('cyber_tut', '1'); } catch (e) { return; }
    const ic = id => { const s = document.querySelector('#' + id + ' svg'); return s ? s.outerHTML.replace(/width="\d+" height="\d+"/, 'width="22" height="22"') : ''; };
    const rows = [[ic('btn-left') + ic('btn-right'), T('Goch / Dwat: chwazi liy ou'), '#00f5ff'], [ic('btn-gas'), T('Gaz: akselere'), '#55ff55'], [ic('btn-brake'), T('Fren: ralanti'), '#ff5555'], [ic('nitro-btn'), T('Nitro: vitès ekstra'), '#ff2d75']];
    const box = document.createElement('div');
    box.style.cssText = 'position:absolute;left:50%;top:32%;width:max-content;max-width:88%;transform:translateX(-50%);z-index:15;pointer-events:none;background:rgba(5,5,15,.82);border:1px solid rgba(0,245,255,.35);border-radius:14px;padding:12px 16px;display:flex;flex-direction:column;gap:8px;transition:opacity .6s;font:600 .78rem monospace;color:#e8f0ff;box-shadow:0 0 24px rgba(0,245,255,.2)';
    box.innerHTML = rows.map(r => '<div style="display:flex;align-items:center;gap:10px;color:' + r[2] + '"><span style="display:flex;gap:4px;min-width:52px">' + r[0] + '</span><span style="color:#e8f0ff">' + r[1] + '</span></div>').join('');
    document.getElementById('game-container').appendChild(box);
    setTimeout(() => { box.style.opacity = 0; setTimeout(() => box.remove(), 700); }, 7000);
  }
  const _sv = selectVehicle; selectVehicle = function (t) { _sv(t); refreshCards(); };
  const _sg = startGame;
  startGame = function () {
    _sg();
    cdLeft = 2.4; cdN = 0; if (window.CRCTRL) CRCTRL.zero();
    timeLeft = T0[diff]; nextCp = CPD; timeUp = false; lastTxt = ''; renderTime();
    hudT.style.display = mode === 1 ? 'flex' : 'none';
    sdir = 0;
    if (selectedType === 'phantom') maxSpeed = 330 + speedLevel * 20; else if (selectedType === 'bolt') maxSpeed = 360 + speedLevel * 20; else if (selectedType === 'buggy') maxSpeed = 315 + speedLevel * 20;
    maxSpeed = Math.round(maxSpeed * 0.74);                    // vitès maksimòm pi ba: machin nan rete kontwolab
    if (window.CRPHYS) CRPHYS.reset(selectedType, maxSpeed);   // fizik reyèl: chak veyikil gen pwòp mas, pisans ak bwat vitès li
    showTutorial();
  };
  refreshCards();
})();
