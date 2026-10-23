/**
 * Cyber Run Pro: Game loop pro (fixed timestep)
 * ------------------------------------------------
 * - Fizik la kouri a 120 Hz FIKS, kelkeswa ekran an (60 / 90 / 120 / 144 Hz)
 * - Rendu a swiv vites ekran an, ak entepolasyon pou mouvman an rete lis
 * - Pwoteksyon "spiral of death" (si telefon nan lag, jwet la pa jele)
 * - Pause otomatik le moun nan chanje tab / femen ekran telefon nan
 * - FPS counter opsyonel pou debug
 */
export class GameLoop {
  constructor({ update, render, step = 1 / 120, maxFrame = 0.25, onFps = null } = {}) {
    if (typeof update !== 'function' || typeof render !== 'function') {
      throw new Error('GameLoop bezwen update(dt) ak render(alpha)');
    }
    this.update = update;      // update(dt): fizik, kolizyon, AI trafik
    this.render = render;      // render(alpha): desen sou canvas (alpha = 0..1)
    this.step = step;          // dt fiks an segonn
    this.maxFrame = maxFrame;  // pi gwo frame nou aksepte (evite spiral of death)
    this.onFps = onFps;

    this.running = false;
    this.paused = false;
    this.acc = 0;
    this.last = 0;
    this.rafId = 0;
    this._fpsFrames = 0;
    this._fpsTime = 0;

    this._tick = this._tick.bind(this);
    this._onVisibility = this._onVisibility.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.paused = false;
    this.acc = 0;
    this.last = performance.now();
    document.addEventListener('visibilitychange', this._onVisibility);
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    document.removeEventListener('visibilitychange', this._onVisibility);
  }

  pause()  { this.paused = true; }
  resume() {
    if (!this.paused) return;
    this.paused = false;
    this.last = performance.now(); // pa kite tan pause la antre nan fizik la
    this.acc = 0;
  }
  toggle() { this.paused ? this.resume() : this.pause(); }

  _onVisibility() {
    if (document.hidden) {
      this._autoPaused = !this.paused;
      this.pause();
    } else if (this._autoPaused) {
      // Kite jwe a rekomanse ak bouton Pause la si ou prefere: retire liy sa a
      this._autoPaused = false;
      this.resume();
    }
  }

  _tick(now) {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this._tick);

    let frame = (now - this.last) / 1000;
    this.last = now;
    if (frame > this.maxFrame) frame = this.maxFrame;

    if (!this.paused) {
      this.acc += frame;
      while (this.acc >= this.step) {
        this.update(this.step);
        this.acc -= this.step;
      }
    }

    this.render(this.paused ? 1 : this.acc / this.step);

    if (this.onFps) {
      this._fpsFrames++;
      this._fpsTime += frame;
      if (this._fpsTime >= 0.5) {
        this.onFps(Math.round(this._fpsFrames / this._fpsTime));
        this._fpsFrames = 0;
        this._fpsTime = 0;
      }
    }
  }
}

/** Ti zouti pou entepolasyon: lerp(prev, curr, alpha) */
export const lerp = (a, b, t) => a + (b - a) * t;

/* =========================================================
   EGZANP ENTEGRASYON (adapte non varyab yo ak pa w yo)
   =========================================================

import { GameLoop, lerp } from './js/game-loop.js';

const player = { x: 0, prevX: 0, speed: 0, z: 0, prevZ: 0 };

function update(dt) {
  // 1. Sove pozisyon anvan pou entepolasyon
  player.prevX = player.x;
  player.prevZ = player.z;

  // 2. Fizik: TOUJOU miltipliye pa dt (pa janm itilize "+5 pa frame")
  if (input.gas)   player.speed += ACCEL * (1 - player.speed / MAX_SPEED) * dt;
  if (input.brake) player.speed -= BRAKE * dt;
  player.speed -= DRAG * player.speed * dt;
  player.z += player.speed * dt;

  const steer = (input.right - input.left);
  player.x += steer * STEER_SPEED * (player.speed / MAX_SPEED) * dt;
  player.x -= currentCurve() * player.speed * CENTRIFUGAL * dt; // vira yo pouse ou deyo

  updateTraffic(dt);
  checkCollisions();
}

function render(alpha) {
  const x = lerp(player.prevX, player.x, alpha);
  const z = lerp(player.prevZ, player.z, alpha);
  drawRoad(z);
  drawTraffic(alpha);
  drawPlayer(x);
  drawHud();
}

const loop = new GameLoop({
  update,
  render,
  onFps: fps => (document.getElementById('fps').textContent = fps + ' FPS'),
});

startBtn.onclick = () => loop.start();
pauseBtn.onclick = () => loop.toggle();
// Le jwe a kraze: loop.pause(); montre ekran game over

*/