import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { squareX } from './oldTown';
import { margX, palaceZ } from './avenue';
import { center, tau, top } from './hill';
import { flags, polar } from './temple';
import { leftRim, rightRim, rearRim, poles, redHalls, pagoda } from './summit';

const wood = '#542a25',
  tile = '#74392d',
  stone = '#86766a',
  cream = '#fff3d7',
  gold = '#efb544';
const walls = ['#b3563e', '#f2d4a1', '#d08054', '#edf0db', '#bc604b', '#ffd89a'];
const seed = (i: number) => Math.abs(Math.sin(i * 41.35 + 4.1) * 1375.07) % 1;

export function roof(
  m: VillageMesh,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  color: string,
) {
  m.box(x, y, z, w, 0.14, d, wood);
  const a = w / 2,
    b = d / 2;
  for (const s of [-1, 1]) {
    m.quad(
      [x - a, y + 0.14, z + s * b],
      [x + a, y + 0.14, z + s * b],
      [x + a * 0.48, y + h, z + s * b * 0.48],
      [x - a * 0.48, y + h, z + s * b * 0.48],
      color,
    );
    m.quad(
      [x + s * a, y + 0.14, z - b],
      [x + s * a, y + 0.14, z + b],
      [x + s * a * 0.48, y + h, z + b * 0.48],
      [x + s * a * 0.48, y + h, z - b * 0.48],
      color,
    );
    for (const t of [-1, 1])
      m.branch(
        [x + s * a, y + 0.2, z + t * b],
        [x + s * a * 0.48, y + h, z + t * b * 0.48],
        0.091,
        0.072,
        wood,
      );
  }
  m.box(x, y + h - 0.02, z, w * 0.5, 0.1, d * 0.5, color);
}

export function house(m: VillageMesh, x: number, z: number, w: number, d: number, id: number) {
  const levels = 2 + (id % 2),
    h = levels * 2.65;
  m.box(x, 0, z, w, h, d, walls[id % walls.length]);
  for (let i = 0; i < levels; i++) {
    m.box(x, i * 2.65, z, w + 0.13, 0.23, d + 0.13, wood);
    for (const s of [-1, 1]) {
      for (let j = -1; j <= 1; j++) {
        const door = i === 0 && j === 0;
        const px = x + j * w * 0.31,
          py = i * 2.65 + (door ? 0.03 : 0.82),
          pz = z + (s * d) / 2;
        m.box(px, py, pz, 1.53, door ? 2.23 : 1.37, 0.25, wood);
        m.box(px, py + 0.1, pz + s * 0.127, 1.29, door ? 2.04 : 1.16, 0.05, '#222432');
        for (const k of [-1, 1])
          m.box(px + k * 0.246, py + 0.1, pz + s * 0.172, 0.068, door ? 2.05 : 1.16, 0.06, tile);
        m.box(px, py + (door ? 2.23 : 1.37), pz, 1.86, 0.117, 0.69, wood);
      }
      for (const j of [-1, 1])
        m.box(x + (s * w) / 2, i * 2.65 + 0.79, z + j * d * 0.242, 0.23, 1.39, 1.6, wood);
    }
  }
  roof(m, x, h, z, w + 1.35, d + 1.35, 1.48, id % 2 ? '#494350' : '#b85538');
}

export function courtyard() {
  const m = villageMesh(true);
  const mid = (leftRim + rightRim) / 2,
    midZ = (27 + rearRim) / 2;
  m.box(mid, -6, midZ, rightRim - leftRim, 6, 27 - rearRim, '#796658', '#d7c1a5');
  for (let j = 0; j < 36; j++) {
    const edge = (i: number, h: number): V => {
      const a = (i * tau) / 36;
      const r = 26.4 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
      const point = polar(a, -0.25 - h * top, r + h * (32 + seed(i % 36) * 9));
      point[0] *= (point[0] < 0 ? -leftRim : rightRim) / 26.4;
      point[2] *= (point[2] < 0 ? -rearRim : 27) / 26.4;
      return point;
    };
    m.quad(edge(j, 0), edge(j + 1, 0), edge(j + 1, 1.04), edge(j, 1.04), j % 2 ? '#57713c' : '#5a7b41');
  }
  for (const x of [leftRim + 0.21, rightRim - 0.21]) {
    m.box(x, 0, midZ, 0.41, 0.72, 27 - rearRim, stone, cream);
    const end = x < 0 ? -4 : 4;
    m.box((x + end) / 2, 0, 26.7, Math.abs(x - end), 0.75, 0.5, stone, cream);
  }
  m.box(mid, 0, rearRim + 0.27, rightRim - leftRim, 0.8, 0.54, stone, cream);
  const anchors: V[] = [
    ...[1, 12, 11, 10, 9, 8, 6, 7].map((i): V => [poles[i].x, poles[i].h, poles[i].z]),
    [redHalls[0].x, redHalls[0].h, redHalls[0].z],
    [pagoda.x, 9.65, pagoda.z],
    [poles[5].x, poles[5].h, poles[5].z],
    [poles[0].x, poles[0].h, poles[0].z],
  ];
  anchors.forEach((end, i) => {
    flags(m, polar(((i + 0.5) * tau) / 12, 22.1, 1.1), end, 44, 2.84);
  });
  return m.vertices();
}

export function approach() {
  const m = villageMesh(true);
  // Tessellate the forecourt for low camera angles at the bottom step.
  for (let x = -17; x < 17; x++)
    for (let z = 0; z < 8; z++)
      if (x < 14) m.quad([x, 0, z + 1], [x + 1, 0, z + 1], [x + 1, 0, z], [x, 0, z], '#b8afa1');
  for (let i = 0; i < 20; i++) {
    const dot = (k: number, y: number, r: number): V => [
      -38 + r * Math.sin((k * Math.PI) / 10),
      y,
      11 + r * Math.cos((k * Math.PI) / 10),
    ];
    m.quad(
      dot(i, 0.02, 0.55),
      dot(i + 1, 0.02, 0.55),
      dot(i + 1, 0.26, 0.55),
      dot(i, 0.26, 0.55),
      i % 2 ? cream : '#d08828',
    );
    m.tri(dot(i, 0.26, 0.55), dot(i + 1, 0.26, 0.55), [-38, 0.26, 11], '#657b42');
    if (i >= 10)
      m.quad(
        dot(i, 0.035, 2.77),
        dot(i + 1, 0.035, 2.77),
        dot(i + 1, 0.035, 2.86),
        dot(i, 0.035, 2.86),
        cream,
      );
  }
  // The last lane turns toward the bus park. Continue the pedestrian paving
  // from the stair foot to the full width of the park entrance.
  m.box(-19.75, -0.54, 11, 47.5, 0.56, 6, '#5d5860');
  m.box(9, -0.2, 11, 10, 0.2, 6, '#b8afa1');
  m.box(10, -0.2, 23, 8, 0.2, 18, '#b8afa1');
  for (let i = -9; i < -1; i++) m.box(i * 4, 0.023, 11, 2, 0.008, 0.1, cream);
  for (let i = 0; i < 3; i++) house(m, -18 - 9 * i, 3, 8.9, 8, i);
  for (const x of [-38, -29]) house(m, x, 37.5, 8.95, 8, 3);
  return m.vertices();
}

export function landscape() {
  const m = villageMesh(true);
  m.box(0, -5, 160, 2 * (squareX + 242), 4, 990, '#a7a16d');
  const ridgeRadius = 62;
  for (let i = 0; i < 80; i++) {
    const a = (i * tau) / 80,
      p = polar(a, 0, 229 + seed(i) * 16);
    const x = p[0],
      z = p[2] - 95,
      h = 28 + seed(i * 3) * 27;
    // Keep the entire foot of the eastern ridge behind the old town.
    if (x > 0 ? z + ridgeRadius > -48 : z > 0 && x > -110) continue;
    m.branch([x, -4, z], [x, h, z], ridgeRadius, 2, '#597e84');
    if (h > 52) m.branch([x, h - 18, z], [x, h + 1, z], 10, 0.14, '#fffcf3');
  }
  for (let j = -8; j <= 8; j++) {
    const h = 39 + seed(j + 45) * 47,
      x = margX + j * 27;
    m.branch([x, -7, palaceZ + 151], [x, h, palaceZ + 151], 66, 1, '#56768a');
    if (h > 65) m.branch([x, h - 23, palaceZ + 151], [x, h + 1, palaceZ + 151], 19, 0.3, '#ecf8ff');
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const z = 124 + 23 * i,
        x = s * ((s > 0 ? squareX + 212 : 155) + 22 * seed(i));
      m.branch([x, -5, z], [x, 38 + 42 * seed(i + 8), z], 65, 0.4, '#55767c');
    }
    for (let j = 0; j < 190; j++) {
      const x = s * (56 + seed(j) * 65),
        z = 180 + seed(j + 481) * (palaceZ - 140),
        h = 6 + seed(j + 437) * 13;
      if (x > 0 && z > 224) continue;
      m.box(x, -1, z, 8, h, 7, walls[j % 6]);
      for (let y = 2; y < h - 2; y += 3) m.box(x, y, z, 8.09, 0.91, 7.08, '#6c6260');
    }
  }
  for (let i = 0; i < 2080; i++) {
    const x = seed(i + 12) * 368 - 184,
      z = seed(i + 2004) * 380 - 265;
    // Houses fill the lot where the skate park stood before it moved to New Road,
    // behind the corner house facing the steps.
    if (x > 10 && x < 27 && z > -9 && z < 35) continue;
    if (x > 0 && z + 3.04 > (x > 66 ? -48 : 13)) continue;
    if (Math.abs(x) < 46 && z > center - 43) continue;
    const h = 5 + seed(i + 802) * 15;
    m.box(x, -1, z, 6, h, 6, walls[i % walls.length], i % 3 ? '#c26b51' : '#f0dcb8');
    for (let j = 1; j < h / 3 - 1; j++) {
      m.box(x, j * 3, z, 6.08, 0.82, 6.08, '#67565a');
    }
    if (i % 2) m.box(x, h - 1, z, 2, 1.7, 3, '#a56c53');
  }
  return m.vertices();
}

export function tree() {
  const m = villageMesh(true);
  m.branch([0, -3, 0], [0, 4.8, 0], 0.44, 0.18, wood);
  for (let j = 0; j < 6; j++) {
    const a = j * 2.4,
      x = 2.04 * Math.cos(a),
      z = 2.04 * Math.sin(a),
      y = 4.15 + j * 0.49;
    m.branch([0, 2.16 + j * 0.42, 0], [x, y, z], 0.17, 0.07, wood);
    m.crown(x, y, z, 2.46, ['#497744', '#658d37', '#356542', '#739841'][j % 4]);
  }
  return m.vertices();
}
