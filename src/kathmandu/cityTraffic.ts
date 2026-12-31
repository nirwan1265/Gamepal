// Two-way traffic between New Road, Kanti Path, Jamal, Mayalu and Durbar Marg, keeping left.
// Every lane, in square-local metres:
//   a  comes in from the right, turns through the New Road Gate, rounds the statue,
//      comes back out and carries on round the bend and straight through Jamal
//   b  comes in from the right, follows the bend, turns right at Jamal, left at Mayalu, goes up
//      Durbar Marg, round the police post at the palace, back down, round the Mayalu island,
//      then left at Jamal and home along Kanti Path
//   c  comes down from the far side of Jamal toward Kanti Path
//   h  circles the long brick house at Mayalu
// At Jamal b swings round the flyover pier, close beside a, and crosses c; on its way back it
// joins close beside c. At Mayalu it passes h beside the house. Every lane therefore runs at one
// speed and is timed so that its vehicles pass halfway between those of the lane it meets.
import { junction } from './gangaPath';
import { frame, kanti, pathEnd } from './kantiPath';
import { policePost, roundTheHouse, upAndBack } from './roundabouts';

export type Pose = { x: number; z: number; yaw: number };
type P = [number, number];
export const speed = 6,
  gap = 16;

/** Evenly walkable path through points, with the heading eased between them. */
export function trace(points: P[]) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++)
    lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const length = lengths[lengths.length - 1];
  const heading = points.map((_, i) => {
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(points.length - 1, i + 1)];
    return Math.atan2(b[0] - a[0], b[1] - a[1]);
  });
  const at = (distance: number): Pose => {
    const d = Math.max(0, Math.min(length, distance));
    let lo = 0,
      hi = points.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (lengths[mid] <= d) lo = mid;
      else hi = mid;
    }
    const t = (d - lengths[lo]) / Math.max(1e-6, lengths[hi] - lengths[lo]);
    const turn = Math.atan2(Math.sin(heading[hi] - heading[lo]), Math.cos(heading[hi] - heading[lo]));
    return {
      x: points[lo][0] + (points[hi][0] - points[lo][0]) * t,
      z: points[lo][1] + (points[hi][1] - points[lo][1]) * t,
      yaw: heading[lo] + turn * t,
    };
  };
  return { at, length };
}
type Path = ReturnType<typeof trace>;
/** Take a little longer over one part of a path, so that its vehicles reach the end on time.
 * `extra` is in metres of driving at the usual speed. */
function linger(path: Path, from: number, to: number, extra: number): Path {
  const at = (d: number) =>
    path.at(d < from ? d : d > to + extra ? d - extra : from + ((d - from) * (to - from)) / (to - from + extra));
  return { at, length: path.length + extra };
}
function curve(a: P, b: P, c: P, d: P, steps = 14): P[] {
  return Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps,
      s = 1 - t;
    const mix = (k: 0 | 1) => s ** 3 * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t ** 3 * d[k];
    return [mix(0), mix(1)];
  });
}
/** A square corner rounded off between a and b. */
const corner = (a: P, at: P, b: P): P[] => {
  const pull = (p: P): P => [p[0] + (at[0] - p[0]) * 0.56, p[1] + (at[1] - p[1]) * 0.56];
  return curve(a, pull(a), pull(b), b);
};
/** Along the centre line at a distance to the left that may change on the way. */
function along(from: number, to: number, side: (s: number) => number): P[] {
  const n = Math.ceil(Math.abs(to - from) / 2.5);
  return Array.from({ length: n + 1 }, (_, i) => {
    const s = from + ((to - from) * i) / n,
      p = frame(s, side(s));
    return [p.x, p.z];
  });
}
const ease = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};
/** Change lanes gently from one x to another between two z values. */
const shift = (x0: number, x1: number, z0: number, z1: number): P[] =>
  Array.from({ length: 20 }, (_, i) => [x0 + (x1 - x0) * ease((i + 1) / 20), z0 + ((z1 - z0) * (i + 1)) / 20]);
/** Lanes sit wide either side of the planted divider and close up on the bend. */
const closing = (wide: number, narrow: number) => (s: number) => wide + (narrow - wide) * ease((s - 178) / 70);
export const lanes = { a: closing(6.6, 5.1), b: closing(3, 1.7), c: closing(-3.2, -1.7), d: closing(-6.6, -5) };

const start = 100 - kanti.drawEast,
  jamal = { a: -387.9, b: -391.3, c: -394.7, d: -398 };
const up = 113.2,
  down = 106.8,
  z = -379;
const ring: P[] = Array.from({ length: 29 }, (_, i) => {
  const a = -0.35 + (i / 28) * (Math.PI + 0.7);
  return [junction.x + 8.4 * Math.cos(a), junction.z + 8.4 * Math.sin(a)];
});
const north = 104;
const a = trace([
  ...along(start, 100 - up - 7, () => 6.6),
  ...corner([up + 7, z + 6.6], [up, z + 6.6], [up, z + 13.6]),
  [up, -79],
  ...corner([up, -79], [up, -72.5], ring[0]),
  ...ring.slice(1),
  ...corner(ring[28], [down, -72.5], [down, -79]),
  [down, z + 13.6],
  ...corner([down, z + 13.6], [down, z + 6.6], [down - 7, z + 6.6]),
  ...along(100 - down + 9, pathEnd, lanes.a),
  [jamal.a, 12],
  ...shift(jamal.a, -387.5, 12, 24),
  [-387.5, north],
]);
const road = trace([
  ...along(start, pathEnd, lanes.b),
  [jamal.b, 6],
  ...shift(jamal.b, -389.05, 6, 24),
  [-389.05, 33],
  // Round the pier with its planted island on the left.
  ...Array.from({ length: 12 }, (_, i): P => {
    const a = ((i + 1) / 12) * (Math.PI / 2);
    return [-393.05 + 4 * Math.cos(a), 33 + 4 * Math.sin(a)];
  }),
  ...curve([-393.05, 37], [-398, 37], [-400, 34.5], [-405, 34.5], 12),
  ...upAndBack,
  ...corner(upAndBack[upAndBack.length - 1], [jamal.d, upAndBack[upAndBack.length - 1][1]], [jamal.d, 24]),
  [jamal.d, 10],
  ...along(pathEnd, start, lanes.d),
]);
const c = trace([
  [-397.3, north],
  [-397.3, 34],
  ...shift(-397.3, jamal.c, 34, 22),
  [jamal.c, 10],
  ...along(pathEnd, start, lanes.c),
]);

/** Distances along two paths where they come closest, inside a box and part of the first path. */
const atJamal = [-404, -386, 14, 40],
  atHouse = [-560, -546, 22, 36];
function meeting(p: Path, q: Path, [left, right, near, far]: number[], from = 0, to = p.length) {
  let best = Infinity,
    found = [0, 0];
  for (let i = from; i < to; i += 0.5) {
    const u = p.at(i);
    if (u.x > right || u.x < left || u.z < near || u.z > far) continue;
    for (let j = 0; j < q.length; j += 0.5) {
      const v = q.at(j),
        k = Math.hypot(u.x - v.x, u.z - v.z);
      if (k < best) {
        best = k;
        found = [i, j];
      }
    }
  }
  return found;
}
/** The phase that puts lane q's vehicles halfway between those of lane p where they meet. */
const between = (p: Path, phase: number, q: Path, place: number[], from = 0, to = p.length) => {
  const [sp, sq] = meeting(p, q, place, from, to);
  return sq + gap / 2 - (sp - phase);
};
/** How far along a path the point nearest to a place is. */
function nearest(path: Path, x: number, z: number) {
  let best = 0;
  const away = (d: number) => Math.hypot(path.at(d).x - x, path.at(d).z - z);
  for (let d = 0; d < path.length; d++) if (away(d) < away(best)) best = d;
  return best;
}
const wrap = (n: number) => ((n % gap) + gap) % gap;
// Lane b meets c twice. The first meeting sets c's timing. For the second, b takes up to a
// few seconds longer over Durbar Marg, so that it also comes back between c's vehicles.
const half = road.length / 2;
const phaseC = between(road, 0, c, atJamal, 0, half);
const [home, beside] = meeting(road, c, atJamal, half);
const palaceTurn = nearest(road, policePost.x, policePost.z);
const b = linger(road, palaceTurn - 200, palaceTurn + 200, wrap(beside - phaseC + gap / 2 - home));
// Five vehicles circle the house. They slow down a little behind it to keep their places.
const circuit = trace(roundTheHouse),
  houseGap = gap * 2;
const h = linger(circuit, circuit.length - 20, circuit.length, 5 * houseGap - circuit.length);
export type Stream = { name: string; path: Path; count: number; phase: number; gap: number };
export const streams: Stream[] = [
  ...[
    { name: 'a', path: a, phase: between(road, 0, a, atJamal, 0, half) },
    { name: 'b', path: b, phase: 0 },
    { name: 'c', path: c, phase: phaseC },
  ].map((q) => ({ ...q, gap, count: Math.ceil(q.path.length / gap) + 1 })),
  { name: 'h', path: h, phase: between(b, 0, h, atHouse), gap: houseGap, count: 5 },
];
/** Where vehicle i of a stream is at a time, or undefined while it is off the road. */
export function vehicleAt({ path, count, phase, gap }: Stream, i: number, time: number): Pose | undefined {
  const loop = count * gap;
  const at = (((time * speed + phase + i * gap) % loop) + loop) % loop;
  return at <= path.length ? path.at(at) : undefined;
}
