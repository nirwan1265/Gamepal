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
  [-284, -83, -282, -59],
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
