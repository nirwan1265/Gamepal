// Cheel Bijuli: an electric bicycle with fat knobbly tyres. A thick frame that hides the battery, a
// motor at the pedals, front suspension, a bright lamp, mudguards and a rack. Graphite and lime.
import type { V } from '../../lounge/mesh';
import { bicycleDrive, bicycleWheel, cable } from './bicycle';
import { axisAt, crank, curve, hubs, joints, onTube, shine, workshop, type Slice } from './parts';

const graphite = '#33373f',
  dark = '#1c1d22',
  lime = '#b9ef3f',
  silver = '#c9ced3';

export function bijuliMesh() {
  const w = workshop();
  const { tube, body, box, lathe, guard, word, moving } = w;
  for (const front of [true, false]) bicycleWheel(w, front, { half: 0.048, wall: '#26252b', rim: dark, spoke: '#4a4d55', knobs: true });

  // Frame: a deep lower tube with the battery inside, and a sloping top tube.
  const bottom: V = [0, crank[1] + 0.01, crank[2] + 0.02],
    head = (y: number, back = 0): V => [0, y, axisAt(y) - back],
    low: V[] = [bottom, [0, 0.52, 0.235], head(0.69, 0.02)];
  tube(curve(low, 8), [0.036, 0.044, 0.046, 0.04], graphite, shine.paint, 16, 0.8);
  tube([[0, 0.61, -0.012], head(0.785, 0.01)], 0.022, graphite, shine.paint, 14);
  tube([[0, 0.42, 0.045], [0, 0.66, -0.028]], 0.021, graphite, shine.paint, 14);
  tube([head(0.655), head(0.83)], 0.03, graphite, shine.paint, 14);
  for (const y of [0.655, 0.82]) tube([head(y), head(y + 0.012)], 0.034, lime, shine.paint, 14);
  for (const s of [-1, 1]) {
    word('CHEEL', 0.052, lime, onTube(curve(low, 8), 0.046, s, 0.52, 0.052, 0.8));
    tube(curve([[s * 0.034, 0.4, 0.02], [s * 0.07, 0.355, -0.14], [s * 0.07, hubs.y, hubs.rear]]), 0.0145, graphite);
    tube(curve([[s * 0.022, 0.615, -0.02], [s * 0.062, 0.56, -0.16], [s * 0.068, hubs.y, hubs.rear]]), 0.012, graphite);
    box(s * 0.068, hubs.y - 0.018, hubs.rear, 0.01, 0.04, 0.044, dark, shine.metal);
  }
  // Charging light and power button on the top tube.
  tube([[0, 0.7105, 0.19], [0, 0.7315, 0.24]], 0.006, lime, shine.paint);
  // Motor: a round housing at the pedals with a lime ring.
  lathe(crank[1], crank[2], [{ from: [0.066, 0], to: [0.066, 0.034], color: dark, finish: shine.satin }, { from: [0.066, 0.034], to: [0.054, 0.044], color: dark, finish: shine.satin }, { from: [0.054, 0.044], to: [0.047, 0.0455], color: lime, finish: shine.paint }, { from: [0.047, 0.0455], to: [0, 0.046], color: dark, finish: shine.satin }], true, 28);

  // Seat post and a broad saddle.
  tube([[0, 0.655, -0.027], [0, 0.672, -0.032]], 0.028, dark, shine.metal, 14);
  tube([[0, 0.66, -0.029], [0, 0.775, -0.064]], 0.0145, dark, shine.metal, 12);
  const saddle: Slice[] = [
    { z: 0.095, y: 0.792, w: 0.018, up: 0.012, down: 0.014 },
    { z: 0.05, y: 0.794, w: 0.03, up: 0.018, down: 0.022 },
    { z: -0.03, y: 0.796, w: 0.046, up: 0.02, down: 0.028 },
    { z: -0.12, y: 0.8, w: 0.086, up: 0.026, down: 0.034 },
    { z: -0.18, y: 0.804, w: 0.092, up: 0.024, down: 0.03 },
    { z: -0.205, y: 0.804, w: 0.066, up: 0.012, down: 0.018 },
  ];
  const seat = body(saddle, '#202126', 0.35);
  w.stripe(seat, [[0.04, 0.25, 0.012], [-0.06, 0.25, 0.022], [-0.17, 0.25, 0.05]], '#34363d', 0.001, 0.3);
  for (const s of [-1, 1]) tube([[s * 0.02, 0.774, 0.06], [s * 0.02, 0.766, -0.13]], 0.0042, silver, shine.metal, 5);

  // Mudguards, rack and tail lamp.
  guard(hubs.rear, 0.362, 0.03, 0.55, 0.054, dark);
  const top = 0.722;
  for (const s of [-1, 1]) {
    tube([[s * 0.07, hubs.y + 0.01, hubs.rear], [s * 0.052, hubs.y + 0.17, hubs.rear - 0.312]], 0.0042, dark, shine.metal, 5);
    tube(curve([[s * 0.022, 0.648, -0.04], [s * 0.05, top, -0.15], [s * 0.068, top, -0.33], [s * 0.068, top, -0.72], [s * 0.048, top, -0.79], [0, top, -0.8]]), 0.008, dark, shine.metal, 6);
    for (const z of [-0.42, -0.6]) tube([[s * 0.074, hubs.y + 0.02, hubs.rear], [s * 0.068, top, z]], 0.0062, dark, shine.metal, 6);
    tube([[s * 0.024, top + 0.004, -0.16], [s * 0.024, top + 0.004, -0.79]], 0.0046, dark, shine.metal, 5);
  }
  for (const z of [-0.24, -0.42, -0.6]) tube([[-0.066, top, z], [0.066, top, z]], 0.0056, dark, shine.metal, 5);
  box(0, 0.694, -0.806, 0.08, 0.03, 0.014, '#ff2f28', shine.paint);
  // Kickstand on the left.
  tube([[0.06, 0.37, -0.06], [0.075, 0.33, -0.1], [0.085, 0.31, -0.26]], 0.009, dark, shine.metal);

  bicycleDrive(w, { ring: 0.064, metal: '#55585f', arm: dark, pedal: '#2a2a30', cog: 0.046 });
  // Brake discs.
  const disc = (front: boolean) =>
    moving(front ? joints.front : joints.rear, () => {
      const z = front ? hubs.front : hubs.rear;
      lathe(hubs.y, z, [{ from: [0.074, 0.05], to: [0.058, 0.05], color: silver, finish: shine.metal }, { from: [0.04, 0.05], to: [0.026, 0.05], color: dark, finish: shine.metal }], false, 28);
      for (let i = 0; i < 6; i++) tube([[0.05, hubs.y + 0.03 * Math.sin(i * 1.047), z + 0.03 * Math.cos(i * 1.047)], [0.05, hubs.y + 0.064 * Math.sin(i * 1.047 + 0.4), z + 0.064 * Math.cos(i * 1.047 + 0.4)]], 0.004, silver, shine.metal, 5);
    });
  disc(true);
  disc(false);
  box(0.058, hubs.y + 0.05, hubs.rear + 0.045, 0.024, 0.04, 0.03, dark, shine.metal);

  moving(joints.fork, () => {
    box(0, 0.632, axisAt(0.645) + 0.004, 0.19, 0.03, 0.054, dark, shine.paint);
    for (const s of [-1, 1]) {
      const at = (y: number): V => [s * 0.078, y, axisAt(y) + (0.645 - y) * 0.11];
      tube([at(0.645), at(0.5)], 0.0165, silver, shine.metal, 12);
      tube([at(0.52), [s * 0.079, hubs.y - 0.012, hubs.front]], [0.0235, 0.021], graphite, shine.paint, 12);
      tube([at(0.522), at(0.512)], 0.0255, lime, shine.paint, 12);
      tube([[s * 0.079, hubs.y, hubs.front], [s * 0.052, hubs.y + 0.17, hubs.front - 0.312]], 0.0042, dark, shine.metal, 5);
      // Wide bar with grips.
      const bar = curve([[0, 0.965, axisAt(0.955) + 0.04], [s * 0.07, 0.967, axisAt(0.955) + 0.04], [s * 0.17, 0.995, 0.4], [s * 0.26, 1.005, 0.35], [s * 0.335, 1.003, 0.29]]);
      tube(bar, 0.0125, dark, shine.metal, 10);
      tube(bar.slice(-7), 0.0185, '#23242a', shine.rubber, 10);
      tube([bar[bar.length - 8], bar[bar.length - 7]], 0.0215, lime, shine.paint, 10);
      const [hx, hy, hz] = bar[bar.length - 9];
      box(hx, hy - 0.018, hz + 0.01, 0.03, 0.03, 0.034, dark);
      tube(curve([[hx, hy - 0.014, hz + 0.026], [hx + s * 0.05, hy - 0.02, hz + 0.018], [hx + s * 0.12, hy - 0.026, hz - 0.036]], 4), 0.0058, silver, shine.metal, 6);
      cable(w, [[hx, hy - 0.012, hz + 0.026], [s * 0.13, 0.96, 0.53], [s * 0.05, 0.84, 0.52], [s * 0.04, 0.68, axisAt(0.68) + 0.05]]);
    }
    tube(curve([head(0.825), head(0.92), [0, 0.965, axisAt(0.955) + 0.04]], 5), 0.0165, dark, shine.metal, 12);
    guard(hubs.front, 0.362, 0.12, 0.5, 0.054, dark);
    // Colour display on the bar, and the lamp.
    box(0, 0.978, axisAt(0.955) + 0.02, 0.084, 0.012, 0.056, dark, shine.paint);
    box(0, 0.9905, axisAt(0.955) + 0.02, 0.07, 0.002, 0.042, '#7fe0c8', shine.paint);
    tube([[0, 0.765, axisAt(0.765) + 0.03], [0, 0.765, axisAt(0.765) + 0.075]], [0.022, 0.032], dark, shine.paint, 18);
    tube([[0, 0.765, axisAt(0.765) + 0.0755], [0, 0.765, axisAt(0.765) + 0.08]], [0.028, 0.02], '#fff9dc', shine.metal, 18);
    box(0.066, hubs.y + 0.045, hubs.front - 0.055, 0.02, 0.044, 0.03, dark, shine.metal);
  });
  return w.mesh();
}
