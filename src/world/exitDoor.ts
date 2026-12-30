// The one exit door for every building you walk into: double doors that slide open as you come
// near, an EXIT sign, and the street outside. Walk through to leave.
//
// A new building needs three things:
//   1. an `Exit`: where its door is and where it leads,
//   2. `exitDoor(upload, exit)` in its renderer, drawn every frame,
//   3. `useIndoor(..., { exit, leave })` in its screen, which opens the way and leaves.
// Leave a gap in the wall at the door: `gap` wide each side of the middle and `gap.height` high.
// Durbar Mall keeps its elevator instead.
import { villageMesh } from '../lounge/mesh';
import { letters } from '../kathmandu/shops';

/** `z` is the wall, `side` is 1 when you leave towards +z and -1 towards -z. Doors are at x = 0. */
export type Exit = { z: number; side: 1 | -1; to: string; size?: number };
type Spot = { x: number; z: number };

export const gap = { half: 1.55, height: 2.66 };
const leaf = 0.57; // how far the doors stand in front of the wall

// Distances below are measured in door sizes, so a bigger door works the same way.
const size = (e: Exit) => e.size ?? 1;
const depth = (e: Exit, z: number) => ((e.z - z) * e.side) / size(e);
const across = (e: Exit, x: number) => Math.abs(x) / size(e);

/** Close enough to show the exit button. */
export const atExit = (e: Exit, { x, z }: Spot) => across(e, x) < 1.36 && depth(e, z) < 2.5;
/** Walked out through the open doors. */
export const throughExit = (e: Exit, { x, z }: Spot) => across(e, x) < 0.98 && depth(e, z) <= leaf + 0.01;
/** False inside the doors and the posts, so nobody walks through them. */
export const clearOfDoor = (e: Exit, x: number, z: number) =>
  depth(e, z) > leaf + 0.3 || across(e, x) < 0.98 || across(e, x) > 3.1;
/** How far each door has slid open: 0 closed, 1.34 fully open. */
export const slideOf = (e: Exit, { x, z }: Spot) =>
  Math.min(1.34, Math.max(0, 2.7 - 1.52 * Math.hypot(across(e, x), depth(e, z) - 0.31)));
/** The furthest back a camera may go, so it never ends up behind the doors. */
export const cameraWall = (e: Exit) => e.z - e.side * (leaf + 0.32) * size(e);

const wood = '#63311e',
  iron = '#16151b',
  gold = '#e1a759',
  lamp = '#fff4bf',
  amber = '#ffbe54',
  green = '#07513e';

// Built facing +z, with the wall at z = 0 and the street behind it.
function frame(to: string) {
  const m = villageMesh(true);
  for (const s of [-1, 1]) {
    m.box(s * 1.63, 0, 0.16, 0.3, 2.66, 0.23, wood);
    m.box(s * 1.55, 0, 0.43, 0.092, 2.71, 0.17, gold);
  }
  m.box(0, 2.66, 0.11, 3.56, 1.09, 0.18, wood);
  m.box(0, 2.66, 0.21, 3.39, 1, 0.09, gold);
  m.box(0, 2.66, 0.28, 3.28, 0.94, 0.09, green);
  letters(m, 'EXIT', 3.04, 0.34, 0.34, lamp);
  letters(m, to.toUpperCase(), 2.76, 0.34, 0.135, amber);
  m.box(0, 0, 0.42, 3.18, 0.035, 0.42, gold);

  // The street outside: pavement, railing, trees, houses and sky.
  m.box(0, -0.09, -3.74, 13, 0.1, 7.5, '#8a7b75', '#b3a498');
  m.box(0, 0, -7.14, 21, 6, 0.15, '#a5c9e2');
  m.box(0, 0, -6.99, 21, 1.36, 0.17, '#387a8c');
  for (let i = -6; i <= 6; i++) {
    m.box(i * 1.56, 0, -4.14, 0.095, 1.15, 0.1, iron);
    m.box(i * 1.56, 1.1, -4.14, 0.121, 0.1, 0.12, lamp);
    m.box(i * 1.65, 0.91, -6.78, 1.5, 1.2 + 0.45 * Math.sin(i * 5), 0.22, '#8293ac');
    m.crown(i * 1.65, 1.27, -6.42, 0.72, '#307355');
  }
  for (const y of [0.21, 0.63, 1.02]) m.box(0, y, -4.14, 20, 0.056, 0.05, '#f1e6d3');
  for (const s of [-1, 1]) {
    m.box(1.58 * s, 0, -0.48, 0.21, 3, 1.89, wood);
    m.box(s * 2.62, 0, -3.14, 0.16, 2.46, 0.16, iron);
    m.crown(s * 2.62, 2.5, -3.14, 0.26, lamp);
  }
  return m.vertices();
}
function doorLeaf(side: number) {
  const m = villageMesh(true),
    x = 0.76 * side;
  m.box(x, 0.03, 0, 1.5, 2.61, 0.085, wood);
  m.box(x, 0.19, 0.05, 1.29, 2.34, 0.04, gold);
  m.box(x, 0.23, 0.08, 1.21, 2.26, 0.04, '#122a2b');
  for (const y of [0.75, 1.94]) m.box(x, y, 0.105, 1.22, 0.035, 0.03, gold);
  for (const dx of [-0.34, 0, 0.34]) m.box(x + dx, 1.97, 0.105, 0.026, 0.52, 0.03, gold);
  m.branch([side * 0.24, 0.89, 0.2], [side * 0.24, 1.62, 0.2], 0.033, 0.033, gold);
  for (const y of [0.91, 1.6]) m.box(side * 0.24, y, 0.15, 0.06, 0.052, 0.145, gold);
  return m.vertices();
}

/** Upload the door once; call the returned function every frame with the player's position. */
export function exitDoor<T>(upload: (data: Float32Array) => T, e: Exit) {
  const body = upload(frame(e.to)),
    leaves = [-1, 1].map((side) => ({ side, part: upload(doorLeaf(side)) }));
  const s = size(e),
    yaw = e.side === 1 ? Math.PI : 0;
  return (p: Spot, draw: (part: T, x: number, z: number, yaw: number, size: number) => void) => {
    draw(body, 0, e.z, yaw, s);
    const open = slideOf(e, p) * s;
    for (const { side, part } of leaves) draw(part, -side * e.side * open, e.z - e.side * leaf * s, yaw, s);
  };
}
