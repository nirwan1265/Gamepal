// New Road from the Juddha Shamsher statue to the New Road Gate, in square-local metres
// (add squareX, squareZ for world). The street runs toward decreasing z from the
// junction at z -73. Walking toward the statue, Bishal Bazar is on the right (-x)
// and the park (now New Skate Park) on the left (+x). Past the gate the gate road
// meets Kanti Path (kantiPath.ts), which leads on toward Jamal.
import { junction } from './gangaPath';
import { kanti, kantiBlocked, kantiBounds, kantiLabel, kantiLevel, kantiStops, kantiVisitors, lanes } from './kantiPath';

export const street = {
  start: -73, // junction paving edge
  gate: -318, // inner face of the New Road Gate
  outer: -322, // outer face
  left: 98.5, // Bishal Bazar side frontage (faces +x)
  right: 121.5, // park side frontage (faces -x)
  kerbs: [103.5, 116.5],
  rails: [103.85, 116.15],
};
// The gate spans the road with a wide central arch and two pedestrian arches.
export const gatePiers = [
  [97.8, 99.3],
  [102.3, 104.5],
  [115.5, 117.7],
  [120.7, 122.2],
];
// Zebra crossings; the kerb railings stop either side of them.
export const crossings = [-81, -203, -309];
const railGaps = crossings.map((z) => [z - 3.2, z + 3.2]);
export const railRuns: [number, number][] = [
  [-306, -206],
  [-200, -84.2],
];
export const lampPosts = Array.from({ length: 12 }, (_, i) => -92 - i * 19.6);

export const newRoadBounds = [
  [street.left, street.gate, street.right, street.start],
  [gatePiers[0][0], street.outer, gatePiers[3][1], street.gate],
  ...kantiBounds,
];
/** New Road, the gate road and Kanti Path, clear of Jamal and the old town. */
export const inNewRoadArea = (x: number, z: number) => z < street.start && (x > 30 || z < -330);
export const inNewRoad = (x: number, z: number) =>
  newRoadBounds.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d);

export function newRoadBlocked(x: number, z: number) {
  if (z < street.outer) return kantiBlocked(x, z);
  if (!inNewRoad(x, z)) return true;
  // Kerb railings, except at the crossings.
  if (
    street.rails.some((r) => Math.abs(x - r) < 0.34) &&
    railRuns.some(([a, b]) => z > a - 0.3 && z < b + 0.3) &&
    !railGaps.some(([a, b]) => z > a && z < b)
  )
    return true;
  if (z <= street.gate + 0.3 && z >= street.outer - 0.3)
    return gatePiers.some(([a, b]) => x > a - 0.3 && x < b + 0.3);
  for (const z0 of lampPosts)
    for (const r of street.rails) if (Math.hypot(x - (r < 110 ? r - 0.7 : r + 0.7), z - z0) < 0.38) return true;
  return false;
}

export function newRoadLabel(x: number, z: number) {
  if (z < street.outer) return kantiLabel(x, z);
  if (z < -296) return 'New Road Gate';
  if (x < street.kerbs[0] && z > -92) return 'Bishal Bazar';
  if (x < street.kerbs[0] && z < -110 && z > -127) return 'Pipal Bot';
  return 'New Road';
}

// Places stops, in square-local metres like the other sites.
export const newRoadStops = [
  { name: 'New Road', local: 'न्यूरोड', x: 110, z: -88, lookX: 110, lookZ: -140 },
  { name: 'Bishal Bazar', local: 'विशाल बजार', x: 111, z: -82, lookX: 98.5, lookZ: -82 },
  { name: 'Pipal Bot', local: 'पिपल बोट', x: 114, z: -118, lookX: 96, lookZ: -118 },
  { name: 'New Road Gate', local: 'न्यूरोड गेट', x: 110, z: -286, lookX: 110, lookZ: -320 },
  ...kantiStops,
];

// Traffic drives on the left. One loop comes along Kanti Path from the right, turns
// in through the gate, rounds the statue and leaves through the gate again to the left;
// the rest passes along Kanti Path in both directions.
type Pose = { x: number; z: number; yaw: number };
function polyline(points: number[][]) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++)
    lengths.push(
      lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]),
    );
  const total = lengths[lengths.length - 1];
  const at = (d: number): Pose => {
    d = ((d % total) + total) % total;
    let i = 1;
    while (i < points.length - 1 && lengths[i] < d) i++;
    const [ax, az] = points[i - 1],
      [bx, bz] = points[i];
    const t = (d - lengths[i - 1]) / Math.max(1e-6, lengths[i] - lengths[i - 1]);
    return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, yaw: Math.atan2(bx - ax, bz - az) };
  };
  return { at, length: total };
}
function bend(a: number[], control: number[], b: number[], steps = 8) {
  return Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps,
      s = 1 - t;
    return [
      s * s * a[0] + 2 * s * t * control[0] + t * t * b[0],
      s * s * a[1] + 2 * s * t * control[1] + t * t * b[1],
    ];
  });
}
const up = 113.2,
  down = 106.8,
  { westOut, westIn, eastIn, eastOut } = lanes,
  { drawWest, drawEast } = kanti;
const around = Array.from({ length: 15 }, (_, i) => {
  const a = -0.35 + (i / 14) * (Math.PI + 0.7);
  return [junction.x + 8.4 * Math.cos(a), junction.z + 8.4 * Math.sin(a)];
});
export const newRoadLoop = polyline([
  [drawEast, westOut],
  [up + 6, westOut],
  ...bend([up + 6, westOut], [up, westOut], [up, westOut + 6]),
  [up, -79],
  ...bend([up, -79], [up, -73], [around[0][0], around[0][1]]),
  ...around,
  ...bend(around[14], [down, -73], [down, -79]),
  [down, westOut + 6],
  ...bend([down, westOut + 6], [down, westOut], [down - 6, westOut]),
  [drawWest, westOut],
]);
export const kantiLoops = [
  polyline([
    [drawEast, westIn],
    [drawWest, westIn],
  ]),
  polyline([
    [drawWest, eastIn],
    [drawEast, eastIn],
  ]),
  polyline([
    [drawWest, eastOut],
    [drawEast, eastOut],
  ]),
];
// Loops jump from one end of Kanti Path back to the other out of sight; skip those stretches.
export const hiddenStretch = (x: number) => x < drawWest + 8 || x > drawEast - 8;

// Shoppers on both pavements, clear of the park gate and the lamp posts.
export const newRoadVisitors = Array.from({ length: 64 }, (_, i) => {
  const right = i % 2 === 1;
  const z = -86 - (i >> 1) * 6.9 - 1.3 * Math.sin(i * 2.1);
  const x = right ? 118.6 + 0.9 * Math.sin(i * 1.7) : 101.2 + 0.9 * Math.cos(i * 1.3);
  return { x, z, y: 0, yaw: i * 2.3 };
})
  .filter(({ x, z }) => z > -300 && !(x > 116 && Math.abs(z + 107) < 3.5))
  .concat(kantiVisitors.map((v) => ({ ...v, y: 0 })));

/** Raised pavements: 14 cm above the carriageway. */
export function newRoadLevel(x: number, z: number) {
  const kerb = 0.14;
  if (z >= street.gate) return x < street.kerbs[0] || x > street.kerbs[1] ? kerb : 0;
  if (z >= street.outer) return x < gatePiers[1][1] || x > gatePiers[2][0] ? kerb : 0;
  return kantiLevel(x, z);
}
