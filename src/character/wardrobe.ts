import type { Look } from './catalog';
import { Model, tone, tau } from './geometry';

const brass = '#ffc451',
  pearl = '#fff7ed',
  wine = '#ae123a',
  leather = '#57332d',
  silver = '#c8deff';
type Fit = { bulk: number; hip: number; mid: number; depth: number; chest: number };
export function details(m: Model, l: Look, { bulk, hip, mid, depth, chest }: Fit) {
  const { outfit: o, trim: t, fabric: c } = l;
  const rose = o === 'Rose gown';
  const gown = rose || o === 'Crystal gown';
  const vamp = o === 'Vampire';
  const sun = o === 'Sun knight';
  const hiphop = o === 'Hip hop';
  if (gown) {
    // Pleated bell skirt with scalloped overskirt and a jeweled waist.
    const shade = rose ? '#ae184a' : '#66d6fe';
    const silk = rose ? '#ff91ae' : '#cdf6ff';
    m.surface(
      shade,
      20,
      (a, i) => {
        const u = i / 20,
          flare = (1 - u) ** 1.35;
        const width = hip + 0.04 + flare * (0.76 + 0.042 * Math.cos(a * 24));
        return [
          width * Math.sin(a),
          0.16 + u * 1.89,
          (0.38 * bulk + flare * (0.46 + 0.038 * Math.cos(a * 24))) * Math.cos(a),
        ];
      },
      96,
      0.27,
    );
    m.surface(
      c,
      10,
      (a, i) => {
        const u = i / 10,
          h = 0.68 + 0.21 * Math.cos(6 * a),
          f = h * (1 - u);
        return [(hip + 0.09 + f * 0.42) * Math.sin(a), 2.064 - f, (0.41 * bulk + 0.27 * f) * Math.cos(a)];
      },
      96,
      0.23,
    );
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24;
      const f = 0.68 + 0.21 * Math.cos(a * 6);
      m.ball(
        i % 2 ? t : silk,
        (hip + 0.09 + f * 0.42) * Math.sin(a),
        2.06 - f,
        (0.41 * bulk + 0.27 * f) * Math.cos(a),
        0.044,
        0.058,
        0.044,
        0,
        8,
        0.45,
      );
    }
    for (let i = 0; i < 2; i++)
      m.rings(
        i ? t : silk,
        [
          [0.17 + i * 0.106, hip + 0.843 - i * 0.062, 0.38 * bulk + 0.515 - i * 0.035],
          [0.24 + i * 0.106, hip + 0.805 - i * 0.062, 0.38 * bulk + 0.49 - i * 0.035],
        ],
        60,
        0.35,
      );
    for (const d of [-1, 1]) {
      m.stroke(silk, [
        [0, 2.76, depth + 0.11, 0.06],
        [d * chest * 0.58, 2.968, depth, 0.07],
        [d * chest, 3.06, 0.106, 0.056],
      ]);
      m.ball(shade, d * chest, 2.963, 0, 0.282 * bulk, 0.242, 0.267, 0, 18, 0.25);
      m.ball(silk, d * 0.193, 2.005, -0.478 * bulk, 0.265, 0.162, 0.102, d * 0.35);
    }
    m.rings(
      t,
      [
        [1.99, hip + 0.107, 0.435 * bulk],
        [2.117, Math.max(mid + 0.045, hip + 0.03), 0.407 * bulk],
      ],
      36,
      0.4,
    );
    if (rose) {
      for (let i = 0; i < 7; i++)
        m.ball(
          i % 2 ? '#fa4671' : wine,
          0.082 * Math.sin((tau * i) / 7),
          2.05 + 0.082 * Math.cos((tau * i) / 7),
          0.442 * bulk,
          0.076,
          0.091,
          0.066,
          (-tau * i) / 7,
          10,
        );
    }
    m.ball(rose ? brass : silk, 0, 2.05, 0.45 * bulk, 0.073, 0.089, 0.072, 0, 10, 0.61);
  }
  if (sun || vamp) {
    m.rings(vamp ? wine : t, [
      [0.52, hip * 1.91, 0.08, -0.55],
      [1.75, hip * 1.48, 0.12, -0.49],
      [3.1, chest * 1.08, 0.12, -0.326],
    ]);
    for (const d of [-1, 1]) {
      if (vamp) {
        m.stroke(wine, [
          [d * 0.25, 3.059, -0.05, 0.166],
          [d * 0.51, 3.25, -0.225, 0.23],
          [d * 0.756, 3.626, -0.387, 0.014],
        ]);
        m.stroke('#191429', [
          [0, 2.17, depth + 0.033, 0.042],
          [d * 0.291, 2.859, depth + 0.033, 0.098],
          [d * 0.283, 3.16, 0.181, 0.044],
        ]);
        m.ball(wine, d * 0.104, 3.032, depth + 0.065, 0.126, 0.096, 0.063, d * 0.31);
      }
      if (sun) {
        m.stroke(brass, [
          [0, 2.45, depth + 0.1, 0.051],
          [d * chest * 0.63, 2.684, depth + 0.01, 0.063],
          [d * chest, 2.902, 0.148, 0.025],
        ]);
        for (let i = 0; i < 3; i++)
          m.ball(
            i === 2 ? brass : pearl,
            d * (chest + 0.083 * i),
            3.054 - i * 0.094,
            0.016,
            0.284,
            0.131,
            0.315,
            d * 0.27,
            14,
            0.39,
          );
      }
    }
    if (sun) {
      for (let i = 0; i < 10; i++) {
        const a = (tau * i) / 10;
        m.stroke(brass, [
          [0.099 * Math.sin(a), 2.844 + 0.099 * Math.cos(a), depth + 0.111, 0.033],
          [0.238 * Math.sin(a), 2.844 + 0.238 * Math.cos(a), depth + 0.075, 0.002],
        ]);
      }
      m.ball(t, 0, 2.844, depth + 0.12, 0.115, 0.115, 0.055, 0, 16, 0.57);
    } else {
      for (let i = 0; i < 4; i++)
        m.ball(pearl, 0, 2.38 + i * 0.132, depth + 0.056 + i * 0.016, 0.13 - i * 0.012, 0.084, 0.042);
      m.ball(brass, 0, 3.022, depth + 0.131, 0.056, 0.059, 0.042);
    }
  }
  if (o === 'Ogre' || o === 'Ripped denim') {
    const ogre = o === 'Ogre';
    m.surface(
      ogre ? leather : c,
      6,
      (a, i) => {
        const f = 1 - i / 6;
        return [
          (hip + 0.09 + f * 0.124) * Math.sin(a),
          2.041 - f * (0.413 + 0.211 * Math.abs(Math.sin(a * 7))),
          (0.413 * bulk + 0.06 * f) * Math.cos(a),
        ];
      },
      84,
    );
    if (ogre) {
      m.stroke(leather, [
        [-chest * 0.83, 3.06, 0.181, 0.157],
        [-0.18, 2.73, depth + 0.094, 0.146],
        [mid * 0.33, 2.412, depth + 0.052, 0.142],
        [hip * 0.78, 2.02, 0.29, 0.134],
      ]);
      m.ball(leather, -chest, 2.981, 0, 0.361, 0.23, 0.326);
      for (let i = -1; i <= 1; i++)
        m.stroke(pearl, [
          [-chest + 0.188 * i, 3.099, 0.065, 0.103],
          [-chest + 0.297 * i, 3.48 - 0.13 * Math.abs(i), 0.052, 0.004],
        ]);
      m.rings(leather, [
        [1.938, hip + 0.13, 0.47 * bulk],
        [2.122, Math.max(hip + 0.033, mid + 0.07), 0.418 * bulk],
      ]);
      m.ball(pearl, 0, 2.02, 0.467 * bulk, 0.163, 0.153, 0.069);
      for (const d of [-1, 1]) m.ball('#291b19', d * 0.069, 2.03, 0.527 * bulk, 0.044, 0.048, 0.015);
    } else {
      for (const d of [-1, 1]) {
        m.stroke('#85b6f4', [
          [d * 0.138, 1.72, 0.411 * bulk, 0.053],
          [d * 0.069, 2.342, depth + 0.034, 0.055],
          [d * 0.148, 2.847, depth + 0.083, 0.076],
          [d * 0.275, 3.153, 0.239, 0.084],
        ]);
        for (let i = 0; i < 4; i++)
          m.ball('#dae5de', d * 0.297, 2.59 + i * 0.093, depth + 0.012, 0.115, 0.012, 0.027, d * 0.184, 8);
      }
    }
  }
  if (o === 'Lab coat') {
    m.rings(pearl, [
      [1.109, hip + 0.172, 0.429 * bulk],
      [1.74, hip + 0.105, 0.407 * bulk],
      [2.24, mid + 0.009, depth + 0.015],
    ]);
    for (const d of [-1, 1]) {
      m.stroke(silver, [
        [0, 2.43, depth + 0.058, 0.017],
        [d * 0.241, 2.829, depth + 0.046, 0.096],
        [d * 0.186, 2.931, depth + 0.066, 0.065],
        [d * 0.31, 3.134, 0.21, 0.099],
      ]);
      m.stroke('#19354b', [
        [d * 0.177, 3.2, 0.232, 0.018],
        [d * 0.234, 3.087, depth, 0.027],
        [d * 0.291, 2.762, depth + 0.113, 0.024],
        [d * 0.254, 2.543, depth + 0.094, 0.023],
      ]);
    }
    m.ball('#3c6481', 0.252, 2.501, depth + 0.091, 0.087, 0.087, 0.042, 0, 14, 0.6);
    m.ball(silver, 0.252, 2.501, depth + 0.128, 0.066, 0.066, 0.016);
    for (let i = 0; i < 5; i++)
      m.ball('#398abc', 0, 1.38 + 0.214 * i, 0.427 * bulk - 0.013 * i, 0.033, 0.033, 0.026, 0, 10);
    m.ball('#25afb8', -0.256, 2.36, depth + 0.032, 0.128, 0.076, 0.028);
  }
  if (hiphop) {
    m.rings(t, [
      [1.49, hip + 0.151, 0.427 * bulk],
      [1.66, hip + 0.138, 0.423 * bulk],
    ]);
    m.rings(c, [
      [1.57, hip + 0.16, 0.438 * bulk],
      [2.34, mid + 0.07, depth + 0.051],
      [2.85, chest + 0.06, depth + 0.1],
    ]);
    for (const d of [-1, 1]) {
      m.stroke(t, [
        [0, 2.24, depth + 0.11, 0.06],
        [d * 0.204, 2.5, depth + 0.113, 0.059],
        [d * 0.18, 2.724, depth + 0.131, 0.053],
        [0, 2.892, depth + 0.151, 0.045],
      ]);
    }
    m.ball(brass, 0, 2.522, depth + 0.15, 0.12, 0.12, 0.063, 0, 10, 0.47);
  }
  const n = l.necklace;
  if (n === 'Choker') {
    m.rings('#211436', [
      [3.272, 0.228, 0.22],
      [3.38, 0.214, 0.219],
    ]);
    m.ball(t, 0, 3.293, 0.229, 0.058, 0.084, 0.041, 0, 10, 0.61);
  } else if (n !== 'None') {
    const chain = n === 'Rope chain';
    for (const d of [-1, 1]) {
      const cord: [number, number, number, number][] = [];
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const x = d * 0.258 * u;
        const y = 3.207 - (chain ? 0.72 : 0.504) * (1 - u * u);
        const z = depth + (hiphop ? 0.174 : 0.131) - u ** 5 * (depth - 0.121);
        cord.push([x, y, z, chain ? 0.036 : 0.016]);
        if (n === 'Pearls' && i % 2 === 0) m.ball(pearl, x, y, z, 0.047, 0.047, 0.047, 0, 10, 0.47);
      }
      m.stroke(brass, cord, 9, 0.46);
    }
    if (n === 'Pendant') {
      m.rings(
        brass,
        [
          [2.426, 0.008, 0.008, depth + 0.171],
          [2.569, 0.123, 0.067, depth + 0.16],
          [2.717, 0.009, 0.009, depth + 0.131],
        ],
        6,
        0.45,
      );
      m.ball(t, 0, 2.574, depth + 0.216, 0.058, 0.088, 0.029, 0, 10, 0.55);
    }
  }
}

export function wrist(m: Model, l: Look, x: number, r: number, d: number) {
  if (l.bangles === 'None') return;
  if (l.bangles === 'Beaded') {
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12;
      m.ball(
        i % 2 ? l.trim : brass,
        x + r * Math.cos(a),
        1.926,
        0.081 + r * Math.sin(a),
        0.052,
        0.057,
        0.052,
        0,
        9,
        0.4,
      );
    }
  } else {
    const stack = l.bangles === 'Gold stack';
    for (let i = 0; i < (stack ? 4 : 1); i++) {
      const y = 1.819 + i * 0.07;
      m.rings(
        stack ? (i === 2 ? l.trim : brass) : silver,
        [
          [y, r * 1.074, r * 1.056, 0.083, x - d * i * 0.009],
          [y + (stack ? 0.052 : 0.18), r * 1.093, r * 1.091, 0.069, x - d * i * 0.009],
        ],
        20,
        0.48,
      );
    }
  }
}
