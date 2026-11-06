export const TRAFFIC_LANE_CENTERS = Object.freeze([-3.2, 0, 3.2]);

export function isTrafficLaneSafe(vehicle, laneIndex, traffic, options = {}) {
  const minGap = options.minGap ?? 18;
  const playerClearance = options.playerClearance ?? 22;

  for (const other of traffic) {
    if (other === vehicle) continue;
    const occupiesLane = other.userData.laneIndex === laneIndex ||
      other.userData.targetLaneIndex === laneIndex;
    if (occupiesLane && Math.abs(other.position.z - vehicle.position.z) < minGap) {
      return false;
    }
  }

  if (Number.isFinite(options.playerX) && Number.isFinite(options.playerZ)) {
    const playerIsNearby = Math.abs(options.playerZ - vehicle.position.z) < playerClearance;
    const playerBlocksLane = Math.abs(options.playerX - TRAFFIC_LANE_CENTERS[laneIndex]) < 2.15;
    if (playerIsNearby && playerBlocksLane) return false;
  }

  return true;
}

export function chooseTrafficLane(vehicle, traffic, random = Math.random, player = {}) {
  const currentLane = vehicle.userData.laneIndex ?? 1;
  const blockedAhead = traffic.some(other =>
    other !== vehicle &&
    (other.userData.laneIndex === currentLane || other.userData.targetLaneIndex === currentLane) &&
    other.position.z < vehicle.position.z &&
    vehicle.position.z - other.position.z < 26
  );

  if (!blockedAhead && random() >= 0.16) return currentLane;

  const candidates = TRAFFIC_LANE_CENTERS
    .map((_, index) => index)
    .filter(index => index !== currentLane &&
      isTrafficLaneSafe(vehicle, index, traffic, { ...player, minGap: 18 }));

  if (candidates.length === 0) return currentLane;
  return candidates[Math.floor(random() * candidates.length)];
}

export function collisionSeverity(playerSpeed, trafficRelativeSpeed) {
  const closingSpeed = Math.max(0, playerSpeed - trafficRelativeSpeed);
  return Math.min(1, closingSpeed / 0.85);
}
