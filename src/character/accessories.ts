import { designs, metals, stones, type Look } from './catalog';
import { Model, tau, type Point } from './geometry';

type Outline = (angle: number) => [number, number];
type Wire = [number, number, number, number];

const oval: Outline = (a) => [Math.cos(a), Math.sin(a)];
const star: Outline = (a) => {
  const t = (a + tau - Math.PI / 2) / (tau / 10);
  const i = Math.floor(t),
    f = t - i;
  const vertex = (j: number, axis: (a: number) => number) =>
    (j % 2 ? 0.48 : 1) * axis(Math.PI / 2 + (j * tau) / 10);
  return [Math.cos, Math.sin].map((axis) => vertex(i, axis) * (1 - f) + vertex(i + 1, axis) * f) as [
    number,
    number,
  ];
};
const heart: Outline = (a) => [
  Math.sin(a) ** 3,
  (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17,
];
function rim(m: Model, c: string, path: (a: number) => Point, radius: number, samples = 20) {
  const points: Wire[] = [];
  // Start at the top so the samples include every star point.
  const steps = m.compact ? samples / 2 : samples;
  for (let i = 0; i <= steps; i++) points.push([...path(Math.PI / 2 + (i * tau) / steps), radius]);
  m.stroke(c, points, 6, 0.55);
}
function jewel(m: Model, c: string, x: number, y: number, z: number, w: number, h: number, facets = 8) {
  m.rings(
    c,
    [
      [y - h, 0, 0, z, x],
      [y - h * 0.16, w, w * 0.46, z, x],
      [y + h * 0.58, w * 0.75, w * 0.37, z, x],
      [y + h, w * 0.27, w * 0.16, z, x],
      [y + h, 0, 0, z, x],
    ],
    facets,
    0.83,
  );
}
function charm(m: Model, metal: string, gem: string, n: number, x: number, y: number, z: number, r: number) {
  const loop = (shape: Outline, w: number, h: number, cy = y) =>
    rim(
      m,
      metal,
      (a) => {
        const [u, v] = shape(a);
        return [x + w * u, cy + h * v, z];
      },
      r * 0.1,
    );
  switch (n) {
    case 0:
      jewel(m, metal, x, y, z, r, r);
      jewel(m, gem, x, y, z + r * 0.25, r * 0.82, r * 0.84);
      break;
    case 1:
      loop(oval, r, r * 1.3);
      break;
    case 2:
      loop(star, r, r);
      break;
    case 3:
      loop(heart, r, r);
      break;
    case 4:
      loop(oval, r, r * 1.4);
      m.stroke(metal, [
        [x, y + 1.4 * r, z, r * 0.07],
        [x, y + 0.36 * r, z, r * 0.07],
      ]);
      jewel(m, gem, x, y - r * 0.33, z, r * 0.43, r * 0.73);
      break;
    case 5:
      for (let i = 0; i < 5; i++) {
        const a = (i * tau) / 5;
        m.ball(
          gem,
          x + r * 0.56 * Math.sin(a),
          y + r * 0.56 * Math.cos(a),
          z,
          r * 0.43,
          r * 0.59,
          r * 0.23,
          -a,
          10,
          0.6,
        );
      }
      m.ball(metal, x, y, z + r * 0.2, r * 0.3);
      break;
    case 6:
      jewel(m, gem, x, y, z, r * 0.77, r * 1.38, 4);
      break;
    case 7:
      for (let i = -1; i <= 1; i++) {
        const drop = r * (1.25 - Math.abs(i) * 0.45);
        m.stroke(metal, [
          [x, y + r, z, r * 0.08],
          [x + i * r * 0.58, y - drop, z, r * 0.07],
        ]);
        jewel(m, gem, x + i * r * 0.58, y - drop, z, r * 0.24, r * 0.35);
      }
      break;
    case 8:
      loop(oval, r, r);
      loop(oval, r * 0.68, r * 0.75, y + r * 0.22);
      break;
    case 9:
      for (let i = 0; i < 3; i++)
        jewel(m, i === 1 ? metal : gem, x, y + r * (0.66 - i * 0.71), z, r * (0.27 + i * 0.11), r * 0.38);
      break;
    case 10:
      m.stroke(metal, [
        [x, y + 1.17 * r, z, r * 0.07],
        [x, y + 0.58 * r, z, r * 0.07],
      ]);
      loop(star, r * 0.58, r * 0.58);
      loop(oval, r, r * 1.17);
      break;
    case 11:
      m.stroke(
        metal,
        [
          [-0.64, 1.22],
          [0, 0.98],
          [0.64, 1.22],
        ].map(([dx, dy]) => [x + dx * r, y + dy * r, z, r * 0.08]),
      );
      for (let i = -2; i <= 2; i++)
        jewel(
          m,
          i % 2 ? metal : gem,
          x + i * r * 0.32,
          y + Math.abs(i) * r * 0.23,
          z,
          r * 0.23,
          r * (1.2 - Math.abs(i) * 0.2),
        );
      break;
  }
}
const sizes = { Small: 0.77, Medium: 1, Large: 1.24 };
// Height of the bail on each charm, relative to its center.
const bail = [1, 1.3, 1, 5 / 17, 1.4, 1, 1.32, 1, 1, 0.97, 1.17, 1];
function earCharm(m: Model, l: Look, x: number) {
  const n = designs.findIndex((v) => v === l.earrings);
  if (n < 0) return;
  const r = 0.095 * sizes[l.earSize],
    top = -0.292,
    y = n === 0 ? top : top - r * 1.8;
  m.ball(metals[l.earMetal], x, top, 0.115, 0.041, 0.041, 0.052, 0, 10, 0.6);
  if (n !== 0) {
    m.ball(stones[l.earStone], x, top, 0.151, 0.026, 0.026, 0.021, 0, 8, 0.7);
    const join = bail[n];
    m.stroke(metals[l.earMetal], [
      [x, top, 0.145, 0.012],
      [x, y + join * r, 0.16, 0.009],
    ]);
  }
  charm(m, metals[l.earMetal], stones[l.earStone], n, x, y, 0.16, r);
}
function pendant(m: Model, l: Look, depth: number) {
  const n = designs.findIndex((v) => v === l.necklace);
  const layers = n < 4 ? 1 : n < 9 ? 2 : 3;
  for (let j = 0; j < layers; j++) {
    const drop = 0.35 + 0.13 * j + 0.045 * (n % 3),
      z = depth + 0.16 + j * 0.02;
    const chain: Wire[] = [[-0.21, 3.26, -0.04, 0.014]];
    for (let i = -8; i <= 8; i++) {
      const u = i / 8,
        y = 3.23 - drop * (1 - u * u),
        cz = z - Math.abs(u) ** 5 * (depth - 0.09);
      chain.push([0.29 * u, y, cz, 0.014]);
      if (n % 2 === 1 && i % 2 === 0)
        m.ball(stones[l.neckStone], 0.29 * u, y, cz, 0.024, 0.026, 0.023, 0, 8, 0.5);
    }
    chain.push([0.21, 3.26, -0.04, 0.014]);
    m.stroke(metals[l.neckMetal], chain, 6, 0.48);
    if (j === layers - 1) {
      const r = 0.105 * sizes[l.neckSize];
      const base = 3.23 - drop;
      m.ball(stones[l.neckStone], 0, base, z, 0.031, 0.034, 0.031, 0, 10, 0.68);
      const join = bail[n];
      charm(m, metals[l.neckMetal], stones[l.neckStone], n, 0, base - r * join, z, r);
    }
  }
}

export function eyewear(
  m: Model,
  l: Look,
  eyeX: number,
  ear: number,
  front: (x: number, y: number) => number,
) {
  const n = designs.findIndex((v) => v === l.glasses);
  if (n < 0) return;
  const metal = metals[l.frameMetal],
    y = -0.048;
  const h = [0.19, 0.18, 0.2, 0.2, 0.19, 0.21, 0.155, 0.188, 0.18, 0.095, 0.16, 0.21][n];
  // Fit the bridge to the nose and wrap the rims back toward the temples.
  const depth = Math.max(0.856, front(0, y) + 0.025);
  const z = (x: number) => depth - 0.42 * x * x;
  const visor = n === 7;
  const hinge = n === 4 ? Math.PI / 2 : n === 3 ? Math.PI / 10 : 0;
  for (const side of [-1, 1]) {
    const lens = (a: number, scale = 1): Point => {
      let [u, v] = oval(a);
      if (n === 3) [u, v] = star(a);
      else if (n === 4) [u, v] = heart(a);
      else if (n === 6) {
        // Flat octagonal rims.
        const edge = Math.max(Math.abs(u), Math.abs(v), (Math.abs(u) + Math.abs(v)) * Math.SQRT1_2);
        u /= edge;
        v /= edge;
      } else if (visor) {
        // A continuous wraparound shield with a raised nose cutout.
        u *= 1 + 0.27 * (1 - u * u);
        v = Math.sign(v) * Math.abs(v) ** 0.48;
        if (v < 0) v += 0.97 * Math.exp(-u * u * 18);
        const x = u * (eyeX + 0.24) * scale;
        return [x, y + v * h * scale, z(x) + 0.012 * (1 - scale * scale)];
      } else if ([1, 9, 10].includes(n)) {
        u = Math.sign(u) * Math.abs(u) ** 0.52;
        v = Math.sign(v) * Math.abs(v) ** 0.52;
      }
      if (n === 0 || n === 10) v += 0.48 * u;
      if (n === 2 || n === 11) {
        u *= 1 + 0.16 * v;
        v -= 0.18 * (1 - v * v);
        if (n === 11) {
          v -= 0.43 * u * (1 - v * v);
          v = Math.sign(v) * Math.abs(v) ** 0.65;
        }
      }
      const x = side * (eyeX + u * 0.233 * scale);
      return [x, y + v * h * scale, z(x) + 0.012 * (1 - scale * scale)];
    };
    const drawLens = !visor || side === 1;
    if (drawLens)
      rim(m, metal, (a) => lens(a), n === 1 || n === 10 ? 0.023 : 0.015, visor || n === 6 ? 40 : 20);
    // Mirror the sampling order with the frame so both lenses face the light.
    if (drawLens && l.lenses === 'Shades')
      m.surface(
        '#23334a',
        4,
        (a, i) => lens((n === 4 ? -side : side) * a, 1 - i * 0.2499),
        40,
        0.28,
        ([, py], a, i, rgb) => rgb.map((v) => v * (1 + 2.6 * (py - y))) as Point,
      );
    if (n !== 8) {
      const dx = side * eyeX - 0.1;
      m.stroke(
        '#cdeeff',
        [
          [dx - 0.026, y + 0.02, z(dx - 0.026) + 0.018, 0.002],
          [dx, y + 0.05, z(dx) + 0.018, 0.009],
          [dx + 0.04, y + 0.077, z(dx + 0.04) + 0.018, 0.001],
        ],
        6,
        0.4,
      );
    }
    if (n === 8)
      for (let i = -2; i <= 2; i++) {
        const v = i * 0.32,
          w = 0.229 * Math.sqrt(1 - v * v);
        m.stroke(
          metal,
          [-1, 0, 1].map((k) => {
            const x = side * eyeX + k * w;
            return [x, y + h * v, z(x) + 0.016, 0.009];
          }),
        );
      }
    const outer = lens(visor && side < 0 ? Math.PI : hinge);
    if (!visor && side === 1) {
      const [x, py, pz] = lens(Math.PI - hinge);
      m.stroke(metal, [
        [-x, py, pz, 0.015],
        [0, y + 0.039, depth, 0.018],
        [x, py, pz, 0.015],
      ]);
    }
    m.stroke(metal, [
      [...outer, 0.019],
      [side * ear, outer[1] + 0.024, 0.55, 0.021],
      [side * (ear + 0.023), 0.001, 0.05, 0.016],
      [side * ear, -0.1, -0.08, 0.013],
    ]);
  }
  if (n === 2 || n === 11)
    m.stroke(metal, [
      [-eyeX, y + h, z(eyeX), 0.013],
      [0, y + h * 1.03, z(0), 0.013],
      [eyeX, y + h, z(eyeX), 0.013],
    ]);
}

export function earring(m: Model, l: Look, ex: number) {
  if (l.earrings.startsWith('Type ')) earCharm(m, l, ex);
  else if (l.earrings !== 'None') {
    const metal = metals[l.earMetal],
      scale = sizes[l.earSize];

    m.ball(metal, ex, -0.292, 0.097, 0.052 * scale, 0.058 * scale, 0.047 * scale, 0, 12, 0.5);
    if (l.earrings === 'Hoops')
      m.surface(
        metal,
        20,
        (a, i) => {
          const b = (i * tau) / 20;
          return [
            ex + (0.109 * scale + 0.021 * Math.cos(a)) * Math.sin(b),
            -0.29 - 0.149 * scale + (0.152 * scale + 0.021 * Math.cos(a)) * Math.cos(b),
            0.115 + 0.021 * Math.sin(a),
          ];
        },
        10,
        0.6,
      );
    if (l.earrings === 'Drops' || l.earrings === 'Pearls') {
      m.stroke(metal, [
        [ex, -0.29, 0.1, 0.018],
        [ex, -0.47, 0.12, 0.017],
      ]);
      if (l.earrings === 'Pearls')
        m.ball(
          stones[l.earStone],
          ex,
          -0.488,
          0.12,
          0.085 * scale,
          0.092 * scale,
          0.084 * scale,
          0,
          14,
          0.39,
        );
      else
        m.rings(
          stones[l.earStone],
          [
            [-0.625, 0.004, 0.004, 0.12, ex],
            [-0.511, 0.087 * scale, 0.086 * scale, 0.12, ex],
            [-0.399, 0.005, 0.005, 0.12, ex],
          ],
          7,
          0.61,
        );
    }
  }
}
export function necklace(m: Model, l: Look, depth: number) {
  const hiphop = l.outfit === 'Hip hop';
  const n = l.necklace;
  if (n.startsWith('Type ')) return pendant(m, l, depth);
  const metal = metals[l.neckMetal],
    gem = stones[l.neckStone],
    scale = sizes[l.neckSize];
  if (n === 'Choker') {
    m.rings(metal, [
      [3.272, 0.228, 0.22],
      [3.38, 0.214, 0.219],
    ]);
    m.ball(gem, 0, 3.293, 0.229, 0.058 * scale, 0.084 * scale, 0.041, 0, 10, 0.61);
  } else if (n !== 'None') {
    const chain = n === 'Rope chain';
    for (const d of [-1, 1]) {
      const cord: [number, number, number, number][] = [];
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const x = d * 0.258 * u;
        const y = 3.207 - (chain ? 0.72 : 0.504) * (1 - u * u);
        const z = depth + (hiphop ? 0.174 : 0.131) - u ** 5 * (depth - 0.121);
        cord.push([x, y, z, (chain ? 0.036 : 0.016) * scale]);
        if (n === 'Pearls' && i % 2 === 0)
          m.ball(gem, x, y, z, 0.047 * scale, 0.047 * scale, 0.047 * scale, 0, 10, 0.47);
      }
      cord.push([d * 0.21, 3.26, -0.04, cord[0][3]]);
      m.stroke(metal, cord, 9, 0.46);
    }
    if (n === 'Pendant') {
      m.rings(
        metal,
        [
          [2.426, 0.008, 0.008, depth + 0.171],
          [2.569, 0.123, 0.067, depth + 0.16],
          [2.717, 0.009, 0.009, depth + 0.131],
        ],
        6,
        0.45,
      );
      m.ball(gem, 0, 2.574, depth + 0.216, 0.058 * scale, 0.088 * scale, 0.029, 0, 10, 0.55);
    }
  }
}
