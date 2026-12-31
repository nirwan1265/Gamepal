import { onFork, onMayaluIsland } from './roundabouts';

// Local metres, in travel order. Looking along +Z the school is on +X.
// After the right turn the pond is still on the right (-Z).
// Both parts of the school boundary share the same street frontage.
export const schoolFenceX = -382.18;
export const schoolPathEdge = schoolFenceX - .62;
export const pond = { x: -440, z: -24, width: 68, depth: 82 };
export const pier = { x: -393, z: 32 };
export const lakeStops = [
  { name: 'Under the skybridge', local: 'पुलमुनि', x: -391, z: -75, lookX: -391, lookZ: -52 },
  { name: 'Durbar High School', local: 'दरबार हाई स्कूल', x: -398, z: -42, lookX: -381, lookZ: -34 },
  { name: 'Rani Pokhari', local: 'रानीपोखरी', x: -401.4, z: pond.z, lookX: pond.x, lookZ: pond.z },
  { name: 'Jamal Skybridge', local: 'जमल आकाशे पुल', x: -396, z: 7, lookX: pier.x, lookZ: pier.z },
  { name: 'Bishwo Jyoti Mall', local: 'विश्वज्योति मल', x: -422, z: 25, lookX: -436, lookZ: 44 },
  {
    name: 'Rosie Snooker & Pool · Arched gateway',
    local: 'रोजी स्नूकर र पुल · मेहराब',
    x: -489,
    z: 36.7,
    lookX: -489,
    lookZ: 43,
  },
  { name: 'Mayalu Center', local: 'मायालु सेन्टर', x: -507, z: 26, lookX: -513, lookZ: 42 },
  { name: 'Mayalu junction', local: 'मायालु चोक', x: -556, z: 45.2, lookX: -579, lookZ: 36 },
  { name: 'Ason left lane', local: 'असन गल्ली', x: -305, z: -62, lookX: -305, lookZ: -43 },
];
export const lakeBounds = [
  [-399.8, -84, -384, -77.4],
  [-399.8, -79, -386.2, -70],
  [-402.5, -71, -385.3, 67],
  [-386, -70, schoolPathEdge, 8], // School pavement, clear of the entrance steps
  [pond.x + 6.4, pond.z - 1.33, -401, pond.z + 1.33],
  [-593.35, 25.2, -561, 52],
  [-567, 22, -382, 42],
  [-562, 34, -532, 51],
  [-552, 13, -530, 26],
  [-386, 14, -383.6, 56],
  [-402.35, 1, -400, 64],
  [-424, 21, -400, 42],
  [-305, -67.4, -289, -64.6],
  [-307, -67.4, -303, 35],
  [-386, 29, -303, 35],
];
export const shortcut = (x: number, z: number) =>
  x > -385.7 && x <= -289 && z >= -67.4 && (x >= -307 || (z >= 29 && z <= 35));
// Six-metre kerb sections. Leave crossings at the two gates and stair approaches.
export const kerbs: { x: number; z: number; alongZ: boolean }[] = [];
for (const x of [-399.35, -386.65]) {
  for (let z = -63; z <= 3; z += 6) {
    if (x < -393 ? z === -27 || z === -21 : z === -33) continue;
    kerbs.push({ x, z, alongZ: true });
  }
  for (const z of [9, 15, 51, 57]) kerbs.push({ x, z, alongZ: true });
}
for (let x = -414; x >= -516; x -= 6) {
  if (x !== -486 && x !== -492) kerbs.push({ x, z: 38.22, alongZ: false });
  if (x >= -492) kerbs.push({ x, z: 25.78, alongZ: false });
}
export function pondLevel(x: number, z: number) {
  const dx = x - pond.x;
  if (dx < 6.4 || dx > 36.91 || Math.abs(z - pond.z) > 1.34) return 0;
  return 1.81 - 0.16 * Math.max(0, Math.min(10, Math.floor((dx - 33.29) / 0.32)));
}
export function lakeBlocked(x: number, z: number, camera=false) {
  if (
    !camera &&
    z >= -67 &&
    z <= 61 &&
    x >= -520 &&
    x <= -386 &&
    kerbs.some(
      (k) => Math.abs(x - k.x) < (k.alongZ ? 0.41 : 3.32) && Math.abs(z - k.z) < (k.alongZ ? 3.32 : 0.41),
    )
  )
    return true;
  if ((x < -554.6 && z < 25.1) || (x > -539 && x < -532 && z > 42.4)) return true;
  if (Math.hypot(x - pier.x, z - pier.z) < 3.04) return true;
  if (x > -420 && x < -382 && z > 7 && z < 57 && onFlight(x, z, 1.83, 12)) return true;
  return onFork(x, z) || onMayaluIsland(x, z);
}
export function lakeLabel(x: number, z: number) {
  if (pondLevel(x, z)) return 'Rani Pokhari';
  if (shortcut(x, z)) return 'Ason left lane';
  if (z < -77.4) return 'Jamal turn';
  if (z < -70) return 'Under the skybridge';
  if (z < 2 && x > -405) return x < -395 && z > -31 ? 'Rani Pokhari' : 'Durbar High School';
  if (x > -418) return 'Jamal Skybridge';
  if (x > -477) return 'Bishwo Jyoti Mall';
  if (x > -498) return lakeStops[5].name;
  return x > -529 ? 'Mayalu Center' : 'Mayalu junction';
}
export const lakeLine = [
  [-382, -80],
  [-390, -80],
  [-391, -76],
  [-391, -6],
  [-395, 12],
  [-396, 22],
  [-398, 28],
  [-399, 30],
  [-403, 31],
  [-411, 31],
  [-512, 31],
  [-525, 36],
  [-543, 42],
  [-555, 43],
];
// Distance along the guide orders stops even as the street doubles back.
export function guideIndex(x: number, z: number) {
  let best = Infinity,
    index = 0;
  for (let i = 1; i < lakeLine.length; i++) {
    const [a, b] = lakeLine[i - 1],
      dx = lakeLine[i][0] - a,
      dz = lakeLine[i][1] - b;
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - a - t * dx, z - b - t * dz);
    if (d < best) {
      best = d;
      index = i - 1 + t;
    }
  }
  return index;
}

export const flightRun = 14.4,
  flightSteps = 36,
  flyoverHeight = 5.76;
// Two sidewalk approaches per landing. At the pond and mall corners the
// footpath turns 90 degrees. Across the road it continues straight.
export const landings = [
  { x: -401, z: 24, directions: [0, Math.PI / 2] },
  { x: -401, z: 40, directions: [Math.PI, Math.PI / 2] },
  { x: -385, z: 32, directions: [0, Math.PI] },
];
const reach = flightRun + 1.6;
export const flights = landings.flatMap(({ x, z, directions }) =>
  directions.map((yaw) => [
    x - reach * Math.round(Math.sin(yaw)),
    z - reach * Math.round(Math.cos(yaw)),
    yaw,
  ]),
);
// Ground-level walkers collide with the solid lower 30 steps. Above the
// road, leave shoulder room inside the handrails and permit turns on the pads.
function onFlight(x: number, z: number, halfWidth = 1.11, run = flightRun) {
  for (const flight of flights) {
    const [fx, fz, yaw] = flight,
      dx = x - fx,
      dz = z - fz;
    const sin = Math.round(Math.sin(yaw)),
      cos = Math.round(Math.cos(yaw));
    const d = dx * sin + dz * cos;
    if (d >= 0 && d < run && Math.abs(dx * cos - dz * sin) <= halfWidth) return { flight, d };
  }
}
export function upperLevel(x: number, z: number) {
  if (z < 8 || z > 56 || x < -417 || x > -383) return 0;
  const u = x - pier.x,
    v = Math.abs(z - pier.z);
  // A straight arm and two diagonal arms meet over the planted pier.
  if ((u >= 0 && u <= 9.12 && v <= 1.12) || (u <= 0 && u >= -8 && v <= 8 && Math.abs(u + v) <= 1.56))
    return flyoverHeight;
  for (const pad of landings) {
    const dx = Math.abs(x - pad.x),
      dz = Math.abs(z - pad.z);
    if ((dx <= 1.11 && dz <= 1.6) || (pad.x < pier.x && dx <= 1.6 && dz <= 1.11)) return flyoverHeight;
  }
  const step = onFlight(x, z);
  return step ? (flyoverHeight * (Math.floor((step.d * flightSteps) / flightRun) + 1)) / flightSteps : 0;
}
// Only tall facades obstruct the raised follow camera. Street-level
// collision tests would collapse the camera as it crosses a pier or rail.
export function bridgeCameraBlocked(x: number, z: number) {
  if (z < 0) return z < -83 || (x > -385 && z > -72);
  if (x > -383.97 && z < 29) return true;
  if (x > -382 && z > 42) return true;
  return x < -402.7 && z > 41.63;
}
export function flyoverExit(x: number, z: number) {
  const stair = onFlight(x, z);
  const landing = x >= pier.x ? landings[2] : landings[z < pier.z ? 0 : 1];
  const [fx, fz, yaw] = stair?.flight ?? flights[landings.indexOf(landing) * 2];
  const exit = [fx - 0.6 * Math.sin(yaw), fz - 0.6 * Math.cos(yaw)];
  return stair ? [exit] : [[landing.x, landing.z], exit];
}
