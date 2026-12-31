import { headwear } from './hats';
import { coversHair } from './headwear';
import { earring, eyewear } from './accessories';
import { sculptFace, noseProfile, eyeShape, hairline, type faceProfile, section } from './face';
import { bun, fallingHair, haircut, partHair, ringlets, tiedHair } from './haircuts';
import type { Look } from './catalog';
import { Model, tone, tau, type Point, type Ring } from './geometry';

const ink = '#231623',
  gold = '#ffbc38';

export function head(m: Model, l: Look, profile: ReturnType<typeof faceProfile>) {
  const { skin, beard, hairColor: h } = l;
  const male = l.frame === 'Male';
  const { rows, chin, jaw: j, temple: w, brow, ear, eyeX } = profile;
  const nose = noseProfile(l, chin);
  const mouthY = nose.baseY - (chin + nose.baseY) * 0.34;
  const front = sculptFace(m, l, rows, eyeX, mouthY);
  const blush = tone(skin, 0.82);
  for (const s of [-1, 1]) {
    sculptEar(m, skin, s, ear);
    earring(m, l, s * (ear + 0.034));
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
          (upper
            ? l.lashes === 'Thick line'
              ? 0.032
              : l.lashes === 'Thin line'
                ? 0.009
                : bold
                  ? 0.022
                  : 0.013
            : 0.007) *
            (0.2 + Math.sin(a * 0.85)),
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
      if (!upper && l.lashes === 'Double wing') {
        const px = x + s * (ex + 0.074);
        line.push([px, y + 0.022, front(px, y + 0.022) + 0.012, 0.001]);
      }
      const applied = upper ? bold : l.lowerLashes !== 'Bare' || l.lashes === 'Double wing';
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
      // A glitter lid: packed along the lashes, scattering out toward the brow and the outer corner.
      const along = m.compact ? 10 : 30,
        n = 16;
      m.surface(
        l.glitter,
        along,
        (a, i) => {
          const u = i / along,
            b = Math.PI * (0.035 + 0.945 * u),
            v = a < Math.PI ? a / Math.PI : 2 - a / Math.PI;
          const dx = -s * ex * Math.cos(b),
            dy = opening(dx) * Math.sin(b) + dx * tilt * s;
          const high = (0.022 + 0.082 * Math.sin(b) ** 0.7 + 0.05 * u ** 5) * v + 0.006;
          const px = x + dx * (1 + 0.16 * v) + s * 0.035 * v * u ** 4,
            py = y + dy + high;
          return [px, py, front(px, py) + (a <= Math.PI ? 0.013 : -0.004)];
        },
        n,
        0.6,
        (_, a, __, [r, g, b]) => {
          // Fades into the lid where the studio's sparkle shader is not used.
          const v = a < Math.PI ? a / Math.PI : 2 - a / Math.PI,
            fade = Math.min(1, v * 1.15) ** 1.6;
          const base = l.shadow === 'None' ? tone(skin, 0.78) : l.shadow;
          const under = [1, 3, 5].map((k) => parseInt(base.slice(k, k + 2), 16) / 255);
          return [r + (under[0] - r) * fade, g + (under[1] - g) * fade, b + (under[2] - b) * fade];
        },
      );
      m.foil = [1, 3, 5].map((k) => parseInt(l.glitter.slice(k, k + 2), 16) / 255) as Point;
      m.sparkle('glitter', along, n, (a, i) => [i / along, a < Math.PI ? a / Math.PI : 2 - a / Math.PI]);
    }
    const thickness = male ? 0.044 : 0.027;
    const browY = y + ey + (male ? 0.084 : 0.112);
    const browPoint = (dx: number, dy: number, r: number): [number, number, number, number] => {
      const px = eyeX + dx,
        py = browY + dy;
      return [px * s, py, front(px, py) + r * 0.23, r];
    };
    // A soft base in the shape of the brow, with fine hairs combed out along it.
    m.stroke(tone(h, 0.82), [
      browPoint(-0.17, -0.032, 0.004),
      browPoint(-0.115, -0.014, thickness * 0.8),
      browPoint(0.046, 0.023, thickness * 0.8),
      browPoint(0.144, 0.011, thickness * 0.55),
      browPoint(0.239, -0.049, 0.002),
    ], 10, 0.05);
    const hairs = m.compact ? 0 : 22;
    for (let i = 0; i < hairs; i++) {
      const u = i / (hairs - 1),
        dx = -0.168 + 0.37 * u,
        arch = 0.026 - 1.35 * (dx - 0.07) ** 2,
        low = arch - thickness * (0.95 - 0.55 * u),
        rise = thickness * (1.7 - 1.45 * u);
      const up = i % 2 ? rise : rise * 0.8;
      m.strand(tone(h, 0.8 + 0.35 * ((i * 5) % 4) / 4), [
        browPoint(dx - 0.004, low, thickness * 0.1),
        browPoint(dx + 0.018 + 0.02 * u, low + up * 0.6, thickness * 0.2),
        browPoint(dx + 0.05 + 0.03 * u, low + up, 0.0008),
      ], 5);
    }
  }
  for (const s of [-1, 1]) {
    const x = s * nose.wingX * 0.78;
    m.ball(tone(skin, 0.47), x, nose.baseY, front(x, nose.baseY), 0.021, 0.011, 0.009, s * 0.28, 12, 0);
  }
  eyewear(m, l, eyeX, ear, front);
  const color = l.lipstick === 'Natural' ? tone(skin, 0.79) : l.lipstick;
  // Half-width, upper and lower volume, corner height and Cupid's bow depth.
  const [width, upper, lower, corner, bow] = {
    Smile: [0.247, 1, 1, 0.066, 0.012],
    Full: [0.244, 1.36, 1.42, 0.019, 0.018],
    Thin: [0.22, 0.5, 0.52, 0.014, 0.009],
    Bow: [0.212, 1.06, 1, 0.023, 0.042],
    Natural: [0.228, 0.85, 1, 0.014, 0.016],
    'Thin upper': [0.225, 0.48, 1.18, 0.016, 0.012],
    'Thin lower': [0.225, 1.16, 0.54, 0.016, 0.017],
    Heart: [0.193, 1.24, 1.21, 0.029, 0.037],
    Wide: [0.277, 0.84, 0.94, 0.022, 0.013],
    Small: [0.16, 0.83, 0.9, 0.018, 0.012],
    Oval: [0.213, 1.17, 1.14, 0.007, 0],
    Downturned: [0.232, 1, 1, -0.038, 0.016],
    Uneven: [0.229, 1, 1, 0.012, 0.018],
    Sharp: [0.222, 0.9, 0.91, 0.012, 0.043],
  }[l.lips];
  // Both lips start on the same seam. Only the outer contour rises at the bow.
  const seam = (t: number) => mouthY + corner * t * t + (l.lips === 'Uneven' ? 0.024 * t : 0);
  const shine = { Matte: 0, Satin: 0.16, Gloss: 1, Shimmer: 0.55 }[l.finish];
  const steps = m.compact ? 18 : 36;
  for (const layer of [-1, 1]) {
    m.surface(
      layer > 0 ? tone(color, 0.84) : color,
      steps,
      (a, i) => {
        const t = (2 * i) / steps - 1,
          x = t * width,
          f = 1 - t * t;
        const arch =
          l.lips === 'Sharp'
            ? Math.max(0, 1 - Math.abs(Math.abs(t) - 1 / 3) * 3)
            : Math.sin(Math.abs(t) * Math.PI);
        const thickness = layer > 0 ? upper * (0.046 + bow * arch) : lower * 0.058;
        const half = thickness * f * 0.5;
        const y = seam(t) + (layer - Math.sin(a)) * half;
        return [x, y, front(x, y) + 0.005 + f * (0.021 + 0.023 * Math.cos(a))];
      },
      16,
      shine,
    );
    if (l.finish === 'Shimmer') m.sparkle('shimmer', steps, 16, (a, i) => [i / steps, a / tau]);
  }
  const join: [number, number, number, number][] = [];
  for (let k = -6; k <= 6; k++) {
    const t = k / 6,
      x = t * width,
      f = 1 - t * t,
      y = seam(t);
    join.push([x, y, front(x, y) + 0.006 + 0.03 * f, 0.002 + 0.006 * f]);
  }
  m.stroke('#501f24', join, 8, 0);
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
/** An ear with a rolled rim, an inner fold, a hollow and a soft lobe. */
function sculptEar(m: Model, skin: string, s: number, ear: number) {
  // The ear leans out from the head: `back` runs from the cheek to its outer edge.
  const back: Point = [s * 0.6, 0, -0.8],
    out: Point = [s * 0.8, 0, 0.6];
  // [how far from the middle, height above the ear's plane, shade]
  const profile: [number, number, number][] = m.compact
    ? [[0, -0.03, 0.62], [0.5, 0, 0.8], [0.86, 0.034, 1], [1, 0, 1], [0.6, -0.09, 0.9], [0, -0.1, 0.9]]
    : [[0, -0.036, 0.52], [0.22, -0.034, 0.55], [0.4, -0.012, 0.72], [0.52, 0.018, 0.96], [0.62, 0.016, 0.94], [0.72, 0.002, 0.78], [0.8, 0.022, 0.95], [0.9, 0.04, 1.04], [0.98, 0.028, 1.02], [1, 0.002, 0.98], [0.9, -0.04, 0.9], [0.55, -0.095, 0.85], [0, -0.1, 0.85]];
  m.surface(
    skin,
    profile.length - 1,
    (a, i) => {
      const [far, high] = profile[i],
        up = -s * Math.sin(a),
        along = Math.cos(a);
      // Wide and round on top, narrower at the lobe. The fold is flat at the lobe and the cheek.
      const lobe = Math.max(0, -up),
        fold = Math.min(1, Math.max(0.12, 0.62 + 0.5 * along + 0.35 * up - 0.5 * lobe)),
        wide = 0.132 * (1 - 0.3 * lobe ** 1.5) * (along < 0 ? 0.72 : 1),
        tall = up > 0 ? 0.178 : 0.186;
      const h = high > 0 ? high * fold : i > profile.length - 4 ? high : high * (1 - 0.75 * lobe);
      const u = far * wide * along + 0.02 * up * far,
        v = far * tall * up;
      return [s * (ear + 0.028) + back[0] * u + out[0] * h, -0.128 + v, 0.012 + back[2] * u + out[2] * h];
    },
    m.compact ? 25 : 32,
    0.09,
    (_, a, i, [r, g, b]) => {
      const [, , shade] = profile[i],
        lobe = Math.max(0, s * Math.sin(a)),
        k = shade + (1 - shade) * lobe * 0.8;
      return [r * (0.18 + 0.82 * k), g * k, b * k];
    },
  );
}

function hair(m: Model, l: Look, w: number, rows: Ring[]) {
  const { hair, hat, hairColor: c } = l;
  const cropped = coversHair(hat);
  const hairStart = m.vertices.length,
    whole = m.compact;
  if (m.hairSaving === 2) m.compact = true;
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
    const ridge = (a: number, k: number) => (0.5 + 0.5 * Math.cos(9 * flow(a, k))) ** 2 * (1 - k / 17);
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
      grooves ? 180 : buzz && !m.compact ? 96 : 48,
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
      if (hair === 'Bob' || hair === 'Waves') fallingHair(m, l, w);
      if (hair === 'High bun') {
        m.ball(l.trim, 0, 0.929, -0.24, 0.344, 0.097, 0.313);
        bun(m, l);
      }
      if (hair === 'Curls') ringlets(m, l, w);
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
      if (hair === 'Pigtails' || hair === 'Ponytail' || hair === 'Braid') tiedHair(m, l, w);
      if (!cropped && !haircut(m, l, w) && !['Buzz', 'Mohawk', 'Curls', 'Bob', 'Waves'].includes(hair)) {
        partHair(m, l, w);
      }
    }
  }
  if (cropped || hat === 'Headband' || hat === 'Visor' || hat === 'Feather fan') {
    // Ease the hair inside the band. Keep pigtails and ponytails below the brim.
    for (let i = hairStart; i < m.vertices.length; i += 11) {
      let y = (m.vertices[i + 1] - m.offset) / m.scale;
      const x = m.vertices[i] / m.scale,
        z = m.vertices[i + 2] / m.scale;
      const radius = Math.hypot(x / Math.max(0.765, w + 0.054), z / 0.85);
      if (cropped && radius > 1 && y > -0.16 && (hair === 'Pigtails' || hair === 'Ponytail')) {
        y -= Math.min(0.265, (y + 0.16) * 0.44);
        m.vertices[i + 1] = m.offset + y * m.scale;
      }
      if (y < 0.09 || (!cropped && y > 0.73)) continue;
      const tuck = Math.min(1, (y - 0.09) / 0.21, cropped ? 1 : (0.73 - y) / 0.21);
      const scale = 1 - tuck * Math.max(0, 1 - 0.99 / Math.max(radius, 0.01));
      m.vertices[i] *= scale;
      m.vertices[i + 2] *= scale;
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
  m.compact = whole;
  headwear(m, l, w);
}
