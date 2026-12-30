import { parkedBikeBlocks } from '../games/streetContact';
import { jamalShelter } from './transit';
// Street coordinates relative to Durbar Square. Looking out of Ason, right is -Z.
export const police = { x: -283.6, z: -71.8 };
export const island = { x: -406.7, z: -84.4, halfLength: 2.1, radius: 1.925 };
export const whiteShrine = { x: -326, z: -77 };
export const bridgeZ = -75,
  foot = -374,
  farFoot = -412,
  rise = 0.17,
  tread = 0.31,
  landing = 1.08;
export const bridgeHeight = 32 * rise;
export const stairs = Array.from({ length: 32 }, (_, i) => ({
  start: i * tread + (i >= 16 ? landing : 0),
  depth: tread + (i === 15 ? landing : 0),
  y: (i + 1) * rise,
}));
export const jamalStops = [
  { name: 'Ason Police Post', local: 'असन प्रहरी बिट', x: -276, z: -71.9, lookX: -285, lookZ: -74.2 },
  { name: 'Chittadhar Marg', local: 'चित्तधर मार्ग', x: -293, z: -79.8, lookX: -313, lookZ: -79.8 },
  { name: 'Bhotahity Shrine', local: 'भोटाहिटी मन्दिर', x: -319, z: -80, lookX: whiteShrine.x, lookZ: -78.1 },
  {
    name: 'Heritage Books Traders',
    local: 'हेरिटेज बुक्स ट्रेडर्स',
    x: -356,
    z: -82,
    lookX: -360,
    lookZ: -77.5,
  },
  { name: 'Skybridge', local: 'आकाशे पुल', x: -369, z: -79.2, lookX: -380, lookZ: bridgeZ },
  { name: 'Jamal turn', local: 'जमल मोड', x: -381, z: -81, lookX: -393, lookZ: -76 },
];
export const forkLine = [
  [-276, -71],
  [-281, -75],
  [-285, -80],
  [-316, -80],
  [-333, -81],
  [-365, -81],
];
export const jamalBounds = [
  [-284, -83, -282, -60],
  [-290, -66.95, -284, -65],
  [-315, -82.2, -284, -77.6],
  [-333, -83.1, -315, -73.6],
  [-369, -84, -333, -79],
  [foot, -84, -369, -72],
  [-384.5, -84.2, foot, -77.3],
  [farFoot - 2, bridgeZ - 1.25, foot, bridgeZ + 1.25],
];
export const jamalBikes = [
  [-295, -81.8, 1.46],
  [-309, -77.7, -1.42],
  [-330, -82.8, 0.86],
  ...Array.from({ length: 7 }, (_, i) => [
    -342 - i * 1.21,
    -83.8 + 0.11 * Math.sin(i),
    0.49 + 0.1 * Math.cos(i),
  ]),
  [-366, -83.6, 1.4],
  [-376, -84.4, 1.49],
  [-378, -84.3, 1.23],
];
export const van = [-318, -75.5, Math.PI / 2];
const fixtures = [
  [police.x, police.z, 1.59, 1.65],
  [-283.56, -73.56, 0.84, 0.61],
  [whiteShrine.x, whiteShrine.z, 2.13, 2.13],
  [-326, -74.3, 1.15, 1.1],
  [van[0], van[1], 2.45, 1.28],
  [-372, -72.3, 1.57, 1.3],
  [-382, -77.36, 0.8, 0.76],
  [jamalShelter.x, jamalShelter.z - 0.26, 1.86, 0.76],
];
export function jamalBlocked(x: number, z: number, camera = false) {
  return (!camera && parkedBikeBlocks(jamalBikes, x, z)) || fixtures.some(([u, v, w, d]) => Math.abs(x - u) < w && Math.abs(z - v) < d);
}
export const onSpan = (x: number, z: number) =>
  Math.abs(z - bridgeZ) <= 1.25 && x <= foot && x >= farFoot - 2;
export const underSpan = (x: number) => x >= -399.8 && x <= -386.2;
export function bridgeLevel(x: number, z: number, deck = false) {
  if (!deck && underSpan(x)) return 0;
  if (Math.abs(z - bridgeZ) > 1.26 || x >= foot || x <= farFoot) return 0;
  const d = Math.min(foot - x, x - farFoot);
  return stairs.find((step) => d < step.start + step.depth)?.y ?? bridgeHeight;
}
export function jamalLabel(x: number, z: number) {
  if (bridgeLevel(x, z)) return 'Skybridge';
  if (x < -368) return 'Jamal turn';
  if (x < -315) return 'Bhotahity';
  return x < -285 ? 'Chittadhar Marg' : 'Ason Chowk';
}

// Three streams across the market exit, plus the far lane joining from ahead.
// The quarter-circle keeps the last lane clear of the planted island.
export function crossTraffic(lane: number, distance: number) {
  if (lane < 3) return { x: -387.3 - 3.82 * lane, z: -127 + distance, yaw: 0 };
  const radius = 4,
    start = 35,
    approach = -79;
  if (distance < start) return { x: -437 + distance, z: approach, yaw: Math.PI / 2 };
  const a = Math.min(Math.PI / 2, (distance - start) / radius);
  return {
    x: -437 + start + radius * Math.sin(a),
    z: approach + radius * (1 - Math.cos(a)) + Math.max(0, distance - start - (radius * Math.PI) / 2),
    yaw: Math.PI / 2 - a,
  };
}

// Distance to the horizontal sightline from the follow camera to the player.
// At eye level the segment collapses to the player's position.
export function inCameraPath(
  camera: { x: number; z: number },
  player: { x: number; z: number },
  x: number,
  z: number,
  radius: number,
) {
  const dx = camera.x - player.x,
    dz = camera.z - player.z;
  const u = x - player.x,
    v = z - player.z;
  const t = Math.max(0, Math.min(1, (u * dx + v * dz) / Math.max(0.001, dx * dx + dz * dz)));
  return (u - t * dx) ** 2 + (v - t * dz) ** 2 < radius ** 2;
}

// Wrap outside the playable streets. Outer lanes continue north under the
// crossbeam, the two kerb lanes sweep right and split around the Mayalu garden.
// Local coordinates relative to Durbar Square. The innermost stream
// follows Mayalu left, then U-turns in the gap before the palace gate.
// Enter alongside the garden, returning through the side road at the fork.
const approachLength = 6 + (11.4 * Math.PI) / 2;
const margLength = approachLength + (17 * Math.PI) / 2;
const straight = 282 - 59;
const turnLength = 4 * Math.PI;
const returnBend = margLength + 2 * straight + turnLength + (25 * Math.PI) / 2;
const returnLane = returnBend + (7.4 * Math.PI) / 2;
const rearTurn = returnLane + 20.6;
const rearReturn = rearTurn + 2 * Math.PI;
export const trafficLengths = [204, 204, 428, 400, rearReturn + 18.6];
export function lakeTraffic(lane: number, distance: number) {
  if (lane === 4) {
    if (distance < approachLength) {
      const a = Math.max(0, (distance - 6) / 11.4);
      return { x: -559 + 11.4 * Math.cos(a), z: 24.6 + Math.min(distance, 6) + 11.4 * Math.sin(a), yaw: -a };
    }
    if (distance < margLength) {
      const a = (distance - approachLength) / 17;
      return { x: -559 - 17 * Math.sin(a), z: 59 - 17 * Math.cos(a), yaw: a - Math.PI / 2 };
    }
    const around = distance - margLength - straight;
    if (around >= 0 && around < turnLength) {
      const a = around / 4;
      return { x: -580 + 4 * Math.cos(a), z: 282 + 4 * Math.sin(a), yaw: -a };
    }
    if (distance >= rearReturn) return { x: -547.6, z: 6 + distance - rearReturn, yaw: 0 };
    if (distance >= rearTurn) {
      const a = (distance - rearTurn) / 2;
      return { x: -549.6 - 2 * Math.cos(a), z: 6 - 2 * Math.sin(a), yaw: Math.PI - a };
    }
    if (distance >= returnLane) return { x: -551.6, z: 26.6 - (distance - returnLane), yaw: Math.PI };
    if (distance >= returnBend) {
      const a = (distance - returnBend) / 7.4;
      return { x: -559 + 7.4 * Math.sin(a), z: 26.6 + 7.4 * Math.cos(a), yaw: Math.PI / 2 + a };
    }
    if (around >= turnLength + straight) {
      const a = (around - turnLength - straight) / 25;
      return { x: -559 - 25 * Math.cos(a), z: 59 - 25 * Math.sin(a), yaw: Math.PI - a };
    }
    // Ease both lanes out around the stone plinth and back to the median.
    const returning = around >= turnLength;
    const z = 282 + (returning ? turnLength - around : around);
    const t = Math.max(-1, Math.min(1, (z - 110) / 16));
    const offset = 4 + 3.1 * (1 - t * t) ** 2;
    const yaw = Math.atan((-12.4 * t * (1 - t * t)) / 16);
    return { x: -580 + (returning ? -offset : offset), z, yaw: returning ? Math.PI - yaw : yaw };
  }
  const start = lane === 3 ? 137.25 + 2 * Math.PI : 155;
  const shift = [0.08, 2.12, -1.52, -0.34][lane];
  const t = Math.min(1, Math.max(0, (distance - 90) / 33));
  if (lane < 2 || distance <= start) {
    const q = crossTraffic(lane, distance);
    return {
      ...q,
      x: q.x + shift * t * t * (3 - 2 * t),
      yaw: q.yaw + Math.atan((shift * 6 * t * (1 - t)) / 33),
    };
  }
  const from = crossTraffic(lane, start),
    radius = lane === 3 ? 3.4 : 6.5;
  const a = Math.min(Math.PI / 2, (distance - start) / radius);
  const x =
    from.x + shift - radius * (1 - Math.cos(a)) - Math.max(0, distance - start - (radius * Math.PI) / 2);
  const base = from.z + radius * Math.sin(a);
  const bend = (origin: number, span: number, delta: number) => {
    const t = Math.min(1, Math.max(0, (-x - origin) / span));
    return [delta * t * t * (3 - 2 * t), (delta * 6 * t * (1 - t)) / span];
  };
  const [offset, slope] = bend(407, 24, lane === 3 ? -3.65 : 0);
  const [fork, turn] = bend(513, 36, lane === 3 ? -4 : 8);
  const [merge, join] = bend(547, 27, lane === 3 ? 15 : 3);
  // Carry westbound traffic out of sight behind the hall before wrapping.
  if (x < -595) {
    const r = lane === 3 ? 4.5 : 7;
    const d = -595 - x;
    const a = Math.min(Math.PI / 2, d / r);
    const z0 = base + offset + fork + merge - r;
    const south = Math.max(0, d - (r * Math.PI) / 2);
    if (south > z0 - 12) {
      const t = south - z0 + 12,
        b = Math.min(Math.PI / 2, t / r);
      return {
        x: -595 - r * Math.cos(b) + Math.max(0, t - (r * Math.PI) / 2),
        z: 12 - r * Math.sin(b),
        yaw: Math.PI - b,
      };
    }
    return { x: -595 - r * Math.sin(a), z: z0 + r * Math.cos(a) - south, yaw: -Math.PI / 2 - a };
  }
  return { x, z: base + offset + fork + merge, yaw: -a + Math.atan(slope + turn + join) };
}
