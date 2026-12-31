// What stands on the two roundabouts: the planted island and pavements at Mayalu, the long brick
// house behind it, and the traffic police post in front of the palace. Positions and lanes are in
// roundabouts.ts.
import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { label } from './pasal';
import { cornerPavement, flags, fork, house, mayaluIsland, policePost } from './roundabouts';
import { letters } from './shops';

const white = '#f7f3e8',
  black = '#2b2b31',
  yellow = '#f6b92c',
  flagstone = '#c4b6a1',
  brick = '#8f4a34',
  soil = '#6b7f3c',
  sides = [-1, 1];

/** A face that is lit from the side it looks toward, whatever order its corners come in. */
function face(m: VillageMesh, [a, b, c, d]: V[], [x, y, z]: V, color: string) {
  const [p, q] = [b, c].map((k) => k.map((v, i) => v - a[i]));
  const out = (p[1] * q[2] - p[2] * q[1]) * x + (p[2] * q[0] - p[0] * q[2]) * y + (p[0] * q[1] - p[1] * q[0]) * z;
  if (out < 0) m.quad(d, c, b, a, color);
  else m.quad(a, b, c, d, color);
}
const up: V = [0, 1, 0];

/** Flat markings are painted this high, over the road. */
const paint = 0.016;
/** An arrow on the road, pointing along `yaw` (0 is +z, a quarter turn is +x). */
function arrow(m: VillageMesh, x: number, z: number, yaw: number) {
  const at = (across: number, ahead: number): V => [
    x + ahead * Math.sin(yaw) - across * Math.cos(yaw),
    paint,
    z + ahead * Math.cos(yaw) + across * Math.sin(yaw),
  ];
  face(m, [at(0.09, -1.5), at(-0.09, -1.5), at(-0.09, 0.4), at(0.09, 0.4)], up, white);
  face(m, [at(0.42, 0.4), at(-0.42, 0.4), at(0, 1.5), at(0, 1.5)], up, white);
}
/** A line of kerb stones in two colours between two points. */
function stripedKerb(m: VillageMesh, a: [number, number], b: [number, number], height: number, colors: [string, string]) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8));
  const px = (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]),
    pz = -(b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let i = 0; i < n; i++) {
    const at = (k: number, s: number, y: number): V => [
      a[0] + ((b[0] - a[0]) * k) / n + px * 0.14 * s,
      y,
      a[1] + ((b[1] - a[1]) * k) / n + pz * 0.14 * s,
    ];
    const c = colors[i % 2];
    face(m, [at(i, -1, height), at(i, 1, height), at(i + 1, 1, height), at(i + 1, -1, height)], up, c);
    for (const s of sides) face(m, [at(i, s, 0), at(i + 1, s, 0), at(i + 1, s, height), at(i, s, height)], [px * s, 0, pz * s], c);
  }
}
/** Pavements and road markings round Mayalu, drawn relative to Durbar Square. */
export function mayaluMarkings() {
  const m = villageMesh(true);
  // Along the front of the house: pavement, striped kerb and a yellow edge line.
  const { x, front, half, pavement } = house;
  const [left, right] = [x - half, x + half];
  for (let i = 0; i < 22; i++)
    m.box(left + 1 + i * 2, 0, (front + pavement) / 2, 2, 0.075, pavement - front, i % 2 ? flagstone : '#bdae98');
  stripedKerb(m, [left, pavement], [right, pavement], 0.15, [white, black]);
  for (let i = 0; i < 11; i++) m.box(left + 2 + i * 4, 0.002, pavement + 0.45, 4, 0.01, 0.13, '#ffce5c');
  // Two lanes past the house, both driving toward +x.
  for (let i = 0; i < 7; i++) m.box(-590 + i * 3.6, 0.004, 31.4, 1.8, 0.012, 0.12, white);
  for (const u of [-588, -567]) {
    arrow(m, u, 29.3, Math.PI / 2);
    if (u > -580) arrow(m, u, 33.4, Math.PI / 2);
  }
  // One way beside the house, away from the junction.
  for (const v of [19, 9]) arrow(m, -550, v, Math.PI);
  arrow(m, -539, 24, Math.PI / 2 + 0.05);
  arrow(m, -545, 42, -Math.PI / 2);
  arrow(m, -576, 60, 0);
  arrow(m, -584, 60, Math.PI);
  // Zebra crossings from the house to the shops, either side of the traffic.
  for (let i = 0; i < 12; i++) {
    const z = 28 + i * 1.5;
    if (z < 46) m.box(-562.5, 0.005, z, 2.6, 0.012, 0.62, '#edeae0');
  }
  // The shops' pavement curves from Jamal into Durbar Marg.
  const { x: cx, z: cz, radius } = cornerPavement;
  const shopFront = 52,
    end = -539.6,
    turn = Math.asin((cz - shopFront) / radius);
  const curve = Array.from({ length: 13 }, (_, i): [number, number] => {
    const a = Math.PI + turn + (i / 12) * (Math.PI / 2 - turn);
    return [cx + radius * Math.cos(a), cz + radius * Math.sin(a)];
  });
  const edge: [number, number][] = [...curve, ...[1, 2, 3, 4].map((i): [number, number] => [cx + ((end - cx) * i) / 4, cz - radius])];
  for (let i = 1; i < edge.length; i++) {
    const [a, b] = [edge[i - 1], edge[i]];
    face(m, [[a[0], 0.075, shopFront], [b[0], 0.075, shopFront], [b[0], 0.075, b[1]], [a[0], 0.075, a[1]]], up, flagstone);
    stripedKerb(m, a, b, 0.15, i % 2 ? [white, black] : [black, white]);
  }
  return m.vertices();
}
/** A square with its corners cut off, going round. */
function chamfered(half: number, corner: number): [number, number][] {
  const c = corner - half;
  return [[half, -c], [half, c], [c, half], [-c, half], [-half, c], [-half, -c], [-c, -half], [c, -half]];
}
function slab(m: VillageMesh, shape: [number, number][], from: number, to: number, color: string, top = color) {
  for (const [i, [x, z]] of shape.entries()) {
    const [u, v] = shape[(i + 1) % shape.length];
    face(m, [[x, from, z], [u, from, v], [u, to, v], [x, to, z]], [x + u, 0, z + v], color);
    face(m, [[0, to, 0], [x, to, z], [u, to, v], [u, to, v]], up, top);
  }
}
const grow = (x: number, y: number, z: number, m: VillageMesh, color: string, size = 0.4) => {
  m.branch([x, y - 0.1, z], [x, y + size, z], 0.05, 0.03, '#59402a');
  m.crown(x, y + size, z, size, color);
};
/** The planted island in front of the house: striped kerb, low brick planter, grass and shrubs. */
export function island() {
  const m = villageMesh(true);
  const { half, corner } = mayaluIsland;
  const kerb = chamfered(half, corner);
  slab(m, kerb.map(([x, z]) => [x * 0.98, z * 0.98]), 0, 0.17, '#aaa08f');
  for (const [i, p] of kerb.entries()) stripedKerb(m, p, kerb[(i + 1) % 8], 0.24, [yellow, black]);
  const wall = chamfered(half - 0.55, corner - 0.85);
  slab(m, wall, 0.17, 0.72, brick);
  for (const y of [0.3, 0.44, 0.58]) {
    const course = chamfered(half - 0.54, corner - 0.835);
    for (const [i, [x, z]] of course.entries()) {
      const [u, v] = course[(i + 1) % 8];
      face(m, [[x, y, z], [u, y, v], [u, y + 0.018, v], [x, y + 0.018, z]], [x + u, 0, z + v], '#c08565');
    }
  }
  slab(m, chamfered(half - 0.5, corner - 0.8), 0.72, 0.8, '#d9c3a2');
  slab(m, chamfered(half - 0.85, corner - 1.2), 0.8, 0.84, soil);
  const inner = half - 1.25;
  for (let i = 0; i < 28; i++) {
    const a = i * 2.4,
      r = inner * Math.sqrt((i + 3) / 31);
    const [x, z] = [r * Math.cos(a), r * Math.sin(a)];
    if (i % 4 === 3) {
      grow(x, 0.86, z, m, ['#3f7a3a', '#5b8f3b', '#2f6636'][i % 3], 0.36);
      m.crown(x + 0.1, 1.4, z, 0.13, i % 8 === 3 ? '#e8577a' : '#ffb52e');
    } else grow(x, 0.84, z, m, ['#6d9a3d', '#4c8139', '#87a94b'][i % 3], 0.26 + (i % 3) * 0.07);
  }
  // A young tree in the middle with long drooping leaves.
  m.branch([0, 0.8, 0], [0.08, 2.3, 0], 0.13, 0.09, '#6d5138');
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      up = 0.5 + 0.35 * (i % 3);
    const leaf = (r: number, y: number, d: number): V => [0.08 + r * Math.cos(a + d), y, r * Math.sin(a + d)];
    for (const s of sides)
      m.quad(leaf(0, 2.3, 0), leaf(0.75, 2.4 + up, s * 0.25), leaf(1.5, 2.1 + up * 0.8, 0), leaf(0.75, 2.52 + up, 0), s > 0 ? '#3b7d3c' : '#5c9640');
  }
  return m.vertices();
}
/** The wedge where the Jamal road divides, kerbed like the island. The point is at 0, 0. */
export function forkKerb() {
  const m = villageMesh(true);
  const { length, half } = fork;
  const points: [number, number][] = [[0.5, 0], [-length - 0.35, half + 0.45], [-length - 0.35, -half - 0.45]];
  for (const [i, p] of points.entries()) stripedKerb(m, p, points[(i + 1) % 3], 0.24, [yellow, black]);
  return m.vertices();
}
/** The long two-storey brick house that divides the road: a rusty tin roof, red below, white shutters. */
export function brickHouse() {
  const m = villageMesh(true);
  const wall = '#a9694a',
    mortar = '#8f5a41',
    red = '#8e2f2b',
    tin = '#93432f';
  m.box(0, 0, -6, 44, 7.31, 12, wall);
  // Brick courses and shuttered bays on the front and both ends.
  const wallOf = (width: number, bays: number, at: (u: number, y: number, d: number) => V) => {
    const block = (u: number, y: number, w: number, h: number, d: number, c: string) => {
      const [l, r, t] = [u - w / 2, u + w / 2, y + h];
      const from = at(0, 0, 0),
        along = (p: V): V => [p[0] - from[0], p[1] - from[1], p[2] - from[2]];
      face(m, [at(l, y, d), at(r, y, d), at(r, t, d), at(l, t, d)], along(at(0, 0, 1)), c);
      face(m, [at(l, t, d), at(r, t, d), at(r, t, 0), at(l, t, 0)], up, c);
      for (const [e, side] of [[l, -1], [r, 1]])
        face(m, [at(e, y, 0), at(e, y, d), at(e, t, d), at(e, t, 0)], along(at(side, 0, 0)), c);
    };
    const bay = width / bays;
    // Brickwork: faint courses, with single bricks a shade lighter or darker.
    for (let i = 0; i < 17; i++) block(0, 3.56 + i * 0.22, width, 0.018, 0.012, mortar);
    for (let i = 0; i < width * 7; i++) {
      const row = (i * 5) % 17;
      const along = ((i * 0.618034) % 1) * (width - 0.6) - width / 2 + 0.3;
      block(along, 3.58 + row * 0.22, 0.42, 0.198, 0.016, ['#b87a58', '#94563c', '#b06c4a', '#83492f'][i % 4]);
    }
    for (let i = 0; i < bays; i++) {
      const u = (i - (bays - 1) / 2) * bay;
      block(u, 0, bay, 3.05, 0.16, red);
      block(u, 0.1, bay * 0.66, 2.55, 0.24, white);
      for (let k = 0; k < 6; k++) block(u, 0.42 + k * 0.38, bay * 0.66, 0.03, 0.26, '#cfc9bb');
      block(u, 0.1, 0.05, 2.55, 0.27, '#b9b3a6');
      block(u, 4.02, 1.32, 2.36, 0.1, '#74432f');
      block(u, 4.14, 1.08, 2.1, 0.14, '#2e2a2b');
      for (const s of sides) block(u + s * 0.27, 4.14, 0.06, 2.1, 0.17, '#74432f');
      block(u, 5.2, 1.08, 0.06, 0.17, '#74432f');
      block(u, 3.92, 1.5, 0.1, 0.22, '#d8b795');
    }
    // A white band with short dark brackets between the floors.
    block(0, 3.05, width, 0.2, 0.42, '#efe4d2');
    block(0, 3.25, width, 0.12, 0.3, '#3a3230');
    for (let i = 0; i < width / 1.1; i++) block(-width / 2 + 0.55 + i * 1.1, 2.86, 0.14, 0.19, 0.38, '#3a3230');
  };
  wallOf(44, 12, (u, y, d) => [u, y, d]);
  wallOf(12, 3, (u, y, d) => [22 + d, y, -6 - u]);
  wallOf(12, 3, (u, y, d) => [-22 - d, y, -6 + u]);
  // Corrugated tin, rusted in streaks, over a dark eave.
  m.box(0, 7.18, -6, 45.5, 0.13, 13.7, '#4b3029');
  const slope = (u: number, s: number, t: number): V => [u * (1 - t) + u * 0.75 * t, 7.32 + 2.3 * t, -6 + 7 * s * (1 - t)];
  for (const s of sides) {
    for (let i = 0; i < 76; i++) {
      const [a, b] = [-22.8 + i * 0.6, -22.2 + i * 0.6];
      const c = i % 2 ? [tin, '#a24d34', '#85402f'][(i * 7) % 3] : '#7a3a2b';
      face(m, [slope(a, s, 0), slope(b, s, 0), slope(b, s, 1), slope(a, s, 1)], up, c);
    }
    face(m, [[22.8 * s, 7.32, -13], [22.8 * s, 7.32, 1], [17.1 * s, 9.62, -6], [17.1 * s, 9.62, -6]], up, '#85402f');
  }
  m.box(0, 9.56, -6, 34.4, 0.14, 0.34, '#6b3226');
  return m.vertices();
}

/** The police post, its round kerb and the painted turning circle. The middle is at 0, 0. */
export function policeCircle() {
  const m = villageMesh(true);
  const ring = (r: number, i: number, n: number, y: number): V => [
    r * Math.cos((i * 2 * Math.PI) / n),
    y,
    r * Math.sin((i * 2 * Math.PI) / n),
  ];
  const band = (r0: number, r1: number, y0: number, y1: number, color: (i: number) => string, n = 32) => {
    for (let i = 0; i < n; i++)
      face(m, [ring(r0, i, n, y0), ring(r0, i + 1, n, y0), ring(r1, i + 1, n, y1), ring(r1, i, n, y1)], y0 === y1 ? up : ring(1, i + 0.5, n, 0), color(i));
  };
  // Raised round kerb in black and white, then a yellow line and dashes on the road.
  const { kerb } = policePost;
  band(kerb, kerb, 0, 0.2, (i) => (i % 2 ? white : black), 24);
  band(kerb, kerb - 0.3, 0.2, 0.2, (i) => (i % 2 ? white : black), 24);
  band(kerb - 0.3, 0, 0.19, 0.19, () => '#b9b2a5');
  band(kerb + 0.55, kerb + 0.4, paint, paint, () => '#ffce5c', 40);
  band(8.2, 8.05, paint, paint, (i) => (i % 2 ? white : '#514e58'), 40);
  for (const a of [-0.5, 0.75, 2.4, 3.65]) {
    // Clockwise seen from above, the way traffic goes round when it keeps left.
    arrow(m, 5.2 * Math.cos(a), 5.2 * Math.sin(a), -a);
  }
  // White drum with blue bands.
  const drum = 0.78;
  for (const [y, h, r, c] of [
    [0.19, 0.12, 0.98, '#8d929a'],
    [0.31, 0.2, drum, '#1d58a8'],
    [0.51, 0.34, drum, white],
    [0.85, 0.2, drum, '#1d58a8'],
    [1.05, 0.08, drum + 0.06, white],
  ] as const) {
    band(r, r, y, y + h, () => c, 24);
    band(r, 0, y + h, y + h, () => c, 24);
  }
  // Slim posts carry the notice box, with a solar panel over it.
  for (const x of sides) for (const z of sides) m.box(x * 0.5, 1.1, z * 0.5, 0.075, 1.72, 0.075, white);
  m.box(0, 2.78, 0, 1.5, 0.1, 1.3, white);
  m.box(0, 2.88, 0, 1.7, 1.12, 0.62, '#1b3f86');
  m.box(0, 4, 0, 1.78, 0.07, 0.7, white);
  for (const s of sides) {
    // Letters face the avenue on one side and the palace on the other.
    const turned: VillageMesh = s > 0 ? m : { ...m, quad: (a, b, c, d, color) => m.quad(flip(a), flip(b), flip(c), flip(d), color) };
    for (const y of [2.93, 3.92]) turned.quad([-0.8, y, 0.316], [0.8, y, 0.316], [0.8, y + 0.03, 0.316], [-0.8, y + 0.03, 0.316], '#ffd75e');
    label(turned, 'ट्राफिक प्रहरी', 0, 3.52, 0.318, 0.3, '#ffffff');
    letters(turned, 'TRAFFIC POLICE', 3.29, 0.318, 0.112, '#ffe89a');
    letters(turned, 'KEEP LEFT', 3.04, 0.318, 0.13, '#ffffff');
  }
  m.branch([0, 4.05, 0], [0, 4.62, 0], 0.05, 0.05, '#b8bcc2');
  const panel = (x: number, t: number, d: number): V => [x, 4.55 + t * 0.3 + d, t * 0.52];
  face(m, [panel(-0.7, -1, 0), panel(-0.7, 1, 0), panel(0.7, 1, 0), panel(0.7, -1, 0)], up, '#223a66');
  face(m, [panel(-0.7, -1, -0.05), panel(-0.7, 1, -0.05), panel(0.7, 1, -0.05), panel(0.7, -1, -0.05)], [0, -1, 0], '#c9ced4');
  for (let i = -2; i <= 2; i++) face(m, [panel(i * 0.27 - 0.012, -1, 0.006), panel(i * 0.27 - 0.012, 1, 0.006), panel(i * 0.27 + 0.012, 1, 0.006), panel(i * 0.27 + 0.012, -1, 0.006)], up, '#9db4d8');
  return m.vertices();
}
const flip = ([x, y, z]: V): V => [-x, y, -z];

/** Two rows of turquoise flag poles on white plinths, either side of the palace gate. `z` 0 is their line. */
export function palaceFlags() {
  const m = villageMesh(true);
  const { middle, half, count } = flags;
  for (const s of sides) {
    m.box(s * middle, 0, 0, half * 2, 0.42, 0.8, white, '#e6e0d2');
    for (let i = 0; i < count; i++) {
      const x = s * (middle + ((i - (count - 1) / 2) * (half - 0.4) * 2) / (count - 1));
      m.box(x, 0.42, 0, 0.36, 0.22, 0.36, '#ece6d8');
      m.branch([x, 0.6, 0], [x, 5.4, 0], 0.062, 0.05, '#62d2ca');
      m.crown(x, 5.46, 0, 0.1, '#f2d27a');
    }
  }
  return m.vertices();
}
