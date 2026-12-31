import { villageMesh, type VillageMesh } from '../lounge/mesh';
import { addAson } from './ason';
import { turn } from './chaityas';
import { janbahalPagoda, shopHouse as house } from './janbahalPath';
import { guardian } from './guardians';
import { roseHouse, twinShops } from './janbahalHouse';
import { cornerHouse, garments, locationBoard, shopShell, shrine, timberGalleries } from './janbahalMarket';
import { machindranath, recessedTemple, templeFence } from './janbahalTemples';
import { wire } from './newRoad';
import { niche, signs } from './templeCarving';
import { shawls, shoeRack, utensils } from './yogbirShops';

const brick = '#ae5639',
  light = '#e6be91',
  cream = '#ffebcb',
  iron = '#433135',
  walnutRoof = '#583325';

function plant(m: VillageMesh, x: number, y: number, z: number) {
  m.branch([x, y, z], [x, y + 0.327, z], 0.139, 0.209, cream);
  for (let i = 0; i < 7; i++) {
    const a = x + 0.214 * Math.sin(2.4 * i),
      b = z + 0.214 * Math.cos(2.4 * i);
    m.branch([x, y + 0.232, z], [a, y + 0.61, b], 0.041, 0.016, '#436728');
    m.crown(a, y + 0.522 + 0.241 * Math.sin(i * 7.7) ** 2, b, 0.203, i % 2 ? '#84a139' : '#597738');
  }
}

function lionSteps() {
  const m = villageMesh(true);
  for (let i = 0; i < 4; i++) m.box(0, i * 0.15, -i * 0.172, 5.99, 0.15, 2.69 - i * 0.344, brick, light);
  for (const s of signs) {
    const x = 2.281 * s;
    m.box(x, 0.39, 0.501, 1.12, 0.291, 1.241, brick, light);
    turn(
      m,
      x,
      0.681,
      0.501,
      0.485,
      [
        [0.071, 0.451, light],
        [0.112, 0.408, brick],
        [0.048, 0.481, light],
        [0.455, 0.382, brick],
        [0.11, 0.49, brick],
        [0.061, 0.528, light],
        [0.104, 0.522, brick],
        [0, 0, light],
      ],
      12,
    );
    for (let i = 0; i < 12; i++)
      m.crown(
        x + 0.417 * Math.cos((i * Math.PI) / 6),
        1.316,
        0.501 + 0.417 * Math.sin((i * Math.PI) / 6),
        0.074,
        light,
      );
    plant(m, 1.376 * s, 0.6, 0.189);
  }
  return m.vertices();
}
function transformer() {
  const m = villageMesh(true);
  for (const s of signs) {
    m.box(s * 0.937, 0, 0, 0.154, 7.823, 0.175, '#84807c');
    for (let j = 0; j < 4; j++)
      wire(
        m,
        (t) => [
          s * 0.937 + 0.426 * Math.cos(8 * t),
          5.393 + 0.584 * Math.sin(8 * t) + j * 0.17,
          0.025 + j * 0.051,
        ],
        0.027,
        19,
      );
  }
  for (const y of [3.997, 6.31, 7.48]) m.box(0, y, 0, 2.623, 0.123, 0.235, iron);
  m.box(0, 4.129, 0, 1.364, 1.088, 0.949, '#79877f');
  for (let i = -5; i <= 5; i++) m.box(i * 0.114, 4.218, 0.48, 0.048, 0.91, 0.187, '#b6b5a7');
  for (let j = -1; j <= 1; j++) {
    m.box(0.414 * j, 5.2, 0, 0.156, 0.309, 0.152, iron);
    wire(m, (t) => [j * (0.414 + t * 0.394), 5.401 + 2.21 * t, 0.366 * Math.sin(t * Math.PI)], 0.019);
  }
  return m.vertices();
}

// A shallow timber shopfront wraps the pink house on the Ason side.
// Keep the full depth of the two shop interiors on the other side of this wall.
function sideFacade() {
  const m = villageMesh(true);
  m.box(0, 2.76, -0.04, 6, 6.099, 0.198, '#ae6748');
  for (const y of [3.35, 6.13]) {
    for (let j = -1; j <= 1; j++) niche(m, 0, j * 1.667, y, 0.137, 1.793, true);
    m.box(0, y - 0.233, 0.227, 6.014, 0.137, 0.819, iron);
    for (let j = -9; j <= 9; j++) m.box(j * 0.317, y - 0.34, 0.221, 0.088, 0.112, 0.715, '#774234');
  }
  m.quad([-3, 2.621, 1.411], [3, 2.621, 1.411], [3, 3.004, 0], [-3, 3.004, 0], '#d5b496');
  return m.vertices();
}

function umbrella() {
  const m = villageMesh(true);
  m.branch([0, 0, 0], [0, 2.688, 0], 0.027, 0.024, iron);
  for (let j = 0; j < 12; j++) {
    const p = (i: number, r: number, h: number): [number, number, number] => [
      r * Math.cos((i * Math.PI) / 6),
      h,
      r * Math.sin((i * Math.PI) / 6),
    ];
    const c = j % 2 ? '#61b5c3' : '#bcd8d0';
    m.tri(p(j, 0.659, 2.571), p(j + 1, 0.659, 2.571), [0, 2.703, 0], c);
    m.quad(p(j, 1.09, 2.342), p(j + 1, 1.09, 2.342), p(j + 1, 0.659, 2.571), p(j, 0.659, 2.571), c);
    m.branch([0, 2.653, 0], p(j, 1.09, 2.342), 0.012, 0.009, iron);
  }
  return m.vertices();
}

function rearRow() {
  const m = villageMesh(true);
  // The glazed olive bay and white casements frame the pagoda spire from the square.
  for (let k = 0; k < 3; k++) {
    const x = -5.847 - 3.9 * k,
      wall = ['#bcbf95', '#c37852', '#ebca97'][k];
    m.box(x, 0, -3.115, 3.898, 15.24 - k * 0.18, 6.231, wall);
    m.box(x, 0, 0.041, 3.53, 3.081, 0.136, iron);
    for (let j = 0; j < 4; j++) {
      const y = 3.656 + j * 2.852;
      m.box(x, y, 0.078, 3.47, 1.926, 0.199, '#344044');
      for (let i = -3; i <= 3; i++)
        if (k || Math.abs(i) >= 2) m.box(x + i * 0.541, y, 0.19, 0.078, 1.961, 0.07, k ? cream : wall);
      m.box(x, y - 0.1, 0.152, 3.496, 0.134, 0.274, cream);
      m.box(x, y + 2.331, 0.053, 3.91, 0.128, 0.524, wall);
    }
    for (const s of signs) m.box(x + s * 1.296, 0.219, 0.213, 0.75, 2.412, 0.353, '#80543f');
    m.box(x, 2.962, 0.495, 3.88, 0.095, 1.08, '#7e8e55');
    for (let j = -2; j <= 2; j++) {
      m.box(x + j * 0.45, 0.162, 0.31, 0.391, 2.316, 0.216, j % 2 ? '#7b4731' : '#593427');
      m.box(x + j * 0.45, 0.264, 0.429, 0.291, 1.496, 0.026, iron);
    }
  }
  m.box(-6.15, 0.11, 0.75, 0.036, 3.21, 0.043, iron);
  for (const y of [1.86, 2.41]) {
    m.tri([-6.15, y, 0.75], [-5.21, y, 0.81], [-6.15, y + 0.76, 0.75], '#212f6b');
    m.tri([-6.1, y + 0.05, 0.76], [-5.36, y + 0.05, 0.824], [-6.1, y + 0.681, 0.76], '#cc1939');
    m.crown(-5.88, y + 0.267, 0.82, 0.101, cream);
  }
  return m.vertices();
}

function court() {
  const m = villageMesh(true);
  // This single apron covers janbahalBounds and the distant backdrop beyond the shops.
  m.box(-143, -0.18, -69.25, 84, 0.18, 25.5, '#ccb296');
  for (const s of signs) {
    const z = s > 0 ? -67.83 : -73.61;
    for (let i = 0; i < 4; i++)
      wire(
        m,
        (t) => [
          -101 - 29 * t,
          4.971 + 0.056 * i - (0.31 + 0.16 * i) * Math.sin(2 * Math.PI * t) ** 2,
          z + s * 0.052 * i,
        ],
        0.022,
        24,
      );
  }
  for (let i = 0; i < 5; i++) {
    wire(
      m,
      (t) => [
        -151.5 + 15.2 * t,
        6.382 + i * 0.211 - (0.86 + 0.094 * i) * Math.sin(Math.PI * t),
        -76.46 + 2.411 * t,
      ],
      0.022,
      16,
    );
    wire(
      m,
      (t) => [-151.5 - t * 10.32, 6.44 + i * 0.224 - 1.027 * Math.sin(Math.PI * t), -76.46 + t * 2.427],
      0.026,
    );
  }
  // Narrow flank behind the pagoda and the skyline around the corner toward Ason.
  for (let j = 0; j < 3; j++) {
    const x = -154 - j * 5.2;
    m.box(x, 0, -55.91, 5.2, 10.14 + j * 1.91, 4.98, j === 1 ? brick : '#dec5a3');
    for (let i = 0; i <= 2 + j; i++)
      for (const s of signs) {
        const u = x + s * 1.24,
          y = 0.42 + i * 2.718;
        m.box(u, y, -58.462, 1.374, 1.811, 0.156, iron);
        m.box(u, y, -58.558, 0.065, 1.811, 0.064, walnutRoof);
        m.box(u, y + 0.66, -58.561, 1.36, 0.084, 0.044, walnutRoof);
        m.box(u, y - 0.12, -58.584, 1.581, 0.145, 0.329, light);
      }
    m.box(x, 2.886, -58.429, 5.23, 0.137, 1.329, walnutRoof);
  }
  for (let j = 0; j < 3; j++) {
    wire(
      m,
      (t) => [-178.4 - 2 * t, 6.003 + j * 0.212 - 0.918 * Math.sin(t * Math.PI), -74.361 + 6.746 * t],
      0.023,
    );
  }
  return m.vertices();
}
function column() {
  const m = villageMesh(true);
  turn(m, 0, 0, 0, 0.326, [
    [0.109, 0.326, iron],
    [0.136, 0.221, light],
    [1.999, 0.197, '#907c6d'],
    [0.086, 0.33, light],
    [0.115, 0.265, brick],
    [0.117, 0.379, light],
    [0.123, 0.348, brick],
    [0, 0, light],
  ]);
  return m.vertices();
}
function statue(kind: 'stone' | 'garuda', scale: number) {
  const mesh = guardian(kind);
  for (let j = 0; j < mesh.length; j += 11) for (let k = 0; k < 3; k++) mesh[j + k] *= scale;
  return mesh;
}

export type Place = (
  build: () => Float32Array,
  x: number,
  z: number,
  radius: number,
  yaw?: number,
  y?: number,
  range?: number,
  cx?: number,
  cz?: number,
) => void;
export function addJanbahal(put: Place, pans: () => Float32Array) {
  const left = Math.PI,
    across = left / 2;
  const shells = Array.from({ length: 6 }, (_, i) => () => shopShell(i));
  const shirts = () => garments('shirt', 1),
    sari = () => garments('sari'),
    silk = () => garments('sari', 5),
    brocade = () => garments('brocade', 3);

  function shop(
    x: number,
    z: number,
    yaw: number,
    style: number,
    display?: () => Float32Array,
    rail?: () => Float32Array,
  ) {
    if (style >= 0) put(shells[style], x, z, 7, yaw, 0, 91);
    if (display) put(display, x, z, 4, yaw, 0, 38);
    if (rail) put(rail, x, z, 4, yaw, 0, 53);
  }
  put(court, 0, 0, 57, 0, 0, 89, -153, -69);
  shop(-103, -67.45, left, 0, shawls, brocade);
  shop(-109, -67.45, left, 2, pans, shirts);
  shop(-115, -67.45, left, 4, shoeRack);
  shop(-121, -67.45, left, 1, pans, brocade);
  shop(-127, -67.45, left, 2, shawls, sari);
  shop(-104, -74.15, 0, 1, utensils, shirts);
  shop(-110, -74.15, 0, 3, shoeRack, brocade);
  put(timberGalleries, -119, -74.15, 10);
  shop(-116, -74.15, 0, -1, shawls);
  shop(-122, -74.15, 0, -1, shawls);
  shop(-128, -74.15, 0, 4, utensils, silk);
  shop(-134, -74.15, 0, 5, shawls, shirts);

  put(recessedTemple, -136, -63.68, 9, left, 0, 78);
  put(cornerHouse, -146.8, -65.23, 9, left);
  put(() => garments('sari', 0, true), -144.4, -65.23, 4, left, 0, 54);
  put(() => garments('sari', 5, true), -149.2, -65.23, 4, left, 0, 54);
  put(column, -143.057, -66.79, 1, left);
  put(() => statue('garuda', 0.338), -143.057, -66.79, 1, left, 2.685, 47);
  put(locationBoard, -151.41, -66.59, 2, across - 0.27);
  put(machindranath, janbahalPagoda.x, janbahalPagoda.z, 7, left, 0, 83);
  put(templeFence, janbahalPagoda.x, janbahalPagoda.z, 6, left, 0, 43);
  put(shrine, -153.314, -59.48, 2, across);
  put(roseHouse, house.x, house.z, 9, across);
  put(twinShops, house.x, house.z, 5, across, 0, 49);
  put(rearRow, house.x, house.z, 9, across, 0, 96, house.x - 3, house.z + 9);

  // The right bank steps back by one bay to open the small square.
  shop(-140, -80.15, 0, 3, shawls, silk);
  shop(-146, -80.15, 0, 4, shawls, shirts);
  shop(-152, -80.15, 0, 0, utensils);
  shop(-158, -80.15, 0, 5, shawls, brocade);
  shop(-137.02, -77.15, -across, 1, shawls, sari);
  shop(-160.98, -77.15, across, 5, shawls, silk);
  put(lionSteps, -144.93, -76.05, 4);
  const lion = () => statue('stone', 0.465);
  for (const s of signs) put(lion, -144.93 + 2.281 * s, -75.549, 1, 0, 1.572, 55);
  put(shrine, -149.253, -76.21, 2);
  put(transformer, -151.5, -76.46, 3, 0, 0, 63);
  shop(-164, -74.15, 0, 5, shawls, shirts);
  shop(-170, -74.15, 0, 4, utensils, brocade);
  shop(-176, -74.15, 0, 1, shawls, silk);
  shop(-182, -74.15, 0, 0, shoeRack, shirts);
  put(sideFacade, -170, -68.087, 4, left);
  put(umbrella, -160.812, -69.48, 2, 0, 0, 39);
  shop(-170, -68.087, left, -1, shawls);
  shop(-176, -68.04, left, 3, pans, shirts);
  shop(-182, -68.04, left, 2, shawls, sari);

  // Keep the same shop factories across the paving seam to reuse uploaded meshes.
  addAson(put, shop, pans, shirts, sari, brocade);
}
