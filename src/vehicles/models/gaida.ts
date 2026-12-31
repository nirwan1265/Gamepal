// Gaida 125: a black commuter motorbike with red and silver stripes. Long flat seat, small lamp
// cowl with a smoked screen, six-spoke wheels, one front disc and a chrome silencer.
import type { V } from '../../lounge/mesh';
import { motorBar, motorEngine, motorFrame, motorWheel, numberPlate } from './motorbike';
import { axisAt, crank, curve, hubs, joints, onBody, shine, workshop, type Slice } from './parts';

const black = '#17171c',
  satin = '#26262c',
  grey = '#4a4b52',
  metal = '#9a9ea6',
  silver = '#d3d7dc',
  red = '#c8202c',
  rubber = '#1a191d',
  amber = '#ff9a26';

export function gaidaMesh() {
  const w = workshop();
  const { tube, body, box, lathe, plate, stripe, guard, word, moving, tri } = w;

  for (const front of [true, false]) motorWheel(w, front, { half: front ? 0.038 : 0.046, rim: '#34353b', spoke: '#212227', ridge: '#3b3c44' });

  motorFrame(w, black);
  motorEngine(w);

  // Exhaust on the right.
  tube(curve([[-0.03, 0.53, 0.235], [-0.04, 0.48, 0.3], [-0.055, 0.36, 0.312], [-0.075, 0.262, 0.25], [-0.105, 0.236, 0.1], [-0.128, 0.245, -0.08]]), 0.0185, '#6f665f', shine.metal, 12);
  const can = curve([[-0.13, 0.247, -0.08], [-0.142, 0.27, -0.2], [-0.152, 0.312, -0.42], [-0.156, 0.342, -0.63], [-0.157, 0.349, -0.675]]);
  tube(can, [0.02, 0.034, 0.044, 0.049, 0.05, 0.05, 0.043], '#dfe3e8', shine.metal, 18);
  tube([[-0.157, 0.3495, -0.676], [-0.158, 0.3525, -0.695]], [0.031, 0.026], black, shine.satin, 14);
  tube([[-0.158, 0.3525, -0.696], [-0.158, 0.3527, -0.698]], 0.017, '#050507', shine.rubber, 12);
  plate([[-0.18, 0.302], [-0.2, 0.33], [-0.42, 0.372], [-0.45, 0.352], [-0.42, 0.33]], -0.206, -0.197, satin);

  // Tank.
  const tank: Slice[] = [
    { z: -0.035, y: 0.735, w: 0.082, up: 0.05, down: 0.05 },
    { z: 0.03, y: 0.745, w: 0.106, up: 0.07, down: 0.075 },
    { z: 0.13, y: 0.755, w: 0.134, up: 0.1, down: 0.1 },
    { z: 0.24, y: 0.755, w: 0.142, up: 0.108, down: 0.105 },
    { z: 0.32, y: 0.75, w: 0.122, up: 0.088, down: 0.09 },
    { z: 0.36, y: 0.75, w: 0.08, up: 0.05, down: 0.05 },
  ];
  const skin = body(tank, black, shine.paint, 28, 5);
  // Stripes that sweep up toward the front like a horn: red between two silver lines.
  for (const m of [0, 1]) {
    const side = (a: number) => (m ? 0.5 - a : a);
    stripe(skin, [[-0.01, side(-0.075), 0.003], [0.08, side(-0.07), 0.013], [0.18, side(-0.035), 0.026], [0.27, side(0.03), 0.02], [0.33, side(0.1), 0.002]], red);
    stripe(skin, [[0.0, side(-0.105), 0.002], [0.1, side(-0.105), 0.007], [0.2, side(-0.082), 0.009], [0.29, side(-0.02), 0.007], [0.34, side(0.06), 0.002]], silver, 0.0035);
    stripe(skin, [[0.03, side(-0.044), 0.002], [0.12, side(-0.028), 0.004], [0.2, side(0.016), 0.005], [0.27, side(0.07), 0.003], [0.31, side(0.115), 0.001]], silver, 0.0035);
    const s = m ? -1 : 1;
    word('GAIDA', 0.038, '#f4f5f7', (u, v) => {
      const z = 0.15 - u * s;
      return onBody(skin, z, side(0.062 + v * 1.15), 0.004);
    });
  }
  // Fuel cap.
  tube([[0, 0.848, 0.19], [0, 0.864, 0.19]], 0.031, silver, shine.metal, 18);
  tube([[0, 0.864, 0.19], [0, 0.868, 0.19]], 0.017, satin, shine.metal, 14);

  // Side panels with the engine size.
  for (const s of [-1, 1]) {
    const x = s * 0.104;
    plate([[-0.33, 0.6], [-0.3, 0.7], [-0.03, 0.7], [0.02, 0.66], [-0.05, 0.545], [-0.22, 0.525]], x - 0.012, x + 0.012, black);
    const out = x + s * 0.0135;
    const line = (a: [number, number], b: [number, number], h: number, c: string) => {
      tri([out, a[1], a[0]], [out, b[1], b[0]], [out, b[1] + h, b[0]], c, shine.paint);
      tri([out, a[1], a[0]], [out, b[1] + h, b[0]], [out, a[1] + h * 0.3, a[0]], c, shine.paint);
    };
    line([-0.29, 0.625], [-0.03, 0.672], 0.016, red);
    line([-0.285, 0.613], [-0.05, 0.652], 0.007, silver);
    word('125', 0.036, silver, (u, v) => [out + s * 0.001, 0.56 + v, -0.135 - u * s]);
  }

  // Tail, seat and grab rail.
  const tail: Slice[] = [
    { z: -0.26, y: 0.7, w: 0.108, up: 0.04, down: 0.06 },
    { z: -0.42, y: 0.717, w: 0.112, up: 0.036, down: 0.056 },
    { z: -0.58, y: 0.747, w: 0.092, up: 0.03, down: 0.044 },
    { z: -0.69, y: 0.772, w: 0.062, up: 0.018, down: 0.028 },
  ];
  const tailSkin = body(tail, black, shine.paint, 20);
  for (const m of [0, 1]) stripe(tailSkin, [[-0.3, m ? 0.52 : -0.02, 0.012], [-0.45, m ? 0.5 : 0, 0.016], [-0.6, m ? 0.48 : 0.02, 0.012], [-0.68, m ? 0.47 : 0.03, 0.003]], red);
  body(
    [
      { z: 0.0, y: 0.772, w: 0.07, up: 0.012, down: 0.03 },
      { z: -0.05, y: 0.768, w: 0.09, up: 0.02, down: 0.035 },
      { z: -0.16, y: 0.76, w: 0.118, up: 0.024, down: 0.035 },
      { z: -0.29, y: 0.767, w: 0.128, up: 0.03, down: 0.035 },
      { z: -0.42, y: 0.788, w: 0.12, up: 0.03, down: 0.035 },
      { z: -0.57, y: 0.804, w: 0.096, up: 0.024, down: 0.03 },
      { z: -0.62, y: 0.806, w: 0.06, up: 0.01, down: 0.018 },
    ],
    '#1f1e23', 0.22, 20,
  );
  tube([[-0.122, 0.79, -0.33], [0, 0.803, -0.335], [0.122, 0.79, -0.33]], 0.0045, '#34333a', shine.rubber, 5);
  for (const s of [-1, 1]) tube(curve([[s * 0.105, 0.735, -0.4], [s * 0.128, 0.79, -0.46], [s * 0.125, 0.832, -0.6], [s * 0.09, 0.848, -0.69], [0, 0.85, -0.705]]), 0.0115, satin, shine.metal);
  box(0, 0.752, -0.712, 0.112, 0.042, 0.026, '#ff2f28', shine.paint);
  for (const s of [-1, 1]) {
    tube([[s * 0.06, 0.725, -0.66], [s * 0.115, 0.725, -0.67]], 0.0065, black);
    box(s * 0.135, 0.709, -0.672, 0.05, 0.032, 0.036, amber, shine.paint);
  }
  guard(hubs.rear, 0.366, 0.24, 0.5, 0.06, black);
  numberPlate(w);

  // Everything that turns with the handlebar.
  moving(joints.fork, () => {
    const dz = 0.07; // the fork legs stand a little in front of the steering line
    for (const s of [-1, 1]) {
      tube([[s * 0.082, hubs.y - 0.012, hubs.front], [s * 0.082, 0.52, axisAt(0.52) + dz - 0.03]], 0.0225, black, shine.paint, 12);
      tube([[s * 0.082, 0.5, axisAt(0.5) + dz - 0.03], [s * 0.082, 0.89, axisAt(0.89) + dz - 0.03]], 0.0155, silver, shine.metal, 12);
      box(s * 0.106, 0.5, axisAt(0.5) + 0.05, 0.012, 0.055, 0.026, amber, shine.paint);
      // Indicators.
      tube([[s * 0.07, 0.76, 0.52], [s * 0.15, 0.76, 0.515]], 0.007, black);
      box(s * 0.172, 0.743, 0.515, 0.055, 0.036, 0.04, amber, shine.paint);
      motorBar(w, s);
    }
    for (const y of [0.68, 0.88]) box(0, y, axisAt(y) + 0.02, 0.2, 0.03, 0.07, black, shine.paint);
    guard(hubs.front, 0.362, 0.1, 0.42, 0.055, black);
    for (const s of [-1, 1]) plate([[0.57, 0.43], [0.65, 0.43], [0.68, 0.64], [0.5, 0.64]], s * 0.056, s * 0.062, black);
    // Lamp cowl: a rounded nose, the headlight, a smoked screen.
    const cowl: Slice[] = [
      { z: 0.4, y: 0.835, w: 0.112, up: 0.062, down: 0.05 },
      { z: 0.47, y: 0.83, w: 0.122, up: 0.075, down: 0.075 },
      { z: 0.55, y: 0.81, w: 0.108, up: 0.075, down: 0.078 },
      { z: 0.61, y: 0.79, w: 0.082, up: 0.055, down: 0.058 },
      { z: 0.63, y: 0.785, w: 0.06, up: 0.036, down: 0.038 },
    ];
    const nose = body(cowl, black, shine.paint, 24);
    for (const m of [0, 1]) stripe(nose, [[0.42, m ? 0.4 : 0.1, 0.012], [0.5, m ? 0.42 : 0.08, 0.018], [0.58, m ? 0.45 : 0.05, 0.01], [0.61, m ? 0.47 : 0.03, 0.002]], red);
    body([{ z: 0.6, y: 0.785, w: 0.07, up: 0.044, down: 0.046 }, { z: 0.632, y: 0.784, w: 0.064, up: 0.04, down: 0.042 }, { z: 0.642, y: 0.784, w: 0.04, up: 0.024, down: 0.025 }], '#f3f7fb', shine.metal, 20);
    body([{ z: 0.641, y: 0.784, w: 0.024, up: 0.02, down: 0.02 }, { z: 0.647, y: 0.784, w: 0.014, up: 0.012, down: 0.012 }], '#fff4bf', shine.paint, 14);
    // Smoked screen, curved from side to side.
    const glass = (u: number, v: number): V => [(0.1 - 0.035 * v) * Math.sin(u), 0.872 + v * 0.125, 0.545 - v * 0.085 - 0.075 * (1 - Math.cos(u))];
    for (let i = -5; i < 5; i++)
      for (let j = 0; j < 3; j++) {
        const [a, b, c, d] = [glass(i * 0.25, j / 3), glass((i + 1) * 0.25, j / 3), glass((i + 1) * 0.25, (j + 1) / 3), glass(i * 0.25, (j + 1) / 3)];
        w.quad(a, b, c, d, '#3a3d48', shine.metal);
      }
    // Clocks.
    for (const s of [-1, 1]) {
      tube([[s * 0.045, 0.9, 0.455], [s * 0.045, 0.94, 0.43]], 0.036, satin, shine.satin, 16);
      tube([[s * 0.045, 0.9405, 0.4298], [s * 0.045, 0.942, 0.429]], 0.031, '#f1efe6', shine.paint, 16);
      tube([[s * 0.045, 0.943, 0.428], [s * 0.045 - 0.015, 0.95, 0.443]], 0.002, red, shine.paint, 4);
    }
    // Brake caliper.
    box(-0.071, 0.385, 0.535, 0.034, 0.085, 0.045, satin, shine.metal);
  });
  return w.mesh();
}
