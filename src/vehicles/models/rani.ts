// Phirphire Rani: a turquoise step-through city bicycle. Low curved frame, brown sprung saddle,
// swept-back bars, white-wall tyres on plum rims, mudguards and a silver rack.
import type { V } from '../../lounge/mesh';
import { axisAt, crank, curve, hubs, joints, onTube, shine, workshop, type Slice } from './parts';
import { bicycleDrive, bicycleWheel, cable } from './bicycle';

const paint = '#35c3cf',
  silver = '#d5dbe0',
  brown = '#8a4a2b',
  dark = '#23222a',
  plum = '#8f5b7a',
  cream = '#f4efe2';

export function raniMesh() {
  const w = workshop();
  const { tube, body, guard, box, lathe, word, moving } = w;

  // Wheels: black tread, wide white wall, plum rim.
  for (const front of [true, false]) bicycleWheel(w, front, { half: 0.024, wall: cream, rim: plum, spoke: silver });

  // The low frame sweeps down from the head tube and runs under the pedals.
  const low: V[] = [[0, 0.775, axisAt(0.775) - 0.01], [0, 0.66, 0.345], [0, 0.53, 0.292], [0, 0.425, 0.255], [0, 0.375, 0.19], [0, 0.378, 0.11], [0, 0.4, 0.05]];
  tube(curve(low), 0.03, paint, shine.paint, 12);
  tube(curve([[0, 0.81, axisAt(0.81) - 0.01], [0, 0.71, 0.33], [0, 0.6, 0.27], [0, 0.5, 0.228], [0, 0.42, 0.19]]), [0.019, 0.019, 0.017, 0.012], paint, shine.paint, 10);
  tube([[0, 0.7, axisAt(0.7)], [0, 0.85, axisAt(0.85)]], 0.027, paint, shine.paint, 12);
  for (const y of [0.7, 0.845]) tube([[0, y, axisAt(y)], [0, y + 0.012, axisAt(y + 0.012)]], 0.031, silver, shine.metal, 12);
  tube(curve([[0, 0.38, 0.055], [0, 0.5, 0.02], [0, 0.62, -0.018], [0, 0.68, -0.036]]), 0.022, paint, shine.paint, 12);
  tube([[0, 0.67, -0.033], [0, 0.69, -0.04]], 0.029, silver, shine.metal, 12);
  tube([[0, 0.68, -0.037], [0, 0.775, -0.062]], 0.014, silver, shine.metal);
  tube([[-0.045, crank[1], crank[2]], [0.045, crank[1], crank[2]]], 0.031, paint, shine.paint, 12);
  for (const s of [-1, 1]) {
    tube(curve([[s * 0.03, 0.4, 0.03], [s * 0.052, 0.36, -0.2], [s * 0.06, hubs.y, hubs.rear]]), 0.012, paint);
    tube(curve([[s * 0.022, 0.655, -0.03], [s * 0.05, 0.55, -0.2], [s * 0.06, hubs.y, hubs.rear]]), 0.011, paint);
    tube(curve([[s * 0.022, 0.52, 0.012], [s * 0.05, 0.47, -0.16], [s * 0.06, hubs.y, hubs.rear]]), 0.009, paint);
  }

  for (const s of [-1, 1]) word('PHIRPHIRE', 0.03, cream, onTube(curve(low), 0.0315, s, 0.4, 0.03));

  // Mudguards with stays.
  guard(hubs.rear, 0.352, 0.02, 0.56, 0.036, paint);
  for (const s of [-1, 1]) {
    tube([[s * 0.055, hubs.y, hubs.rear], [s * 0.034, hubs.y + 0.06, hubs.rear - 0.345]], 0.004, silver, shine.metal, 5);
    tube([[s * 0.055, hubs.y, hubs.rear], [s * 0.034, hubs.y - 0.07, hubs.rear - 0.33]], 0.004, silver, shine.metal, 5);
  }

  // Rack.
  const top = 0.715;
  for (const s of [-1, 1]) {
    tube(curve([[s * 0.03, 0.665, -0.05], [s * 0.05, top, -0.17], [s * 0.062, top, -0.35], [s * 0.062, top, -0.72], [s * 0.045, top - 0.004, -0.79], [0, top - 0.006, -0.805]]), 0.0065, silver, shine.metal, 6);
    for (const z of [-0.46, -0.62]) tube([[s * 0.066, hubs.y + 0.02, hubs.rear], [s * 0.062, top, z]], 0.005, silver, shine.metal, 6);
    tube([[s * 0.022, top, -0.18], [s * 0.022, top, -0.79]], 0.004, silver, shine.metal, 5);
  }
  for (const z of [-0.24, -0.42, -0.6]) tube([[-0.06, top, z], [0.06, top, z]], 0.005, silver, shine.metal, 5);
  box(0, 0.688, -0.812, 0.06, 0.036, 0.014, '#e0322f', shine.paint);

  // Sprung saddle.
  const saddle: Slice[] = [
    { z: 0.1, y: 0.792, w: 0.018, up: 0.012, down: 0.014 },
    { z: 0.05, y: 0.794, w: 0.032, up: 0.02, down: 0.022 },
    { z: -0.03, y: 0.796, w: 0.05, up: 0.024, down: 0.026 },
    { z: -0.11, y: 0.8, w: 0.094, up: 0.03, down: 0.03 },
    { z: -0.17, y: 0.804, w: 0.1, up: 0.028, down: 0.032 },
    { z: -0.205, y: 0.802, w: 0.07, up: 0.014, down: 0.02 },
  ];
  body(saddle, brown, 0.45);
  for (const s of [-1, 1]) {
    tube([[s * 0.02, 0.772, 0.06], [s * 0.02, 0.762, -0.12]], 0.004, dark, shine.metal, 5);
    const coil: V[] = Array.from({ length: 41 }, (_, i) => [s * 0.055 + 0.016 * Math.cos(i * 0.94), 0.722 + i * 0.0013, -0.155 + 0.016 * Math.sin(i * 0.94)]);
    tube(coil, 0.0032, dark, shine.metal, 5);
    box(s * 0.055, 0.712, -0.155, 0.04, 0.008, 0.04, dark);
    box(s * 0.03, 0.712, -0.13, 0.06, 0.008, 0.02, dark);
  }

  bicycleDrive(w, { ring: 0.072, metal: silver, arm: silver, pedal: dark, cog: 0.036, plateGuard: true });

  // Everything that turns with the handlebar.
  moving(joints.fork, () => {
    tube([[0, 0.665, axisAt(0.665)], [0, 0.7, axisAt(0.7)]], 0.026, paint, shine.paint, 12);
    for (const s of [-1, 1]) {
      tube(curve([[0, 0.69, axisAt(0.69)], [s * 0.045, 0.676, axisAt(0.676)], [s * 0.05, 0.56, axisAt(0.56) + 0.004], [s * 0.053, 0.42, axisAt(0.42) + 0.018], [s * 0.055, hubs.y, hubs.front]]), [0.017, 0.017, 0.015, 0.011], paint);
      tube([[s * 0.055, hubs.y, hubs.front], [s * 0.034, hubs.y - 0.02, hubs.front - 0.347]], 0.004, silver, shine.metal, 5);
      // Bar: up, out and back to the brown grips.
      const bar = curve([[0, 0.955, axisAt(0.955) + 0.035], [s * 0.06, 0.965, axisAt(0.955) + 0.05], [s * 0.15, 1.01, 0.43], [s * 0.24, 1.03, 0.385], [s * 0.29, 1.025, 0.31], [s * 0.31, 1.015, 0.21]]);
      tube(bar, 0.0115, silver, shine.metal);
      tube(bar.slice(-9), 0.017, brown, 0.4, 10);
      for (const at of [bar[bar.length - 9], bar[bar.length - 1]]) tube([at, [at[0], at[1], at[2] - 0.006]], 0.02, dark);
      // Brake lever and its cable.
      const [hx, hy, hz] = bar[bar.length - 11];
      box(hx, hy - 0.016, hz, 0.022, 0.03, 0.03, dark);
      tube(curve([[hx, hy - 0.018, hz + 0.012], [hx + s * 0.02, hy - 0.035, hz - 0.03], [hx + s * 0.028, hy - 0.04, hz - 0.12]]), 0.0055, silver, shine.metal, 6);
      cable(w, [[hx, hy - 0.01, hz + 0.02], [s * 0.2, 1.0, 0.56], [s * 0.08, 0.86, 0.54], [s * 0.03, 0.7, axisAt(0.7) + 0.05]]);
    }
    tube(curve([[0, 0.84, axisAt(0.84)], [0, 0.93, axisAt(0.93)], [0, 0.955, axisAt(0.955) + 0.035]], 5), 0.0125, silver, shine.metal, 10);
    guard(hubs.front, 0.352, 0.13, 0.52, 0.036, paint);
    // Bell and front reflector.
    lathe(1.02, 0.44, [{ from: [0.02, 0.105], to: [0.018, 0.12], color: silver, finish: shine.metal }, { from: [0.018, 0.12], to: [0, 0.128], color: silver, finish: shine.metal }], false, 14);
    box(0, 0.735, axisAt(0.735) + 0.04, 0.05, 0.034, 0.012, '#fffdf4', shine.paint);
  });
  return w.mesh();
}
