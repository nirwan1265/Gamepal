// Gaida 125: a black commuter motorbike with red and silver stripes. Long flat seat, small lamp
// cowl with a smoked screen, six-spoke wheels, one front disc and a chrome silencer.
import type { V } from '../../lounge/mesh';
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

  for (const front of [true, false]) wheel(w, front);

  // Frame, swingarm and twin shocks.
  tube(curve([[0, 0.79, axisAt(0.79)], [0, 0.6, 0.35], [0, 0.4, 0.29], [0, 0.265, 0.2], [0, 0.25, 0.02], [0, 0.3, -0.12]]), 0.018, black);
  tube([[0, 0.7, axisAt(0.7)], [0, 0.82, axisAt(0.82)]], 0.03, black, shine.paint, 12);
  for (const s of [-1, 1]) {
    tube([[s * 0.05, 0.68, 0.0], [s * 0.095, 0.68, -0.3], [s * 0.09, 0.735, -0.62]], 0.012, black);
    tube([[s * 0.06, 0.32, -0.08], [s * 0.088, 0.63, -0.16]], 0.012, black);
    box(s * 0.094, 0.296, -0.29, 0.02, 0.042, 0.46, black, shine.paint);
    tube([[s * 0.066, hubs.y, hubs.rear], [s * 0.108, hubs.y, hubs.rear]], 0.016, silver, shine.metal);
    const foot: V = [s * 0.116, 0.35, -0.44],
      top: V = [s * 0.116, 0.665, -0.345];
    tube([foot, top], 0.0095, silver, shine.metal);
    const spring: V[] = Array.from({ length: 73 }, (_, i) => {
      const t = 0.24 + (i / 72) * 0.62,
        a = i * 0.785;
      return [foot[0] + 0.021 * Math.cos(a), foot[1] + (top[1] - foot[1]) * t, foot[2] + (top[2] - foot[2]) * t + 0.021 * Math.sin(a)];
    });
    tube(spring, 0.0048, black, shine.metal, 5);
    tube([foot, [foot[0], 0.43, -0.416]], 0.0185, black);
    tube([[top[0], 0.62, -0.359], top], 0.0225, black);
  }
  // Chain case on the left.
  plate([[-0.52, 0.29], [-0.52, 0.36], [-0.05, 0.405], [0, 0.39], [0, 0.31], [-0.06, 0.285]], 0.076, 0.09, satin);

  // Engine: sloping cylinder with cooling fins on a rounded crankcase.
  body(
    [
      { z: -0.1, y: 0.34, w: 0.07, up: 0.05, down: 0.05 },
      { z: -0.03, y: 0.335, w: 0.098, up: 0.08, down: 0.08 },
      { z: 0.1, y: 0.33, w: 0.104, up: 0.085, down: 0.085 },
      { z: 0.19, y: 0.325, w: 0.092, up: 0.07, down: 0.07 },
      { z: 0.24, y: 0.325, w: 0.06, up: 0.04, down: 0.045 },
    ],
    grey, shine.metal,
  );
  lathe(0.335, 0.115, [{ from: [0.083, 0.096], to: [0.078, 0.114], color: satin, finish: shine.paint }, { from: [0.078, 0.114], to: [0.052, 0.122], color: metal, finish: shine.metal }, { from: [0.052, 0.122], to: [0, 0.125], color: satin, finish: shine.paint }], true, 28);
  lathe(0.335, -0.02, [{ from: [0.056, 0.092], to: [0.05, 0.11], color: grey, finish: shine.metal }, { from: [0.05, 0.11], to: [0, 0.115], color: grey, finish: shine.metal }], true, 24);
  for (let i = 0; i < 9; i++) {
    const y = 0.415 + i * 0.0165,
      z = 0.128 + i * 0.006;
    box(0, y, z, i === 8 ? 0.15 : 0.176, 0.0062, i === 8 ? 0.13 : 0.15, i % 2 ? '#7b7e86' : metal, shine.metal);
  }
  box(0, 0.41, 0.15, 0.13, 0.15, 0.115, satin, shine.satin);
  box(0, 0.56, 0.176, 0.135, 0.05, 0.12, satin, shine.metal);
  for (const s of [-1, 1]) tube([[s * 0.069, 0.585, 0.176], [s * 0.076, 0.585, 0.176]], 0.027, silver, shine.metal, 14);
  tube([[-0.045, 0.54, 0.06], [-0.045, 0.545, -0.03]], 0.028, satin);
  // Kick lever, gear lever and foot pegs.
  tube(curve([[-0.115, 0.36, -0.06], [-0.135, 0.43, -0.1], [-0.13, 0.5, -0.14], [-0.17, 0.51, -0.145]], 4), 0.0085, silver, shine.metal, 6);
  tube(curve([[0.115, 0.33, 0.06], [0.135, 0.35, 0.14], [0.17, 0.365, 0.16]], 4), 0.006, silver, shine.metal, 6);
  for (const s of [-1, 1]) {
    tube([[s * 0.075, 0.33, 0.05], [s * 0.1, 0.385, 0.06], [s * 0.118, crank[1] - 0.014, crank[2]]], 0.009, black);
    tube([[s * 0.112, crank[1] - 0.014, crank[2]], [s * 0.212, crank[1] - 0.014, crank[2]]], 0.0135, rubber, shine.rubber, 8);
    // Passenger pegs, folded up.
    tube([[s * 0.1, 0.4, -0.25], [s * 0.135, 0.43, -0.25], [s * 0.145, 0.49, -0.255]], 0.009, rubber, shine.rubber);
    tube([[s * 0.075, 0.29, -0.07], [s * 0.095, 0.215, -0.23], [s * 0.115, 0.215, -0.27]], 0.0095, black);
  }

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
  plate([[-0.72, 0.6], [-0.7, 0.735], [-0.68, 0.735], [-0.7, 0.6]], -0.045, 0.045, satin);
  box(0, 0.585, -0.726, 0.15, 0.09, 0.008, red, shine.paint);
  for (const y of [0.612, 0.645]) for (let i = -2; i < 3; i++) box(i * 0.022, y - 0.005, -0.731, 0.013, 0.015, 0.003, '#f6f2ea');
  box(0, 0.55, -0.71, 0.05, 0.026, 0.01, '#ff4a30', shine.paint);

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
      // Bar, grips, levers and switches.
      const bar = curve([[0, 0.925, 0.41], [s * 0.08, 0.93, 0.41], [s * 0.15, 0.985, 0.395], [s * 0.24, 1.01, 0.365], [s * 0.36, 1.0, 0.31]]);
      tube(bar, 0.0115, black, shine.metal);
      tube(bar.slice(-6), 0.0185, rubber, shine.rubber, 10);
      const grip = bar[bar.length - 7];
      box(grip[0] - s * 0.012, grip[1] - 0.022, grip[2], 0.045, 0.044, 0.04, satin);
      tube(curve([[grip[0], grip[1], grip[2] + 0.022], [grip[0] + s * 0.05, grip[1] - 0.002, grip[2] + 0.034], [grip[0] + s * 0.14, grip[1] - 0.012, grip[2] - 0.006]], 4), 0.0062, silver, shine.metal, 6);
      // Mirrors.
      tube(curve([[grip[0] - s * 0.01, grip[1] + 0.02, grip[2]], [grip[0] + s * 0.01, grip[1] + 0.12, grip[2] + 0.035], [grip[0] + s * 0.045, grip[1] + 0.19, grip[2] + 0.02]]), 0.0055, black, shine.metal, 6);
      mirror(w, grip[0] + s * 0.06, grip[1] + 0.215, grip[2] + 0.015, s);
      const hose = curve([[grip[0] - s * 0.02, grip[1], grip[2] + 0.02], [s * 0.15, 0.99, 0.5], [s * 0.07, 0.86, 0.47], [s * 0.05, 0.7, 0.47]]);
      tube(hose, 0.0045, rubber, shine.satin, 5);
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

function mirror({ tube }: ReturnType<typeof workshop>, x: number, y: number, z: number, s: number) {
  tube([[x, y, z + 0.018], [x, y, z + 0.006], [x, y, z - 0.004]], [0.02, 0.044, 0.046], black, shine.paint, 16);
  tube([[x, y, z - 0.0045], [x, y, z - 0.006]], 0.041, '#bcd0dc', shine.metal, 16);
  tube([[x - s * 0.02, y - 0.03, z + 0.004], [x, y, z + 0.006]], 0.008, black);
}

function wheel({ lathe, plate, tube, moving, box }: ReturnType<typeof workshop>, front: boolean) {
  const z = front ? hubs.front : hubs.rear,
    half = front ? 0.038 : 0.046;
  moving(front ? joints.front : joints.rear, () => {
    lathe(hubs.y, z, [
      { from: [0.32, 0], to: [0.315, half * 0.5], color: rubber, finish: shine.rubber },
      { from: [0.315, half * 0.5], to: [0.298, half * 0.92], color: rubber, finish: shine.rubber },
      { from: [0.298, half * 0.92], to: [0.26, half], color: '#242328', finish: shine.satin },
      { from: [0.26, half], to: [0.236, half * 0.82], color: '#242328', finish: shine.satin },
      { from: [0.24, half * 0.8], to: [0.222, half * 0.7], color: '#34353b', finish: shine.metal },
      { from: [0.222, half * 0.7], to: [0.214, 0], color: black, finish: shine.paint },
    ], true, 40);
    // Tread grooves.
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      for (const s of [-1, 1]) {
        const at = (r: number, x: number, k: number): V => [x, hubs.y + r * Math.sin(a + k), z + r * Math.cos(a + k)];
        tube([at(0.3205, s * 0.004, 0), at(0.3155, s * half * 0.52, 0.05)], 0.0022, '#08080a', shine.rubber, 4);
      }
    }
    // Six spokes, wide at the hub and forked at the rim.
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2;
      const at = (r: number, k: number): [number, number] => [z + r * Math.cos(a + k), hubs.y + r * Math.sin(a + k)];
      plate([at(0.035, -0.42), at(0.13, -0.1), at(0.224, -0.1), at(0.224, 0.1), at(0.13, 0.1), at(0.035, 0.42)], -0.011, 0.011, '#212227');
      plate([at(0.09, -0.04), at(0.2, -0.03), at(0.2, 0.03), at(0.09, 0.04)], -0.0135, 0.0135, '#3b3c44', shine.metal);
    }
    lathe(hubs.y, z, [{ from: [0.056, 0], to: [0.056, 0.03], color: '#2a2b31', finish: shine.metal }, { from: [0.056, 0.03], to: [0.03, 0.05], color: '#2a2b31', finish: shine.metal }, { from: [0.03, 0.05], to: [0, 0.05], color: metal, finish: shine.metal }], true, 24);
    if (front) {
      // Brake disc on the right with drilled holes.
      lathe(hubs.y, z, [{ from: [0.118, -0.056], to: [0.078, -0.056], color: '#c9ced4', finish: shine.metal }, { from: [0.118, -0.053], to: [0.118, -0.056], color: metal, finish: shine.metal }, { from: [0.078, -0.055], to: [0.04, -0.052], color: satin, finish: shine.metal }], false, 32);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2,
          r = i % 2 ? 0.106 : 0.09;
        tube([[-0.0565, hubs.y + r * Math.sin(a), z + r * Math.cos(a)], [-0.0572, hubs.y + r * Math.sin(a), z + r * Math.cos(a)]], 0.0052, black, shine.rubber, 6);
      }
    } else lathe(hubs.y, z, [{ from: [0.082, 0.055], to: [0.06, 0.06], color: '#8d8a86', finish: shine.metal }], false, 28);
    box(0, hubs.y - 0.232, z, 0.01, 0.02, 0.01, rubber);
  });
}
