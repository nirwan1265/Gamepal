import type { Look } from './catalog';
import { hairline } from './face';
import { Model, tau, tone, type Point } from './geometry';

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
        ]);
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
            ]);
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
          ]);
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
        ]);
    }
    // The upper layer falls over the shaved sides.
    if (long)
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const z = 0.5 - i * 0.2,
            k = Math.sqrt(1 - (z / 0.98) ** 2);
          m.lock(shade(i + 1), [
            [s * 0.16, 1.0 * k + 0.02, z * 0.8, 0.06],
            [s * 0.42 * k, 0.98 * k, z * 0.92, 0.13],
            [s * (w + 0.02) * k, 0.7 * k, z, 0.14],
            [s * (w + 0.075) * k, 0.4 * k + 0.02, z * 1.02, 0.12],
            [s * (w + 0.09) * k, 0.17 + 0.05 * Math.sin(i * 2.2), z * 1.02 - 0.03, 0.006],
          ]);
        }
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
        ]);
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
          ]);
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
  const part = center ? 0.024 : 0.281;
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
      const drop = center ? 0.088 : 0;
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
        ]);
    }
    if (center) {
      const end = hair === 'Wolf cut' ? 0.017 : 0.162;
      m.lock(tone(c, 1.18), [
        [part, 0.436, 0.592, 0.019],
        [part * 0.8 + s * 0.166, 0.639, 0.754, 0.104],
        [part * 0.51 + s * 0.386, 0.671, 0.695, 0.139],
        [s * 0.561, 0.508, 0.627, 0.122],
        [s * 0.596, 0.369, 0.562, 0.097],
        [s * 0.556, end + 0.1, 0.565, 0.063],
        [s * 0.452, end, 0.605, 0.003],
      ]);
    }
  }
}

type Lock = [number, number, number, number][];

/** Bob and Waves: every lock leaves the parting, rolls over the crown and falls straight down, so
 *  the hair hangs as one curtain round the face, over the ears and across the back. */
export function fallingHair(m: Model, l: Look, w: number) {
  const { hair, hairColor: c } = l;
  const long = hair === 'Waves';
  const part = -0.14,
    end = long ? -1.3 : -0.66;
  for (const s of [-1, 1]) {
    // From the back of the head to the lock beside the face.
    for (let i = 8; i >= 0; i--) {
      const t = i / 8,
        turn = 0.96 + t * 2.2; // 0 is straight ahead, pi is the back
      const out = w + 0.05 + 0.03 * Math.sin(i * 2.3),
        x = s * Math.sin(turn),
        z = Math.cos(turn);
      const rootZ = 0.64 - 1.12 * t,
        skull = (z: number) => 0.05 + 0.97 * Math.sqrt(Math.max(0, 1 - (z / 0.9) ** 2)),
        top = skull(rootZ);
      const tip = end + (long ? 0.1 : 0.05) * Math.cos(i * 2.7 + s) + (i === 0 ? 0.1 : 0);
      // Waves swing from side to side and in and out, more toward the ends.
      const swing = (y: number) => (long ? Math.sin(y * 7.4 + i * 0.5) * Math.min(1, Math.max(0, 0.45 - y) * 1.5) : 0);
      const at = (y: number, k: number, r: number): [number, number, number, number] => [
        (out * k + 0.03 * swing(y)) * x + 0.085 * swing(y) * z * s,
        y,
        (out * k + 0.03 * swing(y)) * z - 0.085 * swing(y) * x * s - (z > 0 ? 0 : 0.05),
        r,
      ];
      const lock: Lock = [
        [part, top - 0.04, rootZ, 0.05],
        [part + s * 0.17, top + 0.02, rootZ * 0.99, 0.125],
        [(part + x * out) * 0.6, Math.max(0.72, top - 0.1), rootZ * 0.45 + z * 0.4, 0.16],
        at(0.46, 0.96, 0.17),
        at(0.08, 1.05, 0.165),
        at(-0.32, long ? 1.07 : 1.06, 0.155),
      ];
      if (long) lock.push(at(-0.56, 1.06, 0.15), at(-0.8, 1.04, 0.135), at(-1.05, 1.0, 0.11), [out * 0.93 * x, tip, out * 0.93 * z - 0.03, 0.01]);
      // A bob turns in under the jaw.
      else lock.push(at(-0.54, 0.98, 0.12), [out * 0.84 * x, tip, out * 0.84 * z, 0.012]);
      m.lock(tone(c, 1 + 0.1 * Math.cos(i * 2.1 + s)), lock, 3);
    }
  }
}

/** Hair gathered at the back or the sides: ponytail, pigtails and a plait. */
export function tiedHair(m: Model, l: Look, w: number) {
  const { hair, hairColor: c } = l;
  if (hair === 'Braid') {
    // Three thick strands crossing over each other down the back.
    const steps = m.compact ? 16 : 34;
    for (let q = 0; q < 3; q++) {
      const path: Lock = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps,
          a = u * 13 + (q * tau) / 3;
        const size = 0.128 * (1 - 0.42 * u) * Math.min(1, 0.45 + u * 7);
        path.push([0.125 * (1 - 0.35 * u) * Math.sin(a), 0.2 - u * 1.62, -0.84 + 0.2 * u + 0.08 * Math.sin(2 * a), size]);
      }
      plait(m, tone(c, 0.94 + 0.12 * q), path);
    }
    m.ball(l.trim, 0, 0.2, -0.82, 0.17, 0.1, 0.15);
    m.ball(l.trim, 0, -1.44, -0.62, 0.105, 0.06, 0.095);
    for (let i = -1; i <= 1; i++)
      m.lock(tone(c, 1.05), [[i * 0.03, -1.44, -0.62, 0.05], [i * 0.07, -1.58, -0.6, 0.06], [i * 0.09, -1.76, -0.62, 0.004]]);
    return;
  }
  for (const s of hair === 'Pigtails' ? [-1, 1] : [0]) {
    // Several long locks spread out from the tie and come together at the end.
    const x = s * (w + 0.06),
      y = s ? 0.3 : 0.42,
      z = s ? -0.2 : -0.84;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * tau,
        dx = Math.sin(a),
        dz = Math.cos(a),
        away = s ? s * 0.2 : 0,
        back = s ? -0.03 : -0.2;
      m.lock(
        tone(c, 1 + 0.1 * Math.cos(i * 2.4)),
        [
          [x + dx * 0.03, y, z + dz * 0.03, 0.05],
          [x + away * 0.8 + dx * 0.09, y + 0.07 - (s ? 0.02 : 0), z + back * 0.8 + dz * 0.08, 0.085],
          [x + away * 1.25 + dx * 0.14, y - 0.3, z + back * 1.35 + dz * 0.12, 0.1],
          [x + away * 1.3 + dx * 0.13, y - 0.72, z + back * 1.2 + dz * 0.12, 0.09],
          [x + away * 1.05 + dx * 0.08, y - 1.08 + 0.05 * dx, z + back * 0.8 + dz * 0.08, 0.055],
          [x + away * 1.15 + dx * 0.04, y - 1.32 + 0.09 * Math.sin(i * 1.9), z + back * 0.55, 0.004],
        ],
      );
    }
    m.rings(l.trim, [[y - 0.075, 0.075, 0.075, z, x], [y - 0.06, 0.13, 0.125, z, x], [y + 0.05, 0.13, 0.125, z, x], [y + 0.065, 0.075, 0.075, z, x]], 20, 0.3);
  }
}
/** One strand of a plait: a few fine hairs side by side. */
function plait(m: Model, color: string, path: Lock) {
  const n = m.compact ? 1 : 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * tau;
    m.strand(tone(color, 0.92 + 0.07 * i), path.map(([x, y, z, r]) => (n === 1 ? [x, y, z, r] : [x + r * 0.42 * Math.sin(a), y, z + r * 0.42 * Math.cos(a), r * 0.66])) as Lock, 7);
  }
}

/** The high bun: fine strands wound round and round. */
export function bun(m: Model, l: Look) {
  const { hairColor: c } = l;
  m.ball(tone(c, 0.7), 0, 1.12, -0.25, 0.35, 0.28, 0.35, 0, 20);
  const n = m.compact ? 9 : m.hairSaving ? 16 : 26;
  for (let i = 0; i < n; i++) {
    const start = (i / n) * tau,
      path: Lock = [];
    for (let j = 0; j <= 9; j++) {
      const u = j / 9,
        v = (u - 0.5) * 2.7,
        a = start + u * 1.9,
        r = 0.37 * Math.cos(v) + 0.012;
      path.push([r * Math.sin(a), 1.13 + 0.3 * Math.sin(v), -0.25 + r * Math.cos(a), (m.compact ? 0.13 : 0.062) * (0.35 + 0.65 * Math.cos(v))]);
    }
    m.strand(tone(c, 0.9 + 0.24 * ((i * 7) % 5) / 5), path);
  }
}

/** Curls: small springs all over the scalp, each a fine strand wound round. */
export function ringlets(m: Model, l: Look, w: number) {
  const { hairColor: c } = l;
  const count = m.compact ? 70 : m.hairSaving ? 170 : 250;
  for (let i = 0; i < count; i++) {
    // Spread evenly over the head, then leave out the face and neck.
    const up = 1 - (i + 0.5) / count * 1.12,
      a = i * 2.39996,
      el = Math.asin(up);
    if (el < hairline(a) + 0.02) continue;
    const flat = Math.cos(el);
    const at: Point = [(w + 0.06) * flat * Math.sin(a), 0.012 + 1.06 * up, 0.86 * flat * Math.cos(a) - 0.028];
    const n: Point = [flat * Math.sin(a), up, flat * Math.cos(a)];
    // Two directions along the scalp: round the head, and down.
    const round: Point = [Math.cos(a), 0, -Math.sin(a)],
      down: Point = [n[1] * round[2] - n[2] * round[1], n[2] * round[0] - n[0] * round[2], n[0] * round[1] - n[1] * round[0]];
    const way = down[1] > 0 ? -1 : 1,
      wind = i % 2 ? 1 : -1,
      size = 0.08 + 0.02 * Math.sin(i * 5.3);
    {
      const path: Lock = [];
      for (let j = 0; j <= 8; j++) {
        const u = j / 8,
          turn = wind * u * 9.4 + i,
          r = size * (1 - 0.35 * u);
        const along = -0.05 + u * 0.21,
          high = 0.03 + 0.085 * Math.sin(u * 2.6) + r * Math.cos(turn),
          across = r * Math.sin(turn);
        path.push([0, 1, 2].map((k) => at[k] + n[k] * high + round[k] * across + down[k] * way * along).concat((m.compact ? 0.06 : 0.043) * (1 - 0.7 * u ** 3)) as Lock[number]);
      }
      m.strand(tone(c, 0.92 + 0.3 * ((i * 3) % 7) / 7), path);
    }
  }
}
