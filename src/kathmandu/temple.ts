import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { tau, wheels, wheelRadius } from './hill';

const gold = '#efab32',
  shine = '#ffdb72',
  brass = '#a45821',
  red = '#9f3022';
const ink = '#282035',
  white = '#fffcf0';
export const polar = (a: number, y: number, r: number): V => [Math.sin(a) * r, y, Math.cos(a) * r];

// A profile revolved around the vertical axis. Each course carries its own finish.
function lathe(m: VillageMesh, y: number, radius: number, rings: [number, number, string][], sides = 48) {
  for (const [height, r, color] of rings) {
    for (let i = 0; i < sides; i++) {
      const a = (i * tau) / sides,
        b = ((i + 1) * tau) / sides;
      m.quad(polar(a, y, radius), polar(b, y, radius), polar(b, height, r), polar(a, height, r), color);
    }
    radius = r;
    y = height;
  }
}

export function flags(m: VillageMesh, start: V, end: V, count: number, sag: number) {
  const colors = ['#265ab6', '#fff9dd', '#e44032', '#138965', '#ffc52f'];
  const at = (f: number, drop = 0): V => [
    start[0] + (end[0] - start[0]) * f + drop * 0.14,
    start[1] + (end[1] - start[1]) * f - sag * 4 * f * (1 - f) - drop,
    start[2] + (end[2] - start[2]) * f + drop * 0.29,
  ];
  for (let i = 0; i < count; i++) {
    const a = i / count,
      b = (i + 0.86) / count;
    const d = 0.43 + 0.06 * Math.sin(i * 4);
    m.quad(at(a), at((i + 1) / count), at((i + 1) / count, 0.026), at(a, 0.026), ink);
    m.quad(at(a), at(b), at(b, d * 0.91), at(a, d), colors[i % 5]);
  }
}

function face(m: VillageMesh, angle: number) {
  const point = (x: number, y: number, d = 0): V => [
    Math.cos(angle) * x + Math.sin(angle) * (2.52 + d),
    y,
    Math.cos(angle) * (2.52 + d) - Math.sin(angle) * x,
  ];
  function disk(x: number, y: number, r: number, color: string, depth: number) {
    for (let i = 0; i < 20; i++) {
      const p = (a: number) => point(x + r * Math.sin(a), y + r * Math.cos(a), depth);
      m.tri(point(x, y, depth), p((i * tau) / 20), p(((i + 1) * tau) / 20), color);
    }
  }
  // Paint the eyebrows, almond-shaped eyes and the curled numeral on all four faces.
  for (const side of [-1, 1]) {
    function edge(t: number, h: number, depth: number) {
      return point(side * (0.1 + 1.99 * t), 11.72 + 0.18 * t + Math.sin(Math.PI * t) * h, depth);
    }
    for (let i = 0; i < 24; i++) {
      const a = i / 24,
        b = (i + 1) / 24;
      for (const [hi, lo, d, c] of [
        [0.39, -0.36, 0, ink],
        [0.255, -0.21, 0.018, white],
        [0.86, 0.62, 0.02, ink],
      ] as const)
        m.quad(edge(a, hi, d), edge(b, hi, d), edge(b, lo, d), edge(a, lo, d), c);
    }
    disk(side * 0.96, 11.87, 0.258, ink, 0.04);
    disk(side * 0.96, 11.87, 0.17, '#743821', 0.052);
    disk(side * 0.96, 11.87, 0.127, ink, 0.065);
    disk(side * 0.9, 11.94, 0.046, white, 0.08);
    m.tri(point(0, 13.6), point(2.36 * side, 13.6), point(0, 15.65), brass);
    m.tri(point(0, 13.64, 0.025), point(2.12 * side, 13.64, 0.025), point(0, 15.46, 0.025), gold);
    m.branch(point(2.28 * side, 13.62, 0.08), point(0, 15.66, 0.08), 0.09, 0.065, shine);
    for (let i = 1; i <= 6; i++) disk(side * i * 0.273, 13.89, 0.084, brass, 0.055);
  }
  disk(0, 12.84, 0.16, red, 0.05);
  disk(0, 14.47, 0.39, brass, 0.06);
  disk(0, 14.47, 0.285, shine, 0.075);
  const curl: V[] = [];
  for (let i = 0; i <= 34; i++) {
    const a = i * 0.21,
      r = 0.045 + i * 0.009;
    curl.push(point(Math.cos(a) * r, 11.28 + Math.sin(a) * r, 0.08));
  }
  curl.push(point(-0.12, 10.51, 0.08), point(0.02, 9.98, 0.08));
  for (let i = 1; i < curl.length; i++) m.branch(curl[i - 1], curl[i], 0.066, 0.065, ink);
}

export function stupa() {
  const m = villageMesh(true);
  lathe(m, 0, 10.36, [
    [0.32, 10.36, '#665754'],
    [0.44, 10.1, white],
    [1.7, 10.1, '#e5ddd1'],
    [1.83, 9.96, white],
  ]);
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 36,
      b = ((i + 1) * Math.PI) / 36;
    lathe(
      m,
      1.83 + 7.86 * Math.sin(a),
      9.96 * Math.cos(a),
      [[1.83 + 7.86 * Math.sin(b), 9.96 * Math.cos(b), white]],
      72,
    );
  }
  m.box(0, 9.12, 0, 5, 4.5, 5, gold);
  for (const y of [9.32, 9.64, 13.14, 13.46]) {
    m.box(0, y, 0, 5.3, 0.12, 5.3, brass);
    m.box(0, y + 0.12, 0, 5.5, 0.11, 5.5, shine);
  }
  m.box(0, 13.03, 0, 5.06, 0.18, 5.06, red);
  for (let i = 0; i < 4; i++) face(m, (i * Math.PI) / 2);
  for (let i = 0; i < 13; i++) {
    const y = 13.6 + i * 0.61,
      r = 2.6 - i * 0.16;
    lathe(m, y, r, [
      [y + 0.14, r + 0.095, shine],
      [y + 0.21, r, gold],
      [y + 0.59, r - 0.18, '#633822'],
      [y + 0.61, r - 0.16, brass],
    ]);
  }
  lathe(m, 21.53, 0.68, [
    [21.9, 0.79, gold],
    [22.04, 1.23, shine],
    [22.27, 1.24, brass],
    [22.84, 0.36, gold],
    [23, 0.3, shine],
    [23.6, 0.05, gold],
    [23.7, 0, shine],
  ]);
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16;
    m.branch(polar(a, 22, 1.15), polar(a, 21.55, 1.15), 0.018, 0.018, gold);
    m.crown(...polar(a, 21.52, 1.15), 0.068, shine);
    if (i % 2 === 0) m.branch(polar(a, 13.74, 2.72), polar(a, 21.6, 0.77), 0.04, 0.025, gold);
  }
  for (const w of wheels) {
    const a = w.angle,
      b = a + tau / wheels.length;
    for (const [y, h, color] of [
      [0.04, 0.34, '#594844'],
      [0.38, 0.055, shine],
      [1.48, 0.12, '#663622'],
      [1.6, 0.065, gold],
    ] as const) {
      const r = wheelRadius + 0.29;
      m.quad(polar(a, y, r), polar(b, y, r), polar(b, y + h, r), polar(a, y + h, r), color);
      m.quad(polar(a, y + h, r), polar(b, y + h, r), polar(b, y + h, 10), polar(a, y + h, 10), color);
    }
    m.box(...polar((a + b) / 2, 0.38, wheelRadius), 0.069, 1.19, 0.069, '#59372e');
  }
  return m.vertices();
}

export function prayerWheel() {
  const m = villageMesh(true);
  lathe(
    m,
    0.4,
    0.042,
    [
      [0.52, 0.042, ink],
      [0.58, 0.263, shine],
      [0.65, 0.263, brass],
      [0.7, 0.274, gold],
      [0.74, 0.255, brass],
      [1.17, 0.255, '#d08328'],
      [1.21, 0.276, shine],
      [1.28, 0.26, brass],
      [1.32, 0.27, gold],
      [1.39, 0.05, shine],
      [1.49, 0.05, ink],
    ],
    16,
  );
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6;
    m.quad(
      polar(a, 0.77, 0.27),
      polar(a + 0.36, 0.95, 0.27),
      polar(a, 1.14, 0.27),
      polar(a - 0.36, 0.95, 0.27),
      i === 0 ? red : shine,
    );
    m.crown(...polar(a, 0.95, 0.276), 0.046, '#643721');
  }
  return m.vertices();
}

export function chaitya() {
  const m = villageMesh(true);
  m.box(0, 0, 0, 1.6, 0.23, 1.6, '#625962');
  m.box(0, 0.23, 0, 1.38, 0.16, 1.38, '#86796e');
  lathe(
    m,
    0.39,
    0.66,
    [
      [0.5, 0.6, brass],
      [0.56, 0.64, gold],
      [1.12, 0.46, '#74625c'],
      [1.18, 0.62, gold],
      [1.3, 0.63, brass],
      [1.55, 0.46, gold],
      [1.67, 0.26, shine],
      [2.39, 0.065, brass],
      [2.64, 0, shine],
    ],
    12,
  );
  for (let i = 0; i < 5; i++)
    lathe(m, 1.68 + i * 0.13, 0.29 - i * 0.04, [[1.74 + i * 0.13, 0.29 - i * 0.04, gold]], 12);
  return m.vertices();
}
