import type { Point } from './hill';

// Looking towards increasing Z, the right pavement is on negative X.
export const sprintSpeed = 7.8;
export const circleZ = 250;
export const gateZ = circleZ + 160;
export const palaceZ = gateZ + 52;
export const fountainZ = gateZ + 22.5;
export const crossings = [17, 96, 176, 238, 262, 280, 300, 320, 340, 360, 380, gateZ - 6];
// One rounded span per metre, with the same openings for the mesh and walking.
export const fenceSpans = Array.from({ length: gateZ - 5 - 262 }, (_, i) => 262 + i).filter((z) =>
  crossings.every((c) => Math.abs(z - c) >= 2),
);
export const medianBlocked = (z: number) => fenceSpans.some((center) => Math.abs(z - center) < 0.79);
export const casinoDoor = { name: 'Soltini Casino', x: -11.55, z: 313 };
export const atSoltini = ({ x, z }: Point) => x < -8 && z >= 280 && z < 320;
export const enteringCasino = ({ x, z }: Point, dx: number) =>
  dx < -0.25 && x >= -13.35 && x <= -13 && Math.abs(z - casinoDoor.z) <= 1.95;
export const shops = [
  { name: 'Gamepal Shoes', sign: 'SHOES', side: 1, z: 270, color: '#12415a' },
  { name: 'Gamepal Clothing', sign: 'CLOTHING', side: -1, z: 270, color: '#763148' },
  { name: 'Gamepal Jewellery', sign: 'JEWELLERY', side: 1, z: 290, color: '#17453b' },
  { name: 'Soltini Hotel', sign: 'SOLTINI HOTEL', side: -1, z: 298, color: '#432655' },
  { name: 'Gamepal Watches', sign: 'WATCHES', side: 1, z: 310, color: '#242334' },
  { name: casinoDoor.name, sign: 'CASINO', side: -1, z: casinoDoor.z, color: '#8d2038' },
  { name: 'Sherpa Mall', sign: 'SHERPA MALL', side: 1, z: 330, color: '#594637' },
  { name: '1 Durbar Mall', sign: '1 DURBAR MALL', side: -1, z: 330, color: '#143f51' },
  { name: 'Hard Rock Cafe', sign: 'HARD ROCK CAFE', side: 1, z: 350, color: '#a42a29' },
  { name: 'KFC', sign: 'KFC', side: -1, z: 350, color: '#be1025' },
  { name: 'Skechers', sign: 'SKECHERS', side: 1, z: 370, color: '#154997' },
  { name: 'Pizza Hut', sign: 'PIZZA HUT', side: -1, z: 370, color: '#9e1527' },
  { name: 'Adidas', sign: 'ADIDAS', side: 1, z: 390, color: '#171d24' },
  { name: 'Peter England', sign: 'PETER ENGLAND', side: -1, z: 390, color: '#224337' },
];
export const destinations = [
  { name: 'Swayambhu bus stop', x: 1.48, z: 7.6 },
  { name: 'King Mahendra', x: 2, z: 241.6 },
  ...shops.map((shop) => ({ name: shop.name, x: shop.side * 11.55, z: shop.z })),
  { name: 'Soltini pool', x: -24, z: 291 },
  { name: 'Palace garden', x: 0, z: gateZ + 8 },
  { name: 'Narayanhiti Palace', x: 0, z: palaceZ - 1 },
];
export const parking = [-1, 1].flatMap((side) =>
  [34, 58, 84, 119, 143, 164, 201, 221, 275, 295, 315, 335, 355, 375, 395].map((z, i) => ({
    x: side * 7.3,
    z: z + (side > 0 ? -10 : 0),
    paint: (i + side + 2) % 4,
  })),
);
export const lamps = [
  ...Array.from({ length: 14 }, (_, i) => 24 + 16 * i),
  ...Array.from({ length: 7 }, (_, i) => 270 + 20 * i),
];
export const trees = [
  ...Array.from({ length: 22 }, (_, i) => 20 + i * 10),
  257,
  284,
  304,
  322.65,
  342.65,
  362.65,
  382.65,
  399,
];
export const treeX = (z: number) => (z > circleZ ? 9.97 : 9.4);
export const beds = [-1, 1].flatMap((side) =>
  [gateZ + 12, gateZ + 33].flatMap((z) => [9, 25].map((x) => ({ x: x * side, z }))),
);
export const fountains = [-17, 17];
export const stairStart = palaceZ - 8;
export const canRide = (z: number) => z >= 0 && z < stairStart;
export function palaceHeight(x: number, z: number) {
  if (Math.abs(x) > 5 || z < stairStart || z > palaceZ) return 0;
  return Math.min(14, Math.floor((z - stairStart) / 0.4) + 1) * 0.16;
}

// Hotel local +Z faces the main road, local X runs towards the statue.
export const palms = [
  { x: 5.33, z: -3.43 },
  { x: -5.29, z: -3.43 },
  { x: 6.49, z: -15.83 },
  { x: -8.65, z: -17.13 },
];
export function hotelWalk(x: number, z: number, camera = false) {
  const u = 300 - z,
    v = x + 14;
  if (u < -11.42 || u > 11.66 || v < -24.03 || v > 0.651) return false;
  if (u < -5.68 && v > -9.64) return false;
  if (u < 6.99 && v > -1.68) return false;
  if (u < -0.1 && v < -23.68) return false;
  if (camera) return true;
  if (Math.abs(u - 8) < 4.53 && Math.abs(u - 8) > 3.35 && Math.abs(v + 22) < 0.56) return false;
  if (palms.some((p) => Math.abs(u - p.x) < 1.21 && Math.abs(v - p.z) < 1.21)) return false;
  if (v < -4.46 && v > -15.54 && u < 6.52 && (u < -2.68 || u > -0.68)) return false;
  if (Math.abs(Math.abs(u) - 5.09) < 0.91 && v < -15.61 && v > -21.65) return false;
  return true;
}
export function avenueLocation({ x, z }: Point) {
  if (x < -8 && Math.abs(z - casinoDoor.z) <= 6) return casinoDoor.name;
  if (x < -13.35 && z > 280 && z < 320) return 'Soltini courtyard';
  const shop = shops.find((q) => x * q.side > 8 && Math.abs(q.z - z) < 9);
  if (shop) return shop.name;
  if (z > stairStart - 5) return 'Narayanhiti Palace';
  if (z >= gateZ) return 'Narayanhiti · Palace garden';
  if (z >= 260) return 'Durbar Marg';
  if (z >= 238) return 'King Mahendra · Durbar Marg';
  return 'To Durbar Marg · ' + Math.ceil((242 - z) / 10) * 10 + ' m';
}

export function cameraBlocked(x: number, z: number) {
  if (Math.abs(z - circleZ) < 4) return Math.hypot(x, z - circleZ) < 3.28;
  if (x < -13.35 && z < gateZ) return !hotelWalk(x, z, true);
  return (z < gateZ && Math.abs(x) > 13.45) || Math.hypot(x, z - circleZ) < 3.28 || z > palaceZ - 0.1;
}

export function onAvenue(x: number, z: number) {
  const width = Math.abs(x);
  if (z < gateZ) {
    if (
      Math.abs(width - 7.3) < 1.26 &&
      parking.some((c) => Math.sign(c.x) === Math.sign(x) && Math.abs(c.z - z) < 2.45)
    )
      return false;
    if (Math.abs(z - circleZ) < 3.75 && width >= 13.35) return width < 32;
    if (x < -13.35) return hotelWalk(x, z);
    if (width > 13.35 || Math.hypot(x, z - circleZ) < 5.94) return false;
    if (width < 0.56 && z >= 262 && medianBlocked(z)) return false;
    if (width < 0.62 && lamps.some((l) => Math.abs(z - l) < 0.65)) return false;
    if (
      trees.some(
        (t) =>
          Math.abs(z - t) < (t > circleZ ? 1.34 : 0.92) && Math.abs(width - treeX(t)) < (t > circleZ ? 1.16 : 0.9),
      )
    )
      return false;
    if (z < gateZ - 1) return true;
  }
  if (Math.abs(z - gateZ) < 1 && width > 4.65) return false;
  if (width > 36 || z > palaceZ - 0.1) return false;
  if (z > stairStart - 0.3 && width > 4.7) return false;
  if (
    Math.abs(width - 3.64) < 0.51 &&
    z > gateZ + 4.5 &&
    z < gateZ + 40.5 &&
    Math.abs(((z + 2.5) % 5) - 2.5) < 0.51
  )
    return false;
  if (fountains.some((f) => Math.hypot(x - f, z - fountainZ) < 4)) return false;
  return !beds.some((b) => Math.abs(x - b.x) < 5.24 && Math.abs(z - b.z) < 6.24);
}

// Use the same collision boundaries for guided and free movement. On long
// streets we only need a metre grid, with waypoints at turns.
export function streetRoute(from: Point, to: Point, clear: (x: number, z: number) => boolean): Point[] {
  const queue: { x: number; z: number; parent: number }[] = [];
  for (const x of new Set([Math.round(from.x), Math.floor(from.x), Math.ceil(from.x)])) {
    for (const z of new Set([Math.round(from.z), Math.floor(from.z), Math.ceil(from.z)])) {
      if (clear(x, z) && clear(from.x, z) && clear(x, from.z)) queue.push({ x, z, parent: -1 });
    }
  }
  queue.sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z));
  const key = (x: number, z: number) => z * 100 + x;
  const seen = new Set(queue.map((p) => key(p.x, p.z)));
  const forward = to.z > from.z ? 1 : -1;
  const directions = [
    [0, forward],
    [1, 0],
    [-1, 0],
    [0, -forward],
  ];
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    if (node.x === Math.round(to.x) && node.z === Math.round(to.z)) {
      const path: Point[] = [to];
      for (let j = i; j >= 0; j = queue[j].parent) {
        const p = queue[j],
          prev = queue[p.parent],
          next = path[path.length - 1];
        if (!prev || j === i || (prev.x !== next.x && prev.z !== next.z)) path.push({ x: p.x, z: p.z });
      }
      return path.reverse();
    }
    for (const [dx, dz] of directions) {
      const x = node.x + dx,
        z = node.z + dz,
        id = key(x, z);
      if (z < 0 || seen.has(id) || !clear(x, z) || !clear(x - dx * 0.5, z - dz * 0.5)) continue;
      seen.add(id);
      queue.push({ x, z, parent: i });
    }
  }
  return [];
}
