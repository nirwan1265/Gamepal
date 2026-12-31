// Parts every motorbike shares: cast wheels, the engine, pegs and levers, the bar with its mirrors,
// and the number plate. What makes each bike its own (tank, seat, lamp, exhaust) is in its file.
import type { V } from '../../lounge/mesh';
import { axisAt, crank, curve, hubs, joints, shine, type Workshop } from './parts';

const black = '#17171c',
  satin = '#26262c',
  grey = '#4a4b52',
  metal = '#9a9ea6',
  silver = '#d3d7dc',
  red = '#c8202c',
  rubber = '#1a191d';

export type WheelLook = { half: number; rim: string; rimShine?: number; spoke: string; ridge: string; spokes?: number; line?: string };

/** Frame, swingarm and chain case, with twin shocks whose springs are `spring` (or none). */
export function motorFrame({ tube, box, plate }: Workshop, spring?: string) {
  tube(curve([[0, 0.79, axisAt(0.79)], [0, 0.6, 0.35], [0, 0.4, 0.29], [0, 0.265, 0.2], [0, 0.25, 0.02], [0, 0.3, -0.12]]), 0.018, black);
  tube([[0, 0.7, axisAt(0.7)], [0, 0.82, axisAt(0.82)]], 0.03, black, shine.paint, 12);
  for (const s of [-1, 1]) {
    tube([[s * 0.05, 0.68, 0.0], [s * 0.095, 0.68, -0.3], [s * 0.09, 0.735, -0.62]], 0.012, black);
    tube([[s * 0.06, 0.32, -0.08], [s * 0.088, 0.63, -0.16]], 0.012, black);
    box(s * 0.094, 0.296, -0.29, 0.02, 0.042, 0.46, black, shine.paint);
    tube([[s * 0.066, hubs.y, hubs.rear], [s * 0.108, hubs.y, hubs.rear]], 0.016, silver, shine.metal);
    if (!spring) continue;
    const foot: V = [s * 0.116, 0.35, -0.44],
      top: V = [s * 0.116, 0.665, -0.345];
    tube([foot, top], 0.0095, silver, shine.metal);
    const coil: V[] = Array.from({ length: 73 }, (_, i) => {
      const t = 0.24 + (i / 72) * 0.62,
        a = i * 0.785;
      return [foot[0] + 0.021 * Math.cos(a), foot[1] + (top[1] - foot[1]) * t, foot[2] + (top[2] - foot[2]) * t + 0.021 * Math.sin(a)];
    });
    tube(coil, 0.0048, spring, shine.metal, 5);
    tube([foot, [foot[0], 0.43, -0.416]], 0.0185, black);
    tube([[top[0], 0.62, -0.359], top], 0.0225, black);
  }
  // Chain case on the left.
  plate([[-0.52, 0.29], [-0.52, 0.36], [-0.05, 0.405], [0, 0.39], [0, 0.31], [-0.06, 0.285]], 0.076, 0.09, satin);
}

/** Engine with cooling fins, clutch and gear covers, levers and foot pegs. */
export function motorEngine({ body, lathe, box, tube }: Workshop, look: { case: string; fin: string; cover: string } = { case: grey, fin: metal, cover: metal }) {
  // Engine: sloping cylinder with cooling fins on a rounded crankcase.
  body(
    [
      { z: -0.1, y: 0.34, w: 0.07, up: 0.05, down: 0.05 },
      { z: -0.03, y: 0.335, w: 0.098, up: 0.08, down: 0.08 },
      { z: 0.1, y: 0.33, w: 0.104, up: 0.085, down: 0.085 },
      { z: 0.19, y: 0.325, w: 0.092, up: 0.07, down: 0.07 },
      { z: 0.24, y: 0.325, w: 0.06, up: 0.04, down: 0.045 },
    ],
    look.case, shine.metal,
  );
  lathe(0.335, 0.115, [{ from: [0.083, 0.096], to: [0.078, 0.114], color: satin, finish: shine.paint }, { from: [0.078, 0.114], to: [0.052, 0.122], color: look.cover, finish: shine.metal }, { from: [0.052, 0.122], to: [0, 0.125], color: satin, finish: shine.paint }], true, 28);
  lathe(0.335, -0.02, [{ from: [0.056, 0.092], to: [0.05, 0.11], color: grey, finish: shine.metal }, { from: [0.05, 0.11], to: [0, 0.115], color: grey, finish: shine.metal }], true, 24);
  for (let i = 0; i < 9; i++) {
    const y = 0.415 + i * 0.0165,
      z = 0.128 + i * 0.006;
    box(0, y, z, i === 8 ? 0.15 : 0.176, 0.0062, i === 8 ? 0.13 : 0.15, i % 2 ? '#7b7e86' : look.fin, shine.metal);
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
}

/** One half of the bar: grip, levers, switches, mirror and brake hose. Build it inside the fork joint. */
export function motorBar(w: Workshop, s: number) {
  const { tube, box } = w;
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

/** Red number plate and lamp, hanging behind the back wheel. */
export function numberPlate({ plate, box }: Workshop) {
  plate([[-0.72, 0.6], [-0.7, 0.735], [-0.68, 0.735], [-0.7, 0.6]], -0.045, 0.045, satin);
  box(0, 0.585, -0.726, 0.15, 0.09, 0.008, red, shine.paint);
  for (const y of [0.612, 0.645]) for (let i = -2; i < 3; i++) box(i * 0.022, y - 0.005, -0.731, 0.013, 0.015, 0.003, '#f6f2ea');
  box(0, 0.55, -0.71, 0.05, 0.026, 0.01, '#ff4a30', shine.paint);
}

export function mirror({ tube }: Workshop, x: number, y: number, z: number, s: number) {
  tube([[x, y, z + 0.018], [x, y, z + 0.006], [x, y, z - 0.004]], [0.02, 0.044, 0.046], black, shine.paint, 16);
  tube([[x, y, z - 0.0045], [x, y, z - 0.006]], 0.041, '#bcd0dc', shine.metal, 16);
  tube([[x - s * 0.02, y - 0.03, z + 0.004], [x, y, z + 0.006]], 0.008, black);
}

/** A cast wheel with a fat tyre. The front one has a drilled brake disc, the back one the chain cog. */
export function motorWheel({ lathe, plate, tube, moving, box }: Workshop, front: boolean, look: WheelLook) {
  const z = front ? hubs.front : hubs.rear,
    half = look.half;
  moving(front ? joints.front : joints.rear, () => {
    lathe(hubs.y, z, [
      { from: [0.32, 0], to: [0.315, half * 0.5], color: rubber, finish: shine.rubber },
      { from: [0.315, half * 0.5], to: [0.298, half * 0.92], color: rubber, finish: shine.rubber },
      { from: [0.298, half * 0.92], to: [0.26, half], color: '#242328', finish: shine.satin },
      { from: [0.26, half], to: [0.236, half * 0.82], color: '#242328', finish: shine.satin },
      { from: [0.24, half * 0.8], to: [0.222, half * 0.7], color: look.rim, finish: look.rimShine ?? shine.metal },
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
    // Spokes, wide at the hub and forked at the rim.
    const spokes = look.spokes ?? 6;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2 + 0.2;
      const at = (r: number, k: number): [number, number] => [z + r * Math.cos(a + k), hubs.y + r * Math.sin(a + k)];
      plate([at(0.035, -0.42), at(0.13, -0.1), at(0.224, -0.1), at(0.224, 0.1), at(0.13, 0.1), at(0.035, 0.42)], -0.011, 0.011, look.spoke);
      plate([at(0.09, -0.04), at(0.2, -0.03), at(0.2, 0.03), at(0.09, 0.04)], -0.0135, 0.0135, look.ridge, shine.metal);
    }
    lathe(hubs.y, z, [{ from: [0.056, 0], to: [0.056, 0.03], color: '#2a2b31', finish: shine.metal }, { from: [0.056, 0.03], to: [0.03, 0.05], color: '#2a2b31', finish: shine.metal }, { from: [0.03, 0.05], to: [0, 0.05], color: metal, finish: shine.metal }], true, 24);
    // A thin painted line round the rim.
    if (look.line) lathe(hubs.y, z, [{ from: [0.236, half * 0.83], to: [0.229, half * 0.8], color: look.line, finish: shine.paint }]);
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

/** An angled side panel: corners as [z, y], folded outward at a ridge point. Built on both sides. */
export function panel({ tri }: Workshop, corners: [number, number][], ridge: [number, number], x: number, out: number, color: string) {
  for (const s of [-1, 1])
    corners.forEach(([z, y], i) => {
      const [z2, y2] = corners[(i + 1) % corners.length];
      tri([s * (x + out), ridge[1], ridge[0]], [s * x, y, z], [s * x, y2, z2], color, shine.paint);
      tri([s * (x - 0.012), ridge[1], ridge[0]], [s * x, y, z], [s * x, y2, z2], color, shine.satin);
    });
}

/** A curved, smoked screen. `low` and `high` are [y, z, half width] at its two edges. */
export function screen({ quad }: Workshop, low: [number, number, number], high: [number, number, number], color = '#3a3d48') {
  const at = (u: number, v: number): V => {
    const [y, z, half] = low.map((k, i) => k + (high[i] - k) * v);
    return [half * Math.sin(u), y, z - 0.075 * (1 - Math.cos(u))];
  };
  for (let i = -5; i < 5; i++) for (let j = 0; j < 3; j++) quad(at(i * 0.25, j / 3), at((i + 1) * 0.25, j / 3), at((i + 1) * 0.25, (j + 1) / 3), at(i * 0.25, (j + 1) / 3), color, shine.metal);
}
