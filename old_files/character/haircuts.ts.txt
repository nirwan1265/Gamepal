import type { Look } from './catalog';
import { Model, tone } from './geometry';

// Layer individual tapered locks over the shared scalp. Coordinates are local to the head.
export function haircut(m: Model, l: Look, w: number) {
  const { hair, hairColor: c } = l;
  const shag = hair === 'Mullet' || hair === 'Wolf cut';
  const curtains = hair === 'Curtains' || hair === 'Wolf cut';
  const crop = hair === 'French crop' || hair === 'Two block';
  if (!shag && !curtains && !crop && hair !== 'Comma' && hair !== 'Slick back') return false;
  const shade = (i: number) => tone(c, 1.04 + 0.095 * (Math.abs(i) % 4));
  if (shag) {
    for (let i = -7; i <= 7; i++) {
      const a = i * 0.224,
        x = w * Math.sin(a),
        z = -0.717 * Math.cos(a);
      const end = (hair === 'Mullet' ? -1.08 : -0.845) + 0.21 * Math.abs(x) + 0.08 * Math.cos(i * 2.4);
      m.lock(
        shade(i),
        [
          [x * 0.63, 0.79, z * 0.74, 0.07],
          [x, 0.165, z, 0.151],
          [x * 1.03, -0.31, z - 0.031, 0.137],
          [x * 1.04, end + 0.23, z - 0.128, 0.106],
          [x * 1.16, end, z - 0.25, 0.003],
        ],
        10,
      );
    }
  }
  if (curtains || hair === 'Comma') {
    partHair(m, l, w);
    for (const s of [-1, 1]) {
      if (hair === 'Wolf cut') {
        for (let i = 0; i < 4; i++) {
          m.lock(
            shade(i),
            [
              [s * 0.42, 0.746, 0.23 - i * 0.16, 0.085],
              [s * 0.744, 0.452, 0.325 - i * 0.152, 0.167],
              [s * 0.824, 0.056 - i * 0.102, 0.198 - i * 0.118, 0.105],
              [s * 1.038, -0.031 - i * 0.108, 0.067 - i * 0.123, 0.003],
            ],
            10,
          );
        }
      }
    }
    if (hair === 'Comma') {
      for (let i = 0; i < 4; i++) {
        const t = i / 3;
        m.lock(
          shade(i),
          [
            [0.28, 0.76, 0.495, 0.045],
            [-0.068, 0.728 + 0.16 * t, 0.704 - 0.147 * t, 0.123],
            [-0.258 - 0.19 * t, 0.542 + 0.08 * t, 0.81 - 0.12 * t, 0.109],
            [-0.215 - 0.18 * t, 0.325, 0.839 - 0.092 * t, 0.076],
            [-0.068 - 0.056 * t, 0.25 + 0.068 * t, 0.839, 0.005],
          ],
          12,
        );
      }
    }
  } else if (crop) {
    const long = hair === 'Two block';
    for (let i = -5; i <= 5; i++) {
      const x = i * (long ? 0.124 : 0.117),
        z = Math.sqrt(1 - (x / 0.845) ** 2);
      const end = (long ? 0.22 : 0.453) + 0.042 * Math.cos(i * 3) + x * x * 0.167;
      m.lock(
        shade(i),
        [
          [x * 0.48, 0.93, 0.009, 0.112],
          [x * 0.82, 1.0 - x * x * 0.504, 0.293, 0.153],
          [x, 0.784 - x * x * 0.38, 0.62 * z, 0.151],
          [x + 0.038, end + 0.158, (long ? 0.8 : 0.765) * z, 0.105],
          [x + (long ? -0.085 : 0.05), end, (long ? 0.87 : 0.84) * z, 0.003],
        ],
        12,
      );
    }
    if (long) for (const s of [-1, 1]) m.ball(c, s * w * 0.812, 0.445, 0.045, 0.204, 0.414, 0.512, s * 0.53);
  } else {
    const slick = hair === 'Slick back';
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.154;
      const arch = 1 - (i / 4) ** 2;
      const drift = slick ? 0.123 * arch : -0.037;
      const crest = (slick ? 0.064 : 0) * Math.sin(i * 1.64);
      m.lock(
        shade(i),
        [
          [x, 0.49 - 0.32 * x * x, 0.586 - 0.58 * x * x, 0.036],
          [x + 0.21 * drift, 0.585 - 0.347 * x * x + crest * 0.4, 0.679 - 0.61 * x * x, 0.104],
          [x + drift, 0.814 - 0.69 * x * x + crest, 0.617 - 0.644 * x * x, 0.147],
          [x * 0.975 + drift, 1.069 - 0.935 * x * x + crest, 0.231, 0.165],
          [x * 0.924 + 0.36 * drift, 1.052 - 0.936 * x * x, -0.265, 0.138],
          [x * 0.91, slick ? 0.663 - 0.42 * x * x : 0.87, -0.75 + x * x * 0.47, 0.095],
          [x * 0.8, slick ? 0.259 - 0.36 * x * x : 0.82, -0.881 + x * x * 0.5, 0.004],
        ],
        12,
      );
    }
    if (!slick)
      for (let i = -3; i <= 3; i++) {
        const x = 0.129 * i;
        m.lock(
          shade(i),
          [
            [x, 0.732, 0.48, 0.09],
            [x, 0.962, 0.66, 0.135],
            [x + 0.114, 1.165 - 0.75 * x * x, 0.35, 0.11],
            [x + 0.247, 1.28 - x * x, 0.123, 0.004],
          ],
          10,
        );
      }
  }
  return true;
}

// Follow the curve of the cranium from a shared part, through the temple and
// behind the ear. Vary the crest, sweep and fall independently on each side.
export function partHair(m: Model, l: Look, w: number) {
  const { hair, hairColor: c } = l;
  const quiff = hair === 'Quiff';
  const center = hair === 'Curtains' || hair === 'Wolf cut';
  const loose = hair === 'Waves' || hair === 'Bob';
  const part = center ? 0.024 : loose ? -0.157 : 0.281;
  for (const s of [-1, 1]) {
    const broad = s * part < 0;
    const layers = broad ? 6 : 5;
    // Shorter underlayers keep the sideburns flowing in the same direction.
    for (let i = 0; i < 2; i++) {
      const rise = i * 0.157;
      m.lock(tone(c, 0.86 + i * 0.093), [
        [s * 0.364, 0.564 + rise, 0.45, 0.041],
        [s * (w - 0.115), 0.382 + rise, 0.438, 0.107],
        [s * (w + 0.008), 0.174 + rise, 0.187, 0.109],
        [s * (w + 0.021), 0.046 + rise, -0.158, 0.102],
        [s * (w - 0.104), -0.086 + rise, -0.452, 0.094],
        [s * (w - 0.274), -0.325 + rise, -0.597, 0.004],
      ]);
    }
    for (let i = layers - 1; i >= 0; i--) {
      const t = i / (layers - 1);
      const crest = Math.sin(t * Math.PI * 0.77);
      const lift = (quiff && broad ? 0.152 : 0) + (center ? 0.048 : 0);
      const wave = Math.sin(4.1 * t + 0.6 * s);
      const r = (broad ? 0.149 : 0.132) * (1 + 0.112 * wave);
      const x = part * (1 - t * 0.8);
      const y = 0.511 + 0.402 * t + 0.17 * crest;
      const z = 0.622 - 0.814 * t ** 1.52;
      const edge = w + 0.015;
      const high = 0.629 + lift + 0.252 * t + 0.17 * crest + 0.034 * wave;
      const drop = center || loose ? 0.088 : 0;
      const flick = 0.041 * Math.cos(4 * i + s);
      m.lock(
        tone(c, 1.04 + 0.113 * Math.cos(5 * i + s)),
        [
          [x - s * 0.021, y - 0.119, z - 0.065, 0.046],
          [x + s * 0.026, y + 0.002 + 0.16 * lift, z + 0.038, 0.76 * r],
          [x * 0.69 + s * 0.225, high - 0.045, z + 0.064 - 0.057 * t, r * 1.06],
          [s * (0.434 - 0.15 * t) + x * 0.39, high - 0.019 - drop * (1 - t), 0.597 - 0.96 * t, r * 1.11],
          [
            s * (edge - 0.126 - 0.217 * t) + x * 0.13,
            high - 0.138 + flick * 0.34,
            0.452 - 1.074 * t,
            r * 1.01,
          ],
          [
            s * (edge - 0.013 - 0.294 * t),
            0.273 + 0.424 * t + 0.17 * lift + 0.042 * wave + flick,
            0.186 - 0.924 * t,
            r * 0.85,
          ],
          [s * (edge - 0.012 - 0.401 * t), 0.118 + 0.294 * t + flick, -0.25 - 0.623 * t, 0.111],
          [s * (edge - 0.249 - 0.345 * t), -0.075 + 0.241 * t + flick, -0.627 - 0.244 * t, 0.075],
          [s * (edge - 0.414 - 0.241 * t), -0.356 + 0.207 * t + flick, -0.646 - 0.187 * t, 0.002],
        ],
        16,
      );
    }
    if (center || loose) {
      const end = hair === 'Wolf cut' ? 0.017 : loose ? -0.44 : 0.162;
      m.lock(tone(c, 1.18), [
        [part, 0.436, 0.592, 0.019],
        [part * 0.8 + s * 0.166, 0.639, 0.754, 0.104],
        [part * 0.51 + s * 0.386, 0.671, 0.695, 0.139],
        [s * 0.561, 0.508, 0.627, 0.122],
        [s * (loose ? 0.641 : 0.596), 0.369, 0.562, 0.097],
        [s * (loose ? 0.691 : 0.556), end + 0.1, loose ? 0.352 : 0.565, 0.063],
        [s * (loose ? 0.779 : 0.452), end, loose ? 0.186 : 0.605, 0.003],
      ]);
    }
  }
}
