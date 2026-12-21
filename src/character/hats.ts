import type { Look } from './catalog';
import { Model, tau, tone, type Ring } from './geometry';
import { hatColors } from './headwear';

const { sin, cos, abs, PI } = Math;
const gold = '#ffc751';
type Wire = [number, number, number, number];

// All hats are built in the head's local space. The shared sweatband follows
// the brow, while brims and peaks keep their proportions on narrow faces.
export function headwear(m: Model, l: Look, w: number) {
  const h = l.hat;
  if (h === 'None') return;
  const [base, accent] = hatColors[h];
  const c = l.hatColor === 'Original' ? (h === 'Headband' ? l.trim : base) : l.hatColor;
  const t = l.hatTrim === 'Original' ? accent : l.hatTrim;
  const rx = Math.max(0.795, w + 0.09),
    rz = 0.892;
  const band = (color: string, y: number, height: number, out = 0.02, shine = 0.14) => {
    m.rings(
      color,
      [
        [y, rx + out - 0.023, rz + out - 0.023],
        [y + 0.012, rx + out, rz + out],
        [y + height - 0.012, rx + out, rz + out],
        [y + height, rx + out - 0.023, rz + out - 0.023],
      ],
      40,
      shine,
    );
  };
  function badge(x: number, y: number, z: number, r: number, color = t) {
    m.ball(color, x, y, z, r, r, 0.032, 0, 12, 0.43);
    m.ball(gold, x, y, z + 0.029, r * 0.48, r * 0.48, 0.022, 0, 8, 0.53);
  }
  function flower(x: number, y: number, z: number, r: number) {
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      m.ball(t, x + sin(a) * r * 0.61, y + cos(a) * r * 0.61, z, r * 0.4, r * 0.59, 0.067, -a, 9, 0.31);
    }
    m.ball(gold, x, y, z + 0.06, r * 0.43, r * 0.43, 0.06, 0, 10, 0.6);
  }
  function bow(x: number, y: number, z: number) {
    for (const side of [-1, 1]) {
      m.ball(t, x + side * 0.128, y + 0.02, z, 0.17, 0.128, 0.07, side * 0.31, 12, 0.25);
      if (h === 'Bow cap' || h === 'Ribbon bonnet')
        m.ball(t, x + side * 0.091, y - 0.082, z + 0.012, 0.057, 0.101, 0.036, side * 0.51, 10, 0.17);
    }
    m.ball(tone(t, 0.79), x, y, z + 0.055, 0.076, 0.091, 0.074, 0, 10, 0.23);
  }
  function star(y: number, z: number, r: number) {
    m.surface(
      t,
      1,
      (a, i) => {
        const d = (Math.round((a * 10) / tau) % 2 === 0 ? r : r * 0.47) * (1 - i * 0.999);
        return [-sin(a) * d, y + cos(a) * d, z + i * 0.04];
      },
      10,
      0.45,
    );
  }
  // A rolled edge with a separate underside, shaped around the crown.
  function brim(reach: number, slope: number, warp: (a: number) => number = () => 0, edge = t) {
    const ring = (i: number, a: number) => {
      const u = [0, 0.5, 1, 1, 0.5, 0][i];
      const y = 0.442 + u * u * (slope + warp(a)) + (i >= 3 ? 0.052 : 0);
      return [(rx - 0.064 + u * reach) * sin(a), y, (rz - 0.064 + u * reach) * cos(a)] as [
        number,
        number,
        number,
      ];
    };
    m.surface(c, 5, (a, i) => ring(i, a), 48, 0.1);
    m.surface(
      edge,
      1,
      (a, i) => {
        const [x, y, z] = ring(2 + i, a);
        return [x * 1.003, y, z * 1.003];
      },
      48,
      0.23,
    );
  }
  // A curved bill extends only in front (or behind on a deerstalker).
  function bill(color: string, len: number, lift: number, side = 1) {
    const shape = (a: number, i: number) => {
      const u = 0.5 + 0.5 * cos(a);
      const x = rx * 0.97 * sin(a);
      return [x, 0.41 + lift * u - 0.088 * (x / rx) ** 2 + 0.055 * i, side * (0.25 + u * (0.62 + len))] as [
        number,
        number,
        number,
      ];
    };
    m.surface(color, 1, (a, i) => shape(a, i), 40, 0.22);
    for (const k of [0, 1]) {
      m.surface(
        color,
        4,
        (a, i) => {
          const [x, y, z] = shape(k === 1 ? -a : a, k),
            f = 1 - 0.24999 * i;
          const center = side * (0.56 + 0.5 * len);
          return [
            x * f,
            y + 0.088 * (x / rx) ** 2 * (1 - f * f) + (0.5 - (0.5 + 0.5 * cos(a))) * (1 - f) * lift,
            center + (z - center) * f,
          ];
        },
        40,
        0.12,
      );
    }
  }
  function panels(count: number, color: string) {
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count,
        points: Wire[] = [];
      for (let j = 0; j <= 6; j++) {
        const b = (j * PI) / 12;
        points.push([
          (rx + 0.009) * sin(a) * cos(b),
          0.42 + 0.717 * sin(b),
          (rz + 0.009) * cos(a) * cos(b),
          0.009,
        ]);
      }
      m.stroke(color, points, 5);
    }
  }
  function dome(color: string, sections = 0) {
    m.surface(
      color,
      12,
      (a, i) => {
        const b = (i * PI) / 24;
        return [rx * cos(b) * sin(a), 0.42 + 0.71 * sin(b), rz * cos(b) * cos(a)];
      },
      40,
      0.12,
    );
    if (sections) panels(sections, tone(color, 0.71));
    m.ball(t, 0, 1.135, 0, 0.073, 0.045, 0.073, 0, 10);
  }
  function knit(color: string, top: number, lean = 0) {
    m.surface(
      color,
      14,
      (a, i) => {
        const u = i / 14,
          round = Math.sqrt(1 - u ** 3),
          rib = 1 + 0.012 * cos(a * 32);
        return [
          (rx + 0.02) * round * rib * sin(a) + lean * u * u,
          0.393 + (top - 0.393) * u,
          (rz + 0.02) * round * rib * cos(a) - lean * u * u,
        ];
      },
      m.compact ? 32 : 96,
      0.06,
      (_, a, i, rgb) => {
        const f = 0.93 + 0.07 * cos(a * 32);
        return [rgb[0] * f, rgb[1] * f, rgb[2] * f];
      },
    );
  }
  function pom(x: number, y: number, z: number) {
    m.ball(t, x, y, z, 0.179, 0.167, 0.179, 0, 12);
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9;
      m.ball(t, x + 0.12 * cos(a), y + 0.116 * sin(a), z + 0.045, 0.075, 0.075, 0.104, 0, 7);
    }
  }
  switch (h) {
    case 'Topi':
      m.rings(
        c,
        [
          [0.33, w + 0.07, 0.837],
          [0.795, w - 0.022, 0.74],
          [1.087, w - 0.084, 0.583, 0, -0.05],
          [1.11, 0.001, 0.001],
        ],
        40,
      );
      for (let i = 0; i < 2; i++)
        m.rings(
          t,
          [
            [0.37 + i * 0.349, w + 0.072 - i * 0.066, 0.847 - i * 0.083],
            [0.41 + i * 0.349, w + 0.068 - i * 0.066, 0.84 - i * 0.083],
          ],
          40,
        );
      for (let i = 0; i < 16; i++)
        m.ball(
          '#ffdc9b',
          (w + 0.035) * sin((i * tau) / 16),
          0.559,
          0.803 * cos((i * tau) / 16),
          0.084,
          0.102,
          0.029,
          0,
          4,
        );
      return;
    case 'Crown':
      m.surface(
        c,
        5,
        (a, j) => [0.85 * sin(a), 0.606 + ((0.232 + 0.281 * cos(4 * a) ** 6) * j) / 5, 0.85 * cos(a)],
        96,
        0.42,
      );
      m.rings(
        c,
        [
          [0.571, 0.858, 0.858],
          [0.658, 0.881, 0.881],
        ],
        48,
        0.46,
      );
      for (let i = 0; i < 8; i++)
        m.ball(
          t,
          0.857 * sin((i * tau) / 8),
          0.79,
          0.857 * cos((i * tau) / 8),
          0.068,
          0.095,
          0.068,
          0,
          12,
          0.5,
        );
      return;
    case 'Headband':
      band(c, 0.25, 0.174);
      band(t, 0.295, 0.034, 0.024);
      return;
    case 'Visor':
      band(c, 0.35, 0.187);
      bill(t, 0.45, -0.02);
      return;
    case 'Veiled pillbox':
      m.rings(
        c,
        [
          [0.475, rx, rz],
          [0.546, rx + 0.07, rz + 0.076],
          [1.063, rx + 0.023, rz + 0.032],
          [1.127, rx - 0.035, rz - 0.033],
          [1.132, 0, 0],
        ],
        40,
      );
      band(t, 0.531, 0.078, 0.08);
      flower(0.548, 0.766, 0.76, 0.151);
      // The veil is open mesh and falls in front of the glasses.
      for (const d of [-1, 1])
        for (let i = -4; i <= 4; i++) {
          const path: Wire[] = [];
          for (let j = 0; j <= 6; j++) {
            const a = i * 0.285 + d * (j - 3) * 0.086;
            const r = 0.938 + 0.145 * sin((PI * j) / 12);
            path.push([r * sin(a), 0.557 - j * 0.087, r * cos(a), 0.006]);
          }
          m.stroke(t, path, 5);
        }
      return;
    case 'Plaid tam':
      m.ball(c, 0, 0.82, 0, rx + 0.219, 0.378, rz + 0.17, 0, 22);
      band(c, 0.334, 0.261, 0.046);
      for (const y of [0.38, 0.503]) band(t, y, 0.033, 0.055);
      for (let i = 0; i < 22; i++) {
        const a = (tau * i) / 22;
        m.ball(t, (rx + 0.048) * sin(a), 0.454, (rz + 0.048) * cos(a), 0.018, 0.122, 0.018, 0, 6);
      }
      bill(c, 0.329, -0.076);
      pom(0, 1.258, 0);
      return;
    case 'Satin wrap':
      dome(c);
      for (let layer = 0; layer < 4; layer++) {
        m.surface(
          layer % 2 ? c : tone(c, 0.88),
          6,
          (a, j) => {
            const r = 1 + 0.065 * sin((j * PI) / 6) - 0.034 * layer;
            return [
              rx * r * sin(a),
              0.332 + 0.144 * layer + 0.033 * j + 0.121 * sin(a) * cos(layer * PI),
              rz * r * cos(a),
            ];
          },
          40,
          0.32,
        );
      }
      badge(0, 0.612, 0.967, 0.128);
      return;
    case 'Ribbon bonnet':
      dome(c, 8);
      band(t, 0.383, 0.109);
      m.surface(
        c,
        6,
        (a, i) => {
          const r = 1 + (0.224 * i) / 6 + (0.036 * cos(18 * a) * i) / 6;
          return [rx * r * sin(a), 0.421 + 0.048 * cos(a) - 0.041 * i, rz * r * cos(a)];
        },
        72,
        0.13,
      );
      bow(-0.507, 0.591, 0.821);
      return;
    case 'Feather fan':
      band(c, 0.36, 0.16);
      for (let i = -5; i <= 5; i++) {
        const a = i * 0.252;
        const dy = 0.42 - 0.026 * abs(i);
        m.ball(
          i % 2 ? t : c,
          0.97 * sin(a),
          0.351 + 0.78 * cos(a),
          0.82 - 0.043 * abs(i),
          0.119,
          dy,
          0.057,
          -a,
          8,
          0.19,
        );
        m.ball(
          gold,
          0.8 * sin(a),
          0.351 + 0.63 * cos(a),
          0.873 - 0.043 * abs(i),
          0.019,
          dy * 0.73,
          0.016,
          -a,
          6,
        );
      }
      badge(0, 0.464, 0.95, 0.12);
      return;
    case 'Baseball':
    case 'Snapback':
    case 'Trucker':
    case 'Dad cap':
    case 'Racing cap':
    case 'Detective':
      dome(c, h === 'Dad cap' ? 0 : 6);
      bill(
        h === 'Snapback' || h === 'Trucker' ? t : c,
        h === 'Dad cap' ? 0.295 : 0.48,
        h === 'Snapback' ? 0.115 : h === 'Dad cap' ? -0.115 : -0.023,
      );
      if (h === 'Detective') {
        bill(c, 0.36, -0.01, -1);
        for (const d of [-1, 1]) m.ball(t, d * rx * 0.87, 0.726, 0, 0.089, 0.34, 0.37, d * 0.38, 12);
      } else if (h === 'Trucker') {
        m.surface(
          t,
          9,
          (a, j) => {
            const b = (j * PI) / 18;
            return [(rx + 0.015) * cos(b) * sin(a), 0.42 + 0.729 * sin(b), (rz + 0.015) * cos(b) * cos(a)];
          },
          40,
          0.08,
          (_, a, j, rgb) => {
            const f = abs(a - PI) > 2.14 ? 0 : j % 2 === 0 ? 0.71 : 1;
            return rgb.map(
              (v, i) => v * f + ((1 - f) * parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16)) / 255,
            ) as [number, number, number];
          },
        );
        badge(0, 0.68, 0.853, 0.12);
      } else if (h === 'Racing cap') {
        for (const d of [-1, 1])
          m.stroke(t, [
            [0.111 * d, 0.435, 0.906, 0.041],
            [0.111 * d, 0.803, 0.772, 0.04],
            [0.111 * d, 1.078, 0.367, 0.041],
            [0.111 * d, 1.125, 0, 0.034],
          ]);
      } else if (h === 'Snapback') star(0.704, 0.875, 0.185);
      else if (h === 'Baseball') badge(0, 0.688, 0.857, 0.142);
      else band(t, 0.369, 0.067, 0.008);
      return;
    case 'Newsboy':
    case 'Flat cap':
    case 'Beret':
    case 'Pom beret':
    case 'Bow cap':
    case 'Captain':
      m.rings(
        c,
        [
          [0.399, rx, rz],
          [0.674, rx * 0.98, rz * 0.984],
          [1.059, 0.48, 0.51],
          [1.079, 0, 0],
        ],
        36,
      );
      band(t, 0.35, h === 'Captain' ? 0.279 : 0.176);
      if (h !== 'Beret' && h !== 'Pom beret')
        bill(h === 'Captain' ? '#19213a' : c, h === 'Flat cap' ? 0.23 : 0.36, -0.072);
      m.surface(
        c,
        15,
        (a, i) => {
          const b = PI * (i / 15 - 0.5),
            flat = h === 'Flat cap',
            beret = h === 'Beret' || h === 'Pom beret';
          const lobes = h === 'Newsboy' ? 1 + 0.037 * cos(8 * a) : 1;
          const f = cos(b) * lobes;
          return [
            (rx + 0.176) * f * sin(a) + (beret ? 0.16 : 0),
            0.779 +
              0.386 * sin(b) +
              f * (beret ? 0.16 * sin(a) : flat ? -0.205 * cos(a) : h === 'Captain' ? 0.129 * cos(a) : 0),
            (rz + 0.149) * f * cos(a) + (flat ? 0.119 : 0),
          ];
        },
        48,
        0.11,
      );
      if (h === 'Bow cap') bow(0.53, 0.539, 0.876);
      if (h === 'Newsboy' || h === 'Beret') m.ball(t, 0, 1.165, 0, 0.065, 0.066, 0.066, 0, 9);
      if (h === 'Pom beret') pom(0.17, 1.195, 0);
      if (h === 'Captain') {
        band(gold, 0.515, 0.041, 0.039, 0.48);
        badge(0, 0.767, 1.04, 0.144, t);
        star(0.767, 1.086, 0.097);
      }
      return;
    case 'Beanie':
    case 'Pom knit':
    case 'Slouch knit':
    case 'Snow cap':
      knit(c, h === 'Slouch knit' ? 1.36 : 1.235, h === 'Slouch knit' ? 0.36 : 0);
      band(tone(c, 0.83), 0.316, 0.25, 0.064);
      if (h === 'Beanie') badge(0.328, 0.433, 0.89, 0.079);
      if (h === 'Slouch knit') {
        band(t, 0.423, 0.044, 0.071);
        band(t, 0.497, 0.035, 0.071);
      }
      if (h === 'Pom knit' || h === 'Snow cap') {
        pom(0, 1.303, 0);
        if (h === 'Snow cap') {
          for (let i = 0; i < 18; i++) {
            const a = (tau * i) / 18;
            m.ball(
              t,
              (rx - 0.009) * sin(a),
              0.713 + 0.059 * (i % 2),
              (rz - 0.01) * cos(a),
              0.067,
              0.088,
              0.068,
              0,
              5,
            );
          }
        } else band(t, 0.394, 0.081, 0.07);
      }
      return;
    case 'Trapper':
    case 'Fur cap':
      knit(c, 1.154);
      if (h === 'Trapper') {
        for (const d of [-1, 1]) {
          m.ball(c, d * rx, 0.174, -0.01, 0.164, 0.603, 0.37, d * 0.08, 14);
          m.ball(t, d * rx, 0.164, 0.222, 0.153, 0.55, 0.158, d * 0.08, 12);
          m.stroke(c, [
            [d * rx, -0.363, 0.065, 0.025],
            [d * (rx + 0.048), -0.63, 0.065, 0.029],
          ]);
        }
        m.ball(t, 0, 0.655, 0.805, 0.717, 0.294, 0.158, 0, 20);
      } else {
        band(t, 0.331, 0.445, 0.096);
        for (let i = 0; i < 20; i++)
          m.ball(t, rx * sin((i * tau) / 20), 0.61, rz * cos((i * tau) / 20), 0.17, 0.235, 0.166, 0, 8);
      }
      return;
    case 'Chef hat':
      band(c, 0.358, 0.572, 0.012);
      band(t, 0.413, 0.047, 0.017);
      m.ball(c, 0, 1.04, 0, 1.016, 0.421, 1.041, 0, 16);
      for (let i = 0; i < 9; i++)
        m.ball(c, 0.76 * sin((i * tau) / 9), 1.051, 0.76 * cos((i * tau) / 9), 0.348, 0.379, 0.35, 0, 10);
      return;
    case 'Bamboo hat':
      m.rings(
        c,
        [
          [0.395, 1.23, 1.23],
          [0.429, 1.257, 1.257],
          [1.414, 0.042, 0.042],
          [1.419, 0, 0],
        ],
        48,
      );
      m.rings(
        t,
        [
          [0.395, 1.235, 1.235],
          [0.445, 1.258, 1.258],
        ],
        48,
      );
      m.ball(t, 0, 1.414, 0, 0.061, 0.037, 0.061, 0, 9);
      return;
    case 'Graduate':
      band(c, 0.369, 0.668);
      m.rings(
        c,
        [
          [1.042, 0, 0],
          [1.045, 1.41, 1.41],
          [1.134, 1.41, 1.41],
          [1.135, 0, 0],
        ],
        4,
      );
      m.stroke(t, [
        [0, 1.156, 0, 0.027],
        [0.993, 1.156, 0.439, 0.026],
        [1.043, 0.64, 0.456, 0.025],
      ]);
      m.rings(
        t,
        [
          [0.17, 0.093, 0.09, 0.456, 1.043],
          [0.58, 0.057, 0.054, 0.456, 1.043],
          [0.66, 0, 0, 0.456, 1.043],
        ],
        12,
      );
      badge(1.043, 0.61, 0.457, 0.059);
      return;
  }
  // Felt, woven and soft-brimmed hats share a turned crown and ribbon.
  const bucket = h === 'Bucket' || h === 'Polka bucket' || h === 'Rain hat';
  const flat = h === 'Boater' || h === 'Gaucho' || h === 'Top hat' || h === 'Pork pie';
  const tall = h === 'Top hat';
  const top = tall ? 1.468 : h === 'Bowler' ? 1.24 : 1.155;
  const taper = tall ? 1.08 : flat ? 0.986 : h === 'Cowboy' ? 0.77 : 0.846;
  const rows: Ring[] = [
    [0.39, rx, rz],
    [0.56, rx, rz],
    [0.79, rx * 0.96, rz * 0.96],
    [top - 0.092, rx * taper, rz * taper],
    [top, rx * taper * 0.95, rz * taper * 0.95],
    [top, 0, 0],
  ];
  if (h === 'Bowler' || h === 'Rose cloche') dome(c);
  else if (flat || bucket || h === 'Sun hat' || h === 'Straw hat' || h === 'Floppy hat') m.rings(c, rows, 40);
  else
    m.surface(
      c,
      rows.length - 1,
      (a, i) => {
        const [y, x, z] = rows[i],
          pinch = i >= 3 && i !== 5 ? 0.107 * cos(a * 2) : 0;
        return [x * sin(a), y + pinch, z * cos(a)];
      },
      40,
    );
  band(t, 0.479, h === 'Pork pie' ? 0.22 : 0.152, 0.012);
  switch (h) {
    case 'Cowboy':
      brim(0.475, -0.085, (a) => 0.358 * sin(a) ** 4);
      star(0.799, 0.882, 0.146);
      break;
    case 'Tricorn':
      brim(0.5, 0.03, (a) => 0.521 * (0.5 - 0.5 * cos(3 * a)) ** 2);
      badge(0, 0.628, 0.934, 0.113);
      break;
    case 'Sun hat':
      brim(0.504, -0.099, (a) => 0.037 * sin(3 * a));
      bow(0.56, 0.57, 0.738);
      break;
    case 'Floppy hat':
      brim(0.566, -0.143, (a) => 0.15 * sin(3 * a + 0.5));
      flower(0.59, 0.641, 0.706, 0.204);
      break;
    case 'Rose cloche':
      brim(0.32, -0.192, (a) => 0.11 * sin(a));
      flower(-0.498, 0.55, 0.759, 0.211);
      break;
    case 'Straw hat':
      brim(0.462, -0.027);
      for (let i = 0; i < 5; i++) band(tone(c, 0.84), 0.665 + i * 0.051, 0.032, -0.009 - i * 0.01);
      break;
    case 'Bucket':
    case 'Polka bucket':
    case 'Rain hat':
      brim(h === 'Rain hat' ? 0.393 : 0.298, h === 'Rain hat' ? -0.25 : -0.186);
      if (h === 'Polka bucket')
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 12; i++) {
            const a = (tau * (i + j * 0.5)) / 12,
              f = 0.985 - 0.049 * j;
            m.ball(t, rx * f * sin(a), 0.743 + j * 0.179, rz * f * cos(a), 0.052, 0.053, 0.052, 0, 7);
          }
      if (h === 'Bucket') badge(0.241, 0.754, 0.834, 0.099);
      break;
    case 'Bowler':
      brim(0.221, 0.119);
      bow(0.559, 0.556, 0.694);
      break;
    case 'Boater':
      brim(0.318, 0);
      band(c, 0.522, 0.048, 0.02);
      break;
    case 'Gaucho':
      brim(0.509, 0);
      break;
    case 'Pork pie':
      brim(0.175, 0.092);
      band(t, 0.997, 0.035, -0.006);
      break;
    case 'Top hat':
      brim(0.284, 0.071);
      bow(0.545, 0.568, 0.707);
      break;
    case 'Trilby':
      brim(0.204, 0.037, (a) => -0.156 * cos(a));
      break;
    case 'Outback':
      brim(0.401, -0.074, (a) => 0.098 * sin(a) ** 2);
      badge(0.37, 0.547, 0.83, 0.068);
      break;
    case 'Panama':
      brim(0.43, -0.045);
      break;
    case 'Fedora':
      brim(0.326, 0.008, (a) => -0.089 * cos(a));
      bow(0.529, 0.558, 0.734);
      break;
  }
}
