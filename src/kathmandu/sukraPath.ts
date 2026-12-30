import { flyoverHeight, upperLevel, flights } from './lakesidePath';
import { bridgeLevel, bridgeZ, jamalBikes, jamalBlocked } from './jamalPath';
import { marketBikes } from './asonPath';
import { addJanbahal } from './janbahal';
import { addNewRoad } from './newRoadStreet';
import { addKanti } from './kantiPathStreet';
import { newRoadVisitors } from './newRoadPath';
import { villageMesh, type V } from '../lounge/mesh';
import { wire } from './newRoad';
import { signs } from './templeCarving';
import {
  afterBishal,
  bishalNames,
  bishalBay,
  bishalSignage,
  cafe,
  display,
  houses,
  mallCorner,
  mallReturn,
  mallNames,
  merchandise,
  newRoadMall,
  oppositeNames,
} from './sukraShops';
import { pavilion, stoneTemple } from './gangaPath';
import { redPavilion, stoneSanctum } from './chowkTemples';
import { shawls, shoeRack, utensils, copperCorner } from './yogbirShops';
import { akashBhairav } from './akashBhairav';
import { chowkShops, indraChowk, asonSign } from './indraChowk';

const iron = '#883335',
  yellow = '#ffc438',
  white = '#fff7d4',
  ink = '#211b26';
// One 10 m railing section. The two scallops under each eye are open to the pavement.
function railing(pairs = 4) {
  const m = villageMesh(true);
  for (let i = 0; i < pairs; i++) {
    const x = i * 2.5 - pairs * 1.25 + 0.625;
    const pt = (j: number, h: number, z = 0): V => [x + 0.625 * j, 0.62 + h, z];
    const arch = (j: number) => 0.642 * Math.sqrt(Math.max(0, 1 - j * j));
    const scallop = (j: number) => 0.18 * Math.sin(Math.abs(j) * Math.PI);
    for (let k = -10; k < 10; k++) {
      const a = k / 10,
        b = a + 0.1;
      m.quad(pt(a, scallop(a)), pt(b, scallop(b)), pt(b, arch(b)), pt(a, arch(a)), '#bf1c24');
      for (const f of [arch, scallop])
        m.quad(
          pt(a, f(a) - 0.017, 0.008),
          pt(b, f(b) - 0.017, 0.008),
          pt(b, f(b) + 0.017, 0.008),
          pt(a, f(a) + 0.017, 0.008),
          yellow,
        );
    }
    for (const s of signs) {
      for (const [r, z, col] of [
        [0.237, 0.013, ink],
        [0.177, 0.022, white],
      ] as const) {
        for (let j = 0; j < 8; j++) {
          const p = (k: number): V => [
            x + 0.51 * r * Math.sin((k * Math.PI) / 4),
            0.985 + r * Math.sign(Math.cos((k * Math.PI) / 4)) * Math.cos((k * Math.PI) / 4) ** 2,
            s * z,
          ];
          m.tri([x, 0.985, s * z], p(j), p(j + 1), col);
        }
      }
      m.branch([x, 0.99, s * 0.023], [x, 0.99, s * 0.026], 0.052, 0.001, iron);
      m.box(x + s * 0.621, 0.165, 0, 0.038, 0.51, 0.05, yellow);
    }
    const a = x + 1.25;
    for (let k = 0; k < 3; k++) {
      const w = 0.566 - k * 0.112,
        h = 0.548 + 0.207 * k;
      m.quad(
        [a - w, h, 0],
        [a + w, h, 0],
        [a + w - 0.21, h + 0.121, 0],
        [a - w + 0.21, h + 0.121, 0],
        yellow,
      );
      m.box(a, h - 0.012, 0, 2 * w, 0.025, 0.04, iron);
      if (k < 2) m.box(a, h + 0.121, 0, w * 1.23, 0.082, 0.023, white);
    }
    m.box(a, 1.081, 0, 0.041, 0.095, 0.036, yellow);
    for (const y of [0.242, 0.343, 0.486, 0.964]) m.box(a, y, -0.035, 1.25, 0.029, 0.038, iron);
    for (let j = -3; j <= 3; j++) m.box(a + 0.155 * j, 0.245, 0, 0.022, 0.095, 0.033, iron);
  }
  return m.vertices();
}

function roadEdge(driveway = false) {
  const m = villageMesh(true);
  if (driveway) {
    m.box(-10, -0.04, -6.47, 60, 0.2, 2.84, '#bba995');
    m.box(60.5, -0.04, -6.47, 71, 0.2, 2.84, '#bba995');
    m.box(22.5, -0.18, -8.05, 5, 0.19, 6.07, '#655b59');
  } else m.box(28, -0.04, -6.47, 136, 0.2, 2.84, '#bba995');
  for (let i = 0; i < 136; i++)
    if (!driveway || i < 60 || i >= 65)
      m.box(i - 39.5, 0, -5.094, 1, 0.167, 0.22, i % 2 ? '#5a5554' : '#d5cbb9');
  return m.vertices();
}
function flags() {
  const m = villageMesh(true);
  for (let j = 0; j < 4; j++) {
    const x = 85.65 + j * 3.13;
    m.box(x, 0.16, -5.31, 0.47, 0.78, 0.49, '#a3d1bf');
    m.box(x, 0.94, -5.31, 0.55, 0.11, 0.55, '#d9e3cc');
    m.box(x, 1, -5.31, 0.049, 2.5, 0.049, ink);
    if (j < 3) m.box(x + 1.565, 0.16, -5.31, 2.72, 0.48, 0.32, '#ae503b');
    for (const y of [2.56, 2.986]) {
      m.tri([x, y, -5.31], [x + 0.91, y, -5.23], [x, y + 0.56, -5.31], '#182d6b');
      m.tri(
        [x + 0.03, y + 0.034, -5.294],
        [x + 0.808, y + 0.034, -5.218],
        [x + 0.03, y + 0.504, -5.294],
        '#da1435',
      );
      m.crown(x + 0.21, y + 0.178, -5.262, 0.074, white);
    }
  }
  return m.vertices();
}

function cableSpan() {
  const m = villageMesh(true);
  m.box(0, 0.15, 0, 0.168, 8.93, 0.168, '#77726e');
  for (const y of [5.23, 8.31]) {
    m.box(0, y, 0, 0.112, 0.092, 1.61, ink);
    for (const k of [-1, 0, 1]) m.box(0, y + 0.092, 0.66 * k, 0.112, 0.237, 0.107, ink);
  }
  m.box(0, 4.81, 0.18, 0.52, 0.7, 0.27, '#646667');
  for (let k = 0; k < 7; k++) {
    const h = k > 3 ? 8.5 : 5.25 + 0.073 * k;
    wire(
      m,
      (t) => [t * 20, h - (0.31 + 0.078 * k) * Math.sin(t * Math.PI), k > 3 ? (k - 5) * 0.66 : 0.05 * k],
      k < 4 ? 0.039 : 0.014,
    );
  }
  for (let k = 0; k < 4; k++)
    wire(
      m,
      (t) => [
        0.13 * k + (0.24 + 0.067 * k) * Math.cos(t * 6.29),
        5.11 + 0.124 * k + 0.58 * Math.sin(t * 6.29),
        0.188 + k * 0.069,
      ],
      0.026,
      17,
    );
  wire(m, (t) => [t * 3, 5.26 - 0.91 * Math.sin(t * 2.63), -t * 2.41], 0.036);
  m.branch([9, 0.16, 0.6], [9, 6.42, 0.6], 0.079, 0.052, '#a19b90');
  for (const s of signs) {
    m.branch([9, 6.4, 0.6], [9 + 0.83 * s, 6.83, 0.6], 0.045, 0.047, '#95928b');
    m.box(9 + s * 0.83, 6.76, 0.6, 0.61, 0.107, 0.175, ink);
    m.box(9 + s * 0.83, 6.74, 0.6, 0.56, 0.031, 0.17, '#fff4bf');
  }
  return m.vertices();
}

function crossings() {
  const m = villageMesh(true);
  for (const z of [-69.17, -56.83]) {
    const to = z < -63 ? -73.25 : -53.94;
    m.box(-42, 0, to, 0.144, 8.52, 0.144, '#605654');
    for (let i = 0; i < 2; i++)
      wire(m, (t) => [-33 - 9 * t, 8.43 - 0.71 * Math.sin(t * Math.PI), z + (to - z) * t + i * 0.052], 0.019);
    const x = z < -63 ? 87 : -33;
    m.box(x, 0, z, 0.173, 8.8, 0.17, '#78736a');
    for (let j = 0; j < 5; j++)
      wire(m, (t) => [-33 - 9 * t, 5.4 + j * 0.1 - 0.49 * Math.sin(t * Math.PI), z + (to - z) * t], 0.031);
  }
  for (const x of [-33, 7, 47, 87])
    for (let j = 0; j < 3; j++)
      wire(
        m,
        (t) => [x + t * j * 0.42, 7.97 + j * 0.14 - 1.05 * Math.sin(t * Math.PI), -69.17 + 12.34 * t],
        j ? 0.014 : 0.035,
      );
  return m.vertices();
}

// Mesh factories are shared by repeated parts, with a shorter range for shop contents.
type Builder = () => Float32Array;
type Placement = {
  build: Builder;
  x: number;
  z: number;
  yaw: number;
  y: number;
  radius: number;
  range: number;
  cx: number;
  cz: number;
};
export function sukraScene() {
  const parts: Placement[] = [];
  function put(
    build: Builder,
    x: number,
    z: number,
    radius: number,
    yaw = 0,
    y = 0,
    range = 135,
    cx = x,
    cz = z,
  ) {
    parts.push({ build, x, z, radius, yaw, y, range, cx, cz });
  }
  function putAbsolute(build: Builder, cx: number, cz: number, radius: number, range = 135) {
    put(build, 0, 0, radius, 0, 0, range, cx, cz);
  }
  const shortRail = () => railing(3);
  const cases = new Map<string, Builder>();
  function shop(name: string, x: number, z: number, left: boolean, width = 5, y = 0.16) {
    const type = merchandise(name);
    const key = type + width;
    if (!cases.has(key)) cases.set(key, () => display(type, width));
    put(cases.get(key)!, x, z, 3.4, left ? Math.PI : 0, y, 39);
  }
  put(newRoadMall, 87, -55.2, 12, Math.PI);
  put(mallReturn, 97.81, -53.16, 5, Math.PI);
  put(mallCorner, 95, -54.2, 4, Math.PI * 0.75);
  mallNames.forEach((name, i) => shop(name, 92.25 - i * 3.5, -55.27, true, 3.5));
  putAbsolute(cafe, 88, -74, 12);
  putAbsolute(bishalSignage, 50, -73, 33, 121);
  putAbsolute(crossings, 27, -63, 65, 85);
  for (const [i, name] of bishalNames.entries()) {
    const x = 77.5 - i * 5;
    put(bishalBay, x, -71.22, 11);
    shop(name, x, -73.31, false, 5, 0.44);
  }
  put(() => houses(oppositeNames, 5, 0), 50, -55.2, 32, Math.PI);
  oppositeNames.forEach((name, i) => shop(name, 77.5 - 5 * i, -55.28, true));
  for (const side of [0, 1]) {
    const left = side === 1,
      yaw = left ? Math.PI : 0,
      sign = left ? 1 : -1;
    const names = afterBishal[side];
    put(() => houses(left ? names : names.slice().reverse(), 6, side * 3), -10, -63 + sign * 7.8, 32, yaw);
    names.forEach((name, i) => shop(name, 17 - i * 6, -63 + sign * 7.72, left, 5.94));
    put(() => roadEdge(!left), left ? 56 : 0, -63, 72, yaw, 0, 136, 28, -63);
    put(flags, left ? 180 : 0, -63, 10, yaw, 0, 79, 90, -63);
    for (let x = -35; x <= 75; x += 10) {
      if (!left && x === 25) {
        put(() => railing(2), 27.5, -68.14, 3, 0, 0, 64);
        continue;
      }
      if (x === 55 || x === -5 || x === -35) {
        put(shortRail, x + 1.25, -63 + sign * 5.14, 4, yaw, 0, 64);
        continue;
      }
      put(railing, x, -63 + sign * 5.14, 5.4, yaw, 0, 64);
    }
    for (let x = -33; x <= 67; x += 20) put(cableSpan, left ? x + 20 : x, -63 + sign * 6.17, 21, yaw, 0, 82);
  }
  // A narrow fabric shop closes the small gap beside the temple.
  put(() => houses(['SILK HOUSE'], 4, 1), -42, -53.94, 8, Math.PI);
  shop('SILK HOUSE', -42, -54, true, 4, 0);
  put(akashBhairav, -54, -48.69, 13, Math.PI);
  putAbsolute(indraChowk, -84, -63, 50, 142);
  put(redPavilion, pavilion.x, pavilion.z, 6, Math.PI / 2);
  put(stoneSanctum, stoneTemple.x, stoneTemple.z, 5, Math.PI / 2);
  put(asonSign, -63.77, -66.82, 2, Math.PI / 2);
  put(copperCorner, -82, -64.45, 10, Math.PI / 2);
  put(utensils, -82, -64.45, 4, Math.PI / 2, 0, 44);
  // From the junction, scarves and shoes lead into facing rows of metalware.
  const right = ['PASHMINA', 'SHOES', 'TAMA PASAL', 'BRASS HOUSE', 'SAREE SANSAR', 'SILK HOUSE'];
  put(() => houses([...right].reverse(), 6, 3), -83, -74.15, 22);
  for (const [i, build] of [shawls, shoeRack, utensils, utensils, shawls, shawls].entries())
    put(build, -68 - i * 6, -74.15, 4, 0, 0, 44);
  put(() => houses(['BRASS HOUSE', 'TAMA PASAL', 'PASHMINA'], 6, 7), -91, -67.45, 14, Math.PI);
  const leftPans = () => utensils(-1);
  for (const [i, build] of [leftPans, leftPans, shawls].entries())
    put(build, -85 - i * 6, -67.45, 4, Math.PI, 0, 43);
  for (const x of [-84, -64]) put(cableSpan, x, -73.57, 21, 0, 0, 64);

  for (const [x, z, yaw, seed] of chowkShops) {
    const names = seed % 2 ? ['SILK HOUSE', 'GOLD PALACE'] : ['PASHMINA', 'SILVER HOUSE'];
    put(() => houses(names, 6, seed), x, z, 12, yaw);
    names.forEach((name, i) => shop(name, x + (yaw ? -1 : 1) * (i * 6 - 3), z, yaw !== 0, 5.94, 0));
  }
  addJanbahal(put, leftPans);
  addNewRoad(put, { railing, cableSpan });
  addKanti(put, { railing, cableSpan });
  return parts;
}

// Shoppers walk behind the railings. The taxi rank and cycle rickshaws
// leave the view through the middle of the junction clear.
export const sukraVisitors = Array.from({ length: 68 }, (_, i) => {
  const x = 91 - i * 1.928 + 0.65 * Math.sin(i * 3.1),
    right = i % 2 === 0;
  const arcade = right && x > 25 && x < 80;
  return {
    x,
    z: arcade ? -72.29 + 0.26 * Math.cos(i) : -63 + (right ? -1 : 1) * (6.15 + 0.41 * Math.sin(i * 1.7)),
    y: arcade ? 0.44 : 0.16,
    yaw: i * 2.3,
  };
}).filter(({ x }) => x < 19 || x > 26);
for (const v of newRoadVisitors) sukraVisitors.push({ ...v, y: v.y + 0.14 });
// Two walking lanes along the pedestrian section of New Road.
for (let i = 0; i < 22; i++)
  sukraVisitors.push({ x: 110 + (i % 2 ? 2.65 : -2.65), z: -45 + 3.6 * i, y: 0, yaw: 0 });
for (let i = 0; i < 14; i++)
  sukraVisitors.push({ x: -42 - 1.37 * i, z: i % 2 ? -71.3 : -55.87, y: 0, yaw: i * 1.7 });
for (let i = 0; i < 36; i++) {
  const right = i % 2 === 0;
  if ([3, 11, 13, 15, 16, 17, 20, 26, 31].includes(i)) continue;
  sukraVisitors.push({
    x: -63 - i * 1.04 + 0.62 * Math.sin(i * 2.4),
    z: (right ? -72.44 : -68.65) + 0.44 * Math.sin(i * 4),
    y: 0,
    yaw: (right ? 0 : Math.PI) + 2.32 * Math.cos(i),
  });
}
for (const [i, z] of [-64.12, -63.41, -62.31, -60.89].entries())
  sukraVisitors.push({ x: pavilion.x + 2.22, z, y: 1.95, yaw: 1.1 + 0.88 * Math.sin(i * 2.1) });
// Visitors around the recessed temple and open court.
for (let i = 0; i < 32; i++) {
  if ([22, 25, 26, 27].includes(i)) continue;
  const x = -103 - i * 2.38;
  const z = i % 2 ? (x < -137 && x > -161 ? -73.68 : -72.54) : -69.21;
  sukraVisitors.push({ x, z: z + 0.36 * Math.sin(2.2 * i), y: 0, yaw: i * 2.7 });
}
for (const [i, [x, z]] of [
  [-134, -65],
  [-138.7, -66.2],
  [-146.5, -67.57],
  [-142.47, -72.85],
  [-141.5, -76.63],
  [-148.4, -74.1],
  [-151.7, -73],
  [-153.5, -78.6],
  [-155, -75.64],
  [-158.6, -76.96],
  [-161.6, -61.85],
  [-164.38, -60.3],
  [-163.62, -68.64],
  [-167.38, -66.01],
  [-172.82, -69.97],
].entries())
  sukraVisitors.push({ x, z, y: i === 13 ? 0.33 : 0, yaw: i === 13 ? Math.PI / 2 : i * 2.19 });
export const sukraVehicles = [
  [68, -59.37, -1.55],
  [39, -66.79, 1.51],
  [5, -66.88, 1.64],
  [-23, -59.4, -1.59],
  [-37, -66.74, 1.46],
  [-42, -66.91, 1.55],
];
export const sukraRicks = [
  [77, -66.92, 1.49],
  [18, -59.14, -1.7],
  [-62.15, -59.45, 1.28],
  [-62.46, -61.23, 1.65],
  [-62.31, -63.31, 1.9],
  [-62.04, -65.35, 1.08],
  [-161.79, -68.37, 0.48],
];

// Clusters beside the racks leave the approach and temple doorway open.
for (let i = 0; i < 42; i++) {
  const x = -186 - i * 1.58 + 0.52 * Math.sin(i * 2.63);
  const offset = 0.78 + 0.87 * Math.sin(i * 1.32) ** 2;
  const z = -71 + (i % 2 ? offset : x < -241 ? -0.91 : -offset);
  if (Math.abs(x + 213) < 3.2 || marketBikes.some(([u, v]) => Math.hypot(x - u, z - v) < 1.37)) continue;
  sukraVisitors.push({ x, z, y: 0, yaw: i * 2.2 });
}
for (const [i, [x, z]] of [
  [-210.4, -72.62],
  [-214, -69.2],
  [-216, -71.8],
  [-254, -68.3],
  [-256.04, -68.21],
  [-258, -72.62],
  [-260.5, -68.5],
  [-261, -73.8],
  [-262.3, -72.9],
  [-263.4, -61],
  [-264, -62],
  [-263.17, -73.18],
  [-268.82, -73.05],
  [-269, -67.8],
  [-269.6, -70.6],
  [-271, -73.4],
  [-272, -68.2],
  [-274, -69.5],
  [-275.4, -74.1],
  [-276, -66],
  [-278, -66.2],
  [-280, -69.1],
  [-270.9, -79.9],
  [-274, -79],
  [-259, -76],
  [-267.9, -60.7],
  [-269, -61.1],
].entries())
  sukraVisitors.push({ x, z, y: 0, yaw: 1.94 * i });

export const sukraBikes = [
  ...marketBikes,
  ...jamalBikes,
  [83, -59.22, -1.36],
  [50, -66.92, 1.6],
  [28, -59.31, -1.62],
  [-12, -66.68, 1.41],
  [-47, -67.04, 1.64],
  [-56.5, -71.9, 1.7],
  [-112.94, -72.8, 1.27],
  [-147.29, -77.91, 1.8],
  [-164.98, -66.84, -0.41],
];

// Shoppers leave the centre line clear for the guide and the bridge stairs.
for (let i = 0; i < 64; i++) {
  const x = -284.41 - i * 1.51;
  const z = (x > -330 ? -79.84 : -81.57) + (i % 2 ? 1 : -1) * (1.03 + 0.959 * Math.sin(i * 2.01) ** 2);
  if (!jamalBlocked(x, z) && ![5, 6, 10, 23, 24, 25, 29, 30, 39, 40, 56, 57, 58].includes(i))
    sukraVisitors.push({ x, z, y: 0, yaw: 1.94 * i });
}
for (const [i, [x, z]] of [
  [-285, -66],
  [-287, -65.2],
  [-288, -66.25],
  [-283, -68.6],
  [-281.8, -76.72],
  [-284, -76.68],
  [-322, -74.3],
  [-323, -74.91],
  [-329, -76.59],
  [-370, -73.28],
  [-372, -73.66],
  [-373, -71.8],
].entries())
  sukraVisitors.push({ x, z, y: 0, yaw: i * 2.52 });
for (const [i, x] of [-375.36, -378, -380.44, -383.14, -386, -395, -404, -407.3].entries()) {
  const z = bridgeZ + (i % 2 ? 0.92 : -0.94);
  sukraVisitors.push({ x, z, y: bridgeLevel(x, z, true), yaw: (i % 2 ? 1 : -1) * 1.57 });
}
for (let i = 0; i < 72; i++) {
  const side = i % 2 ? 1 : -1;
  const x = i < 30 ? -393 + side * (8.26 + 0.32 * Math.cos(i)) : -411 - (i - 30) * 2.88;
  const z = i < 30 ? -63 + i * 2.45 : 32 + side * (8.98 + 0.62 * Math.sin(i));
  if (!upperLevel(x, z)) sukraVisitors.push({ x, z, y: 0.07, yaw: i * 1.52 });
}
for (const [x, z] of [
  [-398, 28.26],
  [-397, 37.23],
  [-388, 32.92],
])
  sukraVisitors.push({ x, z, y: flyoverHeight, yaw: 1.61 });
for (const [fx, fz, yaw] of flights) {
  const x = fx + Math.sin(yaw) * 6.6 + Math.cos(yaw) * 0.91,
    z = fz + Math.cos(yaw) * 6.6 - Math.sin(yaw) * 0.91;
  sukraVisitors.push({ x, z, y: upperLevel(x, z), yaw });
}
