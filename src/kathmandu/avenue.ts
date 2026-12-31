import { inside } from '../games/skate/park';
import { inNewRoadArea, newRoadLevel } from './newRoadPath';
import { busPark, parkWalk } from './transit';
import { schoolFenceX, shortcut, lakeLine, guideIndex, upperLevel, flyoverExit } from './lakesidePath';
import { bridgeLevel, forkLine, onSpan, underSpan, foot, bridgeZ } from './jamalPath';
import {
  lakeViews,
  squareX,
  squareZ,
  onSukraPath,
  inOldTown,
  inSquare,
  heritageStops,
  oldTownWalk,
  oldTownLabel,
} from './oldTown';
import { along, roadLength, roadRoute, streetAt, streetStops, bridge } from './dallu';
import { flags, onPolicePost } from './roundabouts';
import { phatphateDoor } from './phatphateDoor';
import type { Point } from './hill';

// Looking towards increasing Z, the right pavement is on negative X.
export const sprintSpeed = 7.8;
// World Z is shared by all districts. Only the boulevard's lateral
// coordinate is relative to its centre, one left turn beyond Mayalu.
export const margX = squareX - 580;
export const margStart = squareZ + 52;
export const circleZ = 200;
export const gateZ = 380;
export const palaceZ = gateZ + 52;
export const fountainZ = gateZ + 22.5;
export const hotelZ = 284;
export const mallZ = 354;
// The entrance is four metres left of the facade centre, on the crossing.
export const mallDoor = { x: margX + 12, z: mallZ - 4, yaw: Math.PI/2 };
export const mallApproach = {x:margX + 8.85, z:mallDoor.z};
export const enteringMall = (p: Point, dx: number) =>
  dx > .25 && p.x >= margX + 12.65 && p.x <= margX + 13.35 && Math.abs(p.z - mallDoor.z) < 2.6;
// Shops you walk into toward -x: the Gamepal boutiques' glass doors, on the west side by the statue,
// and the bike shop in Ason.
export const gamepalZ = 214;
export const jewelleryZ = 234;
export const boutiqueDoors = [
  { name: 'Gamepal Clothing', route: '/gamepal', x: margX - 12, z: gamepalZ, yaw: -Math.PI / 2 },
  { name: 'Gamepal Jewellery', route: '/jewellery', x: margX - 12, z: jewelleryZ, yaw: -Math.PI / 2 },
  { name: 'Phatphate', route: '/phatphate', x: squareX + phatphateDoor.x, z: squareZ + phatphateDoor.z, yaw: -Math.PI / 2 },
] as const;
export type BoutiqueRoute = (typeof boutiqueDoors)[number]['route'];
/** The shop whose door the player is walking into, if any. */
export const enteringBoutique = (p: Point, dx: number) =>
  dx < -0.25 ? boutiqueDoors.find((d) => p.x <= d.x - 0.65 && p.x >= d.x - 1.35 && Math.abs(p.z - d.z) < 1.5) : undefined;
export const inMarg = ({ x, z }: Point) => Math.abs(x - margX) <= 50 && z >= margStart && z <= palaceZ;
export const crossings = [158, 186, 210, 230, 250, 270, 290, 310, 330, 350, gateZ - 4];
/** The hoops down the middle stop here, leaving the top of the avenue open round the police post. */
export const medianEnd = 348;
export const lamps = [154, 174, ...Array.from({ length: 7 }, (_, i) => 220 + 20 * i)];
export const fenceSpans = Array.from({ length: medianEnd - circleZ - 12 }, (_, i) => circleZ + 12 + i).filter(
  (z) => crossings.every((c) => Math.abs(z - c) >= 2),
);
export const medianBlocked = (z: number) => fenceSpans.some((center) => Math.abs(z - center) < 0.79);
export const dividerWidth = (z: number) => (z >= 166 && z <= 182 ? 0.26 + (z - 166) * 0.105 : 0);

export const statue = { name: 'King Mahendra', local: 'राजा महेन्द्र', x: margX + 4, z: circleZ - 11 };
export const hotelGate = { name: 'Soltini Hotel', local: 'सोल्टिनी होटल', x: margX + 4.5, z: hotelZ + 9.5 };
export const casinoDoor = {
  name: 'Soltini Casino',
  local: 'सोल्टिनी क्यासिनो',
  x: margX + 35.5,
  z: hotelZ + 8,
};
export const pool = { name: 'Soltini pool', local: 'सोल्टिनी पोखरी', x: margX + 24, z: hotelZ + 9 };
export const atSoltini = ({ x, z }: Point) =>
  x >= margX + 33 && x <= margX + 38.1 && Math.abs(z - casinoDoor.z) <= 2.7;
export const enteringCasino = ({ x, z }: Point, dx: number) =>
  dx > 0.25 && x >= margX + 37.7 && x <= margX + 38.04 && Math.abs(z - casinoDoor.z) < 2;

export const shops = [
  {
    name: 'Dusk Terrace',
    local: 'साँझ कौसी',
    sign: 'DUSK TERRACE',
    side: 1,
    z: 158,
    width: 32,
    color: '#303340',
  },
  {
    name: 'Pipal Arcade',
    local: 'पीपल बजार',
    sign: 'PIPAL ARCADE',
    side: 1,
    z: 185,
    width: 22,
    color: '#bd6348',
  },
  {
    name: 'Indigo Lane',
    local: 'नीलो गल्ली',
    sign: 'INDIGO LANE',
    side: 1,
    z: 214,
    width: 20,
    color: '#356080',
  },
  {
    name: 'Juniper Court',
    local: 'धुपी चोक',
    sign: 'JUNIPER COURT',
    side: 1,
    z: 234,
    width: 20,
    color: '#995035',
  },
  {
    name: 'Chilli Roost',
    local: 'पिरो कुखुरा',
    sign: 'CHILLI ROOST',
    side: 1,
    z: 249,
    width: 10,
    color: '#ba392a',
  },
  {
    name: 'Ember Slice',
    local: 'आगो पिज्जा',
    sign: 'EMBER SLICE',
    side: 1,
    z: 259,
    width: 10,
    color: '#114b50',
  },
  {
    name: 'Cloud Cup Coffee',
    local: 'बादल कफी',
    sign: 'CLOUD CUP',
    side: 1,
    z: 319,
    width: 30,
    color: '#b3463a',
  },
  {
    name: 'Durbar Mall',
    local: 'दरबार मल',
    sign: 'DURBAR MALL',
    side: 1,
    z: mallZ,
    width: 40,
    color: '#134254',
  },
  {
    name: 'Gamepal Clothing',
    local: 'गेमपाल लुगा',
    sign: 'CLOTHING',
    side: -1,
    z: gamepalZ,
    width: 20,
    color: '#763148',
  },
  {
    name: 'Gamepal Jewellery',
    local: 'गेमपाल गहना',
    sign: 'JEWELLERY',
    side: -1,
    z: jewelleryZ,
    width: 20,
    color: '#17453b',
  },
  {
    name: 'Gamepal Shoes',
    local: 'गेमपाल जुत्ता',
    sign: 'SHOES',
    side: -1,
    z: 254,
    width: 20,
    color: '#12415a',
  },
  {
    name: 'Soft Tunes Cafe',
    local: 'सफ्ट ट्युन्स क्याफे',
    sign: 'SOFT TUNES',
    side: -1,
    z: 274,
    width: 20,
    color: '#632956',
  },
  {
    name: 'Gamepal Watches',
    local: 'गेमपाल घडी',
    sign: 'WATCHES',
    side: -1,
    z: 294,
    width: 20,
    color: '#242334',
  },
  { name: 'Gamepal Hats', local: 'गेमपाल टोपी', sign: 'HATS', side: -1, z: 314, width: 20, color: '#783436' },
  {
    name: 'Paper Kite',
    local: 'चङ्गा पसल',
    sign: 'PAPER KITE',
    side: -1,
    z: 329,
    width: 10,
    color: '#3f5674',
  },
  {
    name: 'Traffic Police',
    local: 'ट्राफिक प्रहरी',
    sign: 'TRAFFIC POLICE',
    side: -1,
    z: mallZ,
    width: 40,
    color: '#165a99',
  },
].map((shop) => ({ ...shop, x: margX + shop.side * (shop.width >= 30 ? 3.5 : 5.5) }));
export const destinations = [
  busPark,
  statue,
  ...heritageStops,
  ...streetStops.filter((s) => s !== bridge),
  ...shops,
  hotelGate,
  casinoDoor,
  pool,
  { name: 'Palace garden', local: 'दरबार बगैँचा', x: margX, z: gateZ + 8 },
  { name: 'Narayanhiti Palace', local: 'नारायणहिटी दरबार', x: margX, z: palaceZ - 1 },
];
export const parking = [-1, 1].flatMap((side) =>
  [149, 167, 179, 216, 224, 238, 262, 278, 302, 318, 338]
    .filter((z) => side > 0 || z < 334)
    .map((z, i) => ({ x: side * 7.3, z, paint: (i + side + 2) % 4 })),
);
export const trees = [
  150, 163, 181, 192, 207, 218, 226, 237, 245, 257, 265, 277, 285, 301, 307, 325, 335, 345, 365, 373,
];
// Preserve a clear line of sight across the hotel’s garden.
export const avenueTree = (side:number,z:number) => side < 0 || z < hotelZ-16 || z > hotelZ+5;
export const treeX = (z: number) => (z > circleZ ? 9.97 : 9.4);
export const policeVans = [324, 340];
export const policeBikes = [346, 347.4, 348.8, 354, 355.4, 356.8];
export const beds = [-1, 1].flatMap((side) =>
  [gateZ + 12, gateZ + 33].flatMap((z) => [9, 25].map((x) => ({ x: x * side, z }))),
);
export const fountains = [-17, 17];
export const stairStart = palaceZ - 8;
export function onFootpath(x: number, z: number) {
  if (inMarg({ x, z })) {
    const offset = Math.abs(x - margX);
    // The hotel carpet crosses the paving and continues through the gate into the forecourt.
    return z < gateZ && offset > 9 && (offset <= 13.35 || (x > margX && Math.abs(z - hotelZ) < 21));
  }
  // The bus park road crosses the end of Swayambhu Marg.
  if (z >= 0 && z < 14 && x >= -42.3 && x <= 13) return z < 8 || x > 4;
  if (!inSquare({ x, z })) {
    const road = streetAt(x, z);
    return !!road && road.district < 3 && road.width - road.lateral < 1.91;
  }
  x -= squareX;
  z -= squareZ;
  // New Road's raised pavements and the gate's side arches.
  if (inNewRoadArea(x, z)) return newRoadLevel(x, z) > 0;
  if (x >= -403 && x <= schoolFenceX && ((z >= -70 && z < 18) || (z >= 46 && z <= 60)))
    return Math.abs(x + 393) > 6.35;
  if (x >= -519 && x < -403 && z >= 20 && z <= 43) return Math.abs(z - 32) > 6.22;
  return x >= -38 && x <= 80 && Math.abs(z + 63) > 5.14 && Math.abs(z + 63) < 10;
}

export const canRide = (z: number, x = 0, deck = false, motor = false) =>
  (!motor || !onFootpath(x,z)) &&
  !deck &&
  !inside(x, z) &&
  (z >= 0 || x > 300) &&
  (!inMarg({ x, z }) || z < stairStart) &&
  !bridgeLevel(x - squareX, z - squareZ);
export function palaceHeight(x: number, z: number) {
  if (Math.abs(x) > 5 || z < stairStart || z > palaceZ) return 0;
  return Math.min(14, Math.floor((z - stairStart) / 0.4) + 1) * 0.16;
}

// Hotel local +Z faces the main road, local X runs towards the palace.
export const palms = [
  { x: 4.37, z: -3.43 },
  { x: -5.29, z: -3.43 },
  { x: 6.49, z: -15.83 },
  { x: -8.65, z: -17.13 },
];
export function hotelWalk(x: number, z: number, camera = false) {
  const u = z - hotelZ,
    v = 14 - x;
  if (u < -19.5 || u > 11.66 || v < -24.03 || v > 0.651) return false;
  if (!camera && u < -8.58 && Math.abs(v + 11) > 1.58 && v > -20.42) return false;
  if (u < 6.41 && v > -1.68) return false;
  if (u < -0.1 && v < -23.68) return false;
  if (camera) return true;
  if (Math.abs(u - 8) > 3.15 && Math.abs(u - 8) < 4.47 && v < -20.36) return false;
  if (palms.some((p) => Math.abs(u - p.x) < 1.21 && Math.abs(v - p.z) < 1.21)) return false;
  if (Math.hypot(u+.5,v+10)<5.08) return false;
  if (v > -3.75 && u < 6.41 && u > 5.1) return false;

  if (Math.abs(Math.abs(u) - 5.09) < 0.91 && v < -15.61 && v > -21.65) return false;
  return true;
}
export function avenueLocation(p: Point) {
  const { z } = p;
  if (inOldTown(p.x, z)) return oldTownLabel(p);
  if (!inMarg(p)) return p.x < -13 ? busPark.name : 'Swayambhu Marg';
  const x = p.x - margX;
  if (atSoltini(p)) return casinoDoor.name;
  if (x > 3 && Math.abs(z - hotelZ) < 20) return x > 13.35 ? 'Soltini courtyard' : hotelGate.name;
  const shop = shops.find((q) => x * q.side > 3 && Math.abs(q.z - z) < q.width / 2);
  if (shop) return shop.name;
  if (z > stairStart - 5) return 'Narayanhiti Palace';
  if (z >= gateZ) return 'Narayanhiti · Palace garden';
  if (Math.abs(z - circleZ) < 14) return 'King Mahendra · Durbar Marg';
  return 'Durbar Marg';
}
export function cameraBlocked(x: number, z: number) {
  if (!inMarg({ x, z })) return x < -13 && z < 34 ? !parkWalk(x, z) : !oldTownWalk(x, z, true);
  x -= margX;
  if (Math.abs(z - circleZ) < 4) return Math.hypot(x, z - circleZ) < 3.28;
  if (x > 13.35 && z < gateZ) return !hotelWalk(x, z, true);
  return (z < gateZ && Math.abs(x) > 13.45) || z > palaceZ - 0.1;
}
export function onAvenue(x: number, z: number) {
  if (!inMarg({ x, z })) return x < -13 && z < 34 ? parkWalk(x, z) : oldTownWalk(x, z);
  x -= margX;
  const width = Math.abs(x);
  if (z < gateZ) {
    if (
      Math.abs(width - 7.3) < 1.26 &&
      parking.some((c) => Math.sign(c.x) === Math.sign(x) && Math.abs(c.z - z) < 2.45)
    )
      return false;
    if (
      Math.abs(x + 7.3) < 1.39 &&
      (policeVans.some((v) => Math.abs(v - z) < 2.9) || policeBikes.some((b) => Math.abs(b - z) < 0.72))
    )
      return false;
    if (Math.abs(z - circleZ) < 3.75 && width >= 13.35) return width < 32;
    if (x > 13.35) return hotelWalk(x, z);
    if (width > 13.35 || Math.hypot(x, z - circleZ) < 5.94) return false;
    if ((width < 0.56 && medianBlocked(z)) || (dividerWidth(z) && width < dividerWidth(z) + 0.39))
      return false;
    if (onPolicePost(x + margX - squareX, z - squareZ)) return false;
    if (width < 0.62 && lamps.some((l) => Math.abs(z - l) < 0.65)) return false;
    if (
      trees.some(
        (t) =>
          avenueTree(x,t) && Math.abs(z - t) < (t > circleZ ? 1.34 : 0.92) &&
          Math.abs(width - treeX(t)) < (t > circleZ ? 1.16 : 0.9),
      )
    )
      return false;
    if (z < gateZ - 1) return true;
  }
  if (Math.abs(z - gateZ) < 1 && width > 4.65) return false;
  if (Math.abs(z - gateZ - flags.inside) < 0.8 && Math.abs(width - flags.middle) < flags.half + 0.4) return false;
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
export function streetRoute(
  from: Point & { deck?: boolean },
  to: Point,
  clear: (x: number, z: number) => boolean,
): Point[] {
  if (from.deck && upperLevel(from.x - squareX, from.z - squareZ)) {
    const exit = flyoverExit(from.x - squareX, from.z - squareZ).map(([x, z]) => ({
      x: x + squareX,
      z: z + squareZ,
    }));
    return [...exit, ...streetRoute(exit.at(-1)!, to, clear)];
  }
  // Enter and leave the boulevard through the same planted Mayalu fork.
  if (inMarg(from) || inMarg(to)) {
    if (inMarg(from) && inMarg(to)) return searchGrid(from, to, clear);
    const bend = lakeViews[7];
    const turn = [
      { x: margX + 13, z: 134 },
      { x: margX + 8, z: 137 },
      { x: margX + 5, z: 142 },
    ];
    const entry = turn.at(-1)!;
    if (inMarg(to)) return [...streetRoute(from, bend, clear), ...turn, ...searchGrid(entry, to, clear)];
    return [
      ...searchGrid(from, entry, clear),
      ...turn.slice(0, -1).reverse(),
      ...streetRoute(bend, to, clear),
    ];
  }
  // Only the east stair foot connects the raised crossing to the market.
  const above = (p: Point & { deck?: boolean }) =>
    onSpan(p.x - squareX, p.z - squareZ) && (p.deck || !underSpan(p.x - squareX));
  const entry = { x: squareX + foot, z: squareZ + bridgeZ };
  const upstairs = (p: Point) => above(p) && p.x < entry.x;
  if (upstairs(from) && upstairs(to)) return [to];
  if (upstairs(from)) return [entry, ...streetRoute(entry, to, clear)];
  if (upstairs(to)) return [...streetRoute(from, entry, clear), to];
  const streetClear = (x: number, z: number) =>
    (x >= entry.x || underSpan(x - squareX) || !onSpan(x - squareX, z - squareZ)) && clear(x, z);
  // Enter from Swayambhu or either end of the gallis. Follow the street
  // centre through bends instead of cutting through the Durbar Marg links.
  function anchor(p: Point) {
    if (inSquare(p)) return { d: roadLength, point: along(roadLength), endpoint: true };
    if (p.z <= 14 || inside(p.x,p.z) || (p.x < -13 && p.z < 34)) return { d: 0, point: along(0), endpoint: true };
    const q = streetAt(p.x, p.z);
    if (q) return { d: q.distance, point: along(q.distance), endpoint: false };
  }
  const a = anchor(from),
    b = anchor(to);
  if (a && b && Math.abs(a.d - b.d) > 1) {
    const first = a.endpoint ? gridRoute(from, a.point, streetClear) : [a.point];
    const last = b.endpoint ? gridRoute(b.point, to, streetClear) : [to];
    if (first.length && last.length) {
      // Drop duplicate junction points but preserve the exact destination object.
      const route = [...first, ...roadRoute(a.d, b.d), b.point, ...last];
      return route.filter(
        (p, i) => i === route.length - 1 || p.x !== route[i + 1].x || p.z !== route[i + 1].z,
      );
    }
  }
  return gridRoute(from, to, streetClear);
}

// The shortest grid route hugs the railings for the length of Sukra Path.
// Use the carriageway through the junction and peel off before the rickshaws.
const sukraLine = [
  [110, 101],
  [110, -51],
  [108, -56],
  [103, -60],
  [98, -63],
  [-49, -63],
  [-54, -64],
  [-59, -71],
  [-64, -71],
].map(([x, z]) => ({ x: x + squareX, z: z + squareZ }));

const marketLine = forkLine.map(([x, z]) => ({ x: x + squareX, z: z + squareZ }));

function gridRoute(from: Point, to: Point, clear: (x: number, z: number) => boolean): Point[] {
  // Keep the camera between the temples before turning around the police
  // booth. Use the grid for entry and final approaches.
  const inLane = (p: Point) => shortcut(p.x - squareX, p.z - squareZ);
  if (inLane(from) || inLane(to)) return searchGrid(from, to, clear);
  if (inSquare(from) && inSquare(to)) {
    const line = marketLine.filter((p) => p.x < Math.max(from.x, to.x) && p.x > Math.min(from.x, to.x));
    if (from.x < to.x) line.reverse();
    if (line.length >= 2 && line.every((p) => clear(p.x, p.z))) {
      const first = gridRoute(from, line[0], clear);
      const last = gridRoute(line[line.length - 1], to, clear);
      if (first.length && last.length) return [...first, ...line.slice(1, -1), ...last];
    }
    const index = (p: Point) => (p.x > squareX - 382 ? -1 : guideIndex(p.x - squareX, p.z - squareZ));
    const a = index(from),
      b = index(to);
    if (Math.max(a, b) > 0 && Math.abs(a - b) > 1) {
      const line = lakeLine
        .filter((_, i) => i > Math.min(a, b) && i < Math.max(a, b))
        .map(([x, z]) => ({ x: x + squareX, z: z + squareZ }));
      if (a > b) line.reverse();
      const first = searchGrid(from, line[0], clear);
      const last = searchGrid(line[line.length - 1], to, clear);
      if (first.length && last.length) return [...first, ...line.slice(1), ...last];
    }
  }
  const reverse = onSukraPath(from);
  const [start, end] = reverse ? [to, from] : [from, to];
  if (onSukraPath(end) && !onSukraPath(start) && inSquare(start) && start.z > squareZ - 51) {
    const line = sukraLine.filter(
      (p) =>
        p.z <= start.z &&
        p.x >= end.x &&
        (p.x >= squareX - 49 || end.z < squareZ - 68 || end.x < squareX - 101),
    );
    if (reverse) line.reverse();
    if (line.length && line.every((p) => clear(p.x, p.z))) {
      const first = searchGrid(from, line[0], clear);
      const last = searchGrid(line[line.length - 1], to, clear);
      if (first.length && last.length) return [...first.slice(0, -1), ...line.slice(1, -1), ...last];
    }
  }
  return searchGrid(from, to, clear);
}

function searchGrid(from: Point, to: Point, clear: (x: number, z: number) => boolean) {
  const queue: { x: number; z: number; parent: number }[] = [];
  for (const x of new Set([Math.round(from.x), Math.floor(from.x), Math.ceil(from.x)])) {
    for (const z of new Set([Math.round(from.z), Math.floor(from.z), Math.ceil(from.z)])) {
      if (clear(x, z) && clear(from.x, z) && clear(x, from.z)) queue.push({ x, z, parent: -1 });
    }
  }
  queue.sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z));
  const key = (x: number, z: number) => z * 4096 + x;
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
      if ((z < 0 && x < 300 && !inside(x, z)) || seen.has(id) || !clear(x, z) || !clear(x - dx * 0.5, z - dz * 0.5))
        continue;
      seen.add(id);
      queue.push({ x, z, parent: i });
    }
  }
  return [];
}
