import { haircut } from './haircuts';
import type { Look } from './catalog';
import { Model, tone, tau, type Ring } from './geometry';

const ink = '#231623',
  gold = '#ffbc38';
function eyeShape(l: Look) {
  return {
    Open: [0.21, 0.162, 0.065],
    Almond: [0.217, 0.116, 0.115],
    Round: [0.194, 0.185, 0],
    Lifted: [0.208, 0.137, 0.23],
  }[l.eyes];
}

// Blend cosmetics into the skin vertices so the edges stay soft at any camera angle.
function paintFace(m: Model, l: Look, rows: Ring[], width: number) {
  if (l.blush === 'None' && l.shadow === 'None') {
    m.rings(l.skin, rows, 56, 0.045);
    return;
  }
  // Keep the original lighting normals when subdividing for the color gradients.
  const coarse = new Model();
  coarse.rings(l.skin, rows, 56);
  const levels: number[] = [];
  const dense: Ring[] = [];
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      b = rows[i];
    const steps = a[0] < 0.36 && b[0] > -0.52 ? 8 : 1;
    for (let k = 0; k < steps; k++) {
      const mix = (j: number) => (a[j] ?? 0) + (((b[j] ?? 0) - (a[j] ?? 0)) * k) / steps;
      levels.push(i - 1 + k / steps);
      dense.push([mix(0), mix(1), mix(2), mix(3)]);
    }
  }
  dense.push(rows[rows.length - 1]);
  levels.push(rows.length - 1);
  const start = m.vertices.length;
  m.rings(l.skin, dense, 112, 0.045);
  const [ex, ey, tilt] = eyeShape(l);
  const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const blush = rgb(l.blush),
    shadow = rgb(l.shadow);
  const v = m.vertices;
  for (let i = start; i < v.length; i += 11) {
    const index = (i - start) / 11;
    const level = levels[Math.floor(index / 112)];
    const row = Math.floor(level),
      angle = (index % 112) / 2;
    for (let k = 3; k <= 5; k++) {
      const normal = (r: number) => {
        const at = (a: number) => coarse.vertices[(r * 56 + (a % 56)) * 11 + k];
        return (at(Math.floor(angle)) + at(Math.ceil(angle))) * 0.5;
      };
      const t = level - row;
      v[i + k] = normal(row) * (1 - t) + normal(Math.ceil(level)) * t;
    }
    if (v[i + 2] <= 0) continue;
    const x = Math.abs(v[i]) / m.scale,
      y = (v[i + 1] - m.offset) / m.scale,
      dx = x - width * 0.406;
    const cheek = ((x - width * 0.586) / 0.236) ** 2 + ((y + 0.299 - 0.17 * dx) / 0.133) ** 2;
    const lid = (dx / (ex + 0.08)) ** 2 + ((y + 0.064 - dx * tilt) / (ey + 0.105)) ** 2;
    const rose = l.blush === 'None' ? 0 : 0.78 * Math.max(0, 1 - cheek) ** 2;
    const shade =
      l.shadow === 'None' || y < -0.07
        ? 0
        : Math.min(0.9, Math.max(0, (1 - lid) * 2.05)) * Math.min(1, Math.max(0, (y + 0.07) / 0.055));
    for (let k = 0; k < 3; k++) {
      if (rose) v[i + 6 + k] += rose * (blush[k] - v[i + 6 + k]);
      if (shade) v[i + 6 + k] += shade * (shadow[k] - v[i + 6 + k]);
    }
  }
}

export function head(m: Model, l: Look) {
  const { skin, beard, face, hairColor: h } = l;
  const male = l.frame === 'Male';
  const [w, jaw, chin] = {
    Oval: [0.79, 0.61, 0.83],
    Round: [0.86, 0.71, 0.76],
    Angular: [0.8, 0.57, 0.9],
    Heart: [0.83, 0.55, 0.78],
    Square: [0.84, 0.703, 0.85],
    Long: [0.75, 0.59, 0.94],
    Diamond: [0.858, 0.5, 0.85],
    Pear: [0.763, 0.735, 0.817],
    Oblong: [0.783, 0.676, 0.973],
  }[face];
  const j = jaw + (male ? 0.026 : 0);
  const rows: Ring[] = [
    [-chin, 0.01, 0.01, 0.24],
    [-chin + 0.022, 0.2, 0.22, 0.235],
    [-chin + 0.07, j * 0.565, 0.425, 0.18],
    [-chin + 0.146, j * 0.826, 0.517, 0.144],
    [-chin + 0.236, j * 0.961, 0.595, 0.095],
    [-0.38, (j + w) * 0.5, 0.69, 0.035],
    [-0.23, w * (face === 'Diamond' ? 1.005 : 0.985), 0.752, 0.008],
    [-0.05, w, 0.774],
    [0.16, w, 0.785],
    [0.36, w * 0.98, 0.78],
    [0.58, w * 0.91, 0.725],
    [0.77, w * 0.72, 0.58],
    [0.92, w * 0.47, 0.37],
    [1, 0.01, 0.01],
  ];
  paintFace(m, l, rows, w);
  const mouthY = -chin * 0.603;
  function front(x: number, y: number) {
    const i = rows.findIndex((r) => r[0] > y);
    const a = rows[i - 1],
      b = rows[i];
    const mix = (k: number) => (a[k] ?? 0) + (((b[k] ?? 0) - (a[k] ?? 0)) * (y - a[0])) / (b[0] - a[0]);
    return mix(3) + mix(2) * Math.sqrt(Math.max(0, 1 - (x / mix(1)) ** 2));
  }
  const eyeX = w * 0.406;
  const blush = tone(skin, 0.82);
  for (const s of [-1, 1]) {
    m.ball(skin, s * w, -0.135, -0.025, 0.153, 0.215, 0.138, -s * 0.33);
    m.ball(blush, s * (w + 0.038), -0.14, 0.077, 0.074, 0.12, 0.035, -s * 0.33);
    if (l.earrings !== 'None') {
      const ex = s * (w + 0.034);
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
    const dome = (dx: number, dy: number) =>
      front(x + dx, y + dy) +
      0.009 +
      0.069 * Math.sqrt(Math.max(0.001, 1 - (dx / ex) ** 2 - ((dy - dx * tilt * s) / ey) ** 2));
    m.blink = 1;
    function disk(c: string, r: number, dz: number, white = false) {
      m.surface(
        c,
        7,
        (a, k) => {
          const radius = r * (1 - (k / 7) * 0.999);
          const dx = radius * Math.cos(a) * (white ? ex : 1) - (white ? 0 : s * 0.013);
          const dy = radius * Math.sin(a) * (white ? ey : 1) + (white ? dx * tilt * s : 0.002);
          return [x + dx, y + dy, dome(dx, dy) + dz];
        },
        32,
        0.025,
      );
    }
    disk('#fff7ef', 1, 0, true);
    disk(ink, ey * 0.798, 0.004);
    disk(l.iris, ey * 0.727, 0.009);
    disk('#170f21', ey * 0.467, 0.014);
    for (const q of [-1, 1]) {
      const dx = q * ey * 0.28 - s * 0.013,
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
          dy = (upper ? 1 : -1) * ey * Math.sin(a) + dx * tilt * s;
        line.push([
          x + dx,
          y + dy,
          front(x + dx, y + dy) + 0.017,
          (upper ? (bold ? 0.029 : 0.015) : 0.007) * (0.2 + Math.sin(a * 0.85)),
        ]);
      }
      if (upper && bold)
        line.push([
          x + s * (ex + (l.lashes === 'Winged' ? 0.105 : 0.063)),
          y + 0.09,
          front(x + s * (ex + (l.lashes === 'Winged' ? 0.105 : 0.063)), y + 0.09),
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
        const dy = (upper ? 1 : -1) * ey * Math.cos(a) + dx * tilt * s;
        const len = (0.044 + 0.015 * l.density) * strength * (0.66 + 0.34 * f);
        const tx = x + dx + s * len * (0.15 + 0.65 * f);
        const ty = y + dy + (upper ? 1 : -1) * len * (1 - 0.31 * f);
        const r = (0.008 + l.density * 0.0016) * strength;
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
    const brow = male ? 0.042 : 0.029;
    m.stroke(tone(h, 0.73), [
      [0.134 * s, 0.199, 0.772, 0.008],
      [0.204 * s, 0.222, front(0.204, 0.222) + 0.01, brow],
      [0.37 * s, 0.245, front(0.37, 0.245) + 0.014, brow * 0.97],
      [0.487 * s, 0.21, front(0.487, 0.21) + 0.012, brow * 0.72],
      [0.6 * s, 0.14, front(0.6, 0.14), 0.003],
    ]);
  }
  // Rounded nose bridge and two subtle nostrils.
  m.rings(
    skin,
    [
      [-0.351, 0.012, 0.02, 0.734],
      [-0.332, 0.097, 0.079, 0.761],
      [-0.297, 0.135, 0.121, 0.77],
      [-0.239, 0.126, 0.129, 0.76],
      [-0.175, 0.089, 0.108, 0.735],
      [0.04, 0.067, 0.059, 0.728],
      [0.123, 0.032, 0.035, 0.706],
    ],
    24,
    0.04,
  );
  for (const s of [-1, 1])
    m.ball(tone(skin, 0.59), s * 0.076, -0.318, 0.851, 0.023, 0.012, 0.013, s * 0.22, 10);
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
      m.stroke(h, [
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
      m.stroke(h, [
        [s * w * 0.95, 0.135, 0.14, 0.045],
        [s * w * 0.961, -0.22, 0.15, 0.076],
        [s * (j + w) * 0.45, -0.414, 0.315, beard === 'Sideburns' ? 0.11 : 0.056],
      ]);
      if (beard === 'Chin strap')
        m.stroke(h, [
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
      if (beard !== 'Goatee')
        m.stroke(h, [
          [0, -0.403, 0.77, 0.012],
          [s * 0.092, -0.39, 0.774, 0.046],
          [s * 0.214, -0.416, 0.72, 0.052],
          [s * 0.31, -0.452, 0.664, 0.013],
        ]);
      if (beard === 'Braided' || beard === 'Full' || beard === 'Boxed') {
        const r = beard === 'Full' ? 0.19 : 0.119;
        m.stroke(
          h,
          [
            [0, -chin + 0.059, 0.416, r],
            [s * j * 0.61, -chin + 0.135, 0.356, r],
            [s * j * 0.91, -chin + 0.247, 0.246, r * 0.82],
            [s * w * 0.92, -0.345, 0.217, r * 0.54],
            [s * w * 0.97, 0.125, 0.09, 0.042],
          ],
          16,
        );
      }
    }
    if (beard !== 'Moustache')
      m.ball(
        h,
        0,
        -chin + 0.069,
        0.462,
        beard === 'Goatee' ? 0.165 : 0.33,
        beard === 'Full' ? 0.245 : 0.149,
        0.178,
      );
  }
  hair(m, l, w, rows);
}
function hair(m: Model, l: Look, w: number, rows: Ring[]) {
  const { hair, hat, hairColor: c } = l;
  const cropped = hat === 'Topi';
  if (hair !== 'Bald') {
    const lift = hair === 'Buzz' || cropped ? 0.053 : 0.089;
    m.surface(
      c,
      16,
      (a, k) => {
        const start = 0.34 * Math.cos(a) + 0.195 * Math.cos(2 * a) - 0.057;
        const angle = start + ((Math.PI / 2 - start) * k) / 16;
        const y = 0.012 + (1 + lift) * Math.sin(angle);
        let rx = (w + lift) * Math.cos(angle),
          rz = (0.83 + lift) * Math.cos(angle);
        // Fit closely cropped hair to the forehead, including the wider face presets.
        const row = rows.findIndex((r) => r[0] > y);
        if (row > 0) {
          const lo = rows[row - 1],
            hi = rows[row];
          const t = (y - lo[0]) / (hi[0] - lo[0]);
          rx = Math.max(rx, lo[1] * (1 - t) + hi[1] * t + 0.025);
          rz = Math.max(rz, lo[2] * (1 - t) + hi[2] * t + 0.052);
        }
        return [rx * Math.sin(a), y, rz * Math.cos(a) - 0.028];
      },
      48,
    );
    if (!cropped || ['Waves', 'Bob', 'Braid', 'Ponytail', 'Pigtails'].includes(hair)) {
      if (['Bob', 'Waves', 'Braid', 'Ponytail', 'Pigtails'].includes(hair)) {
        for (let i = -6; i <= 6; i++) {
          const a = i * 0.295,
            x = Math.sin(a) * w,
            z = -Math.cos(a) * 0.69;
          const long = hair === 'Waves';
          m.stroke(
            tone(c, 1 + 0.09 * (i % 3)),
            [
              [x * 0.72, 0.69, z * 0.71, 0.16],
              [x, 0.17, z, 0.187],
              [x * 1.044, -0.316, z, 0.157],
              [x * (long ? 1.13 : 0.91), long ? -0.92 : -0.59, z - 0.032, 0.12],
              [x * 0.988, long ? -1.29 : -0.69, z - 0.051, 0.009],
            ],
            12,
          );
        }
      }
      if (hair === 'High bun') {
        m.ball(l.trim, 0, 0.929, -0.24, 0.344, 0.097, 0.313);
        for (let i = 0; i < 8; i++)
          m.ball(
            tone(c, 1 + i * 0.035),
            0.18 * Math.sin((i * tau) / 8),
            1.14,
            -0.25 + 0.185 * Math.cos((i * tau) / 8),
            0.24,
            0.32,
            0.24,
            0.38,
          );
      }
      if (hair === 'Curls') {
        for (let i = 0; i < 38; i++) {
          const a = i * 2.4,
            r = Math.sqrt(i / 38);
          m.ball(
            tone(c, 1 + 0.09 * (i % 4)),
            0.81 * r * Math.sin(a),
            0.45 + 0.64 * Math.sqrt(1 - r * r),
            0.772 * r * Math.cos(a),
            0.2,
            0.229,
            0.21,
            0.3,
          );
        }
      }
      if (hair === 'Mohawk')
        for (let i = -4; i <= 4; i++) m.ball(c, 0, 0.99 - 0.034 * i * i, 0.178 * i, 0.14, 0.34, 0.2);
      if (hair === 'Pigtails' || hair === 'Ponytail') {
        for (const s of hair === 'Pigtails' ? [-1, 1] : [0]) {
          const x = s * 0.825,
            z = s ? -0.18 : -0.789;
          m.ball(l.trim, x, 0.34, z, 0.197, 0.203, 0.18);
          m.stroke(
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
        const big = hair === 'Quiff';
        for (let i = 0; i < 5; i++) {
          const y = i * 0.109;
          m.stroke(
            tone(c, 1 + i * 0.055),
            [
              [0.58, 0.56 + y * 0.2, 0.451, 0.012],
              [0.328, 0.614 + y * 0.81, 0.614 - y * 0.68, 0.132],
              [big ? -0.18 : -0.026, 0.491 + y * (big ? 1.455 : 1.039), 0.724 - y * 0.459, 0.151],
              [big ? -0.526 : -0.462, 0.467 + y * 1.146, 0.59 - y * 0.434, 0.143],
              [-0.71 + y * 0.132, (big ? 0.56 : 0.293) + y * 1.22, 0.42 - y * 0.531, 0.072],
              [-0.818 + y * 0.32, (big ? 0.62 : 0.115) + y * 1.27, 0.17 - y * 0.53, 0.002],
            ],
            14,
          );
        }
        m.stroke(
          c,
          [
            [0.31, 0.698, 0.508, 0.108],
            [0.57, 0.518, 0.506, 0.148],
            [0.769, 0.22, 0.279, 0.076],
            [0.77, 0.006, 0.21, 0.006],
          ],
          14,
        );
      }
    }
  }
  if (hat === 'Headband')
    m.rings(
      l.trim,
      [
        [0.268, w + 0.117, 0.943],
        [0.432, w + 0.132, 0.942],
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
