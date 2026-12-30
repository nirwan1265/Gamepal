// Past the New Road Gate: a short gate road, then Kanti Path, a two-way road running
// toward decreasing x (left, as you come out of the gate), past the army hospital,
// Mahankal temple and the army gate, and round a long left bend into Jamal.
// Traffic also comes in from the right (+x); that end is drawn but closed to walking.
// Square-local metres, like newRoadPath.ts.
//
// Two ways of describing a spot are used here:
// - x and z, for the straight part between the gate and the temple;
// - s and d, along the centre line: s is the distance from x = 100 toward Jamal and
//   d the distance to the left of travel (the hospital side). `frame` turns s, d into
//   x, z and `locate` does the reverse, so kerbs, fences, trees and lanes on the bend
//   are all placed with one number for "how far along" and one for "how far across".

export const gateRoad = {
  from: -322, // outer face of the New Road Gate
  to: -370.5, // meets Kanti Path's near kerb
  left: 99.3,
  right: 120.7,
  kerbs: [104.5, 115.5],
  rails: [104.85, 115.15],
};
export const kanti = {
  east: 150, // walkable end; the road is drawn further
  drawEast: 245,
  north: -366, // building and fence line on the hospital side
  kerbN: -370.5,
  medianN: -378,
  medianS: -380,
  medianEnd: -82, // the planted divider stops here, before the army gate
  redN: -387.5, // the red taxi and tempo lane
  redEnd: -62, // its paint stops here
  kerbS: -391,
  south: -395.5, // building and fence line on the temple side
};
// The island widens where the hospital ends, opposite the temple.
export const island = { from: -74, to: -20, north: -377, south: -381 };

// ---------------------------------------------------------------------------
// The centre line: straight along z = -379, a quarter circle, then straight up Jamal.
const line = { startX: 100, z: -379, turnX: -148, radius: 245, jamalX: -393, jamalZ: -134 };
export const bendFrom = line.startX - line.turnX;
export const bendTo = bendFrom + (line.radius * Math.PI) / 2;
export const jamalEdge = -84; // Jamal's own paving takes over here
export const pathEnd = bendTo + jamalEdge - line.jamalZ;
export function frame(s: number, d = 0) {
  if (s <= bendFrom) return { x: line.startX - s, z: line.z + d, yaw: -Math.PI / 2 };
  if (s >= bendTo) return { x: line.jamalX + d, z: line.jamalZ + s - bendTo, yaw: 0 };
  const a = (s - bendFrom) / line.radius,
    r = line.radius - d;
  return { x: line.turnX - r * Math.sin(a), z: line.jamalZ - r * Math.cos(a), yaw: a - Math.PI / 2 };
}
export function locate(x: number, z: number) {
  if (x >= line.turnX) return { s: line.startX - x, d: z - line.z };
  if (z >= line.jamalZ) return { s: bendTo + z - line.jamalZ, d: x - line.jamalX };
  const u = line.turnX - x,
    v = line.jamalZ - z;
  return { s: bendFrom + Math.atan2(u, v) * line.radius, d: line.radius - Math.hypot(u, v) };
}
/** Straight-line steps between [s, value] stops. */
function ramp(s: number, stops: number[][]) {
  for (let i = 1; i < stops.length; i++) {
    const [a, u] = stops[i - 1],
      [b, v] = stops[i];
    if (s < b) return s <= a ? u : u + ((v - u) * (s - a)) / (b - a);
  }
  return stops[stops.length - 1][1];
}
// Half widths each side of the centre line. The red lane tapers away past the temple.
export const kerbLeft = (s: number) => ramp(s, [[190, 8.5], [250, 8]]);
export const kerbRight = (s: number) => ramp(s, [[182, 12], [200, 8.6], [250, 8]]);
export const wallLeft = (s: number) => ramp(s, [[190, 13], [250, 12.5], [600, 12.5], [640, 12]]);
export const wallRight = (s: number) => ramp(s, [[186, 16.5], [210, 16.5], [240, 13.5], [600, 13.5], [640, 12]]);

// ---------------------------------------------------------------------------
// Zebra crossings: over the divided road (centre x) and on the bend (s).
export const kantiCrossings = [86, -15, -86];
export const bendCrossings = [430, 652];
// Kerb railings on the straight: [x from, x to, kerb z]. The temple front stays open.
export const kantiRails: [number, number, number][] = [
  [-82, -18, kanti.kerbN],
  [-12, 82, kanti.kerbN],
  [-12, 40, kanti.kerbS],
];
// And along the inner side of the bend: [s from, s to].
export const bendRails: [number, number][] = [
  [236, 296],
  [436, 496],
  [560, 640],
];
export const gateRails: [number, number][] = [[-363, -325]];
export const kantiLamps = [
  ...[-58, -28, 4, 34, 64].map((x) => ({ x, z: kanti.kerbN + 0.75, side: 1 })),
  ...[12, 44, 76, 108, 140].map((x) => ({ x, z: kanti.kerbS - 0.75, side: -1 })),
];
export const bendLamps = Array.from({ length: 17 }, (_, i) => ({ s: 226 + i * 27, side: i % 2 ? 1 : -1 }));
// Young trees in green cages on the gravel pavement beside the parade ground.
export const treeGuards = Array.from({ length: 32 }, (_, i) => 222 + i * 13.2).filter(
  (s) => !bendCrossings.some((c) => Math.abs(s - c) < 4),
);
// Taxis, tempos and microvans waiting in the red lane, all facing +x.
export const redLane = [
  ...[44, 49, 54.2, 59.4, 64.6].map((x) => ({ x, kind: 'tempo' as const })),
  ...[71, 77].map((x) => ({ x, kind: 'microvan' as const })),
  ...[84, 89.5].map((x) => ({ x, kind: 'tempo' as const })),
  ...[96, 102].map((x) => ({ x, kind: 'taxi' as const })),
  ...[110, 115.2, 120.4].map((x) => ({ x, kind: 'tempo' as const })),
  ...[128, 134.2].map((x) => ({ x, kind: 'microvan' as const })),
];
export const redLaneZ = -389.2;
const lengthOf = { tempo: 3.7, microvan: 4.9, taxi: 3.9 };

// ---------------------------------------------------------------------------
// Mahankal temple. Its meshes are built around (x, kanti.south) facing the road;
// the numbers below are in that local frame, +z toward the road.
export const mahankalSite = { x: -44, z: kanti.south };
export const temple = {
  floor: 1.05, // courtyard above the pavement
  gate: { x: 4.4, half: 0.95 },
  // Two flights climb along the wall, one from each side, to a landing at the gate.
  steps: { landing: 1.2, width: 1.5, run: 0.3, rise: 0.15, count: 7 },
  court: [-9.2, -19.6, 11.2, -0.8],
  pagoda: { x: -1.6, z: -8.1, half: 4.6 },
};
export const flightEnd = temple.steps.landing + temple.steps.run * temple.steps.count;
// Little red brick shrines standing on the pavement against the wall.
export const wallShrines = [-0.9, 9.6];
const courtFixtures = [
  [temple.pagoda.x, temple.pagoda.z, temple.pagoda.half, temple.pagoda.half],
  [8.4, -4.4, 1.0, 0.5], // bell
  [-7.6, -3.4, 0.9, 0.55], // butter lamps
  [9.6, -16.6, 1.5, 1.5], // the pipal's stone ring
];
function templeWalk(x: number, z: number) {
  const { gate, court, steps } = temple;
  const u = Math.abs(x - gate.x);
  if (z > court[3] - 0.1) {
    if (z < 0.35) return u < gate.half - 0.2;
    return z < steps.width - 0.3 && u <= flightEnd + 0.3;
  }
  if (x < court[0] || x > court[2] || z < court[1] || z > court[3]) return false;
  return !courtFixtures.some(([a, b, w, d]) => Math.abs(x - a) < w + 0.3 && Math.abs(z - b) < d + 0.3);
}
function templeLevel(x: number, z: number) {
  const { gate, steps, floor } = temple;
  if (z <= 0) return floor;
  const u = Math.abs(x - gate.x);
  if (z >= steps.width || u >= flightEnd) return 0;
  return u <= steps.landing ? floor : Math.min(floor, Math.ceil((flightEnd - u) / steps.run) * steps.rise);
}
const inTemple = (x: number, z: number) => {
  const u = x - mahankalSite.x,
    v = z - mahankalSite.z;
  return u > temple.court[0] - 1 && u < temple.court[2] + 1 && v > temple.court[1] - 1 && v < 0;
};
// The army gate stands past the temple, across a small forecourt; it stays shut.
export const armyGate = { x: -97, z: kanti.south - 0.6 };

// ---------------------------------------------------------------------------
// Walking. Rectangles outline the area for the map; the rules below refine them.
const bendBlocks = Array.from({ length: 40 }, (_, i) => {
  const a = bendFrom + ((bendTo - bendFrom) * i) / 40,
    b = bendFrom + ((bendTo - bendFrom) * (i + 1)) / 40;
  const corners = [a, b].flatMap((s) => [frame(s, 12.5), frame(s, -13.5)]);
  const xs = corners.map((p) => p.x),
    zs = corners.map((p) => p.z);
  return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
});
export const kantiBounds = [
  [gateRoad.left, gateRoad.to, gateRoad.right, gateRoad.from],
  [line.turnX, kanti.south, kanti.east, kanti.north],
  [mahankalSite.x + temple.court[0], kanti.south + temple.court[1], mahankalSite.x + temple.court[2], kanti.south],
  ...bendBlocks,
  [line.jamalX - 12.5, line.jamalZ, line.jamalX + 12.5, jamalEdge],
];
/** The road from the gate to Jamal, clear of the old town and Jamal itself. */
export const inKantiArea = (x: number, z: number) =>
  z < -330 || (x < line.turnX && z < jamalEdge && Math.abs(locate(x, z).d) < 20);

const nearCrossing = (at: number, list: number[]) => list.some((c) => Math.abs(at - c) < 2.4);
export function kantiBlocked(x: number, z: number) {
  // The gate road.
  if (z > kanti.kerbN && x > gateRoad.left && x < gateRoad.right && z <= gateRoad.from)
    return gateRoad.rails.some((r) => gateRails.some(([a, b]) => Math.abs(x - r) < 0.34 && z > a && z < b));
  const u = x - mahankalSite.x,
    v = z - mahankalSite.z;
  if (inTemple(x, z)) return !templeWalk(u, v);
  // The temple steps with their railings.
  if (v >= 0 && v < temple.steps.width + 0.25 && Math.abs(u - temple.gate.x) < flightEnd) return !templeWalk(u, v);
  const { s, d } = locate(x, z);
  if (x > kanti.east || s > pathEnd || d > wallLeft(s) - 0.3 || d < 0.3 - wallRight(s)) return true;
  // Little shrines stand on the pavement against the temple wall.
  if (v < 1.35 && wallShrines.some((w) => Math.abs(u - w) < 0.95)) return true;
  if (x > line.turnX) {
    // The divider and the wider island, except at the zebra crossings.
    const wide = x > island.from && x < island.to;
    const [n, t] = wide ? [island.north, island.south] : [kanti.medianN, kanti.medianS];
    if (x > kanti.medianEnd - 0.4 && z < n + 0.25 && z > t - 0.25 && !nearCrossing(x, kantiCrossings)) return true;
    for (const [a, b, kz] of kantiRails)
      if (Math.abs(z - kz) < 0.34 && x > a - 0.3 && x < b + 0.3 && !nearCrossing(x, kantiCrossings)) return true;
    if (kantiLamps.some((l) => Math.hypot(x - l.x, z - l.z) < 0.38)) return true;
    if (redLane.some((c) => Math.abs(x - c.x) < lengthOf[c.kind] / 2 && Math.abs(z - redLaneZ) < 0.9)) return true;
  }
  if (Math.abs(d - kerbLeft(s) - 0.35) < 0.34 && bendRails.some(([a, b]) => s > a - 0.3 && s < b + 0.3)) return true;
  if (d < 0 && treeGuards.some((t) => Math.hypot(s - t, d + 10.6) < 0.7)) return true;
  return bendLamps.some((l) => Math.hypot(s - l.s, d - l.side * (kerbLeft(s) + 0.8)) < 0.36);
}

/** Heights above the road: 14 cm pavements, the temple steps and its courtyard. */
export function kantiLevel(x: number, z: number) {
  const kerb = 0.14;
  if (z > kanti.kerbN && x > gateRoad.left && x < gateRoad.right)
    return x < gateRoad.kerbs[0] || x > gateRoad.kerbs[1] ? kerb : 0;
  const u = x - mahankalSite.x,
    v = z - mahankalSite.z;
  if (inTemple(x, z)) return kerb + templeLevel(u, v);
  const { s, d } = locate(x, z);
  if (d > kerbLeft(s)) return kerb;
  if (d < -kerbRight(s)) return kerb + (v < 3 ? templeLevel(u, v) : 0);
  return 0;
}

export function kantiLabel(x: number, z: number) {
  if (z > kanti.north && x > gateRoad.left) return 'New Road Gate';
  const { s } = locate(x, z);
  if (inTemple(x, z)) return 'Mahankal Temple';
  if (s > 114 && s < 178) return 'Mahankal';
  if (s >= 178 && s < 222) return 'Army Gate';
  if (x > -24 && x < 74 && z > kanti.medianN) return 'Army Hospital';
  return s > 600 ? 'Jamal' : 'Kanti Path';
}

// Visitors arrive on the pavement: across the road from the army gate, and beside the park.
const bendView = frame(334, -9.3),
  bendAhead = frame(372, -3),
  army = frame(100 - armyGate.x, 10.6);
export const kantiStops = [
  { name: 'Kanti Path', local: 'कान्तिपथ', x: 96, z: -368.6, lookX: 40, lookZ: -374 },
  { name: 'Army Hospital', local: 'सैनिक अस्पताल', x: 26, z: -393.3, lookX: 26, lookZ: -350 },
  { name: 'Mahankal Temple', local: 'महाकाल मन्दिर', x: -41.4, z: -388.6, lookX: -44.6, lookZ: -404 },
  { name: 'Army Gate', local: 'सैनिक मञ्च', x: army.x, z: army.z, lookX: armyGate.x, lookZ: armyGate.z },
  { name: 'Kanti Path Bend', local: 'कान्तिपथ मोड', x: bendView.x, z: bendView.z, lookX: bendAhead.x, lookZ: bendAhead.z },
];

// Passers-by: both pavements of the straight, the gate road, the courtyard and the bend.
export const kantiVisitors = [
  ...Array.from({ length: 12 }, (_, i) => ({ x: -76 + i * 13.5, z: -368.3 + 0.6 * Math.sin(i), yaw: i * 1.9 })),
  ...Array.from({ length: 12 }, (_, i) => ({ x: -84 + i * 14.6, z: -393.1 + 0.4 * Math.cos(i), yaw: i * 2.7 })),
  ...Array.from({ length: 10 }, (_, i) => ({ x: i % 2 ? 118.1 : 101.9, z: -326 - (i >> 1) * 8, yaw: i * 1.3 })),
  ...[
    [-7, -5.6],
    [7.2, -8.2],
    [6.6, -13],
    [-7.8, -14],
  ].map(([u, v], i) => ({ x: mahankalSite.x + u, z: mahankalSite.z + v, yaw: i * 1.6 })),
  ...Array.from({ length: 34 }, (_, i) => {
    const s = 226 + i * 12.4,
      p = frame(s, i % 2 ? 10.6 : -9.3 - 0.5 * Math.sin(i));
    return { x: p.x, z: p.z, yaw: i * 1.7 };
  }),
].filter(({ x, z }) => !kantiBlocked(x, z));
