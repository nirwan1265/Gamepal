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
  vertices: number[] = [];
  indices: number[] = [];
  // Contiguous limb ranges for posing a finished model without rebuilding it.
  limbs: { first: number; end: number; side: number; arm: boolean; pivot: number }[] = [];
  headStart = 0;
  offset = 0;
  blink = 0;
  height = 1;
  scale = 1;
  surface(color: string, steps: number, point: (angle: number, index: number) => Point, n = 24, gloss = 0.09) {
    if (this.compact && n < 56) n = Math.max(5, Math.ceil(n * 0.48));
    const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
    const start = this.vertices.length / 11;
    const grid = Array.from({ length: steps + 1 }, (_, j) =>
      Array.from({ length: n }, (_, i) => point((tau * i) / n, j)),
    );
    for (let j = 0; j <= steps; j++)
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n;
        const normal = unit(
          cross(
            sub(grid[j][next], grid[j][(i + n - 1) % n]),
            sub(grid[Math.min(steps, j + 1)][i], grid[Math.max(0, j - 1)][i]),
          ),
        );
        const [x, y, z] = grid[j][i];
        this.vertices.push(
          x * this.scale,
          this.offset + y * (this.offset ? this.scale : this.height),
          z * this.scale,
          ...normal,
          ...rgb,
          gloss,
          this.blink,
        );
        if (j < steps) {
          const a = start + j * n + i,
            b = start + j * n + next;
          this.indices.push(a, b, b + n, a, b + n, a + n);
        }
      }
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
  // Tapered, smoothly interpolated strokes for locks of hair, stitching and features.
  stroke(color: string, path: [number, number, number, number][], n = 8, gloss = 0.08) {
    const pts: number[][] = [];
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[Math.max(0, i - 1)],
        b = path[i],
        c = path[i + 1],
        d = path[Math.min(path.length - 1, i + 2)];
      const steps = this.compact ? 2 : 4;
      for (let j = 0; j < steps; j++) {
        const t = j / steps;
        pts.push(
          b.map(
            (v, k) =>
              v +
              0.5 *
                t *
                (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k]))),
          ),
        );
      }
    }
    pts.push(path[path.length - 1]);
    let axis: Point = [0, 0, 1];
    const frames = pts.map((v, i) => {
      const tangent = unit(
        sub(pts[Math.min(pts.length - 1, i + 1)] as Point, pts[Math.max(0, i - 1)] as Point),
      );
      if (Math.abs(tangent[2]) > 0.98 && i === 0) axis = [1, 0, 0];
      const side = unit(cross(tangent, axis));
      axis = unit(cross(side, tangent));
      return { side, axis };
    });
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
