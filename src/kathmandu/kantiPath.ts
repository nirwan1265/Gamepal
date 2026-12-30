// Past the New Road Gate: a short gate road with railings and trees, then Kanti Path,
// a divided road running toward decreasing x (left, as you come out of the gate),
// which will lead on to Jamal. Traffic also comes in from the right (+x); that end
// is drawn but closed to walking. Square-local metres, like newRoadPath.ts.
//
// Kanti Path across (decreasing z): north pavement, the westbound carriageway
// (traffic keeps left, so it runs on the gate side), a planted divider, the eastbound
// carriageway, the red lane where taxis and tempos wait, and the south pavement.
// North side: the welfare building on the gate corner, then the army hospital.
// South side: the microvan park, then shops and Mahankal temple, opposite a wider
// island with a big tree where the hospital ends.

export const gateRoad = {
  from: -322, // outer face of the New Road Gate
  to: -370.5, // meets Kanti Path's north kerb
  left: 99.3,
  right: 120.7,
  kerbs: [104.5, 115.5],
  rails: [104.85, 115.15],
};
export const kanti = {
  west: -80, // walkable ends; the road is drawn further
  east: 150,
  drawWest: -165,
  drawEast: 245,
  north: -366, // building and fence line on the hospital side
  kerbN: -370.5,
  medianN: -378,
  medianS: -380,
  redN: -387.5, // the red taxi and tempo lane
  kerbS: -391,
  south: -395.5, // building and fence line on the temple side
};
// The island widens where the hospital ends, opposite the temple.
export const island = { from: -74, to: -20, north: -377, south: -381 };
export const lanes = { westOut: -372.4, westIn: -376, eastIn: -382.2, eastOut: -385.6, red: -389.2 };
// Zebra crossings over Kanti Path (centre x) and their gaps in the divider.
export const kantiCrossings = [86, -15];
// Kerb railings along Kanti Path: [x from, x to, kerb z].
export const kantiRails: [number, number, number][] = [
  [-64, -18, kanti.kerbN],
  [-12, 82, kanti.kerbN],
  [-64, -18, kanti.kerbS],
  [-12, 40, kanti.kerbS],
];
export const gateRails: [number, number][] = [
  [-363, -325],
];
export const kantiLamps = [
  ...[-58, -28, 4, 34, 64].map((x) => ({ x, z: kanti.kerbN + 0.75, side: 1 })),
  ...[-52, -20, 12, 44, 76, 108, 140].map((x) => ({ x, z: kanti.kerbS - 0.75, side: -1 })),
];
// Taxis, tempos and microvans waiting in the red lane, all facing +x.
export const redLane = [
  ...[44, 49, 54.2, 59.4, 64.6].map((x) => ({ x, kind: 'tempo' as const })),
  ...[71, 77].map((x) => ({ x, kind: 'microvan' as const })),
  ...[84, 89.5].map((x) => ({ x, kind: 'tempo' as const })),
  ...[96, 102].map((x) => ({ x, kind: 'taxi' as const })),
  ...[110, 115.2, 120.4].map((x) => ({ x, kind: 'tempo' as const })),
  ...[128, 134.2].map((x) => ({ x, kind: 'microvan' as const })),
];
const lengthOf = { tempo: 3.7, microvan: 4.9, taxi: 3.9 };
// The temple steps rise from the south pavement to the gate.
export const templeSteps = { x: -33, width: 3.4, depth: 1.6 };

export const kantiBounds = [
  [gateRoad.left, gateRoad.to, gateRoad.right, gateRoad.from],
  [kanti.west, kanti.south, kanti.east, kanti.north],
];
const inside = (x: number, z: number) =>
  kantiBounds.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d);

const crossingGap = (x: number) => kantiCrossings.some((c) => Math.abs(x - c) < 2.4);
export function kantiBlocked(x: number, z: number) {
  if (!inside(x, z)) return true;
  // The divider and the wider island, except at the zebra crossings.
  const [n, s] = x > island.from && x < island.to ? [island.north, island.south] : [kanti.medianN, kanti.medianS];
  if (z < n + 0.25 && z > s - 0.25 && !crossingGap(x)) return true;
  // Kerb railings.
  for (const [a, b, kz] of kantiRails)
    if (Math.abs(z - kz) < 0.34 && x > a - 0.3 && x < b + 0.3 && !crossingGap(x)) return true;
  if (z > gateRoad.to)
    for (const r of gateRoad.rails) for (const [a, b] of gateRails) if (Math.abs(x - r) < 0.34 && z > a && z < b) return true;
  for (const l of kantiLamps) if (Math.hypot(x - l.x, z - l.z) < 0.38) return true;
  // Waiting vehicles.
  for (const v of redLane) if (Math.abs(x - v.x) < lengthOf[v.kind] / 2 && Math.abs(z - lanes.red) < 0.9) return true;
  return false;
}

/** Raised pavements: 14 cm above the road. */
export function kantiLevel(x: number, z: number) {
  const kerb = 0.14;
  if (z > gateRoad.to) return x < gateRoad.kerbs[0] || x > gateRoad.kerbs[1] ? kerb : 0;
  if (z > kanti.kerbN) return x < gateRoad.kerbs[0] || x > gateRoad.kerbs[1] ? kerb : 0;
  if (z < kanti.kerbS) {
    // Steps up toward the temple gate.
    if (Math.abs(x - templeSteps.x) < templeSteps.width / 2 && z < kanti.south + templeSteps.depth)
      return kerb + Math.min(1, (kanti.south + templeSteps.depth - z) / templeSteps.depth) * 0.6;
    return kerb;
  }
  return 0;
}

export function kantiLabel(x: number, z: number) {
  if (z > kanti.north) return 'New Road Gate';
  if (x < island.to + 2 && x > island.from - 6 && z < kanti.medianS) return 'Mahankal';
  if (x > -24 && x < 74 && z > kanti.medianN) return 'Army Hospital';
  return 'Kanti Path';
}

export const kantiStops = [
  { name: 'Kanti Path', local: 'कान्तिपथ', x: 96, z: -368.6, lookX: 40, lookZ: -374 },
  { name: 'Army Hospital', local: 'सैनिक अस्पताल', x: 26, z: -393.3, lookX: 26, lookZ: -350 },
  { name: 'Mahankal Temple', local: 'महाकाल मन्दिर', x: -15, z: -379, lookX: -40, lookZ: -404 },
];

// Shoppers and passers-by. North and south pavements walk along x; the gate road along z.
export const kantiVisitors = [
  ...Array.from({ length: 12 }, (_, i) => ({ x: -70 + i * 13.5, z: -368.3 + 0.6 * Math.sin(i), yaw: i * 1.9 })),
  ...Array.from({ length: 11 }, (_, i) => ({ x: -66 + i * 14.6, z: -393.3 + 0.5 * Math.cos(i), yaw: i * 2.7 })),
  ...Array.from({ length: 10 }, (_, i) => ({ x: i % 2 ? 118.1 : 101.9, z: -326 - (i >> 1) * 8, yaw: i * 1.3 })),
]
  .filter(({ x }) => x < 98 || x > 100)
  .filter(({ x, z }) => !(z < -390 && Math.abs(x - templeSteps.x) < 3))
  .filter(({ x, z }) => !kantiLamps.some((l) => Math.hypot(x - l.x, z - l.z) < 1.2));
