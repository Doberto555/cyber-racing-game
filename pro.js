/* Cyber Run Pro — pro.js : chaje APRÈ script prensipal la (</body>) */
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const vib = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  let autoOn = (localStorage.getItem('cyber_auto') ?? ('ontouchstart' in window ? '1' : '0')) === '1';
  let tiltOn = localStorage.getItem('cyber_tilt') === '1';
  let tilt = 0, lean = 0, shakeAmt = 0, sceneDone = false;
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

  /* ---------- Dekò bò wout + liy liy ---------- */
  function scenery() {
    const W = canvas.width, H = canvas.height, cd = 0.84, cy = 1250;
    const base = Math.floor(distance / segLength) % segments.length, bp = (distance % segLength) / segLength;
    let maxY = H, x = 0, dx = 0; const pts = [];
    for (let n = 0; n < drawDistance; n++) {
      const i = (base + n) % segments.length, s = segments[i];
      const cx = -playerX * roadWidth - x, cz = base * segLength + (n === 0 ? bp * segLength : 0);
      const z1 = s.p1.world.z - cz; if (z1 <= 0) continue;
      const z2 = segments[(i + 1) % segments.length].p1.world.z - cz; if (z2 <= 0) continue;
      const k1 = cd / z1, k2 = cd / z2;
      const x1 = W / 2 + k1 * cx * W / 2, y1 = H / 2 + k1 * cy * H / 2, w1 = k1 * roadWidth * W / 2;
      const x2 = W / 2 + k2 * (-playerX * roadWidth - (x + s.curve)) * W / 2, y2 = H / 2 + k2 * cy * H / 2, w2 = k2 * roadWidth * W / 2;
      x += dx; dx += s.curve;
      if (y1 >= maxY) continue; maxY = y1;
      pts.push({ i, x1, y1, w1, x2, y2, w2, k1 });
    }
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.6)';
    for (const p of pts) {
      if (Math.floor(p.i / 3) % 2) continue;
      ctx.lineWidth = Math.max(1, p.k1 * 40 * W / 2);
      for (const f of [-0.34, 0.34]) { ctx.beginPath(); ctx.moveTo(p.x1 + p.w1 * f, p.y1); ctx.lineTo(p.x2 + p.w2 * f, p.y2); ctx.stroke(); }
    }
    for (let j = pts.length - 1; j >= 0; j--) {
      const p = pts[j]; if (p.i % 6) continue;
      for (const side of [-1, 1]) {
        const sx = p.x1 + side * p.w1 * 1.3, h = p.k1 * 1500 * W / 2, bw = Math.max(1, p.k1 * 70 * W / 2), top = p.y1 - h;
        if (currentEnv === 'cyberpunk') {
          const c = (p.i / 6 + (side > 0 ? 1 : 0)) % 2 ? '#ff2d75' : '#00f5ff';
          ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 6;
          ctx.fillRect(sx - bw / 2, top, bw, h);
          ctx.beginPath(); ctx.arc(sx, top, bw * 1.6, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
        } else if (currentEnv === 'desert') {
          ctx.fillStyle = '#3d8b3d';
          ctx.fillRect(sx - bw, top, bw * 2, h);
          ctx.fillRect(sx - bw * 3, top + h * .3, bw * 2, bw); ctx.fillRect(sx - bw * 3, top + h * .1, bw, h * .22);
          ctx.fillRect(sx + bw, top + h * .45, bw * 2, bw); ctx.fillRect(sx + bw * 2, top + h * .25, bw, h * .22);
        } else {
          ctx.fillStyle = '#4a3320'; ctx.fillRect(sx - bw / 2, p.y1 - h * .2, bw, h * .2);
          ctx.fillStyle = '#e8f2ff';
          ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(sx - h * .18, p.y1 - h * .15); ctx.lineTo(sx + h * .18, p.y1 - h * .15); ctx.closePath(); ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  /* ---------- Hook veyikil: dekò dabò, lonbraj + enklinezon jwè a ---------- */
  const _dv = drawDetailedVehicle;
  drawDetailedVehicle = function (c, x, y, w, h, type, color, isPlayer) {
    if (!sceneDone) { sceneDone = true; scenery(); }
    if (!isPlayer) return _dv(c, x, y, w, h, type, color, false);
    c.save();
    c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(x, y + h / 2, w * 0.62, h * 0.14, 0, 0, 7); c.fill();
    c.translate(x, y + h / 2); c.rotate(lean * 0.2); c.translate(-x, -(y + h / 2));
    _dv(c, x, y, w, h, type, color, true);
    c.restore();
  };

  /* ---------- Hook render: shake + vignette vitès ---------- */
  const _render = render;
  render = function () {
    sceneDone = false; ctx.save();
    if (gameState === 'PLAYING') {
      const a = (isNitroActive ? 3 : 0) + (speed / maxSpeed > 0.85 ? 1 : 0) + shakeAmt;
      if (a) ctx.translate((Math.random() - 0.5) * a, (Math.random() - 0.5) * a);
      shakeAmt = 0;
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
  const _update = update;
  update = function () {
    const playing = gameState === 'PLAYING';
    fr++; if (!playing) engineMute();
    const g = keys.gas, l = keys.left, r = keys.right;
    if (playing) { if (autoOn && !keys.brake) keys.gas = true; if (tiltOn) keys.left = keys.right = false; }
    _update();
    keys.gas = g; keys.left = l; keys.right = r;
    if (playing && gameState === 'PLAYING') {
      const seg = segments[Math.floor(distance / segLength) % segments.length];
      playerX += seg.curve * (speed / maxSpeed) * 0.005;           // fòs santrifij nan viraj
      if (tiltOn) playerX += tilt * 0.05;
      playerX = clamp(playerX, -1.85, 1.85);
      if (Math.abs(playerX) > 1.05) { speed *= 0.985; shakeAmt = 2; } // deyò wout = ralanti
      if (keys.brake && speed > 150 && fr % 6 === 0) noise(0.1, 0.04);
      if (Math.abs(lean) > 0.7 && speed / maxSpeed > 0.6 && fr % 9 === 0) noise(0.07, 0.03);
      if (Math.abs(playerX) > 1.05 && fr % 4 === 0) noise(0.08, 0.05);
      const dir = tiltOn ? tilt : (r ? 1 : 0) - (l ? 1 : 0);
      lean += (dir - lean) * 0.2;
    } else lean *= 0.8;
    if (playing && prev.playing) {
      if (sessionCoins > prev.coins) { tone(1200, 0.09, 'square', 0.05, 1800); vib(8); }
      if ((hasShield && !prev.shield) || nitro > prev.nitro + 20) { tone(500, 0.18, 'triangle', 0.08, 1000); vib(15); }
      if (!hasShield && prev.shield) { noise(0.2, 0.12); tone(300, 0.2, 'sawtooth', 0.06, 80); vib(40); }
      if (isNitroActive && !prev.nit) noise(0.35, 0.07);
      if (gameLevel > prev.lvl) [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.15, 'square', 0.05), i * 110));
      if (gameState === 'GAMEOVER') { noise(0.7, 0.25); tone(140, 0.6, 'sawtooth', 0.1, 30); vib([90, 40, 160]); }
      else if (prev.speed > 100 && speed < prev.speed * 0.4) { noise(0.25, 0.15); vib(60); shakeAmt = 8; }
    }
    prev = { playing, coins: sessionCoins, shield: hasShield, nitro, lvl: gameLevel, nit: isNitroActive, speed };
  };

  /* ---------- Opsyon nan meni + lòt ---------- */
  window.addEventListener('deviceorientation', e => { tilt = clamp((e.gamma || 0) / 25, -1, 1); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && gameState === 'PLAYING') pauseGame(); });
  const st = document.createElement('style');
  st.textContent = 'html,body{overscroll-behavior:none}.pro-t{background:#070714;color:#00f5ff;border:1px solid #00f5ff;border-radius:6px;padding:4px 12px;font:700 .8rem monospace}.pro-t.off{color:#667;border-color:#445}';
  document.head.appendChild(st);
  const menu = document.getElementById('menu-screen'), anchor = menu.querySelector('.btn');
  function toggle(label, key, get, set) {
    const b = document.createElement('div'); b.className = 'option-box';
    b.innerHTML = '<span>' + label + '</span><button class="pro-t"></button>';
    const bt = b.querySelector('button');
    const paint = () => { bt.textContent = get() ? 'WI' : 'NON'; bt.classList.toggle('off', !get()); };
    bt.onclick = async () => { await set(!get()); localStorage.setItem(key, get() ? '1' : '0'); paint(); };
    paint(); menu.insertBefore(b, anchor);
  }
  toggle('Gaz otomatik', 'cyber_auto', () => autoOn, v => { autoOn = v; });
  toggle('Kontwòl enklinezon', 'cyber_tilt', () => tiltOn, async v => {
    if (v && window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) {
      try { if ((await DeviceOrientationEvent.requestPermission()) !== 'granted') return; } catch (e) { return; }
    }
    tiltOn = v;
  });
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
    const m = selectedType === 'moto' ? 1.9 : selectedType === 'truck' ? 0.6 : 1, r = clamp(spd / maxSpeed, 0, 1.4);
    const base = (40 + spd * 0.55) * m * (nit ? 1.25 : 1), t = audioCtx.currentTime;
    engineOsc.type = selectedType === 'moto' ? 'square' : 'triangle';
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
  gameOver = function () { if (gameState === 'PLAYING') sessionCoins = Math.round(sessionCoins * MUL[diff]); _go(); };
  const dbox = document.createElement('div'); dbox.className = 'option-box';
  dbox.innerHTML = '<span>Difikilte:</span><select>' + NAMES.map((n, i) => '<option value="' + i + '">' + n + '</option>').join('') + '</select>';
  const dsel = dbox.querySelector('select'); dsel.value = String(diff);
  dsel.onchange = () => { diff = +dsel.value; localStorage.setItem('cyber_diff', diff); };
  menu.insertBefore(dbox, anchor);
})();
