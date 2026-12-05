import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const P = createRequire(import.meta.url)('../physics.js');
const TOP = { moto: 340, machin: 290, truck: 310, phantom: 330, buggy: 315, bolt: 360 };

function run(st, v, frames, throttle, brake, boost = 1, cap) {
  for (let i = 0; i < frames; i++) v = P.step(st, v, throttle, brake, boost, cap);
  return v;
}

for (const [type, base] of Object.entries(TOP)) {
  const vmax = Math.round(base * 0.74);

  test(`${type}: reaches but never exceeds its top speed`, () => {
    const st = P.create(type, vmax);
    const v = run(st, 0, 60 * 40, true, false, 1, vmax);
    assert.ok(v >= vmax * 0.97 && v <= vmax, `top speed ${v}`);
  });

  test(`${type}: 0-100 km/h takes a realistic 2.5-5 s`, () => {
    const st = P.create(type, vmax);
    let v = 0, f = 0;
    while (v < 100 && f < 600) { v = P.step(st, v, true, false, 1, vmax); f++; }
    assert.ok(f / 60 >= 2.5 && f / 60 <= 5, `0-100 in ${(f / 60).toFixed(2)} s`);
  });

  test(`${type}: brakes from top speed within 3-8 s`, () => {
    const st = P.create(type, vmax);
    let v = vmax, f = 0;
    while (v > 0 && f < 900) { v = P.step(st, v, false, true, 1, vmax); f++; }
    assert.ok(f / 60 >= 3 && f / 60 <= 8, `stop in ${(f / 60).toFixed(2)} s`);
  });
}

test('automatic gearbox shifts up through every gear', () => {
  const st = P.create('machin', 215);
  run(st, 0, 60 * 30, true, false, 1, 215);
  assert.equal(st.gear, P.SPECS.machin.gears);
});

test('downshifts after a big speed loss (crash)', () => {
  const st = P.create('machin', 215);
  const v = run(st, 0, 60 * 30, true, false, 1, 215);
  P.step(st, v * 0.2, false, false, 1, 215);
  assert.ok(st.gear <= 2, `gear ${st.gear}`);
});

test('coasting slows the car gradually, slower than braking', () => {
  const a = P.create('machin', 215), b = P.create('machin', 215);
  const coast = run(a, 150, 60, false, false, 1, 215), brake = run(b, 150, 60, false, true, 1, 215);
  assert.ok(coast < 150 && coast > 120, `coast ${coast}`);
  assert.ok(brake < coast - 15, `brake ${brake}`);
});

test('nitro pushes above normal top speed, then speed eases back down', () => {
  const st = P.create('machin', 215);
  let v = run(st, 0, 60 * 30, true, false, 1, 215);
  v = run(st, v, 60 * 4, true, false, 1.31, 215 * 1.31);
  assert.ok(v > 260, `nitro ${v}`);
  const next = P.step(st, v, true, false, 1, 215);
  assert.ok(next < v && next > 215, `eases ${next}`);
});
