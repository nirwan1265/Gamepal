import { villageMesh, type VillageMesh, type V } from '../lounge/mesh';
import { roof } from './district';
import { letters, mannequin, sneaker } from './shops';
import type { shops } from './avenue';

const ebony = '#172331',
  glass = '#315878',
  warm = '#fff4bf',
  gold = '#ffbe54',
  stone = '#d4c8b8',
  red = '#c21929',
  walnut = '#683526',
  steel = '#b1c1c7';
type Shop = (typeof shops)[number];

function signboard(m: VillageMesh, name: string, y: number, base: string, size: number, light = warm) {
  m.box(0, y, -0.02, 20, size + 0.64, 0.76, base);
  letters(m, name, y + 0.32, 0.385, size, light);
  m.box(0, y + 0.025, 0.367, 19.98, 0.044, 0.055, light);
}

function room(m: VillageMesh, paint: string, frame: string) {
  m.box(0, 0, -8, 20, 3.8, 8, paint);
  m.box(0, 0.05, -2, 20, 0.061, 4, stone);
  m.box(0, 3.51, -2, 20, 0.11, 4.25, frame);
  for (const s of [-1, 1]) {
    m.box(s * 9.83, 0, -2, 0.34, 3.55, 4.42, frame);
    m.box(s * 0.14, 0.88, 0.079, 0.049, 1.01, 0.065, steel);
    for (const x of [1.53, 4.24, 6.95]) m.box(s * x, 0.07, 0, 0.093, 3.49, 0.12, frame);
    for (let i = 0; i < 5; i++) m.box(s * (1 + i * 1.87), 3.45, -2, 0.075, 0.085, 3.77, warm);
  }
  m.box(0, 0.08, 0.011, 0.038, 3.47, 0.057, steel);
  m.box(0, 0.081, 0.32, 3, 0.012, 1.08, paint);
}

// The stair and tiled lantern sit behind the pavement line, leaving the walking lane clear.
function sherpa(m: VillageMesh) {
  m.box(0, 0, -9, 20, 10.8, 6, '#b19474');
  m.box(0, 0.01, -3, 20, 0.08, 6, stone);
  for (let i = 0; i < 17; i++) m.box(0, 0.08, -0.02 - 0.313 * i, 5.48, 0.204 * (i + 1), 0.319, '#817a71', stone);
  m.box(0, 0, -5.65, 5.46, 3.55, 1, stone);
  for (const s of [-1, 1]) {
    m.branch([2.62 * s, 1, 0.008], [2.62 * s, 4.47, -5.21], 0.062, 0.062, ebony);
    for (let i = 0; i <= 16; i += 2) m.box(2.62 * s, 0.2 + i * 0.204, -i * 0.313, 0.069, 0.94, 0.075, ebony);
    const x = s * 6.38;
    m.box(x, 0, -3, 7.23, 11.66, 6, '#d7c8ae');
    m.box(x, 0.18, 0.012, 6.85, 3.09, 0.12, glass);
    m.box(x, 3.02, 0.13, 7.26, 0.94, 0.32, ebony);
    letters(m, s > 0 ? 'AVENUE' : 'FARMASI', 3.21, 0.31, 0.53, warm, x);
    for (let j = -2; j <= 2; j++) m.box(x + j * 1.18, 0.12, 0.093, 0.09, 2.93, 0.07, steel);
    for (let j = 0; j < 2; j++) {
      const y = 4.18 + j * 2.73;
      m.box(x, y, 0.015, 6.91, 2.16, 0.09, ebony);
      for (let k = -2; k <= 2; k++) {
        m.box(x + k * 1.3, y + 0.09, 0.07, 0.92, 1.94, 0.14, glass);
        m.box(x + k * 1.3 + 0.58, y, 0.13, 0.23, 2.15, 0.33, stone);
      }
      m.box(x, y - 0.1, 0.16, 7.19, 0.18, 0.53, walnut);
    }
    m.box(x, 9.49, 0.1, 7.22, 1.49, 0.28, ebony);
    letters(m, s < 0 ? 'SHERPA MALL' : 'SHERPA', 9.94, 0.265, 0.56, warm, x);
    for (let j = -3; j <= 3; j++) m.box(x + j * 0.94, 11, 0.064, 0.29, 0.72, 0.31, porcelain);
    roof(m, x, 11.66, -3, 8.03, 7.63, 1.08, '#944834');
    m.box(s * 1.12, 3.57, -5.91, 2.12, 2.77, 0.31, glass);
    m.box(s * 0.15, 4.22, -5.68, 0.072, 1, 0.1, gold);
  }
  m.box(0, 7, -3, 5.55, 3.21, 6, glass);
  for (let j = 0; j < 12; j++) {
    const p = (i: number, z: number): V => [
      2.8 * Math.cos((i * Math.PI) / 12),
      10.18 + 2.29 * Math.sin((i * Math.PI) / 12),
      z,
    ];
    m.quad(p(j, 0), p(j + 1, 0), p(j + 1, -7), p(j, -7), '#669a9b');
    m.tri([0, 10.16, 0], p(j, 0), p(j + 1, 0), glass);
    m.branch(p(j, 0.03), p(j, -7), 0.052, 0.052, ebony);
    m.branch([0, 10.18, 0.04], p(j, 0.04), 0.034, 0.034, ebony);
  }
  m.box(0, 6.43, -0.16, 5.59, 1.04, 0.41, walnut);
  letters(m, 'SHERPA MALL', 6.72, 0.08, 0.428, warm);
}

function durbar(m: VillageMesh) {
  room(m, stone, ebony);
  // A curved glass corner with a projecting rooftop cage and diagonal steel braces.
  const curve = (i: number, y: number, r = 4): V => {
    const angle = (i * Math.PI) / 20;
    return [-6 - r * Math.sin(angle), y, -4 + r * Math.cos(angle)];
  };
  m.box(2, 3.51, -6, 16, 10.73, 12, glass);
  m.box(-8, 3.51, -8, 4, 10.73, 8, glass);
  for (let j = 0; j <= 10; j++) {
    m.branch(curve(j, 3.52, 4.06), curve(j, 15.31, 4.06), 0.052, 0.052, ebony);
    if (j === 10) break;
    m.quad(curve(j, 3.51), curve(j + 1, 3.51), curve(j + 1, 14.22), curve(j, 14.22), glass);
    m.tri([-6, 14.22, -4], curve(j, 14.22), curve(j + 1, 14.22), ebony);
    for (const y of [3.6, 7.3, 10.7, 14.16, 15.31])
      m.branch(curve(j, y, 4.09), curve(j + 1, y, 4.09), 0.09, 0.09, y === 14.16 ? gold : ebony);
  }
  for (let i = 0; i < 11; i++) m.box(-6 + 1.57 * i, 3.53, 0.049, 0.063, 11.8, 0.09, ebony);
  for (const y of [3.6, 7.3, 10.7, 14.16, 15.31]) m.box(2, y, 0.066, 16, 0.14, 0.19, y === 14.16 ? gold : ebony);
  m.box(2, 12.62, 0.14, 15.94, 1.5, 0.19, ebony);
  letters(m, '1 DURBAR MALL', 12.98, 0.255, 0.76, warm, -0.83);
  m.box(-1.23, 5.12, 0.22, 10.71, 5.26, 0.29, ebony);
  m.box(-1.23, 5.36, 0.39, 10.33, 4.77, 0.11, '#1b455c');
  m.branch([-3, 8.18, 0.46], [-3, 8.18, 0.48], 1.24, 0.001, gold);
  for (let j = 0; j < 4; j++) {
    const x = -4.64 + j * 2.3,
      h = 7.69 + Math.sin(j * 5);
    m.tri([x - 1.7, 5.39, 0.5], [x, h, 0.5], [x + 1.7, 5.39, 0.5], j % 2 ? '#508fa0' : '#226174');
    m.tri([x - 0.48, h - 0.59, 0.52], [x, h, 0.52], [x + 0.48, h - 0.59, 0.52], warm);
  }
  m.box(-1.23, 5.36, 0.56, 10.31, 0.93, 0.04, ebony);
  letters(m, 'NEPAL', 5.54, 0.61, 0.59, warm, -1.23);
  for (const s of [-1, 1]) m.branch([7, 3.6, 0.36], [7 + s * 2.65, 14.62, 0.36], 0.18, 0.14, '#885939');
  m.box(0, 3.49, 0.27, 19.97, 0.87, 0.34, ebony);
  letters(m, '1 DURBAR MALL', 3.68, 0.49, 0.54, warm);
  m.box(0, 0.11, -3.96, 3.24, 3.39, 0.16, glass);
  letters(m, 'LOBBY', 2.78, -3.86, 0.39, warm);
  for (const s of [-1, 1]) {
    m.box(s * 0.16, 0.9, -3.81, 0.055, 1.11, 0.08, gold);
    m.box(s * 3, 0.11, -2, 0.95, 0.79, 0.95, walnut);
    m.branch([s * 3, 0.9, -2], [s * 3, 1.9, -2], 0.09, 0.05, walnut);
    m.crown(s * 3, 1.94, -2, 0.73, '#316546');
    for (const i of [5.6, 8.3]) {
      const x = s * i;
      m.box(x, 0.11, -2, 2.41, 0.18, 1.48, ebony);
      m.box(x, 0.29, -2, 2.39, 0.05, 1.45, gold);
      mannequin(m, x, -2, i === 5.6 ? '#a42b43' : '#175869', s > 0, 0.06);
      m.box(x, 2.93, -2, 1.69, 0.07, 0.36, warm);
      for (const dx of [-0.6, 0.6]) m.box(x + dx, 3, -2, 0.029, 0.51, 0.03, ebony);
    }
  }
}

const porcelain = '#f2ede0';
function dining(m: VillageMesh, shop: Shop) {
  const cafe = shop.sign === 'HARD ROCK CAFE',
    pizza = shop.sign === 'PIZZA HUT';
  const frame = cafe ? ebony : shop.color;
  room(m, cafe ? walnut : porcelain, frame);
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const x = s * (2.95 + 2.73 * j);
      m.box(x, 0.09, -2.81, 2.28, 1.24, 0.472, cafe ? '#4a2731' : red);
      m.box(x, 0.09, -2.36, 2.27, 0.56, 0.59, walnut);
      m.box(x, 0.09, -1.6, 0.17, 0.81, 0.17, ebony);
      m.box(x, 0.88, -1.6, 1.81, 0.107, 1, porcelain);
      m.branch([x, 3.5, -1.62], [x, 2.58, -1.62], 0.03, 0.03, ebony);
      m.branch([x, 2.58, -1.62], [x, 2.31, -1.62], 0.096, 0.324, cafe ? gold : red);
      m.crown(x, 2.33, -1.62, 0.207, warm);
      for (const k of [-1, 1]) {
        m.box(x + 0.68 * k, 0.1, -0.66, 0.45, 0.52, 0.45, ebony);
        m.box(x + 0.68 * k, 0.62, -0.66, 0.49, 0.064, 0.49, red);
        m.branch([x + 0.47 * k, 0.99, -1.72], [x + 0.47 * k, 1.29, -1.72], 0.082, 0.102, red);
      }
      if (pizza) {
        m.branch([x, 1, -1.48], [x, 1.05, -1.48], 0.38, 0.001, gold);
        for (let i = -1; i <= 1; i++) m.crown(x + i * 0.15, 1.067, -1.48, 0.051, red);
      }
    }
  m.box(0, 4, -6, 20, 6.64, 12, cafe ? '#964333' : pizza ? '#563333' : '#f3dfbe');
  for (let j = 0; j < 2; j++) {
    const y = 5.21 + j * 2.85;
    m.box(0, y, 0.05, 19.31, 2.14, 0.17, glass);
    m.box(0, y - 0.164, 0.24, 19.98, 0.25, 0.81, ebony);
    for (let i = -6; i <= 6; i++) m.box(i * 1.55, y, 0.157, 0.093, 2.13, 0.113, cafe ? walnut : steel);
    m.box(0, y + 0.66, 0.53, 20, 0.056, 0.067, steel);
    for (let i = -12; i <= 12; i++) m.box(i * 0.802, y, 0.531, 0.045, 0.69, 0.055, steel);
  }
  if (cafe) {
    m.box(0, 3.54, 0.06, 20, 1.62, 0.49, porcelain);
    letters(m, shop.sign, 4, 0.36, 0.68, red, 2.5);
    m.box(-4.81, 5.1, -0.69, 4.45, 8.5, 1.83, walnut);
    for (let i = -8; i <= 8; i++) m.box(-4.81 + i * 0.252, 5.13, 0.28, 0.074, 8.46, 0.144, '#bc5441');
    m.branch([-4.81, 11.68, 0.4], [-4.81, 11.68, 0.461], 1.64, 0.001, gold);
    letters(m, 'HARD', 11.81, 0.49, 0.52, ebony, -4.81);
    letters(m, 'ROCK', 11.09, 0.49, 0.52, ebony, -4.81);
    // Neon piping follows the waist and neck of the guitar at the door.
    for (const s of [-1, 1]) {
      const profile = [
        [1.47, 0.1],
        [1.56, 1.24],
        [1.3, 1.74],
        [0.79, 2.16],
        [0.87, 2.5],
        [1.22, 2.99],
        [1.02, 3.54],
        [0.33, 3.93],
        [0.29, 8.16],
        [0.48, 8.54],
        [0.45, 9.41],
        [0, 9.63],
      ];
      const point = (j: number, z: number): V => [
        -4.81 + s * profile[j][0] - 0.093 * profile[j][1],
        profile[j][1],
        z,
      ];
      for (let i = 1; i < profile.length; i++) {
        const middle = (j: number): V => [-4.81 - 0.093 * profile[j][1], profile[j][1], 0.71];
        m.quad(middle(i - 1), point(i - 1, 0.71), point(i, 0.71), middle(i), ebony);
        m.branch(point(i - 1, 0.763), point(i, 0.763), 0.064, 0.064, '#ffc3db');
      }
    }
    for (let i = 0; i < 12; i++) m.box(-5.18 - i * 0.032, 4 + i * 0.342, 0.74, 0.53, 0.035, 0.04, metallic);
  } else {
    signboard(m, shop.sign, 3.53, shop.color, pizza ? 0.98 : 1.21);
    if (pizza) {
      roof(m, 0, 10.64, -6, 20, 13, 1.52, red);
      // Folded red canopy over the doorway.
      m.quad([-4, 5.21, 0.57], [-2.18, 6.06, 0.57], [2.18, 6.06, 0.57], [4, 5.21, 0.57], red);
    } else {
      for (const s of [-1, 1])
        for (let j = 0; j < 4; j++) m.box(s * (6.22 + j * 0.94), 3.56, 0.39, 0.46, 1.79, 0.038, porcelain);
      m.box(0, 10.64, -5.91, 20, 0.39, 12.6, red);
      m.box(0, 7.64, 0.58, 9.38, 1.21, 0.19, ebony);
      letters(m, 'RESTAURANT', 7.95, 0.711, 0.62, warm);
    }
  }
}
const metallic = '#c8bbae';

function fashion(m: VillageMesh, shop: Shop) {
  const suits = shop.sign === 'PETER ENGLAND',
    sport = shop.sign === 'ADIDAS';
  const panel = suits ? walnut : shop.color;
  room(m, panel, ebony);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = s * (2.89 + 2.72 * j);
      m.box(x, 0.092, -1, 1.68, 0.19, 1.31, ebony);
      if (suits || sport) {
        mannequin(
          m,
          x,
          -1,
          (s > 0 ? ['#dd986b', '#346d9e', '#e2d8bc'] : ['#a33342', '#466876', '#e6bf94'])[j],
          false,
        );
      }
      if (!suits) {
        for (let k = 0; k < 3; k++) {
          const y = 0.61 + k * 0.874,
            z = sport ? -2.46 : -1.13;
          m.box(x, y, z, 2.4, 0.068, 0.69, porcelain);
          for (const q of [-1, 1])
            sneaker(
              m,
              x + q * 0.573,
              y + 0.07,
              z,
              ['#fbad26', '#c93435', '#4896dd', '#efedce'][(k + j + q + 1) % 4],
            );
        }
      } else {
        for (let k = 0; k < 5; k++) m.box(x, 1.15 + k * 0.41, -3.58, 2.5, 0.065, 0.8, gold);
      }
    }
  }
  if (suits) {
    m.box(0, 5.1, -7.3, 20, 3.82, 9.4, walnut);
    m.box(0, 4.98, -1.4, 19.81, 0.24, 3, stone);
    for (let j = -5; j <= 5; j++) {
      const x = j * 1.7;
      m.box(x, 5.22, -1.27, 1, 0.17, 0.82, ebony);
      mannequin(m, x, -1.27, ['#b5c9eb', '#d48472', '#ffdcaf', '#21706d'][(j + 5) % 4], false, 5.11);
      m.box(x + 0.85, 5.16, -0.01, 0.071, 3.19, 0.11, steel);
    }
    for (const y of [3.57, 8.27]) {
      m.box(0, y, 0.057, 20, 1.55, 0.57, ebony);
      for (const s of [-1, 1]) m.box(s * 3.24, y + 0.17, 0.37, 6.48, 1.21, 0.065, s < 0 ? '#12654b' : red);
      letters(m, shop.sign, y + 0.38, 0.44, 0.806, warm);
    }
    m.box(0, 9.84, -5.74, 20, 0.3, 12.62, ebony);
  } else {
    m.box(0, 4.9, -6, 20, 4.82, 12, glass);
    signboard(m, shop.sign, 3.51, shop.color, 1.09);
    for (let j = -4; j <= 4; j++) m.box(j * 2.41, 5.24, 0.09, 0.081, 4.51, 0.21, ebony);
    m.box(0, 9.67, -5.69, 20, 0.36, 12.8, ebony);
    for (const s of [-1, 1]) {
      m.box(s * 9.49, 0, 0.072, 1, 9.72, 0.4, sport ? ebony : stone);
      if (!sport) for (let j = 0; j < 28; j++) m.box(s * 9.49, j * 0.349, 0.29, 1, 0.039, 0.05, metallic);
    }
    if (sport) {
      for (let i = 0; i < 3; i++) {
        const x = 1.09 * i - 1.28,
          y = 7.12 + 0.53 * i;
        m.quad(
          [x, 6, 0.23],
          [x + 0.9, 6, 0.23],
          [x - 0.28 - 0.31 * i, y, 0.23],
          [x - 1.03 - 0.31 * i, y - 0.48, 0.23],
          warm,
        );
      }
    } else {
      for (let i = 0; i < 3; i++) m.box(-1.93 - i * 0.34, 6.44 + i * 0.48, 0.16, 2.3, 0.11, 0.16, warm);
      letters(m, 'S', 6.07, 0.23, 2.03, warm);
    }
  }
}

export function retailFront(shop: Shop) {
  const m = villageMesh(true);
  switch (shop.sign) {
    case 'SHERPA MALL':
      sherpa(m);
      break;
    case '1 DURBAR MALL':
      durbar(m);
      break;
    case 'KFC':
    case 'PIZZA HUT':
    case 'HARD ROCK CAFE':
      dining(m, shop);
      break;
    default:
      fashion(m, shop);
  }
  return m.vertices();
}
