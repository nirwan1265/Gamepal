import { villageMesh, type V } from '../lounge/mesh';
import { lathe, polar } from './temple';
import { tau } from './hill';

const gold = '#ffbd38',
  ochre = '#d78020';

export function vajra() {
  const m = villageMesh(true);
  lathe(m, 0, 1.33, [
    [0.08, 1.33, '#7f776a'],
    [0.12, 1.193, '#b4a793'],
    [0.185, 1.21, '#385d53'],
    [0.645, 1.21, '#1d5054'],
    [0.68, 1.245, '#69a184'],
    [0.71, 1.24, '#592c24'],
    [0.854, 1.382, '#b6482b'],
    [0.94, 1.365, '#843423'],
    [0.998, 1.272, '#ba8056'],
    [1.044, 1.162, '#8c4c29'],
    [1.105, 1.155, ochre],
    [1.172, 1.064, gold],
    [1.172, 0, '#ffdb62'],
  ]);
  for (let j = 0; j < 72; j++) {
    const a = (j * tau) / 72;
    m.quad(
      polar(a, 0.72, 1.262),
      polar(a + 0.062, 0.72, 1.262),
      polar(a + 0.074, 0.858, 1.392),
      polar(a + 0.04, 0.914, 1.388),
      '#dc6540',
    );
    m.quad(
      polar(a, 1.052, 1.169),
      polar(a + 0.043, 1.052, 1.169),
      polar(a + 0.041, 1.17, 1.076),
      polar(a, 1.17, 1.076),
      '#ffd963',
    );
    if (j % 4) continue;
    const tint = j % 8 ? '#deb470' : '#7ab894';
    const pt = (u: number, y: number) => polar(a + u, y, 1.212);
    m.branch(pt(-0.095, 0.382), pt(0.048, 0.382), 0.064, 0.073, tint);
    m.branch(pt(0.045, 0.385), pt(0.087, 0.491), 0.054, 0.043, tint);
    m.crown(...pt(0.109, 0.49), 0.064, tint);
    for (const x of [-0.079, 0.047]) m.branch(pt(x, 0.365), pt(x - 0.013, 0.229), 0.029, 0.018, tint);
    m.branch(pt(-0.082, 0.375), pt(-0.143, 0.466), 0.024, 0.011, tint);
  }
  for (const s of [-1, 1]) {
    const at = (x: number): V => [s * x, 1.722, 0];
    m.branch(at(0), at(0.657), 0.129, 0.163, ochre);
    m.branch(at(0.61), at(1.864), 0.199, 0.012, gold);
    for (let j = 0; j < 6; j++) {
      const a = ((j + 0.5) * tau) / 6;
      const tip = (v: number): V => {
        const r = 0.565 * Math.sin(Math.PI * v) ** 0.72;
        return [s * (0.466 + 1.365 * v), 1.722 + r * Math.sin(a), r * Math.cos(a)];
      };
      for (let i = 0; i < 10; i++)
        m.branch(
          tip(i / 10),
          tip((i + 1) / 10),
          0.082 - i * 0.0054,
          0.081 - i * 0.0054,
          j % 2 ? gold : '#ffd34c',
        );
      m.crown(...tip(0.3), 0.094, gold);
    }
    for (const x of [0.194, 0.299, 0.428, 0.508])
      m.branch(at(x), at(x + 0.089), x * 0.521, 0.09 + x * 0.444, x === 0.428 ? ochre : gold);
  }
  m.crown(0, 1.722, 0, 0.241, '#ffdc62');
  return m.vertices();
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
