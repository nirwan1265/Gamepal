import {
  gangaBounds,
  indra,
  copperware,
  wallBlocks,
  durbar,
  kumari,
  crafts,
  tower,
  pathBlocked,
  terraceLevel,
} from './gangaPath';
import {
  northBounds,
  northLevel,
  kastha,
  bhairav,
  bell,
  octagon,
  binayak,
  garuda,
  shrineFootprints,
} from './northCourt';
import { courtLevel, templeFootprints } from './maruCourt';
import { bridge, streetAt, onStreet, yatkhaEnd } from './dallu';
import { pondLevel, shortcut, upperLevel, lakeStops, lakeBounds, lakeBlocked, lakeLabel } from './lakesidePath';
import {
  onSpan,
  underSpan,
  foot,
  bridgeLevel,
  jamalBlocked,
  jamalBounds,
  jamalLabel,
  jamalStops,
} from './jamalPath';
import { phatphateDoor, phatphateStop } from './phatphateDoor';
import { annapurnaStop, asonBlocked, asonBounds, asonStop, balkumariStop } from './asonPath';
import { janbahalBlocked, janbahalBounds, janbahalStop, tailorStop } from './janbahalPath';
import { inNewRoadArea, newRoadBlocked, newRoadBounds, newRoadLabel, newRoadLevel, newRoadStops } from './newRoadPath';
import type { Point } from './hill';

// +X is south, +Z east. Distances are compressed for the existing Durbar Marg block.
const yatkhaGate = {
  name: 'Basantapur Durbar Square',
  local: 'वसन्तपुर दरबार क्षेत्र',
  x: 40,
  z: 170,
  lookX: 74,
  lookZ: 168,
};
const sites = [
  yatkhaGate,
  { name: 'Maju Dega', local: 'माजु देगः', x: 74, z: 145, lookX: 74, lookZ: 168 },
  kastha,
  kumari,
  { name: 'Jagannath Temple', local: 'जगन्नाथ मन्दिर', x: 12, z: 114, lookX: 12, lookZ: 103 },
  { name: 'Hanuman Dhoka', local: 'हनुमानढोका', x: 23, z: 109, lookX: 23, lookZ: 105 },
  { name: 'Taleju Temple', local: 'तलेजु भवानी', x: -14, z: 110, lookX: -26, lookZ: 114 },
  tower,
  { name: 'Yatkha pagoda', local: 'यट्खा मन्दिर', x: 52, z: 172, lookX: 52, lookZ: 161 },
  { name: 'Shiva Parvati Temple', local: 'शिव पार्वती मन्दिर', x: 60, z: 141, lookX: 46, lookZ: 141 },
  { name: 'White shikhara', local: 'सेतो शिखर', x: 80, z: 146, lookX: 79.3, lookZ: 155.2 },
  { name: 'Ganesh shrine', local: 'गणेश मन्दिर', x: 84, z: 149, lookX: 83.55, lookZ: 154 },
  bhairav,
  bell,
  octagon,
  garuda,
  binayak,
  durbar,
  crafts,
  indra,
  copperware,
  janbahalStop,
  tailorStop,
  balkumariStop,
  asonStop,
  annapurnaStop,
  ...jamalStops,
  ...lakeStops,
  { name: 'Sukra Path', local: 'शुक्रपथ', x: 63, z: -63, lookX: 20, lookZ: -63 },
  ...newRoadStops,
  phatphateStop,
];
// The existing square keeps its own coordinates for its models and steps.
export const squareX = yatkhaEnd - 34,
  squareZ = 90;
export const plaza = [33, 113, 109, 192];
const pavedCourts = [plaza, northBounds, ...gangaBounds];
const courts = [...pavedCourts, ...janbahalBounds, ...asonBounds, ...jamalBounds, ...lakeBounds, ...newRoadBounds];
export const inSquare = ({ x, z }: Point) =>
  courts.some(([a, b, c, d]) => x >= squareX + a && x <= squareX + c && z >= squareZ + b && z <= squareZ + d);
export const onSukraPath = (p: Point) =>
  p.x < squareX + 96 && (p.z < squareZ - 52 || p.x < squareX - 282) && inSquare(p);
// East of world x 300 nothing belongs to the Swayambhu hill, so New Road can run past world z 0.
export const eastOfHill = (x: number) => x > 300;
export const inOldTown = (x: number, z: number) =>
  (z >= 0 || eastOfHill(x)) && (inSquare({ x, z }) || (z >= 14 && !!streetAt(x, z)));
const worldBlock = ([a, b, c, d]: number[]) => [a + squareX, b + squareZ, c + squareX, d + squareZ];
// Janbahal and Ason have their own continuous paving mesh. Only add its outline to the map.
export const pavedBlocks = pavedCourts.map(worldBlock);
export const streetBlocks = [
  ...pavedBlocks,
  ...janbahalBounds.map(worldBlock),
  ...asonBounds.map(worldBlock),
  ...jamalBounds.map(worldBlock),
  ...lakeBounds.map(worldBlock),
  ...newRoadBounds.map(worldBlock),
];
export const heritageStops = sites.map((s) => ({
  ...s,
  x: s.x + squareX,
  z: s.z + squareZ,
  lookX: s.lookX + squareX,
  lookZ: s.lookZ + squareZ,
}));
export const lakeViews = lakeStops.map((stop) => heritageStops.find((s) => s.name === stop.name)!);
// The pavement ends at local z 42, just in front of the double doors.
export const rosieDoorstep = { x: lakeViews[5].x, z: squareZ + 40, yaw: Math.PI };
export const enteringRosie = ({ x, z }: Point, dz: number) =>
  dz > 0.15 && Math.abs(x - rosieDoorstep.x) <= 1.32 && z >= squareZ + 41.6 && z <= squareZ + 42;

export const jamalViews = jamalStops.map((stop) => heritageStops.find((s) => s.name === stop.name)!);
export const maru = heritageStops[0];
export const balkumariView = heritageStops.find((s) => s.name === balkumariStop.name)!;
export const ason = heritageStops.find((s) => s.name === asonStop.name)!;
export const annapurnaView = heritageStops.find((s) => s.name === annapurnaStop.name)!;
export const janbahal = heritageStops.find((s) => s.name === janbahalStop.name)!;
export const whiteDurbar = heritageStops.find((s) => s.name === durbar.name)!;
export const market = heritageStops.find((s) => s.name === crafts.name)!;
export const kalBhairav = heritageStops.find((s) => s.name === bhairav.name)!;
heritageStops.splice(1, 0, bridge);

export const otherMonuments = [
  // centre, width and depth of the plinth, roof count, plinth count, height of one rise
  [-26, 114, 18, 18, 3, 12, 0.67],
];
export const monuments = [...templeFootprints, ...otherMonuments, ...shrineFootprints];
export const buildings = [
  // Keep the older brick range and its roof inside the white return wall.
  [89, 106, 26, 10],
  [29, 100, 20, 10],
  [35, 158.75, 4, 7.5],
  [106, 162, 6, 16],
  [35, 134, 9, 8],
  [35, 146.5, 9, 17],
];
export const palaceWings = [
  [65, 106, 22, 14],
  [90, 112, 28, 2],
  [31, 117, 24, 8],
];
export const stalls = [
  [70, 190],
  [75, 190],
  [80, 190],
  [46, 190],
  [51, 190],
  [56, 190],
  [61, 190],
];

const solidWalls = [...buildings, ...palaceWings, ...wallBlocks];
export function oldTownWalk(x: number, z: number, camera=false) {
  if (onStreet(x, z)) return true;
  if (!inSquare({ x, z })) return false;
  x -= squareX;
  z -= squareZ;
  for (const [u, v, w, d] of solidWalls)
    if (Math.abs(x - u) < w / 2 + 0.42 && Math.abs(z - v) < d / 2 + 0.42) return false;
  if (inNewRoadArea(x, z)) return !newRoadBlocked(x, z);
  if (x < -282) return !jamalBlocked(x, z, camera) && !lakeBlocked(x, z, camera);
  if (x < -184) return !asonBlocked(x, z, camera);
  if (x < -101) return !janbahalBlocked(x, z);
  if (pathBlocked(x, z)) return false;
  if (courtLevel(x, z) === -1 || northLevel(x, z) === -1) return false;
  for (const [u, v, w, d] of otherMonuments) {
    if (Math.abs(x - u) >= w / 2 + 0.35 || Math.abs(z - v) >= d / 2 + 0.35) continue;
    return false;
  }

  return !stalls.some(([u, v]) => Math.abs(x - u) < 1.97 && Math.abs(z - v) < 1.51);
}
export function oldTownGround(x: number, z: number, deck = false) {
  if (!inSquare({ x, z })) {
    const q = streetAt(x, z);
    if (q) return q.district < 3 && q.width - q.lateral < 1.91 ? 0.175 : 0.075;
  }
  x -= squareX;
  z -= squareZ;
  if (inNewRoadArea(x, z)) return 0.075 + newRoadLevel(x, z);
  if (x < -282) return 0.075 + pondLevel(x,z) + (deck ? upperLevel(x, z) : 0) + bridgeLevel(x, z, deck);
  const level = courtLevel(x, z) ?? northLevel(x, z);
  if (level !== undefined && level >= 0) return 0.075 + level;
  return 0.075 + terraceLevel(x, z);
}
export function oldTownLabel(p: Point) {
  if (!inSquare(p)) return streetAt(p.x, p.z)?.name ?? 'Swayambhu Marg';
  const x = p.x - squareX,
    z = p.z - squareZ;
  if (inNewRoadArea(x, z)) return newRoadLabel(x, z);
  if (shortcut(x, z) || (x < -384 && (!onSpan(x, z) || underSpan(x)))) return lakeLabel(x, z);
  if (z < -52 && x < 96) {
    if (Math.hypot(x - phatphateDoor.x, z - phatphateDoor.z) < 2.6) return phatphateStop.name;
    if (x < -282) return jamalLabel(x, z);
    if (x <= -253) return asonStop.name;
    if (Math.abs(x - balkumariStop.lookX) < 4) return balkumariStop.name;
    if (x <= -136 && x >= -166) return 'Janbahal';
    if (x < -63 && z < -63) return 'Yogbir Singh Marg';
    return x < -40 ? 'Indra Chowk' : 'Sukra Path';
  }
  if (terraceLevel(x, z) > 0) return crafts.name;
  let best = x >= 104 && z <= 113 ? 'Ganga Path' : 'Basantapur Durbar Square',
    distance = 10;
  for (const s of heritageStops.slice(1)) {
    const d = Math.min(Math.hypot(p.x - s.x, p.z - s.z), Math.hypot(p.x - s.lookX, p.z - s.lookZ));
    if (d < distance) {
      distance = d;
      best = s.name;
    }
  }
  return best;
}

// Resolve one horizontal substep. A deck has a different floor and rail
// boundary from the street directly below it. Only a stair foot changes floors.
export function bridgeStep(
  p: Point & { deck: boolean },
  nextX: number,
  nextZ: number,
  clear: (x: number, z: number) => boolean,
): boolean | undefined {
  const x = nextX - squareX,
    z = nextZ - squareZ;
  if (x < -370 && x > -418) {
    const was = upperLevel(p.x - squareX, p.z - squareZ);
    const next = upperLevel(x, z);
    if (p.deck && was) {
      if (next) return Math.abs(next - was) < 0.18 ? true : undefined;
      if (was > 0.17) return;
    }
    if (next > 0 && next <= 0.17) return true;
    if (onSpan(x, z) && x < foot) {
      if (p.deck || p.x >= squareX + foot) return true;
      if (!underSpan(x)) return;
    } else if (p.deck && onSpan(p.x - squareX, p.z - squareZ) && x < foot) return;
  }
  return clear(nextX, nextZ) ? false : undefined;
}
