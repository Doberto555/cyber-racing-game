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

test('ignores distant vehicles ahead in the same lane', () => {
  const car = vehicle(1, -40);
  const distantCar = vehicle(1, -10); // 30 units ahead: outside the 26-unit detection range.
  assert.equal(chooseTrafficLane(car, [car, distantCar], () => 0.5), 1);
});

test('changes lane for a nearby vehicle ahead even without a random lane change', () => {
  const car = vehicle(1, -40);
  const blocker = vehicle(1, -15); // 25 units ahead: inside the detection range.
  assert.equal(chooseTrafficLane(car, [car, blocker], () => 0.5), 2);
});

test('does not treat traffic behind the car as an obstacle ahead', () => {
  const car = vehicle(1, -40);
  const behind = vehicle(1, -45);
  assert.equal(chooseTrafficLane(car, [car, behind], () => 0.5), 1);
});

test('does not react to a car exactly at the forward detection limit', () => {
  const car = vehicle(1, -40);
  const boundaryCar = vehicle(1, -14); // Exactly 26 units ahead, not within range.
  assert.equal(chooseTrafficLane(car, [car, boundaryCar], () => 0.5), 1);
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
