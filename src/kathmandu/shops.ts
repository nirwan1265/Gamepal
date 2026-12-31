import { villageMesh, type VillageMesh } from '../lounge/mesh';
import type { shops } from './avenue';

const cream = '#fff4bf',
  glow = '#ffbe54',
  metal = '#bd8d4f',
  ink = '#162633';
// Stroke lettering stays attached to the fascia, including in native GL views.
export const alphabet: Record<string, string> = {
  A: '002640 1232',
  U: '060110304146',
  V: '062046',
  K: '0006 0346 0340',
  '0': '103041453616050110',
  '2': '0516364544010040',
  '3': '063645442343413000',
  '4': '360242 3630',
  '5': '4606033342413000',
  '6': '46160501103041423303',
  '7': '064610',
  '9': '10304145361605041343',
  '1': '15262620 1030',
  B: '00063645443303 3342413000',
  C: '461605011040',
  D: '00062645413000',
  E: '46060040 0333',
  F: '000646 0333',
  G: '461605010030414323',
  H: '0006 0343 4046',
  I: '0646 2620 0040',
  J: '0646 36311001',
  L: '060040',
  M: '0006234640',
  N: '00064046',
  O: '103041453616050110',
  P: '00063645433303',
  R: '00063645433303 2340',
  S: '461605042342413000',
  T: '0646 2620',
  W: '0600234046',
  X: '0046 0640',
  Y: '062346 2320',
  Z: '06460040',
};
export function letters(
  m: VillageMesh,
  text: string,
  y: number,
  z: number,
  size: number,
  color: string,
  center = 0,
) {
  const unit = size / 6;
  for (let i = 0; i < text.length; i++) {
    const x = center + (i - (text.length - 1) * 0.5) * size - 2 * unit;
    for (const line of (alphabet[text[i]] ?? '').split(' ')) {
      for (let j = 2; j < line.length; j += 2) {
        const x0 = x + Number(line[j - 2]) * unit,
          y0 = y + Number(line[j - 1]) * unit;
        const x1 = x + Number(line[j]) * unit,
          y1 = y + Number(line[j + 1]) * unit;
        const angle = Math.atan2(y1 - y0, x1 - x0),
          dx = 0.057 * size * Math.cos(angle),
          dy = 0.057 * size * Math.sin(angle);
        m.quad(
          [x0 - dx - dy, y0 - dy + dx, z],
          [x1 + dx - dy, y1 + dy + dx, z],
          [x1 + dx + dy, y1 + dy - dx, z],
          [x0 - dx + dy, y0 - dy - dx, z],
          color,
        );
      }
    }
  }
}

const porcelain = '#f2ede0',
  slate = '#18212b',
  brass = '#daaa61',
  ice = '#a9cddd';

export function mannequin(m: VillageMesh, x: number, z: number, shirt: string, skirt: boolean, base = 0) {
  const limb = (y: number, height: number, r: number, r2: number, c: string) =>
    m.branch([x, base + y, z], [x, base + y + height, z], r, r2, c);
  limb(1.2, 0.71, 0.234, 0.353, shirt);
  limb(1.91, 0.09, 0.35, 0.12, shirt);
  limb(1.98, 0.16, 0.093, 0.081, porcelain);
  m.branch([x, base + 2.08, z], [x, base + 2.35, z], 0.12, 0.174, porcelain);
  m.crown(x, base + 2.34, z, 0.185, porcelain);
  for (const s of [-1, 1]) {
    m.branch([x + s * 0.29, base + 1.84, z], [x + s * 0.407, base + 1.49, z], 0.114, 0.079, shirt);
    m.branch([x + s * 0.407, base + 1.49, z], [x + s * 0.46, base + 1.17, z + 0.105], 0.084, 0.063, shirt);
    m.crown(x + s * 0.46, base + 1.106, z + 0.105, 0.081, porcelain);
    m.branch(
      [x + s * 0.177, base + 0.33, z],
      [x + s * 0.119, base + 1.25, z],
      0.087,
      0.138,
      skirt ? porcelain : slate,
    );
    m.box(x + s * 0.18, base + 0.28, z + 0.063, 0.16, 0.092, 0.314, ink);
    m.tri(
      [x + s * 0.16, base + 1.97, z + 0.34],
      [x, base + 1.87, z + 0.36],
      [x + s * 0.08, base + 1.747, z + 0.34],
      porcelain,
    );
  }
  if (skirt) limb(0.62, 0.68, 0.5, 0.233, shirt);
  else m.branch([x, base + 1.85, z + 0.37], [x, base + 1.39, z + 0.3], 0.035, 0.052, ink);
  limb(1.23, 0.07, 0.261, 0.257, skirt ? brass : ink);
  m.box(x, base + 1.234, z + 0.261, 0.107, 0.059, 0.037, glow);
}

export function sneaker(m: VillageMesh, x: number, y: number, z: number, color: string) {
  m.box(x, y, z, 0.94, 0.081, 0.34, porcelain);
  m.box(x - 0.045, y + 0.083, z, 0.84, 0.116, 0.33, color);
  m.quad(
    [x - 0.455, y + 0.19, z + 0.16],
    [x + 0.24, y + 0.19, z + 0.16],
    [x - 0.13, y + 0.37, z + 0.16],
    [x - 0.44, y + 0.38, z + 0.16],
    color,
  );
  m.branch([x - 0.35, y + 0.27, z], [x + 0.18, y + 0.14, z], 0.151, 0.091, color);
  for (let i = 0; i < 3; i++)
    m.branch(
      [x - 0.18 + i * 0.088, y + 0.178, z + 0.179],
      [x - 0.136 + i * 0.088, y + 0.3 - i * 0.019, z + 0.179],
      0.017,
      0.017,
      porcelain,
    );
  m.box(x - 0.31, y + 0.389, z, 0.24, 0.036, 0.24, slate);
}

export function showcase(m: VillageMesh, sign: string, x: number, i: number) {
  const z = -0.93,
    hue = ['#a63537', '#4183bc', '#ffe2ca', '#227766'][i];
  m.box(x, 0.101, z, 1.38, 0.155, 1.18, slate);
  m.box(x, 0.25, z, 1.41, 0.032, 1.2, glow);
  if (sign === 'CLOTHING') {
    mannequin(m, x, z, hue, i % 2 === 0);
  } else if (sign === 'SHOES') {
    for (let j = 0; j < 3; j++) {
      const y = 0.53 + j * 0.84;
      m.box(x, y, z, 1.39, 0.059, 0.57, slate);
      m.box(x, y, z + 0.29, 1.39, 0.028, 0.021, cream);
      sneaker(m, x, y + 0.06, z, ['#d64936', '#268991', '#604789', '#343849', '#f49128'][(i + 2 * j) % 5]);
    }
  } else if (sign === 'HATS') {
    for (let j = 0; j < 3; j++) {
      const y = 0.39 + j * 0.87;
      m.box(x, y, z, 1.33, 0.08, 0.94, brass);
      m.branch([x, y + 0.08, z], [x, y + 0.14, z], 0.56, 0.55, hue);
      m.branch([x, y + 0.14, z], [x, y + 0.47, z], 0.37, 0.31, hue);
      m.branch([x, y + 0.47, z], [x, y + 0.5, z], 0.31, 0.005, hue);
      m.branch([x, y + 0.15, z], [x, y + 0.24, z], 0.38, 0.37, j % 2 ? cream : ink);
    }
  } else if (sign === 'JEWELLERY') {
    m.box(x, 0.26, z, 0.97, 0.58, 0.83, '#c89556');
    m.box(x, 0.84, z, 1.01, 0.087, 0.86, slate);
    m.branch([x, 0.927, z], [x, 1.72, z], 0.26, 0.51, ink);
    m.branch([x, 1.72, z], [x, 2.09, z], 0.51, 0.19, ink);
    for (let k = -7; k <= 7; k++)
      m.crown(x + k * 0.05, 1.32 + 0.012 * k * k, z + 0.45, 0.045, i % 2 ? cream : glow);
    m.branch([x, 1.36, z + 0.46], [x, 1.12, z + 0.46], 0.128, 0.005, i % 2 ? '#18bd88' : '#e63955');
  } else {
    m.box(x, 0.29, z, 0.49, 2.44, 0.16, i % 2 ? '#a55934' : '#292838');
    m.branch([x, 1.6, z + 0.07], [x, 1.6, z + 0.23], 0.617, 0.617, i % 2 ? brass : ice);
    m.branch([x, 1.6, z + 0.23], [x, 1.6, z + 0.27], 0.54, 0.002, i % 2 ? slate : '#134050');
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      m.box(x + 0.44 * Math.sin(a), 1.58 + 0.44 * Math.cos(a), z + 0.28, 0.038, 0.058, 0.02, glow);
    }
    m.branch([x, 1.6, z + 0.32], [x + 0.23, 1.88, z + 0.32], 0.026, 0.022, cream);
    m.branch([x, 1.6, z + 0.32], [x - 0.22, 1.72, z + 0.32], 0.036, 0.028, glow);
  }
}

// Glass gets its own translucent pass after all the opaque interiors.
export function glazing() {
  const m = villageMesh(true);
  m.quad([-9.63, 0.16, 0.008], [9.63, 0.16, 0.008], [9.63, 3.59, 0.008], [-9.63, 3.59, 0.008], ice);
  return m.vertices();
}

export function storefront({ color, sign }: (typeof shops)[number]) {
  const m = villageMesh(true),
    clothing = sign === 'CLOTHING',
    shoes = sign === 'SHOES',
    jewel = sign === 'JEWELLERY';
  const wall = jewel ? '#d5b783' : clothing ? '#ddc5b0' : '#516270';
  const trim = shoes ? '#1661ae' : clothing ? '#98263a' : jewel ? '#136358' : color;
  const height = clothing ? 13.3 : jewel ? 9.55 : shoes ? 10.7 : 12;
  m.box(0, 0, -8, 20, height, 8, wall);
  // A deep, lit showroom, with a second row of displays behind the glazing.
  m.box(0, 0, -2, 20, 0.103, 4, '#d6c7b4');
  m.box(0, 3.56, -2, 20, 0.18, 4.2, porcelain);
  for (let j = -4; j <= 4; j++) {
    const x = j * 2.08;
    m.box(x, 3.46, -2, 0.062, 0.11, 3.87, cream);
    m.box(x, 0, -3.9, 1.93, 3.53, 0.26, j % 2 ? color : slate);
    for (let k = 0; k < 4; k++) {
      m.box(x, 0.55 + k * 0.665, -3.48, 1.92, 0.058, 0.68, brass);
      for (let f = -1; f <= 1; f++)
        m.box(
          x + f * 0.57,
          0.62 + k * 0.665,
          -3.46,
          0.48,
          0.15 + (f + 1) * 0.06,
          0.41,
          [porcelain, '#c29673', trim, '#558093'][(j + 5 + f + k) % 4],
        );
    }
  }
  m.box(0, 0.1, -2.5, 2.92, 0.94, 0.67, slate);
  m.box(0, 1.04, -2.5, 3, 0.097, 0.73, brass);
  m.box(0, 0.082, 0.47, 2.94, 0.012, 1.03, trim);
  for (const s of [-1, 1]) {
    m.box(9.82 * s, 0, -2, 0.36, 3.59, 4.25, ink);
    m.box(s * 1.63, 0, 0, 0.23, 3.6, 0.25, slate);
    m.box(s * 0.16, 0.96, 0.1, 0.052, 0.98, 0.062, brass);
    for (const x of [3.7, 5.68, 7.67]) m.box(x * s, 0.09, 0, 0.056, 3.48, 0.079, metal);
    for (let i = 0; i < 4; i++) {
      const x = s * (2.71 + 1.98 * i);
      showcase(m, sign, x, s === 1 ? i : 3 - i);
      m.branch([x, 3.51, -0.59], [x, 3.27, -0.71], 0.11, 0.135, slate);
      m.crown(x, 3.252, -0.71, 0.122, cream);
    }
  }
  m.box(0, 0.094, 0.021, 0.066, 3.45, 0.07, metal);
  m.box(0, 3.53, -1.9, 20, 1.56, 4.91, trim);
  m.box(0, 3.57, 0.57, 20, 0.04, 0.071, cream);
  letters(m, 'GAMEPAL ' + sign, 4.02, 0.59, 0.72, cream);
  // Broad reflective panes, full-height fins and a canopy in each shop's own finish.
  m.box(0, 5, -1.93, 19.94, height - 5, 4.05, '#315878');
  const columns = shoes ? 5 : clothing ? 7 : jewel ? 9 : 6;
  for (let i = 0; i <= columns; i++) {
    const x = (i / columns - 0.5) * 19.74;
    m.box(x, 5, 0.14, jewel ? 0.18 : 0.095, height - 5, 0.18, jewel ? brass : slate);
    if (i === 0 || i === columns) m.box(x, 5, 0.02, 0.28, height - 5, 0.68, trim);
  }
  for (let y = 5.23; y < height; y += 3.55) m.box(0, y, 0.21, 19.98, 0.12, 0.32, slate);
  m.box(0, height, -5.88, 20, 0.33, 12.81, ink);
  m.box(0, height, 0.51, 19.98, 0.064, 0.04, glow);
  if (clothing || shoes) {
    m.box(0, height + 0.3, -2.5, 19.93, 0.12, 5.41, slate);
    for (let i = -4; i <= 4; i++) m.box(i * 2.3, height + 0.4, -2.4, 0.2, 1.73, 4.95, trim);
    m.box(0, height + 2.09, 0.13, 20, 0.46, 0.33, trim);
    m.box(0, height + 0.97, 0.11, 20, 0.05, 0.062, brass);
  }
  if (jewel || clothing) {
    for (const s of [-1, 1])
      for (let i = 0; i < 8; i++)
        m.box(s * (7.76 + i * 0.28), 5, 0.31, 0.117, height - 5, 0.46, jewel ? brass : '#b17750');
  }
  // Raised geometric mark on the second storey.
  const y = height * 0.5 + 2.51;
  m.box(0, y - 1.16, 0.28, 2.32, 2.32, 0.17, trim);
  for (const s of [-1, 1]) {
    m.branch([s * 0.86, y, 0.42], [0, y + 0.84, 0.42], 0.071, 0.071, cream);
    m.branch([s * 0.86, y, 0.42], [0, y - 0.84, 0.42], 0.071, 0.071, cream);
  }
  letters(m, 'G', y - 0.3, 0.52, 0.61, cream);
  return m.vertices();
}

// Glazed corner pavilions face the statue at the southern end of the strip.
export function arcade(name: string) {
  const m = villageMesh(true);
  m.box(0, 0, -2.89, 19.98, 10.63, 5.76, ink);
  for (let i = -3; i <= 3; i++) {
    m.box(i * 2.12, 0, -0.011, 1.9, 3.29, 0.32, '#315878');
    m.box(i * 2.12, 3.1, 0.18, 1.59, 0.064, 0.42, cream);
    m.box(i * 2.12, 0, 0.16, 0.09, 3.08, 0.08, brass);
  }
  for (const s of [-1, 1]) {
    m.box(s * 10, 0, -2.94, 0.22, 10.61, 5.87, '#315878');
    for (let i = 0; i < 4; i++) m.box(s * 10.13, 0, -1.58 * i - 0.34, 0.11, 10.61, 0.11, slate);
    for (const y of [3.48, 7.06, 10.45]) m.box(s * 10.2, y, -2.94, 0.12, 0.095, 5.88, glow);
  }
  for (let i = 0; i < 3; i++) {
    m.box(0, 0.21 + i * 3.54, -0.07, 19.8, 3.29, 0.19, '#315878');
    for (let j = -5; j <= 5; j++) m.box(j * 1.92, 0.2 + i * 3.54, 0.08, 0.071, 3.34, 0.17, slate);
    m.box(0, 3.43 + i * 3.54, 0.09, 20, 0.16, 0.54, metal);
  }
  for (let j = -10; j <= 10; j++) {
    const a = j * 0.095;
    m.box(6.31 * Math.sin(a), 10.61, -3 + 3.1 * Math.cos(a), 0.16, 1.6, 0.154, steelGrey);
    const b = a + 0.095;
    if (j < 10)
      for (const y of [11.26, 12.22])
        m.branch(
          [6.31 * Math.sin(a), y, -3 + 3.1 * Math.cos(a)],
          [6.31 * Math.sin(b), y, -3 + 3.1 * Math.cos(b)],
          0.07,
          0.07,
          metal,
        );
  }
  m.box(0, 3.34, 0.22, 20, 1.36, 0.51, ink);
  letters(m, name, 3.64, 0.51, 0.81, cream);
  m.box(0, 10.48, 0.28, 20, 0.119, 0.31, glow);
  for (const s of [-1, 1]) {
    m.box(8.81 * s, 0, 0.035, 2.31, 10.63, 0.43, '#a3513b');
    for (let j = 0; j < 6; j++) m.box((7.83 + j * 0.37) * s, 0, 0.29, 0.11, 10.62, 0.13, brass);
    for (let i = 0; i < 3; i++) m.box(4 * s, i * 0.092, 0.27 - i * 0.13, 5.8, 0.092, 0.73, wallStone);
  }
  return m.vertices();
}
const steelGrey = '#41434a',
  wallStone = '#c3b095';
