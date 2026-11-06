import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRAFFIC_LANE_CENTERS,
  isTrafficLaneSafe,
  chooseTrafficLane,
  collisionSeverity,
} from '../traffic-ai.js';

function vehicle(laneIndex, z) {
  return { position: { x: TRAFFIC_LANE_CENTERS[laneIndex], z }, userData: { laneIndex, targetLaneIndex: laneIndex } };
}

test('defines three lanes inside the road boundaries', () => {
  assert.deepEqual(TRAFFIC_LANE_CENTERS, [-3.2, 0, 3.2]);
});

test('rejects a lane occupied by nearby traffic', () => {
  const car = vehicle(0, -40);
  const nearby = vehicle(1, -31);
  assert.equal(isTrafficLaneSafe(car, 1, [car, nearby]), false);
  assert.equal(isTrafficLaneSafe(car, 2, [car, nearby]), true);
});

test('rejects a lane occupied by the player near the traffic car', () => {
  const car = vehicle(0, 2);
  assert.equal(isTrafficLaneSafe(car, 1, [car], { playerX: 0, playerZ: 3 }), false);
});

test('changes lane when a slower vehicle blocks the current lane', () => {
  const car = vehicle(1, -40);
  const blocker = vehicle(1, -25);
  const nextLane = chooseTrafficLane(car, [car, blocker], () => 0, { playerX: 3.2, playerZ: 3 });
  assert.equal(nextLane, 0);
});

test('keeps lane when every alternative is unsafe', () => {
  const car = vehicle(1, -40);
  const left = vehicle(0, -40);
  const right = vehicle(2, -40);
  const blocker = vehicle(1, -25);
  assert.equal(chooseTrafficLane(car, [car, left, right, blocker], () => 0, { playerX: 0, playerZ: 3 }), 1);
});

test('scales collision severity with closing speed and clamps it', () => {
  assert.equal(collisionSeverity(0.4, 0.4), 0);
  assert.ok(collisionSeverity(0.8, 0.2) > collisionSeverity(0.5, 0.2));
  assert.equal(collisionSeverity(2, 0), 1);
});
