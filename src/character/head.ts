import { sculptFace, eyeShape, hairline, type faceProfile, section } from './face';
import { haircut, partHair } from './haircuts';
import type { Look } from './catalog';
import { Model, tone, tau, type Ring } from './geometry';

const ink = '#231623',
  gold = '#ffbc38';

export function head(m: Model, l: Look, profile: ReturnType<typeof faceProfile>) {
  const { skin, beard, hairColor: h } = l;
  const male = l.frame === 'Male';
  const { rows, chin, jaw: j, temple: w, brow, ear, eyeX } = profile;
  const mouthY = -0.498 - (chin - 0.84) * 0.32;
  const front = sculptFace(m, l, rows, eyeX, mouthY);
  const blush = tone(skin, 0.82);
  for (const s of [-1, 1]) {
    m.ball(skin, s * ear, -0.135, -0.025, 0.139, 0.205, 0.132, -s * 0.33);
    m.ball(tone(skin, 0.69), s * (ear + 0.038), -0.14, 0.077, 0.074, 0.12, 0.035, -s * 0.33);
    if (!m.compact)
      m.stroke(tone(skin, 0.96), [
        [s * (ear + 0.01), -0.071, 0.097, 0.004],
        [s * (ear + 0.069), -0.064, 0.096, 0.021],
        [s * (ear + 0.088), -0.124, 0.094, 0.017],
        [s * (ear + 0.034), -0.212, 0.11, 0.008],
      ]);
    if (l.earrings !== 'None') {
      const ex = s * (ear + 0.034);
      m.ball(gold, ex, -0.292, 0.097, 0.052, 0.058, 0.047, 0, 12, 0.5);
      if (l.earrings === 'Hoops')
        m.surface(
          gold,
          20,
          (a, i) => {
            const b = (i * tau) / 20;
            return [
              ex + (0.109 + 0.021 * Math.cos(a)) * Math.sin(b),
              -0.439 + (0.152 + 0.021 * Math.cos(a)) * Math.cos(b),
              0.115 + 0.021 * Math.sin(a),
            ];
          },
          10,
          0.6,
        );
      if (l.earrings === 'Drops' || l.earrings === 'Pearls') {
        m.stroke(gold, [
          [ex, -0.29, 0.1, 0.018],
          [ex, -0.47, 0.12, 0.017],
        ]);
        if (l.earrings === 'Pearls') m.ball('#fff9f1', ex, -0.488, 0.12, 0.085, 0.092, 0.084, 0, 14, 0.39);
        else
          m.rings(
            l.trim,
            [
              [-0.625, 0.004, 0.004, 0.12, ex],
              [-0.511, 0.087, 0.086, 0.12, ex],
              [-0.399, 0.005, 0.005, 0.12, ex],
            ],
            7,
            0.61,
          );
      }
    }
    const [ex, ey, tilt] = eyeShape(l);
    const x = s * eyeX,
      y = -0.066;
    // A domed eye, inset along the curve of the cheek.
    const opening = (dx: number) => ey * (1 - (l.eyes === 'Round' ? 0.08 : 0.31) * (dx / ex) ** 2);
    const dome = (dx: number, dy: number) =>
      front(x + dx, y + dy) +
      0.009 +
      0.041 * Math.sqrt(Math.max(0.001, 1 - (dx / ex) ** 2 - ((dy - dx * tilt * s) / opening(dx)) ** 2));
    m.blink = 1;
    function disk(c: string, r: number, dz: number, white = false) {
      m.surface(
        c,
        7,
        (a, k) => {
          const radius = r * (1 - (k / 7) * 0.999);
          const dx = radius * Math.cos(a) * (white ? ex : 1) - (white ? 0 : s * 0.008);
          const dy = radius * Math.sin(a) * (white ? opening(dx) : 1) + (white ? dx * tilt * s : 0.002);
          return [x + dx, y + dy, dome(dx, dy) + dz];
        },
        m.compact ? 32 : 48,
        white ? 0.045 : 0.095,
        ([, py], a, k, [red, green, blue]) => {
          const v = (py - y) / ey;
          const iris = c === l.iris;
          const rim = white ? 0.15 : 0.28;
          const value = 1 - rim * Math.exp(-k * 0.92) - 0.31 * Math.max(0, v);
          const light = iris ? Math.max(0, -v) * (1.02 + 0.21 * Math.sin(a * 17)) : 0;
          return [
            red * (value + light) + 0.29 * light,
            green * (value + light) + 0.12 * light,
            blue * (value + light) + 0.055 * light,
          ];
        },
      );
    }
    disk('#fff7ef', 1, 0, true);
    disk(ink, ey * 0.903, 0.004);
    disk(l.iris, ey * 0.82, 0.009);
    disk('#170f21', ey * 0.483, 0.014);
    for (const q of [-1, 1]) {
      const dx = q * ey * 0.28 - s * 0.008,
        dy = -q * ey * 0.37;
      m.ball(
        '#ffffff',
        x + dx,
        y + dy,
        dome(dx, dy) + 0.022,
        ey * (q < 0 ? 0.175 : 0.08),
        ey * (q < 0 ? 0.175 : 0.08),
        0.012,
        0,
        10,
      );
    }
    const bold = l.lashes !== 'Natural';
    for (const upper of [true, false]) {
      const line: [number, number, number, number][] = [];
      for (let i = 0; i <= 10; i++) {
        const a = (i * Math.PI) / 10,
          dx = -s * ex * Math.cos(a),
          dy = (upper ? 1 : -1) * opening(dx) * Math.sin(a) + dx * tilt * s;
        line.push([
          x + dx,
          y + dy,
          front(x + dx, y + dy) + 0.017,
          (upper ? (bold ? 0.022 : 0.013) : 0.007) * (0.2 + Math.sin(a * 0.85)),
        ]);
      }
      if (upper && !m.compact) {
        m.stroke(
          tone(skin, 0.77),
          line.map(([px, py], i) => {
            const f = Math.sin((i * Math.PI) / 10);
            const ly = py + (bold ? 0.057 : 0.042) * f;
            return [px, ly, front(px, ly), 0.006 * f];
          }),
          6,
          0,
        );
      }
      if (upper && bold)
        line.push([
          x + s * (ex + (l.lashes === 'Winged' ? 0.08 : 0.048)),
          y + 0.075,
          front(x + s * (ex + (l.lashes === 'Winged' ? 0.08 : 0.048)), y + 0.075),
          0.001,
        ]);
      const applied = upper ? bold : l.lowerLashes !== 'Bare';
      m.stroke(applied ? l.mascara : upper ? ink : blush, line);
      if (!applied) continue;
      const strength = upper ? 1 : l.lowerLashes === 'Dramatic' ? 0.82 : 0.52;
      const count = (upper ? 3 : 2) + l.density * 2;
      for (let i = 0; i < count; i++) {
        const f = i / (count - 1);
        const a = 0.34 + f * 1.05;
        const dx = s * ex * Math.sin(a);
        const dy = (upper ? 1 : -1) * opening(dx) * Math.cos(a) + dx * tilt * s;
        const len = (0.032 + 0.011 * l.density) * strength * (0.66 + 0.34 * f);
        const tx = x + dx + s * len * (0.15 + 0.65 * f);
        const ty = y + dy + (upper ? 1 : -1) * len * (1 - 0.31 * f);
        const r = (0.006 + l.density * 0.0013) * strength;
        m.stroke(
          l.mascara,
          [
            [x + dx, y + dy, front(x + dx, y + dy) + 0.021, r],
            [
              (x + dx + tx) / 2,
              (y + dy + ty) / 2,
              front((x + dx + tx) / 2, (y + dy + ty) / 2) + 0.038,
              r * 0.63,
            ],
            [tx, ty, front(tx, ty) + 0.035, 0.0006],
          ],
          6,
        );
      }
    }
    m.blink = 0;
    if (l.glitter !== 'None') {
      for (let i = 0; i < 13; i++) {
        const a = 0.35 + i * 0.192;
        const px = x + s * (ex + 0.042) * Math.cos(a);
        const py = y + (ey + 0.049) * Math.sin(a) + s * (px - x) * tilt + (i % 3) * 0.011;
        const r = i % 4 === 0 ? 0.018 : 0.01;
        const z = front(px, py) + 0.011;
        m.ball(l.glitter, px, py, z, r, r, 0.009, 0, 7, 0.72);
        if (i % 4 === 0) m.ball('#fffbe3', px, py, z + 0.009, r * 0.32, r * 0.88, 0.003, 0, 6);
      }
    }
    const thickness = male ? 0.044 : 0.027;
    const browY = y + ey + (male ? 0.084 : 0.112);
    const browPoint = (dx: number, dy: number, r: number): [number, number, number, number] => {
      const px = eyeX + dx,
        py = browY + dy;
      return [px * s, py, front(px, py) + r * 0.23, r];
    };
    m.lock(tone(h, 0.78), [
      browPoint(-0.17, -0.032, 0.006),
      browPoint(-0.115, -0.014, thickness),
      browPoint(0.046, 0.023, thickness * 0.97),
      browPoint(0.144, 0.011, thickness * 0.7),
      browPoint(0.239, -0.049, 0.002),
    ]);
  }
  for (const s of [-1, 1]) {
    const x = s * 0.074;
    m.ball(tone(skin, 0.47), x, -0.311, front(x, -0.311), 0.021, 0.011, 0.009, s * 0.28, 12, 0);
  }
  const color = l.lipstick === 'Natural' ? tone(skin, 0.79) : l.lipstick;
  const full = l.lips === 'Thin' ? 0.46 : l.lips === 'Full' ? 1.3 : 1;
  const lips = (layer: number) => {
    const line: [number, number, number, number][] = [];
    for (let k = -6; k <= 6; k++) {
      const t = k / 6,
        x = t * (l.lips === 'Smile' ? 0.247 : 0.206),
        f = 1 - t * t;
      const y =
        mouthY +
        (0.038 + (l.lips === 'Smile' ? 0.044 : 0)) * t * t +
        layer *
          f *
          full *
          (layer > 0 ? 0.023 + (l.lips === 'Bow' ? 0.032 : 0.012) * Math.sin(Math.abs(t) * Math.PI) : 0.026);
      line.push([
        x,
        y,
        front(x, y) + (layer === 0 ? 0.037 : 0.017) * f + 0.008,
        0.004 + f * (layer === 0 ? 0.009 : full * (layer > 0 ? 0.023 : 0.031)),
      ]);
    }
    const shine = { Matte: 0, Satin: 0.08, Gloss: 0.76, Shimmer: 0.47 }[l.finish];
    m.stroke(
      layer === 0 ? '#501f24' : layer === 1 ? tone(color, 0.84) : color,
      line,
      10,
      layer === 0 ? 0 : shine,
    );
    if (layer === -1 && shine > 0.1) {
      for (let i = 2; i <= 10; i++) {
        const [x, y, z, r] = line[i];
        if (l.finish === 'Gloss' && (i < 4 || i > 7)) continue;
        const spark = l.finish === 'Shimmer';
        m.ball(
          spark ? '#ffd79a' : '#ffe9e5',
          x,
          y,
          z + r,
          spark ? 0.005 : 0.016,
          spark ? 0.005 : 0.004,
          0.003,
          0,
          8,
          0.6,
        );
      }
    }
  };
  lips(-1);
  lips(1);
  lips(0);
  if (beard === 'Handlebar' || beard === 'Van Dyke' || beard === 'Pencil') {
    for (const s of [-1, 1]) {
      const r = beard === 'Pencil' ? 0.022 : 0.056;
      const y = mouthY + 0.076;
      m.lock(h, [
        [0, y, 0.78, r * 0.25],
        [s * 0.122, y + 0.025, 0.777, r],
        [s * 0.257, y, 0.717, r * 0.83],
        [s * 0.36, y + 0.024, 0.645, r * 0.33],
        [s * 0.405, y + (beard === 'Handlebar' ? 0.123 : 0.021), 0.62, 0.003],
      ]);
    }
    if (beard === 'Van Dyke')
      m.rings(h, [
        [-chin - 0.21, 0.01, 0.01, 0.47],
        [-chin + 0.015, 0.155, 0.135, 0.513],
        [-chin + 0.142, 0.111, 0.061, 0.624],
        [mouthY - 0.09, 0.012, 0.01, 0.699],
      ]);
  } else if (beard === 'Chin strap' || beard === 'Sideburns') {
    for (const s of [-1, 1]) {
      m.lock(h, [
        [s * w * 0.95, 0.135, 0.14, 0.045],
        [s * w * 0.961, -0.22, 0.15, 0.076],
        [s * (j + w) * 0.45, -0.414, 0.315, beard === 'Sideburns' ? 0.11 : 0.056],
      ]);
      if (beard === 'Chin strap')
        m.lock(h, [
          [s * (j + w) * 0.45, -0.414, 0.315, 0.057],
          [s * j * 0.73, -chin + 0.13, 0.47, 0.064],
          [s * j * 0.41, -chin + 0.034, 0.526, 0.069],
          [0, -chin + 0.023, 0.548, 0.069],
        ]);
    }
  } else if (beard !== 'None') {
    if (beard === 'Braided') {
      for (let i = 0; i < 7; i++)
        m.ball(
          tone(h, i % 2 ? 0.85 : 1.15),
          (i % 2 ? 1 : -1) * 0.046,
          -chin - 0.055 - i * 0.073,
          0.543,
          0.138 - i * 0.011,
          0.119,
          0.105,
          0.53 * (i % 2 ? 1 : -1),
          12,
        );
      m.rings(
        gold,
        [
          [-chin - 0.475, 0.093, 0.091, 0.543],
          [-chin - 0.394, 0.101, 0.093, 0.543],
        ],
        14,
        0.5,
      );
    }
    for (const s of [-1, 1]) {
      if (beard !== 'Goatee') {
        const moustache: [number, number, number, number][] = [
          [0, -0.403, 0.77, 0.012],
          [s * 0.092, -0.39, 0.774, 0.046],
          [s * 0.214, -0.416, 0.72, 0.052],
          [s * 0.297, -0.452, 0.664, beard === 'Full' ? 0.046 : 0.013],
        ];
        if (beard === 'Full') moustache.push([s * 0.354, -0.571, 0.631, 0.016]);
        m.lock(h, moustache);
      }
    }
    if (beard === 'Goatee') {
      for (let i = -1; i <= 1; i++) {
        m.lock(h, [
          [i * 0.084, mouthY - 0.116, 0.666, 0.046],
          [i * 0.093, -chin + 0.128, 0.623, 0.083],
          [i * 0.079, -chin + 0.026, 0.584, 0.081],
          [i * 0.048, -chin - 0.091, 0.498, 0.01],
        ]);
      }
    } else if (beard !== 'Moustache') {
      // Wrap one continuous beard around the actual jaw of each preset.
      const full = beard === 'Full';
      const groove = (a: number, t: number) => Math.cos(36 * a + 1.6 * Math.sin(a * 3 + t));
      m.surface(
        h,
        16,
        (a, i) => {
          const t = i / 16,
            side = Math.sin(a),
            forward = Math.cos(a);
          const corner = full ? 0.086 * Math.exp(-(((Math.abs(side) - 0.5) / 0.168) ** 2)) : 0;
          const top = mouthY - 0.096 + 0.211 * side ** 2 + 0.421 * side ** 12 + corner;
          const y = -chin + t * (top + chin);
          const [, width, depth, center = 0] = section(rows, y);
          const wave = Math.sin(Math.PI * t);
          const fade = Math.min(1, Math.max(0, (forward + 0.15) * 4));
          const lift =
            fade *
            (0.068 + (full ? 0.082 : 0.019) * wave + 0.014 * wave * groove(a, t)) *
            (1 - 0.48 * side ** 6);
          // Close the underside at the chin, even on wide jaws.
          if (i === 0) return [0.001 * side, -chin - (full ? 0.126 : 0.08), center + 0.001 * forward];
          const radius = lift - 0.106 * t ** 12 - (1 - fade) * 0.094;
          return [
            (width + radius) * side,
            y - lift * (full ? 1.74 : 1.1) * (1 - t) ** 2,
            center + (depth + radius) * forward,
          ];
        },
        m.compact ? 48 : 144,
        0.144,
        (_, a, i, [r, g, b]) => {
          const factor = 0.95 + 0.17 * groove(a, i / 16) - 0.18 * (i / 16) ** 5;
          return [r * factor, g * factor, b * factor];
        },
        (a, i) => 5 * a + 0.22 * Math.sin(3 * a + i / 16),
      );
    }
  }
  hair(m, l, brow, rows);
}
function hair(m: Model, l: Look, w: number, rows: Ring[]) {
  const { hair, hat, hairColor: c } = l;
  const cropped = hat === 'Topi';
  const hairStart = m.vertices.length;
  if (hair !== 'Bald') {
    const lift = hair === 'Buzz' || cropped ? 0.053 : 0.089;
    const buzz = hair === 'Buzz' && !cropped;
    const grooves = !buzz && !cropped && !m.compact;
    const roots = [1, 3, 5].map((i) => parseInt(l.skin.slice(i, i + 2), 16) / 255);
    const flow = (a: number, k: number) => {
      const u = k / 17;
      // Sweep the side hair up and back towards the crown.
      const phase = a + 0.87 * u * Math.sin(a) + 0.042 * Math.cos(4 * a + 2 * u);
      return 4 * phase;
    };
    const ridge = (a: number, k: number) => (0.5 + 0.5 * Math.cos(5 * flow(a, k))) ** 2 * (1 - k / 17);
    m.surface(
      tone(c, 0.91),
      17,
      (a, k) => {
        const start = hairline(a);
        const angle = start + ((Math.PI / 2 - start) * Math.max(k - 1, 0)) / 16;
        const y = 0.012 + (1 + lift) * Math.sin(angle);
        const [, width, depth, center = 0] = section(rows, Math.min(1, y));
        const close = buzz && y < 0.92;
        const rx = close ? width + 0.018 : Math.max((w + lift) * Math.cos(angle), y < 1 ? width + 0.032 : 0);
        const rz = close
          ? depth + 0.046
          : Math.max((0.83 + lift) * Math.cos(angle), y < 1 ? depth + 0.062 : 0);
        // Bring the contour into the skull at the hairline and nape.
        const blend = Math.min(1, Math.max(0, (k - 1) / 5));
        const taper = k === 0 ? -0.018 : 0.012;
        const r = grooves ? 1 - 0.022 * ridge(a, k) * blend : 1;
        return [
          r * ((width + taper) * (1 - blend) + rx * blend) * Math.sin(a),
          y,
          ((depth + taper) * Math.cos(a) + center) * (1 - blend) + (r * rz * Math.cos(a) - 0.028) * blend,
        ];
      },
      grooves ? 128 : buzz && !m.compact ? 96 : 48,
      0.125,
      (_, a, k, [r, g, b]) => {
        if (buzz) {
          const fade = (0.44 + 0.38 * Math.sin(a) ** 2) * Math.exp(-Math.max(0, k - 1) * 0.53);
          const light = 1 - fade + 0.09 * Math.cos(43 * a + 17 * k + 22 * Math.sin(a * 18 + k));
          return [r * light + roots[0] * fade, g * light + roots[1] * fade, b * light + roots[2] * fade];
        }
        const light = (k === 0 ? 0.47 : k === 1 ? 0.81 : 1) - (grooves ? 0.22 * ridge(a, k) : 0);
        return [r * light, g * light, b * light];
      },
      grooves ? flow : undefined,
    );
    if (!cropped || ['Waves', 'Bob', 'Braid', 'Ponytail', 'Pigtails'].includes(hair)) {
      if (['Bob', 'Waves', 'Braid', 'Ponytail', 'Pigtails'].includes(hair)) {
        for (let i = -6; i <= 6; i++) {
          const a = i * 0.295,
            x = Math.sin(a) * w,
            z = -Math.cos(a) * 0.69;
          const long = hair === 'Waves';
          m.lock(
            tone(c, 1 + 0.09 * (i % 3)),
            [
              [x * 0.72, 0.69, z * 0.71, 0.16],
              [x, 0.17, z + (long ? 0.12 * Math.sin(1.3 * i) : 0), 0.187],
              [x * (long ? 1.12 : 1.044), -0.316, z - (long ? 0.084 * Math.sin(i) : 0), 0.157],
              [x * (long ? 0.979 : 0.91), long ? -0.92 : -0.59, z - 0.032, 0.12],
              [
                x * (long ? 1.14 : 0.988),
                (long ? -1.29 : -0.69) + 0.069 * Math.cos(i * 2.7),
                z - 0.051,
                0.009,
              ],
            ],
            12,
          );
        }
      }
      if (hair === 'High bun') {
        m.ball(l.trim, 0, 0.929, -0.24, 0.344, 0.097, 0.313);
        // One twisted chignon with swept grooves.
        m.surface(
          c,
          22,
          (a, j) => {
            const v = (j / 22 - 0.5) * Math.PI;
            const r = Math.cos(v) * (0.41 + 0.035 * Math.cos(8 * a));
            return [
              r * Math.sin(a + v * 0.82),
              1.137 + 0.317 * Math.sin(v),
              -0.25 + r * Math.cos(a + v * 0.82),
            ];
          },
          m.compact ? 32 : 72,
          0.18,
          (_, a, j, [r, g, b]) => {
            const f = 0.98 + 0.15 * Math.cos(8 * a) + 0.11 * Math.sin(j / 7);
            return [r * f, g * f, b * f];
          },
          (a) => 3 * a,
        );
      }
      if (hair === 'Curls') {
        for (let i = 0; i < 32; i++) {
          const a = i * 2.4,
            r = Math.sqrt(i / 32);
          const x = w * 0.975 * r * Math.sin(a),
            y = 0.388 + 0.655 * Math.sqrt(1 - r * r);
          const z = 0.727 * r * Math.cos(a);
          const twist = Math.sin(i * 13) > 0 ? 1 : -1;
          m.lock(
            tone(c, 1 + 0.09 * (i % 4)),
            [
              [x * 0.83, y - 0.1, z * 0.83, 0.123],
              [x - 0.089 * twist, y + 0.038, z, 0.159],
              [x, y + 0.116, z + 0.073, 0.15],
              [x + 0.119 * twist, y + 0.012, z + 0.133, 0.126],
              [x + 0.066 * twist, y - 0.117, z + 0.194, 0.081],
              [x - 0.052 * twist, y - 0.12, z + 0.213, 0.036],
              [x - 0.092 * twist, y - 0.062, z + 0.214, 0.001],
            ],
            10,
          );
        }
      }
      if (hair === 'Mohawk') {
        for (let i = -4; i <= 4; i++) {
          const y = 0.99 - 0.034 * i * i,
            z = 0.178 * i;
          m.lock(tone(c, 1 + 0.042 * i), [
            [0, y - 0.21, z, 0.087],
            [0, y, z, 0.145],
            [0, y + 0.19, z + 0.021 * i, 0.094],
            [0.028, y + 0.35, z + 0.033 * i - 0.069, 0.003],
          ]);
        }
      }
      if (hair === 'Pigtails' || hair === 'Ponytail') {
        for (const s of hair === 'Pigtails' ? [-1, 1] : [0]) {
          const x = s * (w + 0.054),
            z = s ? -0.18 : -0.789;
          m.ball(l.trim, x, 0.34, z, 0.197, 0.203, 0.18);
          m.lock(
            c,
            [
              [x, 0.35, z, 0.135],
              [x * 1.26, 0.32, z - 0.2, 0.212],
              [x * 1.34, -0.27, z - 0.28, 0.184],
              [x * 1.48, -0.744, z - 0.14, 0.121],
              [x * 1.57, -0.81, z - 0.23, 0.004],
            ],
            16,
          );
        }
      }
      if (hair === 'Braid') {
        for (let i = 0; i < 10; i++)
          m.ball(
            c,
            0.052 * (i % 2 ? 1 : -1),
            -0.212 - i * 0.144,
            -0.79 + i * 0.024,
            0.187 - i * 0.009,
            0.204,
            0.158,
            i % 2 ? 0.68 : -0.68,
          );
        m.ball(l.trim, 0, -1.58, -0.54, 0.117, 0.061, 0.1);
      }
      if (!cropped && !haircut(m, l, w) && !['Buzz', 'Mohawk', 'Curls'].includes(hair)) {
        partHair(m, l, w);
      }
    }
  }
  if (hat === 'Crown') {
    // Ease bulky curls and partings under the crown, leaving the ends free.
    for (let i = hairStart; i < m.vertices.length; i += 11) {
      const y = (m.vertices[i + 1] - m.offset) / m.scale;
      if (y <= 0.3) continue;
      const radius = Math.hypot(m.vertices[i], m.vertices[i + 2]) / m.scale;
      const limit = 0.825 + 2.5 * Math.max(0, 0.57 - y) ** 2;
      if (radius <= limit) continue;
      const blend = Math.min(1, (y - 0.3) / 0.23);
      const ratio = 1 - blend * (1 - limit / radius);
      m.vertices[i] *= ratio;
      m.vertices[i + 2] *= ratio;
    }
  }
  if (hat === 'Headband')
    m.rings(
      l.trim,
      [
        [0.254, w + 0.098, 0.843],
        [0.426, w + 0.099, 0.829],
      ],
      48,
    );
  if (cropped) {
    m.rings(
      '#af2444',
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
        gold,
        [
          [0.37 + i * 0.349, w + 0.072 - i * 0.066, 0.847 - i * 0.083],
          [0.41 + i * 0.349, w + 0.068 - i * 0.066, 0.84 - i * 0.083],
        ],
        40,
      );
    for (let i = 0; i < 16; i++)
      m.ball(
        '#ffdc9b',
        (w + 0.035) * Math.sin((i * tau) / 16),
        0.559,
        0.803 * Math.cos((i * tau) / 16),
        0.084,
        0.102,
        0.029,
        0,
        4,
      );
  }
  if (hat === 'Crown') {
    m.surface(
      gold,
      5,
      (a, j) => [
        0.85 * Math.sin(a),
        0.606 + ((0.232 + 0.281 * Math.pow(Math.cos(4 * a), 6)) * j) / 5,
        0.85 * Math.cos(a),
      ],
      96,
      0.42,
    );
    m.rings(
      gold,
      [
        [0.571, 0.858, 0.858],
        [0.658, 0.881, 0.881],
      ],
      48,
      0.46,
    );
    for (let i = 0; i < 8; i++)
      m.ball(
        '#e42357',
        0.857 * Math.sin((i * tau) / 8),
        0.79,
        0.857 * Math.cos((i * tau) / 8),
        0.068,
        0.095,
        0.068,
        0,
        12,
        0.5,
      );
  }
}
