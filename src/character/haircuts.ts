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
      m.stroke(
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
    for (const s of [-1, 1]) {
      const part = hair === 'Comma' ? 0.285 : 0;
      for (let i = 0; i < 6; i++) {
        const t = i / 5,
          depth = 0.805 - 0.54 * t;
        const end = hair === 'Wolf cut' ? 0.055 : 0.17;
        m.stroke(
          shade(i),
          [
            [part, 0.735 + 0.15 * t, 0.33 - 0.48 * t, 0.081],
            [part * 0.82 + s * 0.24, 0.809 + 0.19 * t, 0.51 - 0.4 * t, 0.176],
            [part * 0.54 + s * 0.466, 0.717 + 0.196 * t, 0.585 - 0.46 * t, 0.169],
            [s * (0.57 + 0.188 * t), 0.47 + 0.087 * t, 0.568 - 0.49 * t, 0.128],
            [s * (0.49 + 0.351 * t), end + 0.12 * t, 0.659 - 0.608 * t, 0.054],
            [s * (0.37 + 0.532 * t), end + 0.026 + 0.077 * t, depth - 0.125, 0.003],
          ],
          12,
        );
      }
      if (hair === 'Wolf cut') {
        for (let i = 0; i < 4; i++) {
          m.stroke(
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
        m.stroke(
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
      m.stroke(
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
      const x = i * 0.155;
      m.stroke(
        shade(i),
        [
          [x, 0.52 - 0.24 * x * x, 0.695 - 0.63 * x * x, 0.057],
          [x, 0.814 - 0.55 * x * x, 0.636 - 0.54 * x * x, 0.148],
          [x * 0.976, 1.075 - 0.6 * x * x, 0.231, 0.169],
          [x * 0.894, 1.052 - 0.59 * x * x, -0.265, 0.138],
          [x * 0.91, slick ? 0.66 : 0.87, -0.75 + x * x * 0.47, 0.095],
          [x * 0.8, slick ? 0.29 : 0.82, -0.881 + x * x * 0.5, 0.004],
        ],
        12,
      );
    }
    if (!slick)
      for (let i = -3; i <= 3; i++) {
        const x = 0.129 * i;
        m.stroke(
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
