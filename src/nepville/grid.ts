// The farm's ground: 40 by 40 tiles, sold in 25 squares of land. Everything stands on tiles.
// Tiles count from the corner by the bus gate: x runs away from the road, z toward the viewer.
import { buildings, decor, type Building, type Decor } from './buildings';
import { homes, type Home } from './homes';
import { stations, type Station } from './stations';

export const tile = 1.15,
  across = 40,
  plotTiles = 8,
  plotsAcross = across / plotTiles;
export const origin = { x: -25, z: -10 };
export type Spot = { x: number; z: number; turn?: number };

/** What the shop sells to put on the farm, apart from trees and fields. */
export const structures: Record<string, Building | Decor | Home | Station> = { ...buildings, ...homes, ...stations, ...decor };
export function sizeOf(kind: string, turn = 0): [number, number] {
  const [w, d] = kind === 'field' || kind === 'tree' ? [2, 2] : structures[kind].size;
  return turn % 2 ? [d, w] : [w, d];
}
/** The middle of a thing in metres. */
export function middle(kind: string, { x, z, turn }: Spot) {
  const [w, d] = sizeOf(kind, turn);
  return { x: origin.x + (x + w / 2) * tile, z: origin.z + (z + d / 2) * tile };
}
export const tileAt = (x: number, z: number) => ({ x: Math.floor((x - origin.x) / tile), z: Math.floor((z - origin.z) / tile) });
export const plotOf = (x: number, z: number) =>
  x < 0 || z < 0 || x >= across || z >= across ? -1 : Math.floor(x / plotTiles) + plotsAcross * Math.floor(z / plotTiles);
export const plotCorner = (plot: number) => ({ x: (plot % plotsAcross) * plotTiles, z: Math.floor(plot / plotsAcross) * plotTiles });

// ---------------------------------------------------------------------------
// Land. The four squares by the gate are yours from the start. The rest open outward with levels.
export const firstLand = [0, 1, 5, 6];
const steps = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 27, 30];
const outward = Array.from({ length: plotsAcross ** 2 }, (_, i) => i)
  .filter((i) => !firstLand.includes(i))
  .sort((a, b) => far(a) - far(b) || a - b);
function far(plot: number) {
  const c = plot % plotsAcross,
    r = Math.floor(plot / plotsAcross);
  return Math.max(c, r) * 10 + Math.min(c, r) + (c < r ? 0.5 : 0);
}
export const land = Array.from({ length: plotsAcross ** 2 }, (_, plot) => {
  const i = outward.indexOf(plot);
  return i < 0 ? { level: 1, cost: 0 } : { level: steps[i], cost: 200 + 130 * i + 20 * i * i };
});
/** Land can be bought next to land you have. */
export const touching = (owned: readonly number[], plot: number) =>
  owned.some((o) => {
    const dx = Math.abs((o % plotsAcross) - (plot % plotsAcross)),
      dz = Math.abs(Math.floor(o / plotsAcross) - Math.floor(plot / plotsAcross));
    return dx + dz === 1;
  });

// ---------------------------------------------------------------------------
// The fence line round your land.
/** Where the way out is, counted in tiles along a side: the middle two. */
export const gap = { from: 3, to: 5 };
export type Side = { x: number; z: number; along: 'x' | 'z'; outer: boolean };
/** Every side of your land that something else begins at. Outer sides have a way through. */
export function landSides(owned: readonly number[]): Side[] {
  const has = (c: number, r: number) => c >= 0 && r >= 0 && c < plotsAcross && r < plotsAcross && owned.includes(c + r * plotsAcross);
  const inside = (n: number) => n >= 0 && n < plotsAcross;
  const span = plotTiles * tile;
  return owned.flatMap((plot) => {
    const [c, r] = [plot % plotsAcross, Math.floor(plot / plotsAcross)];
    const t = plotCorner(plot);
    const [x, z] = [origin.x + t.x * tile, origin.z + t.z * tile];
    const sides: Side[] = [];
    if (!has(c, r - 1)) sides.push({ x, z, along: 'x', outer: !inside(r - 1) });
    if (!has(c, r + 1)) sides.push({ x, z: z + span, along: 'x', outer: !inside(r + 1) });
    if (!has(c - 1, r)) sides.push({ x, z, along: 'z', outer: !inside(c - 1) });
    if (!has(c + 1, r)) sides.push({ x: x + span, z, along: 'z', outer: !inside(c + 1) });
    return sides;
  });
}

// ---------------------------------------------------------------------------
export type Placed = Spot & { id: number; kind: string };
const overlaps = (a: Placed, kind: string, s: Spot) => {
  const [aw, ad] = sizeOf(a.kind, a.turn),
    [w, d] = sizeOf(kind, s.turn);
  return a.x < s.x + w && s.x < a.x + aw && a.z < s.z + d && s.z < a.z + ad;
};
/** Whether a thing fits: all on your land and on nothing else. `self` may overlap itself when moving. */
export function fits(things: readonly Placed[], owned: readonly number[], kind: string, s: Spot, self?: number) {
  if (!Number.isInteger(s.x) || !Number.isInteger(s.z)) return false;
  const [w, d] = sizeOf(kind, s.turn);
  for (let x = s.x; x < s.x + w; x++) for (let z = s.z; z < s.z + d; z++) if (!owned.includes(plotOf(x, z))) return false;
  return !things.some((t) => t.id !== self && overlaps(t, kind, s));
}
/** The free place nearest to a tile. */
export function nearestFree(things: readonly Placed[], owned: readonly number[], kind: string, near: Spot, self?: number): Spot | undefined {
  let best: Spot | undefined,
    least = Infinity;
  const [w, d] = sizeOf(kind, near.turn);
  // Fields and trees line up in twos.
  const step = kind === 'field' || kind === 'tree' ? 2 : 1;
  for (let x = 0; x <= across - w; x += step)
    for (let z = 0; z <= across - d; z += step) {
      const away = Math.hypot(x - near.x, z - near.z);
      if (away >= least) continue;
      const s = { x, z, turn: near.turn };
      if (!fits(things, owned, kind, s, self)) continue;
      best = s;
      least = away;
    }
  return best;
}
