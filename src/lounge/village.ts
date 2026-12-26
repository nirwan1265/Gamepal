import { blocked } from './life';
import { stationObstacle } from './station';
import { games, type Game } from '../data/games';

export const districtNames = {
  Card: 'Card Lane',
  Board: 'Board Garden · Across the bridge',
  Outdoor: 'Riverside Stadiums',
} as const;

export const bounds = { west: -60, east: 109, north: -18.5, south: 294 };
export const shrine = { x: 4.95, z: -9.7, radius: 1.3 };
export const houseDepth = 4.5;
export const doorway = { width: 1.86, height: 2.75, recess: 1.18 };
export const porch = { depth: 1.55, rise: .17, overhang: .16 };
// Board Garden faces north toward the market bridge.
export const facing = (house: VillageHouse) => house.game.kind==='Board' ? -1 : 1;
export const houseFront = (house: VillageHouse) => house.z + facing(house)*houseDepth / 2;
export const signHeight = 2.86;

export interface VillageHouse {
  game: Game;
  x: number;
  z: number;
  width: number;
  style: number;
}

// Place Marriage on the square, then branch out along the upper lane.
// The sports stands sit across the east bridge.
const plots: Record<Game['kind'], number[]> = {
  Card: [0, -7.7, 8.1, -15.5, 16.4, -24, 24.5, -32, 33],
  Board: [0, -8, 8, -16, 16],
  Outdoor: [76, 91, 104],
};
export const houses: VillageHouse[] = (Object.keys(plots) as Game['kind'][]).flatMap(kind =>
  games.filter(game => game.kind === kind).map((game, index) => ({
    game,
    x: plots[kind][index] * (kind==='Card'?1.18:1),
    z: kind === 'Outdoor' ? -1 : kind === 'Card' ? -11.4 - (index % 3) * .8 : 41,
    width: kind === 'Outdoor' ? (index===0?14:11) : [6.6, 6.1, 7.15, 6.25][index % 4],
    style: index + (kind === 'Board' ? 2 : kind === 'Outdoor' ? 3 : 0),
  }))
);

export function onBuilding(x: number, z: number, margin = 0) {
  return blocked(x,z,margin) || stationObstacle(x,z,margin) || houses.some(h => {
    const side = Math.abs(x - h.x), front = houseFront(h);
    if (side >= h.width / 2 + margin || Math.abs(z - h.z) >= houseDepth / 2 + margin) return false;
    return side > doorway.width / 2 - margin || (z-front)*facing(h) < -doorway.recess + margin;
  }) || Math.hypot(x - shrine.x, z - shrine.z) < shrine.radius + margin;
}

export function porchAt(x: number, z: number) {
  return houses.find(h =>
    Math.abs(x - h.x) <= h.width / 2 + porch.overhang &&
    (z-houseFront(h))*facing(h) <= porch.depth && (z-houseFront(h))*facing(h) >= -doorway.recess
  );
}

// Only crossing inward through the mouth of the doorway enters a house.
export function enteredHouse(x: number, oldZ: number, newZ: number) {
  return houses.find(h => {
    const dir=facing(h), threshold = houseFront(h) - dir*.3;
    return Math.abs(x - h.x) <= doorway.width / 2 - .24 && (oldZ-threshold)*dir>0 && (newZ-threshold)*dir<=0;
  });
}
