import { court, skateStop } from '../games/skate/park';
import { villageMesh, type V } from '../lounge/mesh';
import { boutiqueDoors, casinoDoor, hotelZ, mallDoor, margX } from './avenue';
import { rosieDoorstep } from './oldTown';
import { center, top } from './ascent';
import { letters } from './shops';

/** The big monkey at the top of the Swayambhu steps starts Kathmandu Dash, and you return beside it. */
export const dashMonkey = { x: -5.8, y: top + 0.75, z: center + 26.7 };
export const dashReturn = { x: dashMonkey.x + 0.6, z: dashMonkey.z - 2.5, yaw: Math.atan2(-0.6, 2.5) };

// Anchor each badge just in front of its entrance, on the approach side.
export const playSigns = [
  { x: mallDoor.x + 0.7, y: 2.58, z: mallDoor.z, reach: 38, visit: true },
  ...boutiqueDoors.map((d) => ({ x: d.x - 0.7, y: 2.58, z: d.z, reach: 38, visit: true })),
  { x: court.left - 0.75, y: 2.82, z: skateStop.z, reach: 39 },
  { x: rosieDoorstep.x, y: 3.34, z: rosieDoorstep.z + 1.55, reach: 36 },
  { x: margX + 12.8, y: 2.51, z: hotelZ + 9.62, reach: 34 },
  { x: casinoDoor.x - 0.7, y: 2.5, z: casinoDoor.z, reach: 17 },
  { x: dashMonkey.x, y: dashMonkey.y + 1.45, z: dashMonkey.z, reach: 30 },
];

export function playSignMesh(visit = false) {
  const m = villageMesh(true);
  const ink = '#201931';
  // VISIT has one more letter, so its pill is longer and the letters stay as tall as PLAY's.
  const half = visit ? 0.76 : 0.58,
    shift = half - 0.58;
  function pill(radius: number, depth: number, color: string) {
    const point = (i: number): V => {
      const angle = (i * Math.PI) / 16;
      return [(i < 16 ? -half : half) - radius * Math.sin(angle), radius * Math.cos(angle), depth];
    };
    for (let i = 0; i < 32; i++) m.tri([0, 0, depth], point(i), point((i + 1) % 32), color);
  }
  pill(0.37, 0, ink);
  pill(0.32, 0.006, visit ? '#63edce' : '#ffca52');
  m.tri([-0.71 - shift, 0.17, 0.015], [-0.71 - shift, -0.17, 0.015], [-0.42 - shift, 0, 0.015], ink);
  letters(m, visit ? 'VISIT' : 'PLAY', -0.14, 0.018, 0.28, ink, 0.21 + shift * 0.5);
  return m.vertices();
}

/** A gold map pin, facing the viewer, that marks where a friend is waiting. Its tip is at y = 0. */
export function pinMesh() {
  const m = villageMesh(true);
  const disc = (r: number, z: number, color: string) => {
    const p = (i: number): V => [r * Math.sin((i * Math.PI) / 12), 0.66 + r * Math.cos((i * Math.PI) / 12), z];
    for (let i = 0; i < 24; i++) m.tri([0, 0.66, z], p(i), p(i + 1), color);
  };
  const tail = (w: number, tip: number, z: number, color: string) =>
    m.tri([-w, 0.52, z], [w, 0.52, z], [0, tip, z], color);
  disc(0.36, 0, '#201931');
  tail(0.33, -0.04, 0, '#201931');
  disc(0.31, 0.006, '#ffca52');
  tail(0.27, 0.06, 0.006, '#ffca52');
  // A little person in the middle.
  const head = (r: number, y: number, color: string) => {
    const p = (i: number): V => [r * Math.sin((i * Math.PI) / 8), y + r * Math.cos((i * Math.PI) / 8), 0.012];
    for (let i = 0; i < 16; i++) m.tri([0, y, 0.012], p(i), p(i + 1), color);
  };
  head(0.085, 0.76, '#201931');
  m.quad([-0.17, 0.48, 0.012], [0.17, 0.48, 0.012], [0.11, 0.64, 0.012], [-0.11, 0.64, 0.012], '#201931');
  return m.vertices();
}
