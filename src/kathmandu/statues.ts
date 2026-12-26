import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { tau } from './hill';

const gold = '#ffbd38',
  ochre = '#d78020',
  robe = '#d43e23',
  hair = '#1f3254';

export function buddha() {
  const m = villageMesh();
  function oval(x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
    const at = (i: number, j: number): V => {
      const a = (i * tau) / 20,
        b = ((j - 5) * Math.PI) / 10;
      return [x + w * Math.cos(b) * Math.sin(a), y + h * Math.sin(b), z + d * Math.cos(b) * Math.cos(a)];
    };
    for (let j = 0; j < 10; j++)
      for (let i = 0; i < 20; i++) m.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), color);
  }
  m.box(0, 0, 0, 3.45, 0.41, 2.2, '#685248');
  m.box(0, 0.41, 0, 3.2, 0.14, 2, '#335488');
  m.box(0, 0.55, -0.65, 3, 2.05, 0.4, '#fff6de');
  oval(0, 2.55, -0.65, 1.5, 1.7, 0.21, '#fff6de');
  oval(0, 2.17, -0.5, 1.3, 1.66, 0.24, '#347ab5');
  m.branch([0, 4.1, -0.65], [0, 4.7, -0.65], 0.24, 0.01, ochre);
  oval(0, 0.85, 0, 1.23, 0.33, 0.79, robe);
  for (const s of [-1, 1]) {
    oval(0.79 * s, 0.82, 0.46, 0.55, 0.25, 0.39, robe);
    m.branch([s * 0.87, 0.83, 0.55], [-0.45 * s, 1.04, 0.73], 0.213, 0.14, s > 0 ? '#ee542d' : robe);
    oval(-0.53 * s, 1.06, 0.74, 0.225, 0.099, 0.132, gold);
  }
  oval(0, 1.62, 0, 0.695, 0.89, 0.45, gold);
  oval(0, 1.35, 0, 0.66, 0.49, 0.48, robe);
  m.branch([0.52, 2.26, 0.17], [-0.47, 1.23, 0.34], 0.26, 0.18, robe);
  m.branch([0.57, 2.18, 0.025], [0.94, 1.45, 0.3], 0.211, 0.158, robe);
  m.branch([0.94, 1.45, 0.3], [0.32, 1.21, 0.66], 0.16, 0.12, robe);
  oval(0.125, 1.21, 0.695, 0.249, 0.094, 0.141, gold);
  m.branch([-0.54, 2.14, 0], [-0.78, 1.45, 0.39], 0.187, 0.145, gold);
  m.branch([-0.78, 1.45, 0.39], [-0.86, 0.99, 0.85], 0.146, 0.111, gold);
  oval(-0.86, 0.91, 0.869, 0.143, 0.183, 0.13, gold);
  for (let i = 0; i < 4; i++)
    m.branch([-0.97 + i * 0.069, 0.91, 0.96], [-0.97 + i * 0.069, 0.61, 0.99], 0.037, 0.028, gold);
  oval(0, 2.78, 0, 0.52, 0.64, 0.49, gold);
  oval(0, 3.19, -0.03, 0.54, 0.36, 0.485, hair);
  oval(0, 3.57, -0.06, 0.234, 0.215, 0.23, hair);
  m.crown(0, 3.78, -0.06, 0.084, gold);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 11; j++) {
      const a = (j - 5) * 0.28;
      m.crown((0.486 - 0.03 * i) * Math.sin(a), 3.14 + 0.11 * i, (0.44 - 0.026 * i) * Math.cos(a), 0.084, hair);
    }
  for (const s of [-1, 1]) {
    oval(0.513 * s, 2.65, -0.02, 0.09, 0.301, 0.101, gold);
    for (let i = 0; i < 8; i++) {
      const at = (t: number, dy: number): V => [
        s * (0.09 + 0.27 * t),
        2.77 + dy - 0.041 * Math.sin(t * Math.PI) + 0.04 * t,
        0.49 - 0.145 * t,
      ];
      for (const y of [0, 0.117]) m.branch(at(i / 8, y), at((i + 1) / 8, y), 0.014, 0.013, '#492827');
    }
    m.branch([0, 2.47, 0.46], [s * 0.116, 2.49, 0.428], 0.021, 0.006, '#9d3222');
  }
  m.crown(0, 2.958, 0.467, 0.031, robe);
  m.branch([0, 2.79, 0.458], [0, 2.598, 0.486], 0.021, 0.067, ochre);
  return m.vertices();
}

export function vajra(m: VillageMesh, z: number) {
  m.box(0, 0, z, 5.1, 0.41, 1.79, '#766155', '#b9a182');
  m.box(0, 0.41, z, 4.8, 0.16, 1.55, '#a33b23', '#f3b44c');
  for (const s of [-1, 1]) {
    m.branch([0, 1.16, z], [s * 2.46, 1.16, z], 0.21, 0.054, gold);
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      const point = (f: number): V => [
        s * (0.68 + f * 1.71),
        1.16 + 0.538 * Math.sin(f * Math.PI) * Math.sin(a),
        z + 0.538 * Math.sin(f * Math.PI) * Math.cos(a),
      ];
      for (let j = 0; j < 8; j++) m.branch(point(j / 8), point((j + 1) / 8), 0.076, 0.072, gold);
    }
    for (const x of [0.39, 0.58, 0.78])
      m.branch([x * s, 1.16, z], [(x + 0.105) * s, 1.16, z], 0.369, 0.34, x === 0.58 ? ochre : gold);
  }
  m.crown(0, 1.16, z, 0.441, gold);
}

export function macaque() {
  const m = villageMesh(true);
  const fur = '#925e40',
    face = '#e5a16f',
    dark = '#402629';
  m.crown(0, 0.27, 0, 0.29, fur);
  m.branch([0, 0.18, 0], [0, 0.64, 0.12], 0.196, 0.16, fur);
  m.crown(0, 0.69, 0.14, 0.23, fur);
  m.crown(0, 0.68, 0.268, 0.164, face);
  m.crown(0, 0.609, 0.353, 0.098, '#c67857');
  for (const side of [-1, 1]) {
    m.crown(side * 0.194, 0.68, 0.15, 0.072, face);
    m.crown(side * 0.066, 0.704, 0.401, 0.029, dark);
    m.branch([side * 0.148, 0.49, 0.114], [side * 0.174, 0.1, 0.335], 0.073, 0.045, fur);
    m.crown(side * 0.176, 0.072, 0.37, 0.064, dark);
    m.crown(side * 0.188, 0.135, 0.05, 0.158, fur);
    m.branch([side * 0.212, 0.127, 0.13], [side * 0.248, 0.054, 0.26], 0.07, 0.045, dark);
  }
  const tail: V[] = [
    [0, 0.21, -0.14],
    [0.2, 0.19, -0.4],
    [0.48, 0.21, -0.38],
    [0.64, 0.29, -0.21],
    [0.65, 0.42, -0.115],
  ];
  for (let i = 1; i < tail.length; i++) m.branch(tail[i - 1], tail[i], 0.047, 0.04, fur);
  return m.vertices();
}
