// Small tools for building a bike in code: round tubes, wheels, smooth bodies and painted letters.
// Local space: +Z is forward, +X is the rider's left, y is up, and the wheels touch y = 0.
import type { V } from '../../lounge/mesh';
import { alphabet } from '../../kathmandu/shops';
import { steering } from './steering';

const tau = Math.PI * 2;
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: V, b: V): V => add(a, b, -1);
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};

/** The z of the steering line at a height. */
export const axisAt = (y: number) => steering.z - (y - steering.y) * Math.tan(steering.rake);
export const hubs = { front: 0.61, rear: -0.49, y: 0.32 };
export const crank: V = [0, 0.405, 0.06];

/** Which part moves how in the shader. */
export const joints = { still: 0, front: 20, rear: 21, left: 22, right: 23, fork: 30 };

/** How shiny a surface is in the shop: rubber, satin, paint, metal. (Above 0.885 is cut glass.) */
export const shine = { rubber: 0.08, satin: 0.3, paint: 0.75, metal: 0.88 };

/** A slice of a body along z: middle height, half width, and how far it goes up and down. */
export type Slice = { z: number; y: number; w: number; up: number; down: number };

/** Smooth curve through points. */
export function curve(points: V[], steps = 6): V[] {
  const out: V[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      out.push(
        [0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as V,
      );
    }
  }
  return [...out, points[points.length - 1]];
}

/** A point on a body: `a` goes round it (0 left side, 0.25 top, 0.5 right side). `off` lifts it off. */
export function onBody(slices: Slice[], z: number, a: number, off = 0): V {
  let i = 0;
  while (i < slices.length - 2 && (slices[i + 1].z - z) * (slices[1].z - slices[0].z) < 0) i++;
  const p = slices[i],
    q = slices[i + 1],
    t = Math.max(0, Math.min(1, (z - p.z) / (q.z - p.z)));
  const mix = (k: keyof Slice) => p[k] + (q[k] - p[k]) * t;
  const c = Math.cos(a * tau),
    s = Math.sin(a * tau);
  // Slightly squarer than an oval.
  const round = (v: number) => Math.sign(v) * Math.abs(v) ** 0.8;
  return [(mix('w') + off) * round(c), mix('y') + (s > 0 ? mix('up') + off : mix('down') + off) * round(s), z];
}

/** For `word`: writing along a tube, on one side (s = 1 left, -1 right). `middle` is 0 to 1 along it. Give the
 *  tube's `flat` too when it is wing-shaped. */
export function onTube(path: V[], radius: number, s: number, middle: number, letter: number, flat = 1) {
  const lengths = path.slice(1).map((p, i) => Math.hypot(...sub(p, path[i])));
  const total = lengths.reduce((a, b) => a + b, 0);
  // Text reads left to right from either side, so it runs forward on the right and backward on the left.
  const forward = path[path.length - 1][2] > path[0][2] ? 1 : -1;
  return (u: number, v: number): V => {
    let d = middle * total - u * s * forward,
      i = 0;
    while (i < lengths.length - 1 && d > lengths[i]) d -= lengths[i++];
    const along = unit(sub(path[i + 1], path[i])),
      p = add(path[i], along, d),
      off = (v - letter * 0.5) * forward;
    const out = Math.sqrt(Math.max(0, radius * radius - off * off));
    return [s * (flat < 1 ? out * flat + 0.0015 : out), p[1] + along[2] * off, p[2] - along[1] * off];
  };
}

export function workshop() {
  const data: number[] = [];
  const paint = new Map<string, V>();
  let joint = 0;
  const rgb = (color: string) => {
    if (!paint.has(color)) paint.set(color, [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255) as V);
    return paint.get(color)!;
  };
  const point = (p: V, n: V, color: string, finish: number) => data.push(...p, ...n, ...rgb(color), finish, joint);
  function tri(a: V, b: V, c: V, color: string, finish = shine.satin, normals?: [V, V, V]) {
    const flat = normals ? undefined : unit(cross(sub(b, a), sub(c, a)));
    [a, b, c].forEach((p, i) => point(p, normals ? normals[i] : flat!, color, finish));
  }
  function quad(a: V, b: V, c: V, d: V, color: string, finish = shine.satin, n?: [V, V, V, V]) {
    tri(a, b, c, color, finish, n && [n[0], n[1], n[2]]);
    tri(a, c, d, color, finish, n && [n[0], n[2], n[3]]);
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, finish = shine.satin) {
    const at = (i: number, j: number, k: number): V => [x + (i * w) / 2, y + j * h, z + (k * d) / 2];
    for (const s of [-1, 1]) {
      const o = s > 0 ? [-1, 1] : [1, -1];
      quad(at(o[0], 0, s), at(o[1], 0, s), at(o[1], 1, s), at(o[0], 1, s), color, finish);
      quad(at(s, 0, o[1]), at(s, 0, o[0]), at(s, 1, o[0]), at(s, 1, o[1]), color, finish);
    }
    quad(at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1), color, finish);
    quad(at(-1, 0, -1), at(1, 0, -1), at(1, 0, 1), at(-1, 0, 1), color, finish);
  }

  /** A round tube along a path. The thickness can change along the way. `flat` below 1 makes it
   *  narrow from the side to the other, like the tubes of a racing bicycle. */
  function tube(path: V[], radius: number | number[], color: string, finish = shine.paint, sides = 8, flat = 1) {
    const size = (i: number) => (typeof radius === 'number' ? radius : radius[Math.min(radius.length - 1, Math.round((i / (path.length - 1)) * (radius.length - 1)))]);
    let side: V | undefined;
    const rings = path.map((p, i) => {
      const along = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
      // Carry the same "sideways" along the path so the tube never twists.
      const from: V = side ?? (Math.abs(along[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0]);
      side = unit(add(from, along, -(from[0] * along[0] + from[1] * along[1] + from[2] * along[2])));
      const up = cross(along, side);
      return Array.from({ length: sides + 1 }, (_, k) => {
        const c = Math.cos((k / sides) * tau),
          s = Math.sin((k / sides) * tau);
        const mix = (across: number, tall: number): V => [across * side![0] + tall * up[0], across * side![1] + tall * up[1], across * side![2] + tall * up[2]];
        return { n: unit(mix(c / flat, s)), p: add(p, mix(c * flat, s), size(i)) };
      });
    });
    for (let i = 0; i < rings.length - 1; i++)
      for (let k = 0; k < sides; k++) {
        const [a, b, c, d] = [rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]];
        quad(a.p, b.p, c.p, d.p, color, finish, [a.n, b.n, c.n, d.n]);
      }
    for (const [ring, middle] of [[rings[0], path[0]], [rings[rings.length - 1], path[path.length - 1]]] as const)
      for (let k = 0; k < sides; k++) tri(middle, ring[k].p, ring[k + 1].p, color, finish);
  }

  /** Something turned on a lathe about a sideways axle at (y, z): tyres, rims, discs, cogs.
   *  Each band goes from one [radius, x] to the next; `both` mirrors it to the other side. */
  function lathe(y: number, z: number, bands: { from: [number, number]; to: [number, number]; color: string; finish?: number }[], both = true, steps = 36, start = 0, end = 1) {
    for (const { from, to, color, finish = shine.satin } of bands)
      for (const m of both ? [1, -1] : [1]) {
        // The way this band faces: outward to the side, or up from the axle.
        const [dr, dx] = [to[0] - from[0], to[1] - from[1]];
        const facing = Math.sign(-dr * (from[1] + to[1]) + dx * 1e-3) || 1;
        const [nr, nx] = [(facing * dx) / Math.hypot(dr, dx), (-facing * dr) / Math.hypot(dr, dx)];
        for (let i = 0; i < steps; i++) {
          const at = (k: number, [r, x]: [number, number]) => {
            const a = (start + ((end - start) * k) / steps) * tau;
            return { p: [x * m, y + r * Math.sin(a), z + r * Math.cos(a)] as V, n: [nx * m, nr * Math.sin(a), nr * Math.cos(a)] as V };
          };
          const [a, b, c, d] = [at(i, from), at(i + 1, from), at(i + 1, to), at(i, to)];
          quad(a.p, b.p, c.p, d.p, color, finish, [a.n, b.n, c.n, d.n]);
        }
      }
  }

  /** A flat shape in the side view, given as [z, y] corners, with a thickness between two x. */
  function plate(corners: [number, number][], x0: number, x1: number, color: string, finish = shine.paint) {
    for (const x of [x0, x1]) for (let i = 1; i < corners.length - 1; i++) tri([x, corners[0][1], corners[0][0]], [x, corners[i][1], corners[i][0]], [x, corners[i + 1][1], corners[i + 1][0]], color, finish);
    corners.forEach(([z, y], i) => {
      const [z2, y2] = corners[(i + 1) % corners.length];
      quad([x0, y, z], [x1, y, z], [x1, y2, z2], [x0, y2, z2], color, finish);
    });
  }

  /** A smooth body through slices: saddles, tanks, seats, lamps. */
  function body(slices: Slice[], color: string, finish = shine.paint, around = 18, steps = 4) {
    const zs: number[] = [];
    slices.forEach((s, i) => {
      if (i) for (let k = 1; k <= steps; k++) zs.push(slices[i - 1].z + ((s.z - slices[i - 1].z) * k) / steps);
      else zs.push(s.z);
    });
    // Ease between slices so the sides have no kinks.
    const soft = slices.length > 2 ? (curve(slices.map((s) => [s.y, s.w, s.up] as V), steps) as V[]).map((v, i) => ({ z: zs[i], y: v[0], w: v[1], up: v[2] })) : undefined;
    const down = soft && curve(slices.map((s) => [s.down, 0, 0] as V), steps);
    const fine: Slice[] = soft ? soft.map((s, i) => ({ ...s, down: down![i][0] })) : slices;
    const grid = fine.map((s) => Array.from({ length: around }, (_, k) => onBody(fine, s.z, k / around)));
    const normal = (i: number, k: number): V => {
      const j = (k + around) % around;
      const u = sub(grid[Math.min(grid.length - 1, i + 1)][j], grid[Math.max(0, i - 1)][j]),
        v = sub(grid[i][(j + 1) % around], grid[i][(j + around - 1) % around]);
      const n = unit(cross(v, u)),
        out = sub(grid[i][j], [0, fine[i].y, fine[i].z]);
      return n[0] * out[0] + n[1] * out[1] < 0 ? [-n[0], -n[1], -n[2]] : n;
    };
    for (let i = 0; i < grid.length - 1; i++)
      for (let k = 0; k < around; k++) {
        const l = (k + 1) % around;
        quad(grid[i][k], grid[i][l], grid[i + 1][l], grid[i + 1][k], color, finish, [normal(i, k), normal(i, l), normal(i + 1, l), normal(i + 1, k)]);
      }
    for (const i of [0, grid.length - 1]) for (let k = 0; k < around; k++) tri([0, fine[i].y, fine[i].z], grid[i][k], grid[i][(k + 1) % around], color, finish);
    return fine;
  }

  /** A painted stripe on a body: [z, a, half width] points, see onBody for `a`. */
  function stripe(on: Slice[], line: [number, number, number][], color: string, off = 0.0025, finish = shine.paint) {
    const fine: [number, number, number][] = curve(line as V[], 5) as [number, number, number][];
    for (let i = 0; i < fine.length - 1; i++) {
      const [z, a, w] = fine[i],
        [z2, a2, w2] = fine[i + 1];
      // A wide stripe is laid in narrow strips, so it follows the curve instead of cutting through it.
      const n = Math.max(w, w2) > 0.028 ? 6 : 1,
        at = (k: number) => (k / n) * 2 - 1;
      for (let k = 0; k < n; k++)
        quad(onBody(on, z, a + w * at(k), off), onBody(on, z2, a2 + w2 * at(k), off), onBody(on, z2, a2 + w2 * at(k + 1), off), onBody(on, z, a + w * at(k + 1), off), color, finish);
    }
  }

  /** A mudguard over a wheel, from one angle to another (0 is forward, 0.25 is up, in turns). */
  function guard(z: number, radius: number, from: number, to: number, half: number, color: string) {
    const steps = 22,
      across = 6;
    const at = (i: number, k: number): { p: V; n: V } => {
      const a = (from + ((to - from) * i) / steps) * tau,
        b = (k / across - 0.5) * 2.3;
      const r = radius - half * 0.8 * (1 - Math.cos(b)),
        x = half * Math.sin(b) * 1.1;
      return { p: [x, hubs.y + r * Math.sin(a), z + r * Math.cos(a)], n: [Math.sin(b), Math.cos(b) * Math.sin(a), Math.cos(b) * Math.cos(a)] };
    };
    for (let i = 0; i < steps; i++)
      for (let k = 0; k < across; k++) {
        const [a, b, c, d] = [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)];
        quad(a.p, b.p, c.p, d.p, color, shine.paint, [a.n, b.n, c.n, d.n]);
      }
  }

  /** Painted letters. `place` turns (along, up) in metres into a spot on the bike. */
  function word(text: string, size: number, color: string, place: (u: number, v: number) => V) {
    const cell = size / 6,
      pen = size * 0.085;
    [...text].forEach((letter, i) => {
      const left = (i - text.length / 2) * size * 0.95;
      for (const line of (alphabet[letter] ?? '').split(' '))
        for (let j = 2; j < line.length; j += 2) {
          const [u0, v0, u1, v1] = [line[j - 2], line[j - 1], line[j], line[j + 1]].map((n) => Number(n) * cell);
          const a = Math.atan2(v1 - v0, u1 - u0),
            c = Math.cos(a) * pen,
            s = Math.sin(a) * pen;
          // Short pieces, so a letter follows a curved tube or tank instead of cutting through it.
          const at = (k: number, side: number) => {
            const t = k / 4,
              end = k === 0 ? -1 : k === 4 ? 1 : 0;
            return place(left + u0 + (u1 - u0) * t + c * end - s * side, v0 + (v1 - v0) * t + s * end + c * side);
          };
          for (let k = 0; k < 4; k++) quad(at(k, 1), at(k + 1, 1), at(k + 1, -1), at(k, -1), color, shine.paint);
        }
    });
  }

  /** Everything built inside moves with this joint. */
  function moving(code: number, build: () => void) {
    joint = code;
    build();
    joint = 0;
  }
  return { tri, quad, box, tube, lathe, plate, body, stripe, guard, word, moving, mesh: () => new Float32Array(data) };
}
export type Workshop = ReturnType<typeof workshop>;
