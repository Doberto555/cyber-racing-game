import * as THREE from 'three';
import { TRAFFIC_LANE_CENTERS, chooseTrafficLane, isTrafficLaneSafe, collisionSeverity } from './traffic-ai.js';

const stage = document.querySelector('#stage');
const speedEl = document.querySelector('#speed');
const statusEl = document.querySelector('#status');
const distanceEl = document.querySelector('#distance');
const bestDistanceEl = document.querySelector('#best-distance');
const impactFlash = document.querySelector('#impact-flash');
const nitroValueEl = document.querySelector('#nitro-value');
const nitroFillEl = document.querySelector('#nitro-fill');
const intro = document.querySelector('#intro');
const toast = document.querySelector('#toast');

const scene = new THREE.Scene();
scene.background = new THREE.Color('#07091b');
scene.fog = new THREE.Fog('#07091b', 35, 190);

const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 260);
camera.position.set(0, 5.2, 10.5);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  intro.querySelector('p').textContent = 'Navigatè sa a pa t kapab aktive WebGL. Eseye yon navigatè ajou ki sipòte akselerasyon grafik.';
  throw error;
}
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
// Adapt rendering resolution to device capacity and observed frame rate.
const touchGraphics = window.matchMedia?.('(pointer: coarse)').matches ?? false;
const devicePixelRatio = Math.max(1, window.devicePixelRatio || 1);
const maxRenderPixelRatio = Math.min(devicePixelRatio, touchGraphics ? 1.25 : 1.5);
const minRenderPixelRatio = Math.min(maxRenderPixelRatio, touchGraphics ? 0.75 : 1);
let renderPixelRatio = maxRenderPixelRatio;
let previousFrameTime = null;
let sampledFrameTime = 0;
let sampledFrameCount = 0;
let graphicsReady = true;
renderer.setPixelRatio(renderPixelRatio);

function adaptRenderResolution(now) {
  if (!state.running || !graphicsReady || document.hidden) {
    previousFrameTime = null;
    sampledFrameTime = 0;
    sampledFrameCount = 0;
    return;
  }
  if (previousFrameTime === null) { previousFrameTime = now; return; }
  const elapsed = now - previousFrameTime;
  previousFrameTime = now;
  // Ignore time spent in suspended background tabs or debugger pauses.
  if (elapsed <= 0 || elapsed > 250) return;
  sampledFrameTime += elapsed;
  sampledFrameCount++;
  if (sampledFrameTime < 4000) return;
  const fps = sampledFrameCount * 1000 / sampledFrameTime;
  sampledFrameTime = 0;
  sampledFrameCount = 0;
  const next = fps < 44
    ? Math.max(minRenderPixelRatio, renderPixelRatio - 0.125)
    : fps > 57
      ? Math.min(maxRenderPixelRatio, renderPixelRatio + 0.0625)
      : renderPixelRatio;
  if (Math.abs(next - renderPixelRatio) > 0.001) {
    renderPixelRatio = next;
    renderer.setPixelRatio(renderPixelRatio);
  }
}
stage.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x9bbcff, 0x171020, 2.1));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
keyLight.position.set(-4, 12, 7);
scene.add(keyLight);

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .52, metalness: .25, ...extra });
const roadMat = mat('#171b2c', { roughness: .9, metalness: .08 });
const cyanMat = mat('#37f5ff', { emissive: '#00b8cc', emissiveIntensity: 1.8, metalness: .4 });
const pinkMat = mat('#ff367d', { emissive: '#a4003e', emissiveIntensity: 1.6 });
const whiteMat = mat('#e8f4ff', { emissive: '#708cff', emissiveIntensity: .25 });
const darkMat = mat('#080b15', { metalness: .72, roughness: .3 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), mat('#080d1a'));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -.12;
scene.add(ground);

// Road segments are recycled to keep the scene light on phones.
const road = new THREE.Group();
scene.add(road);
const segmentLength = 12;
const segmentCount = 24;
const segments = [];
for (let i = 0; i < segmentCount; i++) {
  const z = -i * segmentLength;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(12, .12, segmentLength + .05), roadMat);
  slab.position.set(0, 0, z);
  road.add(slab);
  for (const x of [-6.08, 6.08]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(.09, .12, segmentLength), x < 0 ? cyanMat : pinkMat);
    rail.position.set(x, .12, z);
    road.add(rail);
  }
  const dash = new THREE.Mesh(new THREE.BoxGeometry(.12, .025, 3.1), whiteMat);
  dash.position.set(0, .075, z);
  road.add(dash);
  segments.push({ slab, z });
}

// Recycled skyline groups create a sense of forward movement without per-frame allocations.
const buildingMats = [mat('#151337'), mat('#101d35'), mat('#24132e')];
const scenery = [];
for (const side of [-1, 1]) {
  for (let i = 0; i < 42; i++) {
    const h = 3 + ((i * 17) % 13);
    const w = 2.2 + ((i * 7) % 4) * .35;
    const group = new THREE.Group();
    group.position.set(side * (10 + ((i * 13) % 15)), 0, -i * 8 - 4);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.4), buildingMats[i % buildingMats.length]);
    mesh.position.set(0, h / 2 - .1, 0);
    group.add(mesh);
    if (i % 3 === 0) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(.055, h * .68, .035), i % 2 ? cyanMat : pinkMat);
      strip.position.set(-side * w * .28, h * .48, 1.22);
      group.add(strip);
    }
    scene.add(group);
    scenery.push(group);
  }
}

function makeCar() {
  const car = new THREE.Group();
  const wheels = [];
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.65, .48, 3.2), mat('#d91568', { metalness: .72, roughness: .24 }));
  body.position.y = .72; car.add(body);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.45, .22, .8), mat('#ff4b96', { metalness: .65 }));
  nose.position.set(0, .82, -1.25); car.add(nose);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.08, .48, 1.35), mat('#071a30', { metalness: .55, roughness: .16, emissive: '#071a30' }));
  cabin.position.set(0, 1.12, .05); car.add(cabin);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.0, .28, .035), cyanMat);
  windshield.position.set(0, 1.18, -.64); windshield.rotation.x = -.2; car.add(windshield);
  for (const x of [-.64, .64]) {
    for (const z of [-1.03, 1.05]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .2, 12), darkMat);
      wheel.rotation.z = Math.PI / 2; wheel.position.set(x, .42, z); car.add(wheel); wheels.push(wheel);
    }
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(.34, .12, .045), whiteMat);
    lamp.position.set(x * .78, .72, -1.62); car.add(lamp);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(.34, .11, .04), pinkMat);
    tail.position.set(x * .78, .72, 1.62); car.add(tail);
  }
  const glow = new THREE.PointLight(0x00dfff, 3.2, 8);
  glow.position.set(0, .3, .2); car.add(glow);
  car.userData.wheels = wheels;
  return car;
}
const car = makeCar();
car.position.set(0, 0, 3);
scene.add(car);

// Traffic AI: three lanes, smooth lane changes, safe spacing and pooled vehicles.
const traffic = [];
const trafficColors = ['#294e91', '#a12255', '#287b78', '#8051a8', '#9a6429', '#35618a'];
function makeTrafficVehicle(index) {
  const vehicle = new THREE.Group();
  const paint = mat(trafficColors[index % trafficColors.length], { metalness: .58, roughness: .3 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.48, .52, 2.85), paint);
  body.position.y = .58;
  vehicle.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.12, .48, 1.35), mat('#09172a', { metalness: .62, roughness: .18 }));
  cabin.position.set(0, .98, .05);
  vehicle.add(cabin);
  for (const x of [-.48, .48]) {
    const headlamp = new THREE.Mesh(new THREE.BoxGeometry(.25, .1, .045), whiteMat);
    headlamp.position.set(x, .62, -1.44);
    vehicle.add(headlamp);
    const tailLamp = new THREE.Mesh(new THREE.BoxGeometry(.25, .12, .05), pinkMat);
    tailLamp.position.set(x, .62, 1.44);
    vehicle.add(tailLamp);
  }
  vehicle.userData.laneIndex = index % TRAFFIC_LANE_CENTERS.length;
  vehicle.userData.targetLaneIndex = vehicle.userData.laneIndex;
  vehicle.userData.cruiseSpeed = .24 + (index % 4) * .075;
  vehicle.userData.laneChangeCooldown = 1.5 + index * .7;
  vehicle.userData.changeSpeed = 1.15 + (index % 3) * .18;
  return vehicle;
}
for (let i = 0; i < 6; i++) {
  const vehicle = makeTrafficVehicle(i);
  vehicle.position.set(TRAFFIC_LANE_CENTERS[vehicle.userData.laneIndex], 0, -34 - i * 28);
  scene.add(vehicle);
  traffic.push(vehicle);
}

const BEST_DISTANCE_KEY = 'cyberRunPro.bestDistance.v1';
function readBestDistance() {
  try {
    const saved = Number(window.localStorage.getItem(BEST_DISTANCE_KEY));
    return Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
  } catch {
    return 0;
  }
}
function saveBestDistance(value) {
  try {
    window.localStorage.setItem(BEST_DISTANCE_KEY, String(Math.floor(value)));
    return true;
  } catch {
    // Some browsers disable storage; gameplay must still continue.
    return false;
  }
}
const state = { running: false, steer: 0, lateralVelocity: 0, speed: 0, nitro: 100, distance: 0, bestDistance: readBestDistance(), gas: false, brake: false, nitroOn: false, drifting: false, crashCooldown: 0 };
bestDistanceEl.textContent = String(state.bestDistance);
let lastSavedBestDistance = state.bestDistance;
let saveElapsed = 0;
function persistBestDistance() {
  const best = Math.floor(state.bestDistance);
  if (best > lastSavedBestDistance && saveBestDistance(best)) {
    lastSavedBestDistance = best;
  }
}
window.addEventListener('pagehide', persistBestDistance);
let impactTimer = null;
function flashImpact() {
  impactFlash.classList.add('active');
  if (impactTimer !== null) window.clearTimeout(impactTimer);
  impactTimer = window.setTimeout(() => {
    impactFlash.classList.remove('active');
    impactTimer = null;
  }, 140);
}
const keys = new Set();
let toastTimer = null;
let toastVisible = false;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function bindHold(id, down, up = () => {}) {
  const el = document.getElementById(id);
  const start = e => { e.preventDefault(); if (el.setPointerCapture && e.pointerId !== undefined) el.setPointerCapture(e.pointerId); down(); el.classList.add('active'); };
  const end = e => { if (e) e.preventDefault(); up(); el.classList.remove('active'); };
  el.addEventListener('pointerdown', start);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(type => el.addEventListener(type, end));
}
bindHold('left', () => state.steer = -1, () => { if (!keys.has('ArrowLeft') && !keys.has('a')) state.steer = 0; });
bindHold('right', () => state.steer = 1, () => { if (!keys.has('ArrowRight') && !keys.has('d')) state.steer = 0; });
bindHold('gas', () => state.gas = true, () => state.gas = false);
bindHold('brake', () => state.brake = true, () => state.brake = false);
bindHold('nitro', () => state.nitroOn = true, () => state.nitroOn = false);
bindHold('drift', () => state.drifting = true, () => state.drifting = false);

window.addEventListener('keydown', e => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','w','a','s','d','Shift'].includes(key)) e.preventDefault();
  keys.add(key);
  if (key === ' ' ) state.nitroOn = true;
  if (key === 'Shift') state.drifting = true;
  syncKeys();
});
window.addEventListener('keyup', e => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  keys.delete(key);
  if (key === ' ') state.nitroOn = false;
  if (key === 'Shift') state.drifting = false;
  syncKeys();
});
function syncKeys() {
  if (keys.has('ArrowLeft') || keys.has('a')) state.steer = -1;
  else if (keys.has('ArrowRight') || keys.has('d')) state.steer = 1;
  else state.steer = 0;
  state.gas = keys.has('ArrowUp') || keys.has('w');
  state.brake = keys.has('ArrowDown') || keys.has('s');
}
const startButton = document.getElementById('start');
startButton.addEventListener('click', () => {
  if (!graphicsReady) return;
  state.running = true; intro.hidden = true; statusEl.textContent = 'RACING';
});
document.getElementById('pause').addEventListener('click', () => {
  if (!graphicsReady) return;
  state.running = !state.running;
  if (!state.running) persistBestDistance();
  statusEl.textContent = state.running ? 'RACING' : 'PAUSED';
  document.getElementById('pause').textContent = state.running ? 'PAZ' : 'REPRANN';
});
function showToast(text) {
  if (toastVisible) return;
  toastVisible = true;
  toast.textContent = text;
  toast.style.opacity = '1';
  toastTimer = window.setTimeout(() => {
    toast.style.opacity = '0';
    toastVisible = false;
    toastTimer = null;
  }, 900);
}
function pauseSafely() {
  state.running = false;
  state.gas = false;
  state.brake = false;
  state.nitroOn = false;
  state.drifting = false;
  state.steer = 0;
  state.lateralVelocity = 0;
  keys.clear();
  statusEl.textContent = 'PAUSED';
  persistBestDistance();
}
window.addEventListener('blur', pauseSafely);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseSafely();
});

// Do not automatically resume the race after WebGL context restoration.
renderer.domElement.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  graphicsReady = false;
  pauseSafely();
  statusEl.textContent = 'GRAPHICS INTERRUPTED';
  startButton.disabled = true;
  intro.hidden = false;
  intro.querySelector('h1').textContent = 'GRAFIK YO KANPE';
  intro.querySelector('p').textContent = 'Navigatè a pèdi koneksyon grafik la. Jwèt la ap rete an poz jiskaske WebGL retabli.';
});
renderer.domElement.addEventListener('webglcontextrestored', () => {
  graphicsReady = true;
  renderer.setPixelRatio(renderPixelRatio);
  resize();
  startButton.disabled = false;
  statusEl.textContent = 'READY TO RACE';
  intro.querySelector('h1').textContent = '3D RACING LAB';
  intro.querySelector('p').textContent = 'Grafik yo retabli. Peze KÒMANSE KOUS LA pou reprann.';
});

function resize() {
  const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = w < h ? 72 : 62; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  adaptRenderResolution(performance.now());
  const dt = Math.min(clock.getDelta(), .04);
  if (state.running) {
    const target = state.brake ? 0.08 : state.gas ? (state.nitroOn && state.nitro > 0 ? .98 : .68) : .32;
    state.speed = THREE.MathUtils.damp(state.speed, target, state.brake ? 5 : 1.7, dt);
    if (state.nitroOn && state.nitro > 0 && state.gas) state.nitro = Math.max(0, state.nitro - 28 * dt);
    else state.nitro = Math.min(100, state.nitro + 5 * dt);
    const boost = state.nitroOn && state.gas && state.nitro > 0;
    const travel = (12 + state.speed * 48 + (boost ? 23 : 0)) * dt;
    state.distance += travel * 1.8;
    for (const building of scenery) {
      building.position.z += travel * .42;
      if (building.position.z > 12) building.position.z -= 42 * 8;
    }
    state.crashCooldown = Math.max(0, state.crashCooldown - dt);
    for (const seg of segments) {
      seg.slab.position.z += travel;
      if (seg.slab.position.z > 12) seg.slab.position.z -= segmentLength * segmentCount;
    }
    // Keep road edge and lane marks in sync with their segment positions.
    road.children.forEach((obj, idx) => {
      const segIndex = Math.floor(idx / 4);
      if (idx % 4 === 1 || idx % 4 === 2 || idx % 4 === 3) {
        const base = segments[segIndex];
        if (base) obj.position.z = base.slab.position.z;
      }
    });
    // Smooth lateral acceleration gives steering a little weight instead of instant side-sliding.
    const steeringTarget = state.steer * (2.2 + state.speed * 3.2) * (state.drifting ? 1.28 : 1);
    // Drift lowers rear grip: the car keeps some lateral momentum after the steering input.
    const grip = state.drifting && Math.abs(state.steer) > .05 ? 2.35 : (state.steer === 0 ? 4.8 : 6.5);
    state.lateralVelocity = THREE.MathUtils.damp(state.lateralVelocity, steeringTarget, grip, dt);
    car.position.x = clamp(car.position.x + state.lateralVelocity * dt, -4.25, 4.25);
    if (Math.abs(car.position.x) >= 4.24) state.lateralVelocity = 0;
    // Bank and yaw follow actual lateral movement for more convincing turns.
    const driftYaw = state.drifting ? state.steer * .38 : 0;
    const turnAmount = clamp(state.lateralVelocity / 6.5 + driftYaw, -1, 1);
    car.rotation.z = THREE.MathUtils.damp(car.rotation.z, -turnAmount * (state.drifting ? .25 : .18), 5.5, dt);
    car.rotation.y = THREE.MathUtils.damp(car.rotation.y, -turnAmount * (state.drifting ? .14 : .07), 4.5, dt);
    // The road edge is slower and less forgiving than the center lane.
    if (Math.abs(car.position.x) > 3.55) {
      state.speed = Math.min(state.speed, .38);
    }
    // Rotate the wheel meshes with forward travel to make motion feel less static.
    for (const wheel of car.userData.wheels) wheel.rotation.x -= travel * .7;
    traffic.forEach((v, i) => {
      const data = v.userData;
      data.laneChangeCooldown -= dt;
      if (data.laneChangeCooldown <= 0) {
        const nextLane = chooseTrafficLane(v, traffic, Math.random, {
          playerX: car.position.x,
          playerZ: car.position.z,
          minGap: 20,
          playerClearance: 25
        });
        if (nextLane !== data.laneIndex) {
          data.targetLaneIndex = nextLane;
          data.laneChangeCooldown = 3.2 + Math.random() * 2.4;
        } else {
          data.laneChangeCooldown = 1.1 + Math.random() * 1.2;
        }
      }

      const targetX = TRAFFIC_LANE_CENTERS[data.targetLaneIndex];
      v.position.x = THREE.MathUtils.damp(v.position.x, targetX, data.changeSpeed, dt);
      if (Math.abs(v.position.x - targetX) < .08) data.laneIndex = data.targetLaneIndex;

      const trafficPace = .62 + data.cruiseSpeed * .42;
      v.position.z += travel * trafficPace;

      if (v.position.z > 10) {
        const availableLanes = TRAFFIC_LANE_CENTERS
          .map((_, lane) => lane)
          .filter(lane => isTrafficLaneSafe(v, lane, traffic, {
            playerX: car.position.x,
            playerZ: car.position.z,
            minGap: 24,
            playerClearance: 30
          }));
        const lane = availableLanes.length
          ? availableLanes[Math.floor(Math.random() * availableLanes.length)]
          : data.laneIndex;
        data.laneIndex = lane;
        data.targetLaneIndex = lane;
        data.cruiseSpeed = .24 + Math.random() * .3;
        data.laneChangeCooldown = 1.5 + Math.random() * 2;
        v.position.x = TRAFFIC_LANE_CENTERS[lane];
        v.position.z = -145 - i * 23;
      }

      // Collision response scales with closing speed and nudges the player away.
      if (state.crashCooldown === 0 &&
          Math.abs(v.position.z - car.position.z) < 2.65 &&
          Math.abs(v.position.x - car.position.x) < 1.55) {
        const severity = collisionSeverity(state.speed, data.cruiseSpeed * trafficPace);
        state.speed = Math.max(.08, state.speed - (.12 + severity * .42));
        state.distance = Math.max(0, state.distance - (8 + Math.round(severity * 22)));
        state.lateralVelocity += car.position.x <= v.position.x ? -1.8 * severity : 1.8 * severity;
        state.lateralVelocity = clamp(state.lateralVelocity, -7, 7);
        flashImpact();
        state.crashCooldown = 1.05;
        data.laneIndex = (data.laneIndex + 1) % TRAFFIC_LANE_CENTERS.length;
        data.targetLaneIndex = data.laneIndex;
        v.position.x = TRAFFIC_LANE_CENTERS[data.laneIndex];
        v.position.z = -115 - i * 21;
        showToast(severity > .65 ? 'HEAVY IMPACT!' : 'COLLISION! KEEP DISTANCE');
      }
    });
    camera.position.x = THREE.MathUtils.damp(camera.position.x, car.position.x * .38, 3, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 5.1 + state.speed * .25, 2, dt);
    camera.lookAt(car.position.x * .24, .7, -7);
    if (boost) showToast('NITRO ACTIVE');
    statusEl.textContent = state.drifting && Math.abs(state.steer) > .1 ? 'DRIFTING' : 'RACING';
    speedEl.textContent = String(Math.round(state.speed * 245)).padStart(3, '0');
    distanceEl.textContent = String(Math.floor(state.distance));
    const wholeDistance = Math.floor(state.distance);
    if (wholeDistance > state.bestDistance) {
      state.bestDistance = wholeDistance;
      bestDistanceEl.textContent = String(state.bestDistance);
    }
    // Avoid synchronous storage writes on nearly every animation frame.
    saveElapsed += dt;
    if (saveElapsed >= 4) {
      saveElapsed = 0;
      persistBestDistance();
    }
    nitroValueEl.textContent = String(Math.round(state.nitro));
    nitroFillEl.style.width = state.nitro + '%';
  }
  renderer.render(scene, camera);
});
