import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../game-loop.js', import.meta.url), 'utf8');
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const { GameLoop, lerp } = await import(moduleUrl);

test('lerp interpolates between two values', () => {
  assert.equal(lerp(10, 20, 0), 10);
  assert.equal(lerp(10, 20, 0.5), 15);
  assert.equal(lerp(10, 20, 1), 20);
});

test('GameLoop rejects missing update or render callbacks', () => {
  assert.throws(() => new GameLoop({ render() {} }), /update\(dt\) ak render\(alpha\)/);
  assert.throws(() => new GameLoop({ update() {} }), /update\(dt\) ak render\(alpha\)/);
});

test('GameLoop uses fixed updates, pauses safely, resumes, and cleans up', () => {
  const originals = new Map();
  const replaceGlobal = (name, value) => {
    originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, {
      configurable: true,
      writable: true,
      value
    });
  };
  const restoreGlobals = () => {
    for (const [name, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  };

  let now = 1000;
  let nextFrameId = 1;
  const frames = new Map();
  const cancelled = [];
  const listeners = new Map();
  const fakeDocument = {
    hidden: false,
    addEventListener(name, callback) { listeners.set(name, callback); },
    removeEventListener(name) { listeners.delete(name); }
  };

  replaceGlobal('performance', { now: () => now });
  replaceGlobal('requestAnimationFrame', callback => {
    const id = nextFrameId++;
    frames.set(id, callback);
    return id;
  });
  replaceGlobal('cancelAnimationFrame', id => {
    cancelled.push(id);
    frames.delete(id);
  });
  replaceGlobal('document', fakeDocument);

  try {
    let updates = 0;
    const rendered = [];
    const loop = new GameLoop({
      step: 0.01,
      update: dt => {
        assert.equal(dt, 0.01);
        updates++;
      },
      render: alpha => rendered.push(alpha)
    });

    loop.start();
    assert.equal(loop.running, true);
    assert.equal(listeners.has('visibilitychange'), true);

    const first = frames.entries().next().value;
    frames.delete(first[0]);
    now = 1025;
    first[1](now);
    assert.equal(updates, 2);
    assert.ok(Math.abs(rendered.at(-1) - 0.5) < 1e-9);

    loop.pause();
    const second = frames.entries().next().value;
    frames.delete(second[0]);
    now = 1125;
    second[1](now);
    assert.equal(updates, 2);
    assert.equal(rendered.at(-1), 1);

    loop.resume();
    const third = frames.entries().next().value;
    frames.delete(third[0]);
    now = 1135;
    third[1](now);
    assert.equal(updates, 3);

    loop.stop();
    assert.equal(loop.running, false);
    assert.equal(listeners.has('visibilitychange'), false);
    assert.ok(cancelled.length > 0);
  } finally {
    restoreGlobals();
  }
});
