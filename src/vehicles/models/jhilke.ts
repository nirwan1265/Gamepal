// Gaida Jhilke: a broad-shouldered street motorbike in deep blue with orange feathers. Big tank
// with folded side panels, slim angry lamp, blue wheels, fat back tyre and a short, stubby silencer.
import type { V } from '../../lounge/mesh';
import { motorBar, motorEngine, motorFrame, motorWheel, numberPlate, panel, screen } from './motorbike';
import { axisAt, curve, hubs, joints, onBody, shine, workshop, type Slice } from './parts';

const blue = '#2545cf',
  deep = '#18308f',
  orange = '#ff8a2b',
  black = '#17171c',
  satin = '#26262c',
  silver = '#d3d7dc',
  amber = '#ff9a26';

export function jhilkeMesh() {
  const w = workshop();
  const { tube, body, box, stripe, guard, word, moving, tri } = w;
  for (const front of [true, false]) motorWheel(w, front, { half: front ? 0.044 : 0.06, rim: blue, rimShine: shine.paint, spoke: blue, ridge: deep, spokes: 5 });
  motorFrame(w);
  motorEngine(w, { case: '#3a3b42', fin: '#858992', cover: '#c98a3c' });

  // One shock in the middle, with an orange spring.
  const foot: V = [0, 0.36, -0.17],
    top: V = [0, 0.62, -0.09];
  tube([foot, top], 0.012, silver, shine.metal);
  tube(Array.from({ length: 61 }, (_, i): V => [0.032 * Math.cos(i * 0.785), foot[1] + 0.04 + (i / 60) * 0.18, -0.158 + (i / 60) * 0.055 + 0.032 * Math.sin(i * 0.785)]), 0.0075, orange, shine.paint, 6);

  // Short fat silencer under the right side.
  tube(curve([[-0.03, 0.53, 0.235], [-0.04, 0.48, 0.3], [-0.055, 0.36, 0.312], [-0.075, 0.262, 0.25], [-0.105, 0.236, 0.1], [-0.128, 0.25, -0.08]]), 0.02, '#6f665f', shine.metal, 12);
  tube(curve([[-0.128, 0.25, -0.07], [-0.145, 0.285, -0.16], [-0.162, 0.335, -0.3], [-0.172, 0.372, -0.44], [-0.174, 0.38, -0.47]]), [0.022, 0.046, 0.062, 0.064, 0.05], satin, shine.metal, 20);
  tube([[-0.174, 0.381, -0.471], [-0.176, 0.386, -0.49]], [0.036, 0.03], silver, shine.metal, 16);
  tube([[-0.176, 0.386, -0.491], [-0.176, 0.3865, -0.493]], 0.02, '#050507', shine.rubber, 12);
  for (const z of [-0.2, -0.28, -0.36]) tube([[-0.21, 0.32 - z * 0.05, z], [-0.226, 0.355 - z * 0.05, z - 0.045]], 0.006, silver, shine.metal, 6);

  // Tank: wide at the front, cut in for the knees.
  const tank: Slice[] = [
    { z: -0.05, y: 0.745, w: 0.075, up: 0.045, down: 0.06 },
    { z: 0.03, y: 0.758, w: 0.098, up: 0.075, down: 0.085 },
    { z: 0.13, y: 0.778, w: 0.146, up: 0.108, down: 0.1 },
    { z: 0.24, y: 0.785, w: 0.168, up: 0.118, down: 0.105 },
    { z: 0.33, y: 0.775, w: 0.142, up: 0.095, down: 0.1 },
    { z: 0.385, y: 0.765, w: 0.085, up: 0.05, down: 0.06 },
  ];
  const skin = body(tank, blue, shine.paint, 30, 5);
  tube([[0, 0.89, 0.17], [0, 0.906, 0.17]], 0.033, satin, shine.metal, 18);
  tube([[0, 0.906, 0.17], [0, 0.91, 0.17]], 0.019, silver, shine.metal, 14);
  for (const m of [0, 1]) {
    const side = (a: number) => (m ? 0.5 - a : a);
    // Three feathers sweeping back from the front.
    for (const [k, c] of [orange, silver, orange].entries())
      stripe(skin, [[0.33 - k * 0.02, side(0.13 - k * 0.03), 0.001], [0.24 - k * 0.02, side(0.115 - k * 0.035), 0.012], [0.14 - k * 0.015, side(0.085 - k * 0.034), 0.009], [0.05, side(0.05 - k * 0.03), 0.001]], c);
    const s = m ? -1 : 1;
    word('GAIDA', 0.036, '#f4f5f7', (u, v) => onBody(skin, 0.175 - u * s, side(-0.055 + v * 1.05), 0.004));
  }
  // Folded panels beside the radiator, and the radiator itself.
  panel(w, [[0.1, 0.7], [0.2, 0.735], [0.4, 0.72], [0.5, 0.65], [0.38, 0.535], [0.2, 0.59]], [0.3, 0.665], 0.136, 0.04, black);
  panel(w, [[0.17, 0.715], [0.4, 0.715], [0.475, 0.655], [0.31, 0.64]], [0.33, 0.69], 0.158, 0.028, blue);
  panel(w, [[0.31, 0.628], [0.45, 0.643], [0.385, 0.56]], [0.385, 0.615], 0.158, 0.014, orange);
  box(0, 0.44, 0.335, 0.2, 0.17, 0.03, satin, shine.metal);
  for (let i = 0; i < 8; i++) box(0, 0.452 + i * 0.019, 0.352, 0.18, 0.005, 0.004, '#7b7e86', shine.metal);
  // Cowl under the engine.
  const cowl = body(
    [
      { z: -0.1, y: 0.235, w: 0.05, up: 0.02, down: 0.025 },
      { z: 0.02, y: 0.232, w: 0.092, up: 0.045, down: 0.052 },
      { z: 0.18, y: 0.25, w: 0.1, up: 0.07, down: 0.062 },
      { z: 0.3, y: 0.3, w: 0.066, up: 0.06, down: 0.045 },
      { z: 0.33, y: 0.325, w: 0.03, up: 0.03, down: 0.025 },
    ],
    blue, shine.paint, 20,
  );
  for (const m of [0, 1]) stripe(cowl, [[-0.04, m ? 0.5 : 0, 0.004], [0.1, m ? 0.49 : 0.01, 0.022], [0.26, m ? 0.47 : 0.03, 0.004]], orange);

  // Side panels, two-step seat and a tail that points up.
  panel(w, [[-0.26, 0.64], [-0.22, 0.73], [-0.02, 0.71], [0.04, 0.66], [-0.05, 0.56], [-0.2, 0.55]], [-0.09, 0.66], 0.09, 0.026, satin);
  for (const s of [-1, 1]) word('JHILKE', 0.028, orange, (u, v) => [s * 0.1175, 0.622 + v, -0.09 - u * s]);
  const tail: Slice[] = [
    { z: -0.22, y: 0.715, w: 0.1, up: 0.04, down: 0.06 },
    { z: -0.38, y: 0.75, w: 0.102, up: 0.036, down: 0.055 },
    { z: -0.54, y: 0.795, w: 0.082, up: 0.03, down: 0.042 },
    { z: -0.68, y: 0.835, w: 0.05, up: 0.018, down: 0.026 },
    { z: -0.73, y: 0.848, w: 0.026, up: 0.01, down: 0.012 },
  ];
  const tailSkin = body(tail, blue, shine.paint, 20);
  for (const m of [0, 1]) stripe(tailSkin, [[-0.27, m ? 0.5 : 0, 0.002], [-0.4, m ? 0.49 : 0.01, 0.018], [-0.55, m ? 0.48 : 0.02, 0.012], [-0.68, m ? 0.47 : 0.03, 0.002]], orange);
  body(
    [
      { z: 0.0, y: 0.775, w: 0.066, up: 0.012, down: 0.03 },
      { z: -0.06, y: 0.767, w: 0.09, up: 0.02, down: 0.035 },
      { z: -0.17, y: 0.762, w: 0.122, up: 0.024, down: 0.035 },
      { z: -0.27, y: 0.775, w: 0.118, up: 0.028, down: 0.035 },
      { z: -0.31, y: 0.795, w: 0.098, up: 0.026, down: 0.03 },
    ],
    '#1f1e23', 0.22, 20,
  );
  body(
    [
      { z: -0.29, y: 0.808, w: 0.074, up: 0.022, down: 0.03 },
      { z: -0.36, y: 0.822, w: 0.096, up: 0.03, down: 0.03 },
      { z: -0.48, y: 0.842, w: 0.084, up: 0.026, down: 0.028 },
      { z: -0.58, y: 0.858, w: 0.05, up: 0.012, down: 0.02 },
    ],
    '#1f1e23', 0.22, 20,
  );
  for (const s of [-1, 1]) {
    tube(curve([[s * 0.095, 0.765, -0.4], [s * 0.118, 0.825, -0.46], [s * 0.1, 0.87, -0.58], [s * 0.05, 0.882, -0.65]]), 0.0115, satin, shine.metal);
    // Slanted red tail lamps and indicators.
    tri([s * 0.004, 0.835, -0.735], [s * 0.05, 0.862, -0.69], [s * 0.044, 0.838, -0.69], '#ff2f28', shine.paint);
    tube([[s * 0.04, 0.76, -0.66], [s * 0.115, 0.76, -0.675]], 0.0065, black);
    box(s * 0.135, 0.744, -0.677, 0.05, 0.028, 0.034, amber, shine.paint);
  }
  tube(curve([[0, 0.8, -0.63], [0, 0.74, -0.68], [0, 0.7, -0.7]], 3), 0.02, satin);
  guard(hubs.rear, 0.36, 0.17, 0.46, 0.07, black);
  numberPlate(w);

  moving(joints.fork, () => {
    for (const s of [-1, 1]) {
      const leg = (y: number, dz = 0.04): V => [s * 0.088, y, axisAt(y) + dz];
      tube([[s * 0.088, hubs.y - 0.012, hubs.front], leg(0.53)], 0.0265, satin, shine.paint, 12);
      tube([leg(0.5), leg(0.89)], 0.0195, silver, shine.metal, 12);
      box(s * 0.115, 0.5, axisAt(0.5) + 0.045, 0.012, 0.055, 0.026, amber, shine.paint);
      tube([[s * 0.08, 0.755, 0.5], [s * 0.15, 0.76, 0.5]], 0.007, black);
      box(s * 0.172, 0.746, 0.5, 0.055, 0.03, 0.036, amber, shine.paint);
      motorBar(w, s);
    }
    for (const y of [0.68, 0.88]) box(0, y, axisAt(y) + 0.02, 0.21, 0.03, 0.07, black, shine.paint);
    guard(hubs.front, 0.362, 0.1, 0.4, 0.06, blue);
    // A slim mask with two slanted day lamps over one round lens.
    const mask = body(
      [
        { z: 0.42, y: 0.82, w: 0.085, up: 0.05, down: 0.05 },
        { z: 0.5, y: 0.815, w: 0.108, up: 0.075, down: 0.085 },
        { z: 0.58, y: 0.795, w: 0.09, up: 0.062, down: 0.08 },
        { z: 0.625, y: 0.78, w: 0.055, up: 0.036, down: 0.05 },
      ],
      black, shine.paint, 24,
    );
    for (const m of [0, 1]) stripe(mask, [[0.44, m ? 0.4 : 0.1, 0.004], [0.52, m ? 0.4 : 0.1, 0.04], [0.6, m ? 0.38 : 0.12, 0.012]], blue);
    for (const s of [-1, 1]) {
      const eye = (x: number, y: number, z: number): V => [s * x, y, z];
      w.quad(eye(0.018, 0.788, 0.634), eye(0.084, 0.82, 0.594), eye(0.082, 0.804, 0.6), eye(0.022, 0.772, 0.638), '#f6fbff', shine.metal);
    }
    tube([[0, 0.752, 0.6], [0, 0.752, 0.63]], 0.029, silver, shine.metal, 20);
    tube([[0, 0.752, 0.6305], [0, 0.752, 0.636]], [0.025, 0.018], '#fff4bf', shine.metal, 18);
    screen(w, [0.875, 0.545, 0.09], [0.955, 0.475, 0.066]);
    // One digital clock.
    box(0, 0.9, 0.455, 0.15, 0.055, 0.03, satin);
    box(0, 0.908, 0.438, 0.128, 0.04, 0.006, '#7fd4c4', shine.paint);
    box(-0.071, 0.385, 0.535, 0.034, 0.085, 0.045, orange, shine.metal);
  });
  return w.mesh();
}
