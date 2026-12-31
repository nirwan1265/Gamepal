export type Point = [number, number, number];
export type Ring = [number, number, number, number?, number?]; // y, width radius, depth radius, z, x
export const tau = Math.PI * 2;
const { cos, sin, PI } = Math;
export function tone(hex: string, k: number) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.min(255, Math.round(k * parseInt(hex.slice(i, i + 2), 16)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
/** Add `k` rows between each pair, along a smooth curve, so a body has no ridges. */
export function smooth(rows: Ring[], k: number): Ring[] {
  if (k < 2) return rows;
  const out: Ring[] = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const [a, b, c, d] = [rows[Math.max(0, i - 1)], rows[i], rows[i + 1], rows[Math.min(rows.length - 1, i + 2)]];
    const span = c[0] - b[0];
    for (let j = 0; j < k; j++) {
      const t = j / k;
      out.push(
        [0, 1, 2, 3, 4].map((n) => {
          const v = b[n] ?? 0,
            w = c[n] ?? 0;
          // Straight across the closed ends; a curve that never overshoots elsewhere.
          if (!n || span <= 0.001 || v < 0.02 && n < 3 || w < 0.02 && n < 3) return v + (w - v) * t;
          const before = b[0] - a[0] > 0.001 ? (v - (a[n] ?? 0)) / (b[0] - a[0]) : (w - v) / span,
            now = (w - v) / span,
            after = d[0] - c[0] > 0.001 ? ((d[n] ?? 0) - w) / (d[0] - c[0]) : now;
          const slope = (p: number, q: number) => (p * q <= 0 ? 0 : (2 * p * q) / (p + q));
          const h = span * (n < 3 ? slope(before, now) : (before + now) / 2),
            g = span * (n < 3 ? slope(now, after) : (now + after) / 2);
          return v + (w - v) * t * t * (3 - 2 * t) + t * (1 - t) * ((1 - t) * h - t * g);
        }) as Ring,
      );
    }
  }
  out.push(rows[rows.length - 1]);
  return out;
}
const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (a: Point): Point => {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
// Welded rings with smooth normals, batched into one draw for the whole character.
export class Model {
  // Distant athletes need fewer radial samples than the studio close-up.
  compact = false;
  // Heavily dressed looks use fewer hair strands to stay within 16-bit indices: 0 is all of them,
  // 1 about half, 2 as few as a distant athlete.
  hairSaving = 0;
  vertices: number[] = [];
  indices: number[] = [];
  // Contiguous limb ranges for posing a finished model without rebuilding it.
  limbs: { first: number; end: number; side: number; arm: boolean; pivot: number }[] = [];
  headStart = 0;
  offset = 0;
  blink = 0;
  height = 1;
  scale = 1;
  // Keep the studio's strand coordinates separate from the match vertex format.
  // Store the angle as a unit vector so interpolation wraps across each ring seam.
  private hairSurfaces: {
    start: number;
    n: number;
    steps: number;
    flow: (angle: number, row: number) => number;
  }[] = [];
  // Glitter and shimmer share it too: U at -10 or below is eye glitter, -4 to -5 is shimmer lipstick.
  /** The colour of eye glitter, 0 to 1 for red, green and blue. */
  foil: Point = [1, 1, 1];
  private coats: { start: number; coords: number[] }[] = [];
  // Fabric shares the studio detail buffer. U above 2 distinguishes it from unit hair vectors.
  fabric?: { start: number; coords: Float32Array; shadows: Float32Array; pixels: Uint8Array; size: number };
  strandCoordinates() {
    const data = new Float32Array((2 * this.vertices.length) / 11);
    for (const { start, n, steps, flow } of this.hairSurfaces) {
      let k = start * 2;
      for (let j = 0; j <= steps; j++)
        for (let i = 0; i < n; i++) {
          const phase = flow((tau * i) / n, j);
          data[k++] = cos(phase);
          data[k++] = sin(phase);
        }
    }
    for (const { start, coords } of this.coats) data.set(coords, start * 2);
    if (this.fabric) data.set(this.fabric.coords, this.fabric.start * 2);
    return data;
  }
  surface(
    color: string,
    steps: number,
    point: (angle: number, index: number) => Point,
    n = 24,
    gloss = 0.09,
    tint?: (point: Point, angle: number, index: number, rgb: number[]) => Point,
    flow?: (angle: number, row: number) => number,
  ) {
    if (this.compact && n < 56) n = Math.max(5, Math.ceil(n * 0.48));
    const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
    const start = this.vertices.length / 11;
    if (flow && !this.compact) this.hairSurfaces.push({ start, n, steps, flow });
    const grid = new Array<Point>((steps + 1) * n);
    for (let j = 0, k = 0; j <= steps; j++) for (let i = 0; i < n; i++) grid[k++] = point((tau * i) / n, j);
    const { vertices, indices, scale, offset, blink } = this,
      up = offset ? scale : this.height,
      lean = offset ? 1 : this.height;
    // Written out in plain numbers: every character is built from tens of thousands of these.
    for (let j = 0; j <= steps; j++) {
      const row = j * n,
        above = Math.min(steps, j + 1) * n,
        below = Math.max(0, j - 1) * n;
      for (let i = 0; i < n; i++) {
        const next = i + 1 === n ? 0 : i + 1;
        const right = grid[row + next],
          left = grid[row + (i ? i - 1 : n - 1)],
          high = grid[above + i],
          low = grid[below + i],
          at = grid[row + i];
        const ax = right[0] - left[0], ay = right[1] - left[1], az = right[2] - left[2];
        const bx = high[0] - low[0], by = high[1] - low[1], bz = high[2] - low[2];
        const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        const size = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        // The tint may move the point's colour only, so read the point first.
        const x = at[0] * scale, y = offset + at[1] * up, z = at[2] * scale;
        const c = tint ? tint(at, (tau * i) / n, j, rgb) : rgb;
        vertices.push(x, y, z, nx / size, ny / size / lean, nz / size, c[0], c[1], c[2], gloss, blink);
        if (j < steps) {
          const p = start + row + i,
            q = start + row + next;
          indices.push(p, q, q + n, p, q + n, p + n);
        }
      }
    }
  }
  /** Remember how much is built, so that the part after it can be thrown away and built again. */
  mark() {
    const kept = [this.vertices.length, this.indices.length, this.hairSurfaces.length, this.coats.length] as const,
      fabric = this.fabric;
    return () => {
      [this.vertices.length, this.indices.length, this.hairSurfaces.length, this.coats.length] = kept;
      this.fabric = fabric;
    };
  }
  /** Cover the surface just built with makeup sparkle. `along` and `across` run 0 to 1. */
  sparkle(kind: 'glitter' | 'shimmer', steps: number, n: number, at: (angle: number, row: number) => [along: number, across: number]) {
    if (this.compact) return;
    const coords: number[] = [];
    for (let j = 0; j <= steps; j++)
      for (let i = 0; i < n; i++) {
        const [u, v] = at((tau * i) / n, j);
        coords.push((kind === 'glitter' ? -10 : -4) - u, v);
      }
    this.coats.push({ start: this.vertices.length / 11 - coords.length / 2, coords });
  }
  rings(color: string, rows: Ring[], n = 32, gloss = 0.08) {
    this.surface(
      color,
      rows.length - 1,
      (a, i) => {
        const [y, w, d, z = 0, x = 0] = rows[i];
        return [x + w * sin(a), y, z + d * cos(a)];
      },
      n,
      gloss,
    );
  }
  ball(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    tilt = 0,
    n = 16,
    gloss = 0.09,
  ) {
    const steps = this.compact ? Math.max(3, Math.ceil(n * 0.32)) : Math.ceil(n * 0.65);
    this.surface(
      color,
      steps,
      (a, j) => {
        const t = PI * (j / steps - 0.5) * 0.9999;
        const dx = w * sin(a) * cos(t),
          dy = h * sin(t);
        return [
          x + dx * cos(tilt) - dy * sin(tilt),
          y + dy * cos(tilt) + dx * sin(tilt),
          z + d * cos(a) * cos(t),
        ];
      },
      n,
      gloss,
    );
  }
  /** A lock of hair: a bundle of fine strands round a darker core. They lie side by side along
   *  the path, each a little different in shade, length and twist, and part near the tip. */
  lock(color: string, path: [number, number, number, number][], steps = path.length > 8 ? 2 : 3) {
    const thick = Math.max(...path.map((p) => p[3]));
    const seed = path[1][0] * 91.7 + path[1][1] * 37.3 + path[1][2] * 63.1 + path.length;
    const random = (i: number) => {
      const v = sin(seed + i * 12.9898) * 43758.5453;
      return v - Math.floor(v);
    };
    const light = this.hairSaving > 0;
    const count = this.compact ? (thick > 0.05 ? 3 : 1) : thick > 0.09 ? (light ? 5 : 8) : thick > 0.045 ? (light ? 4 : 6) : 3;
    if (count === 1) return this.stroke(color, path, 12, 0.17);
    const pts = curveThrough(path, this.compact ? 2 : steps),
      frames = framesAlong(pts),
      last = pts.length - 1,
      sides = this.compact ? 11 : light ? 6 : 7;
    const tube = (shade: string, at: (j: number) => Point, radius: (j: number) => number, gloss: number, tail: number) =>
      this.surface(
        shade,
        last,
        (a, j) => {
          const { side, axis } = frames[j],
            p = at(j),
            r = Math.max(0.0004, radius(j));
          return [0, 1, 2].map((i) => p[i] + r * (sin(a) * side[i] + cos(a) * axis[i])) as Point;
        },
        sides,
        gloss,
        (_, a, j, [r, g, b]) => {
          // Darker at the root and in the gaps, brightest where the lock bends.
          const light = (0.8 + 0.3 * sin((PI * j) / last)) * (0.93 + 0.12 * cos(a + tail));
          return [r * light, g * light, b * light];
        },
        this.compact ? undefined : (a, j) => a * 0.5 + tail + j * 0.02,
      );
    if (!this.compact) tube(tone(color, 0.62), (j) => pts[j].slice(0, 3) as Point, (j) => pts[j][3] * 0.72, 0.06, 0);
    for (let q = 0; q < count; q++) {
      const turn = (tau * (q + 0.35 * random(q))) / count,
        twist = 0.55 + 0.5 * random(q + 20),
        length = 1 - 0.13 * random(q + 40),
        size = (this.compact ? 0.62 : light ? 0.5 : 0.41) * (0.86 + 0.3 * random(q + 60));
      const at = (j: number): Point => {
        const u = (j / last) * length,
          k = Math.min(last - 1, Math.floor(u * last)),
          t = u * last - k,
          p = pts[k].map((v, i) => v + (pts[k + 1][i] - v) * t),
          a = turn + twist * u,
          { side, axis } = frames[j],
          out = p[3] * (this.compact ? 0.5 : 0.64) + thick * 0.07 * u * u;
        return [0, 1, 2].map((i) => p[i] + out * (sin(a) * side[i] + cos(a) * axis[i])) as Point;
      };
      const radius = (j: number) => {
        const u = j / last,
          k = Math.min(last - 1, Math.floor(u * length * last)),
          t = u * length * last - k;
        return (pts[k][3] + (pts[k + 1][3] - pts[k][3]) * t) * size * (u > 0.82 ? 1 - ((u - 0.82) / 0.18) ** 2 : 1);
      };
      tube(tone(color, 0.86 + 0.3 * random(q + 80)), at, radius, 0.2, turn);
    }
  }
  /** One fine strand of hair on its own, for curls and flyaways. */
  strand(color: string, path: [number, number, number, number][], n = 6) {
    const pts = curveThrough(path, this.compact ? 1 : 2),
      frames = framesAlong(pts),
      last = pts.length - 1;
    this.surface(
      color,
      last,
      (a, j) => {
        const { side, axis } = frames[j],
          p = pts[j];
        return [0, 1, 2].map((i) => p[i] + p[3] * (sin(a) * side[i] + cos(a) * axis[i])) as Point;
      },
      this.compact ? 9 : n,
      0.2,
      (_, a, j, [r, g, b]) => {
        const light = 0.82 + 0.3 * sin((PI * j) / last);
        return [r * light, g * light, b * light];
      },
      this.compact ? undefined : (a, j) => a * 0.5 + j * 0.03,
    );
  }
  // Tapered, smoothly interpolated strokes for stitching and features.
  stroke(color: string, path: [number, number, number, number][], n = 8, gloss = 0.08) {
    const pts = curveThrough(path, this.compact ? 2 : 4),
      frames = framesAlong(pts);
    this.surface(
      color,
      pts.length - 1,
      (a, j) => {
        const { side, axis } = frames[j],
          p = pts[j];
        const r = Math.max(0.0001, p[3]);
        return [0, 1, 2].map((i) => p[i] + r * (sin(a) * side[i] + cos(a) * axis[i])) as Point;
      },
      n,
      gloss,
    );
  }
}

/** Points on a smooth curve through a path of [x, y, z, radius], `steps` for each piece. */
function curveThrough(path: [number, number, number, number][], steps: number) {
  const pts: number[][] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[Math.max(0, i - 1)],
      b = path[i],
      c = path[i + 1],
      d = path[Math.min(path.length - 1, i + 2)];
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      pts.push(b.map((v, k) => v + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k])))));
    }
  }
  pts.push(path[path.length - 1]);
  return pts;
}
/** Two directions across the path at each point, carried along so a tube never twists. */
function framesAlong(pts: number[][]) {
  let axis: Point = [0, 0, 1];
  return pts.map((_, i) => {
    const tangent = unit(sub(pts[Math.min(pts.length - 1, i + 1)] as Point, pts[Math.max(0, i - 1)] as Point));
    if (Math.abs(tangent[2]) > 0.98 && i === 0) axis = [1, 0, 0];
    const side = unit(cross(tangent, axis));
    axis = unit(cross(side, tangent));
    return { side, axis };
  });
}
