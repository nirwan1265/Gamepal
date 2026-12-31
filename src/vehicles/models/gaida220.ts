// Gaida 220: a long, fast motorbike in black and gold. Half fairing with two slanted lamps and a tall
// screen, a gold horn along the tank, gold springs, gold pinstriped wheels and a long black silencer.
import type { V } from '../../lounge/mesh';
import { motorBar, motorEngine, motorFrame, motorWheel, numberPlate, panel, screen } from './motorbike';
import { axisAt, curve, hubs, joints, onBody, shine, workshop, type Slice } from './parts';

const black = '#15151a',
  satin = '#26262c',
  gold = '#d9a441',
  pale = '#f3d48a',
  silver = '#d3d7dc',
  amber = '#ff9a26';

export function gaida220Mesh() {
  const w = workshop();
  const { tube, body, box, plate, stripe, guard, word, moving } = w;
  for (const front of [true, false]) motorWheel(w, front, { half: front ? 0.041 : 0.052, rim: '#2a2b31', spoke: '#1b1b20', ridge: gold, spokes: 7, line: gold });
  motorFrame(w, gold);
  motorEngine(w, { case: '#2c2d33', fin: '#a7abb3', cover: gold });

  // Long silencer on the right with a gold tip.
  tube(curve([[-0.03, 0.53, 0.235], [-0.04, 0.48, 0.3], [-0.055, 0.36, 0.312], [-0.075, 0.262, 0.25], [-0.105, 0.236, 0.1], [-0.128, 0.245, -0.08]]), 0.0195, '#6f665f', shine.metal, 12);
  tube(curve([[-0.13, 0.247, -0.08], [-0.145, 0.28, -0.2], [-0.158, 0.345, -0.42], [-0.166, 0.405, -0.62], [-0.168, 0.42, -0.67]]), [0.021, 0.036, 0.047, 0.052, 0.052, 0.05], '#202026', shine.metal, 20);
  tube([[-0.168, 0.42, -0.67], [-0.17, 0.432, -0.71]], [0.05, 0.034], gold, shine.metal, 18);
  tube([[-0.17, 0.432, -0.711], [-0.17, 0.4325, -0.713]], 0.021, '#050507', shine.rubber, 12);
  plate([[-0.18, 0.31], [-0.2, 0.345], [-0.46, 0.43], [-0.49, 0.41], [-0.46, 0.385]], -0.216, -0.206, '#3a3b42', shine.metal);

  // Tank with the gold horn on each side.
  const tank: Slice[] = [
    { z: -0.05, y: 0.738, w: 0.078, up: 0.045, down: 0.055 },
    { z: 0.03, y: 0.75, w: 0.1, up: 0.072, down: 0.08 },
    { z: 0.13, y: 0.764, w: 0.138, up: 0.105, down: 0.102 },
    { z: 0.25, y: 0.768, w: 0.154, up: 0.112, down: 0.11 },
    { z: 0.34, y: 0.762, w: 0.128, up: 0.09, down: 0.095 },
    { z: 0.385, y: 0.758, w: 0.08, up: 0.05, down: 0.055 },
  ];
  const skin = body(tank, black, shine.paint, 30, 5);
  for (const m of [0, 1]) {
    const side = (a: number) => (m ? 0.5 - a : a);
    stripe(skin, [[-0.02, side(-0.05), 0.002], [0.08, side(-0.055), 0.016], [0.18, side(-0.03), 0.03], [0.27, side(0.03), 0.024], [0.34, side(0.115), 0.002]], gold);
    stripe(skin, [[0.0, side(-0.09), 0.001], [0.11, side(-0.098), 0.006], [0.21, side(-0.078), 0.008], [0.3, side(-0.015), 0.006], [0.355, side(0.06), 0.001]], pale, 0.0035);
    const s = m ? -1 : 1;
    word('GAIDA', 0.03, pale, (u, v) => onBody(skin, 0.15 - u * s, side(-0.152 + v * 1.1), 0.004));
  }
  tube([[0, 0.862, 0.19], [0, 0.878, 0.19]], 0.032, gold, shine.metal, 18);
  tube([[0, 0.878, 0.19], [0, 0.882, 0.19]], 0.018, satin, shine.metal, 14);

  // Half fairing, fixed to the frame: the nose, two wings and the screen.
  const nose = body(
    [
      { z: 0.42, y: 0.83, w: 0.142, up: 0.07, down: 0.11 },
      { z: 0.49, y: 0.82, w: 0.15, up: 0.09, down: 0.125 },
      { z: 0.565, y: 0.798, w: 0.134, up: 0.082, down: 0.095 },
      { z: 0.63, y: 0.778, w: 0.1, up: 0.058, down: 0.066 },
      { z: 0.665, y: 0.766, w: 0.058, up: 0.032, down: 0.04 },
    ],
    black, shine.paint, 30, 5,
  );
  for (const m of [0, 1]) {
    const side = (a: number) => (m ? 0.5 - a : a);
    // Lamp: a dark socket, the bright lens and a gold brow.
    stripe(nose, [[0.535, side(0.045), 0.01], [0.58, side(0.045), 0.07], [0.635, side(0.055), 0.085], [0.662, side(0.08), 0.05]], '#2f3138', 0.002, shine.metal);
    stripe(nose, [[0.553, side(0.045), 0.005], [0.59, side(0.047), 0.05], [0.635, side(0.056), 0.064], [0.656, side(0.076), 0.034]], '#fbf8e8', 0.004, shine.metal);
    stripe(nose, [[0.45, side(0.05), 0.002], [0.52, side(0.1), 0.012], [0.59, side(0.145), 0.012], [0.645, side(0.18), 0.003]], gold, 0.004);
  }
  panel(w, [[0.24, 0.66], [0.34, 0.735], [0.5, 0.745], [0.565, 0.69], [0.45, 0.575], [0.35, 0.5], [0.29, 0.54]], [0.4, 0.655], 0.142, 0.03, black);
  panel(w, [[0.3, 0.662], [0.47, 0.7], [0.42, 0.6]], [0.4, 0.655], 0.166, 0.01, gold);
  screen(w, [0.885, 0.575, 0.125], [1.02, 0.475, 0.088]);
  // Clocks behind the screen.
  box(0, 0.9, 0.48, 0.19, 0.075, 0.03, satin);
  tube([[-0.045, 0.938, 0.463], [-0.045, 0.94, 0.46]], 0.031, '#f1efe6', shine.paint, 16);
  tube([[-0.045, 0.941, 0.459], [-0.028, 0.955, 0.459]], 0.002, '#c8202c', shine.paint, 4);
  box(0.042, 0.918, 0.462, 0.07, 0.04, 0.006, '#7fd4c4', shine.paint);
  // Belly pan.
  const pan = body(
    [
      { z: -0.12, y: 0.24, w: 0.045, up: 0.02, down: 0.022 },
      { z: 0.02, y: 0.232, w: 0.088, up: 0.045, down: 0.05 },
      { z: 0.2, y: 0.25, w: 0.094, up: 0.066, down: 0.058 },
      { z: 0.32, y: 0.31, w: 0.056, up: 0.052, down: 0.04 },
    ],
    black, shine.paint, 20,
  );
  for (const m of [0, 1]) stripe(pan, [[-0.08, m ? 0.5 : 0, 0.002], [0.08, m ? 0.49 : 0.01, 0.016], [0.28, m ? 0.47 : 0.03, 0.003]], gold);

  // Side panels with the engine size.
  panel(w, [[-0.32, 0.62], [-0.28, 0.71], [-0.02, 0.7], [0.03, 0.655], [-0.05, 0.545], [-0.22, 0.54]], [-0.12, 0.64], 0.096, 0.018, black);
  for (const s of [-1, 1]) word('220', 0.046, gold, (u, v) => [s * 0.1165, 0.598 + v, -0.12 - u * s]);

  // Two seats and a pointed tail with two upright lamps.
  const tail: Slice[] = [
    { z: -0.24, y: 0.705, w: 0.104, up: 0.04, down: 0.06 },
    { z: -0.42, y: 0.735, w: 0.106, up: 0.036, down: 0.056 },
    { z: -0.6, y: 0.782, w: 0.08, up: 0.03, down: 0.042 },
    { z: -0.74, y: 0.822, w: 0.045, up: 0.02, down: 0.026 },
    { z: -0.77, y: 0.832, w: 0.026, up: 0.012, down: 0.014 },
  ];
  const tailSkin = body(tail, black, shine.paint, 20);
  for (const m of [0, 1]) stripe(tailSkin, [[-0.3, m ? 0.51 : -0.01, 0.002], [-0.45, m ? 0.49 : 0.01, 0.018], [-0.62, m ? 0.47 : 0.03, 0.012], [-0.74, m ? 0.45 : 0.05, 0.002]], gold);
  body(
    [
      { z: 0.0, y: 0.768, w: 0.066, up: 0.012, down: 0.03 },
      { z: -0.06, y: 0.76, w: 0.09, up: 0.02, down: 0.035 },
      { z: -0.17, y: 0.754, w: 0.12, up: 0.024, down: 0.035 },
      { z: -0.29, y: 0.768, w: 0.12, up: 0.028, down: 0.035 },
      { z: -0.34, y: 0.784, w: 0.1, up: 0.026, down: 0.03 },
    ],
    '#1f1e23', 0.22, 20,
  );
  body(
    [
      { z: -0.33, y: 0.795, w: 0.08, up: 0.022, down: 0.03 },
      { z: -0.41, y: 0.808, w: 0.1, up: 0.028, down: 0.03 },
      { z: -0.55, y: 0.83, w: 0.084, up: 0.024, down: 0.028 },
      { z: -0.64, y: 0.844, w: 0.05, up: 0.012, down: 0.02 },
    ],
    '#1f1e23', 0.22, 20,
  );
  for (const s of [-1, 1]) {
    tube(curve([[s * 0.1, 0.75, -0.42], [s * 0.124, 0.812, -0.48], [s * 0.112, 0.856, -0.6], [s * 0.07, 0.87, -0.69]]), 0.0115, satin, shine.metal);
    box(s * 0.026, 0.792, -0.752, 0.012, 0.05, 0.024, '#ff2f28', shine.paint);
    tube([[s * 0.05, 0.755, -0.68], [s * 0.115, 0.75, -0.69]], 0.0065, black);
    box(s * 0.135, 0.734, -0.692, 0.05, 0.03, 0.034, amber, shine.paint);
  }
  guard(hubs.rear, 0.364, 0.2, 0.5, 0.064, black);
  numberPlate(w);

  moving(joints.fork, () => {
    for (const s of [-1, 1]) {
      const leg = (y: number): V => [s * 0.084, y, axisAt(y) + 0.04];
      tube([[s * 0.084, hubs.y - 0.012, hubs.front], leg(0.52)], 0.0245, black, shine.paint, 12);
      tube([leg(0.5), leg(0.89)], 0.0175, gold, shine.metal, 12);
      box(s * 0.11, 0.5, axisAt(0.5) + 0.045, 0.012, 0.055, 0.026, amber, shine.paint);
      motorBar(w, s);
      plate([[0.55, 0.43], [0.63, 0.43], [0.66, 0.64], [0.49, 0.64]], s * 0.058, s * 0.064, black);
    }
    for (const y of [0.68, 0.88]) box(0, y, axisAt(y) + 0.02, 0.2, 0.03, 0.07, black, shine.paint);
    guard(hubs.front, 0.362, 0.1, 0.42, 0.057, black);
    box(-0.071, 0.385, 0.535, 0.034, 0.085, 0.045, gold, shine.metal);
    tube([[0, 0.9, axisAt(0.9) + 0.02], [0, 0.93, 0.41]], 0.02, silver, shine.metal);
  });
  return w.mesh();
}
