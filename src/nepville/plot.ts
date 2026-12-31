// The farm in metres: the camera, where the farmer can walk, and what is under a tap.
import { focal } from '../lounge/terrain';
import { decor } from './buildings';
import type { Farm, Thing } from './farm';
import { across, gap, landSides, middle, origin, plotOf, plotTiles, sizeOf, tile, tileAt } from './grid';
import { homes, type HomeId } from './homes';

export type Point = { x: number; z: number };
export type Camera = Point & { y: number; angle: number; tilt: number };

export function farmCamera(target: Point, angle: number, distance: number, tilt: number): Camera {
  const reach = distance * Math.cos(tilt);
  return { x: target.x + reach * Math.sin(angle), z: target.z + reach * Math.cos(angle), y: distance * Math.sin(tilt), angle, tilt };
}
/** The point `level` metres up that a tap points at. Uses the same lens as the drawing. */
export function groundAt(cam: Camera, x: number, y: number, width: number, height: number, level = 0) {
  const vertical = (1 - (2 * y) / height) / focal;
  const down = Math.sin(cam.tilt) - vertical * Math.cos(cam.tilt);
  if (down < 0.01) return;
  const depth = (cam.y - level) / down;
  if (depth <= 0) return;
  const side = ((((2 * x - width) / height) * depth) / focal);
  const ahead = depth * (Math.cos(cam.tilt) + vertical * Math.sin(cam.tilt));
  return {
    x: cam.x + side * Math.cos(cam.angle) - ahead * Math.sin(cam.angle),
    z: cam.z - side * Math.sin(cam.angle) - ahead * Math.cos(cam.angle),
  };
}
/** Where a point in the world is on the screen, and how many pixels a metre is there. */
export function onScreen(cam: Camera, x: number, y: number, z: number, width: number, height: number) {
  const [dx, dy, dz] = [x - cam.x, y - cam.y, z - cam.z];
  const side = dx * Math.cos(cam.angle) - dz * Math.sin(cam.angle),
    back = dx * Math.sin(cam.angle) + dz * Math.cos(cam.angle);
  const depth = -back * Math.cos(cam.tilt) - dy * Math.sin(cam.tilt);
  if (depth < 0.2) return;
  const up = dy * Math.cos(cam.tilt) - back * Math.sin(cam.tilt),
    metre = (focal * height) / (2 * depth);
  return { x: width / 2 + side * metre, y: height / 2 - up * metre, metre };
}

// ---------------------------------------------------------------------------
/** Fields, paths and flower beds are walked over; everything else is walked round. */
export const isFlat = (kind: string) => kind === 'field' || (decor as Record<string, { flat?: boolean }>)[kind]?.flat === true;
/** How far in from its tiles a thing starts to be solid. */
const edge = (kind: string) => (kind === 'tree' ? 0.75 : 0.22);
export function solidAt(farm: Farm, x: number, z: number) {
  return farm.things.some((t) => {
    if (isFlat(t.kind)) return false;
    const c = middle(t.kind, t),
      [w, d] = sizeOf(t.kind, t.turn),
      e = edge(t.kind);
    return Math.abs(x - c.x) < (w * tile) / 2 - e && Math.abs(z - c.z) < (d * tile) / 2 - e;
  });
}
/** The valley inside its fence, and the gate to the bus stop. */
export function inValley(x: number, z: number) {
  if (x >= -30.6 && x <= -27 && z > 2 && z < 5) return true;
  return x > -28.4 && x < 24.3 && z > -14 && z < 38.4;
}
export function onLand(farm: Farm, x: number, z: number) {
  const t = tileAt(x, z);
  const plot = plotOf(t.x, t.z);
  return plot < 0 || farm.land.includes(plot);
}
/** Where the farmer may stand. Work out the fence once, then ask about many places. */
export function walkable(farm: Farm) {
  const fences = landSides(farm.land);
  const fenced = (x: number, z: number) =>
    fences.some((f) => {
      const [across, along] = f.along === 'x' ? [z - f.z, x - f.x] : [x - f.x, z - f.z];
      const inGap = f.outer && along > gap.from * tile + 0.1 && along < gap.to * tile - 0.1;
      return Math.abs(across) < 0.16 && along > -0.1 && along < plotTiles * tile + 0.1 && !inGap;
    });
  return (x: number, z: number) => inValley(x, z) && onLand(farm, x, z) && !solidAt(farm, x, z) && !fenced(x, z);
}

// ---------------------------------------------------------------------------
const heights: Record<string, number> = {
  field: 0.7, tree: 2.6, path: 0, flowers: 0.6, scarecrow: 1.7, bench: 0.8, lamp: 3, tulsi: 1.4, flags: 2.6, dhara: 1.3, pond: 0.3,
  house: 4, barn: 4, silo: 4, tank: 3.6, well: 2.4, board: 1.9, haystack: 1.7, chautari: 3.6, swing: 4, stupa: 2.6,
};
export const heightOf = (kind: string) => heights[kind] ?? (Object.hasOwn(homes, kind) ? 1.4 : 2.8);
/** How high the bubble over a thing floats, and how big it is. */
export const bubbleAt = (kind: string) => (kind === 'field' ? { y: 1.15, size: 0.92 } : { y: heightOf(kind) + 0.45, size: 1.35 });
/** The nearest thing under a tap: roofs and leaves in front hide what is behind them. */
export function thingAt(farm: Farm, cam: Camera, x: number, y: number, width: number, height: number): Thing | undefined {
  for (let h = 4.2; h >= 0; h -= 0.3) {
    const p = groundAt(cam, x, y, width, height, h);
    if (!p) continue;
    const hit = farm.things.find((t) => {
      if (heightOf(t.kind) < h - 0.01) return false;
      const c = middle(t.kind, t),
        [w, d] = sizeOf(t.kind, t.turn);
      // Up high only the middle of a thing counts, so gaps between roofs stay open.
      const inset = h > 1 ? 0.3 : 0;
      return Math.abs(p.x - c.x) < (w * tile) / 2 - inset && Math.abs(p.z - c.z) < (d * tile) / 2 - inset;
    });
    if (hit) return hit;
  }
}
/** The square of land under a tap, bought or not. */
export function plotUnder(p: Point) {
  const t = tileAt(p.x, p.z);
  return t.x >= 0 && t.z >= 0 && t.x < across && t.z < across ? plotOf(t.x, t.z) : -1;
}

/** Where an animal is in its yard: wandering between the shelter and the fence. */
export function animalSpot(t: Thing, index: number, time: number) {
  const { room } = homes[t.kind as HomeId];
  const [w, d] = homes[t.kind as HomeId].size;
  const phase = time * (t.kind === 'coop' || t.kind === 'duckpond' ? 0.8 : 0.42) + index * 2.17 + t.id;
  const span = (w * tile - 1.3) / room;
  const x = (index - (room - 1) / 2) * span + 0.26 * Math.sin(phase),
    z = d * tile * 0.2 + 0.28 * Math.cos(phase * 0.9);
  const yaw = phase + Math.PI / 2;
  const turn = ((t.turn ?? 0) * Math.PI) / 2,
    c = middle(t.kind, t);
  return {
    x: c.x + x * Math.cos(turn) + z * Math.sin(turn),
    z: c.z - x * Math.sin(turn) + z * Math.cos(turn),
    yaw: yaw + turn,
    stride: Math.sin(phase * 8) * 0.19,
  };
}

/** Search quarter-metre steps for a way round things. */
export function aisleRoute(start: Point, end: Point, clear: (x: number, z: number) => boolean): Point[] {
  const queue = [{ x: Math.round(start.x * 4), z: Math.round(start.z * 4), parent: -1 }];
  const key = (x: number, z: number) => (x + 140) * 320 + z + 80;
  const visited = new Set([key(queue[0].x, queue[0].z)]);
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    if (Math.hypot(node.x / 4 - end.x, node.z / 4 - end.z) < 0.26) {
      const path = [end];
      for (let k = i; k > 0; k = queue[k].parent) path.push({ x: queue[k].x / 4, z: queue[k].z / 4 });
      return path.reverse();
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = node.x + dx,
        z = node.z + dz,
        k = key(x, z);
      if (visited.has(k) || !clear(x / 4, z / 4)) continue;
      visited.add(k);
      queue.push({ x, z, parent: i });
    }
  }
  return [];
}
export const farmEdge = { left: origin.x, right: origin.x + across * tile, back: origin.z, front: origin.z + across * tile };
