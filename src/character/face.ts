import type { Look } from './catalog';
import type { Model, Point, Ring } from './geometry';

export function eyeShape(l: Look) {
  return {
    'Cat eye': [0.166, 0.072, 0.30],
    Sleepy: [0.156, 0.069, -0.13],
    Open: [0.154, 0.098, 0.065],
    Almond: [0.162, 0.074, 0.115],
    Round: [0.146, 0.119, 0],
    Lifted: [0.155, 0.087, 0.23],
  }[l.eyes];
}

export function hairline(a: number) {
  // Rounded corners at the temples lead into short tapered sideburns.
  const front = Math.max(0, Math.cos(a));
  return (
    0.27 * Math.cos(a) +
    0.16 * Math.cos(2 * a) +
    0.057 +
    0.195 * Math.sin(2 * a) ** 2 * front -
    0.051 * Math.cos(5 * a) * front -
    0.43 * Math.max(0, -Math.cos(a)) ** 2
  );
}

const spot = (x: number, y: number) => Math.exp(-x * x - y * y);
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

// Half-widths are independent at the brow, temples, cheekbones, jaw angle,
// and chin. The jaw angle also moves vertically relative to the chin.
export function faceProfile({ face, frame }: Look) {
  const [brow, temple, cheek, jaw, jawHeight, chinWidth, chin] = {
    Oval: [0.705, 0.721, 0.714, 0.534, 0.29, 0.273, 0.902],
    Round: [0.739, 0.768, 0.792, 0.604, 0.23, 0.337, 0.77],
    Angular: [0.696, 0.702, 0.733, 0.547, 0.292, 0.239, 0.951],
    Heart: [0.777, 0.753, 0.724, 0.468, 0.3, 0.192, 0.851],
    Square: [0.738, 0.742, 0.746, 0.637, 0.22, 0.377, 0.861],
    Long: [0.651, 0.666, 0.671, 0.475, 0.32, 0.207, 1.008],
    Diamond: [0.646, 0.691, 0.748, 0.461, 0.308, 0.203, 0.929],
    Pear: [0.641, 0.661, 0.694, 0.651, 0.345, 0.295, 0.875],
    Rectangle: [0.709, 0.713, 0.715, 0.652, 0.23, 0.365, 0.997],
    'Inverted triangle': [0.786, 0.75, 0.675, 0.435, 0.31, 0.173, 0.932],
    Oblong: [0.677, 0.683, 0.689, 0.577, 0.237, 0.268, 0.998],
  }[face];
  const male = frame === 'Male';
  const j = jaw + (male ? 0.024 : 0);
  const tip = chinWidth + (male ? 0.037 : 0);
  const cut = face === 'Angular' || face === 'Square' || face === 'Rectangle';
  const jawY = jawHeight - chin;
  const taper =
    face === 'Pear' ? 0.85 : face === 'Round' ? 0.66 : face === 'Oval' ? 0.63 : cut ? 0.47 : 0.573;
  const rows: Ring[] = [
    [-chin, 0.01, 0.01, 0.438],
    [-chin + 0.023, tip * 0.54, 0.14, 0.413],
    [-chin + 0.077, tip, 0.294, 0.339],
    [-chin + jawHeight * 0.68, tip + (j - tip) * (cut ? 0.64 : 0.671), 0.473, 0.208],
    [jawY, j, 0.594, 0.116],
    [jawY + (-0.225 - jawY) * 0.43, j + (cheek - j) * taper, 0.681, 0.055],
    [-0.225, cheek, 0.747, 0.013],
    [-0.005, temple, 0.769],
    [0.272, brow, 0.782],
    [0.503, brow * 0.958, 0.744],
    [0.705, brow * 0.846, 0.625],
    [0.86, brow * 0.65, 0.464],
    [0.957, brow * 0.398, 0.261],
    [1, 0.01, 0.01],
  ];
  return {
    rows,
    chin,
    jaw: j,
    temple,
    brow,
    ear: (temple + cheek) * 0.5,
    eyeX: temple * 0.40,
  };
}

// Cubic profile through each preset's jaw, temple and forehead measurements.
export function section(rows: Ring[], y: number): Ring {
  let i = 1;
  while (i < rows.length - 1 && y > rows[i][0]) i++;
  const a = rows[Math.max(0, i - 2)],
    b = rows[i - 1],
    c = rows[i],
    d = rows[Math.min(rows.length - 1, i + 1)];
  const span = c[0] - b[0];
  const t = (y - b[0]) / span;
  function curve(k: number) {
    const v = b[k] ?? 0,
      w = c[k] ?? 0;
    const m = (span * (w - (a[k] ?? 0))) / (c[0] - a[0]);
    const n = (span * ((d[k] ?? 0) - v)) / (d[0] - b[0]);
    return v + (w - v) * t * t * (3 - 2 * t) + t * (1 - t) * ((1 - t) * m - t * n);
  }
  return [y, curve(1), curve(2), curve(3)];
}

// Widths and projection are in head-local units. A positive tip offset turns the tip up.
const noses = {
  Straight: [0.084, 0.10, 0.104, 0.10, 0.097, 0],
  Roman: [0.095, 0.164, 0.103, 0.105, 0.099, -0.012],
  Hooked: [0.080, 0.15, 0.092, 0.148, 0.09, -0.049],
  Snub: [0.084, 0.056, 0.112, 0.087, 0.105, 0.028],
  Button: [0.070, 0.052, 0.089, 0.125, 0.081, 0.012],
  Upturned: [0.072, 0.078, 0.104, 0.143, 0.105, 0.046],
  Bulbous: [0.088, 0.091, 0.143, 0.164, 0.125, -0.01],
  Wide: [0.109, 0.081, 0.127, 0.091, 0.146, 0],
} as const;

export function noseProfile(l: Look, chin: number) {
  const [bridgeWidth, bridgeDepth, tipWidth, tipDepth, wingX, lift] = noses[l.nose ?? 'Straight'];
  const baseY = -0.066 - (chin - 0.066) * 0.38;
  return { bridgeWidth, bridgeDepth, tipWidth, tipDepth, wingX, baseY, tipY: baseY + 0.045 + lift };
}

// Sculpt all of the central features in one continuous surface. Eyes, lips,
// makeup and facial hair sample that same surface, including on resized heads.
export function sculptFace(m: Model, l: Look, rows: Ring[], eyeX: number, mouthY: number) {
  const [ex, ey, tilt] = eyeShape(l);

  const nose = noseProfile(l, -rows[0][0]);
  const male = l.frame === 'Male';
  function relief(x: number, y: number) {
    const dx = x - eyeX;
    const lid = y + 0.066 - dx * tilt;
    const orbit = spot(dx / (ex * 1.18), lid / (ey * 1.12));
    const brow = spot(dx / 0.235, (lid - ey - 0.104 + 0.96 * dx * dx) / 0.093);
    const cheek = spot((dx - 0.075) / 0.212, (y + 0.294 - dx * 0.19) / 0.161);
    const bridge = spot(x / nose.bridgeWidth, (y - nose.tipY * 0.48) / 0.19);
    const tip = spot(x / nose.tipWidth, (y - nose.tipY) / 0.086);
    const wing = spot((x - nose.wingX) / 0.055, (y - nose.baseY - 0.018) / 0.048);
    const chin = spot(x / 0.182, (y - mouthY + 0.169) / 0.081);
    const smile = spot((x - 0.23) / 0.055, (y - mouthY - 0.05) / 0.056);
    return (
      -0.034 * orbit +
      (male ? 0.043 : 0.025) * brow +
      (l.face === 'Diamond' || l.face === 'Angular' ? 0.034 : 0.024) * cheek +
      nose.bridgeDepth * bridge +
      nose.tipDepth * tip +
      0.048 * wing +
      0.019 * chin -
      0.011 * smile +
      0.022 * spot(x / 0.23, (y - mouthY) / 0.106)
    );
  }
  const front = (x: number, y: number) => {
    const [, rx, rz, z = 0] = section(rows, y);
    return z + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) + relief(Math.abs(x), y);
  };
  const blush = l.blush === 'None' ? null : rgb(l.blush);
  const shadow = l.shadow === 'None' ? null : rgb(l.shadow);
  const short = l.hair === 'Buzz' || l.hat === 'Topi' || l.hat.startsWith('Dhaka ');
  const levels: Ring[] = [];
  for (let i = 1; i < rows.length; i++) {
    const y = rows[i - 1][0],
      span = rows[i][0] - y;
    const spacing = y < 0.36 ? 0.026 : 0.073;
    const steps = Math.ceil(span / (m.compact ? spacing * 2 : spacing));
    for (let j = 0; j < steps; j++) levels.push(section(rows, y + (span * j) / steps));
  }
  levels.push(rows[rows.length - 1]);
  // Concentrate samples around the eyes and nose. The back of the skull needs fewer.
  m.surface(
    l.skin,
    levels.length - 1,
    (a, i) => {
      const [y, rx, rz, z = 0] = levels[i];
      const angle = a - 0.6 * Math.sin(a);
      const x = rx * Math.sin(angle),
        facing = Math.cos(angle);
      return [x, y, z + rz * facing + (facing > 0 ? relief(Math.abs(x), y) * Math.min(1, facing * 3) : 0)];
    },
    m.compact ? 64 : 104,
    0.084,
    ([sx, y, z], angle, _, color) => {
      const x = Math.abs(sx),
        dx = x - eyeX;
      const line = hairline(angle - 0.6 * Math.sin(angle));
      const start = 0.012 + (short ? 1.053 : 1.089) * Math.sin(line);
      const fringe =
        l.hair === 'Bald' ? 0 : (short ? 0.16 : 0.32) * spot(0, (y - start) / (short ? 0.079 : 0.149));
      const facing = Math.min(1, Math.max(0, z * 3));
      const lid = (dx / (ex + 0.08)) ** 2 + ((y + 0.064 - dx * tilt) / (ey + 0.105)) ** 2;
      const cheek = spot((dx - 0.128) / 0.183, (y + 0.303 - 0.17 * dx) / 0.093);
      const occlusion =
        fringe +
        facing *
          (0.31 * Math.exp(-lid) +
            0.035 * spot(x / 0.135, (y + 0.33) / 0.046) +
            0.18 * spot(x / 0.143, (y - mouthY + 0.076) / 0.042) +
            0.12 * spot((x - 0.23) / 0.051, (y - mouthY - 0.05) / 0.043));
      const warmth = facing * (0.12 * cheek + 0.1 * spot(x / 0.16, (y + 0.267) / 0.089));
      const tint: Point = [
        color[0] * (1 - 0.78 * occlusion + warmth * 0.26),
        color[1] * (1 - occlusion - warmth * 0.74),
        color[2] * (1 - occlusion - warmth * 0.32),
      ];
      if (blush && facing) for (let k = 0; k < 3; k++) tint[k] += 0.78 * cheek * (blush[k] - tint[k]);
      if (shadow && facing && y > -0.07) {
        const amount = Math.min(0.9, Math.max(0, (1 - lid) * 2.05)) * Math.min(1, (y + 0.07) / 0.055);
        for (let k = 0; k < 3; k++) tint[k] += amount * (shadow[k] - tint[k]);
      }
      return tint;
    },
  );
  return front;
}
