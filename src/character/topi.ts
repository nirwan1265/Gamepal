import { Model, tau, type Point } from './geometry';

const { abs, cos, sin, floor, max } = Math;
const fract = (x: number) => x - floor(x);
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const size = 128;

// One repeating swatch. The loom steps keep the motif edges aligned to threads.
function weave(style: string, ground: string, yarn: string) {
  const colors = [ground, yarn, '#492232', '#e58a41', '#116957', '#fff0d3', '#193d7c'].map(rgb);
  return (u: number, v: number, fine: boolean) => {
    if (style === 'Topi') return colors[0];
    const x = fine ? floor(u * 64) / 64 : u;
    const y = fine ? floor(v * 64) / 64 : v;
    if (style === 'Dhaka Peaks') {
      const row = floor(y * 2);
      const a = abs(fract(x + row * .5) - .5);
      const b = fract(y * 2);
      const fork = a < .025 && b < .52;
      const top = (row + 1) & 1;
      return colors[a * 2 > b || fork ? (top ? 6 : 1) : (top ? 0 : 4)];
    }
    const stripe = style === 'Dhaka Bands';
    const s = x;
    const t = y;
    const a = abs(fract(s) - .5);
    const b = abs(fract(t * 2) - .5);
    const d = a + .59 * b;
    const flower = (floor(t * 2) + floor(s)) & 1 ? 4 : 3;
    if (stripe) {
      if (a > .45) return colors[2];
      if (a > .36) return colors[b > .31 ? 0 : 1];
      if (a > .28) return colors[0];
      if (a > .21) return colors[1];
      return colors[d < .06 ? 1 : d < .12 ? 0 : d < .21 ? flower : 0];
    }
    if (a > .43 - .09 * abs(fract(t * 8) * 2 - 1)) return colors[1];
    if (a > .33) return colors[0];
    if (d < .055) return colors[2];
    if (d < .115) return colors[5];
    if (d < .21 || max(a, b * .59) < .144) return colors[flower];
    if (d < .26) return colors[0];
    return colors[d < .315 ? 1 : b > .39 ? 2 : 0];
  };
}

export function topi(m: Model, style: string, ground: string, yarn: string, w: number) {
  const sample = weave(style, ground, yarn);
  const plain = style === 'Topi';
  const textured = !m.compact && !plain;
  const columns = m.compact ? 96 : 128;
  const rows = m.compact ? 16 : 24;
  const repeats = style === 'Dhaka Peaks' ? 8 : 16;
  // Return the lower edge into the hair at the temples.
  m.surface(plain ? yarn : ground, 1, (a, row) => [
    (w + .061 - .096 * (1 - row)) * sin(a),
    .258 + .117 * cos(a) + .014 * (1 - row),
    (.885 - .119 * (1 - row)) * cos(a),
  ], columns, .02);
  const start = m.vertices.length / 11;
  // Duplicate the rear seam so the last triangle doesn't interpolate through the entire print.
  const n = columns + 1;
  const angle = (a: number) => a * n / columns - Math.PI;
  const uv = (a: number, j: number) => {
    const u = angle(a) / tau * repeats;
    const v = j / rows * (style === 'Dhaka Peaks' ? 1.25 : 2);
    if (style === 'Dhaka Peaks') return [u + .38 * v, v + .25 * u];
    if (style === 'Dhaka Bands') return [u + .52 * v, v - .5 * u];
    return [u + .22 * v, v - .125 * u];
  };
  const shadows = new Float32Array(n * (rows + 1));
  m.surface(ground, rows, (a, j) => {
    const theta = angle(a), x = sin(theta), z = cos(theta);
    // The sides taper to two lips. Pinch them together at the bow and
    // stern, then tuck the fabric between them just above the hair.
    const wall = Math.min(1, j / (rows * .5));
    const fold = max(0, 2 * j / rows - 1);
    const hem = .258 + .117 * z;
    const shoulder = .975 + .026 * z;
    const end = abs(z) ** 4;
    const lip = 1.248 + .052 * end + .025 * z;
    const tuck = max(0, (fold - .5) * 2);
    const rise = Math.min(1, fold * 2);
    const y = hem + wall * (shoulder - hem)
      + rise * (lip - shoulder) - .163 * tuck ** 1.5 * (1 - end);
    const width = (1 - .17 * wall ** 2) * (1 - .36 * rise) * (1 - tuck);
    const pinch = 1 - .42 * rise * z ** 2;
    return [(w + .061) * x * width * pinch,
      y, .885 * z * (1 - .14 * wall ** 2 - .055 * rise) - .025 * wall];
  }, n, .03, (_, a, j): Point => {
    const [u, v] = uv(a, j);
    if (plain && j === 0) return rgb(yarn) as Point;
    // The center crease receives less light, tapering to nothing at the ends.
    const depth = max(0, 4 * j / rows - 3) * (1 - cos(angle(a)) ** 4);
    const shade = j === 0 ? .72 : 1 - .65 * depth ** 1.5;
    shadows[j * n + Math.round(a * n / tau)] = shade;
    // Sports use the vertex colors even for full-resolution athletes.
    const [r,g,b] = sample(u,v,false);
    return [r*shade,g*shade,b*shade];
  });
  if (!textured) return;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const thread = 1 - .095 * ((x + y) % 2) - .055 * (x % 2);
    const color = sample(x / size, y / size, true);
    const offset = (y * size + x) * 4;
    for (let k = 0; k < 3; k++) pixels[offset+k] = Math.round(color[k] * thread * 255);
    pixels[offset+3] = 255;
  }
  const coords = new Float32Array(n * (rows + 1) * 2);
  for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) {
    const [u,v] = uv(i*tau/n,j);
    coords.set([u + 12,v], (j*n+i)*2);
  }
  m.fabric = { start, coords, pixels, size, shadows };
}
