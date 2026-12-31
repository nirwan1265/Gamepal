// Phirphire Hawa: a black steel road bicycle. Straight slim tubes, drop bars with brake hoods,
// tan-wall tyres and polished silver parts.
import type { V } from '../../lounge/mesh';
import { axisAt, crank, curve, hubs, joints, onTube, shine, workshop, type Slice } from './parts';
import { bicycleDrive, bicycleWheel, cable } from './bicycle';

const black = '#1b1b20',
  silver = '#d5dbe0',
  tan = '#c07b45',
  cream = '#efe3bd';

export function hawaMesh() {
  const w = workshop();
  const { tube, body, box, word, moving } = w;
  for (const front of [true, false]) bicycleWheel(w, front, { half: 0.016, wall: tan, rim: silver, spoke: silver });

  // A classic diamond of straight tubes.
  const bottom: V = [0, crank[1], crank[2]],
    seat: V = [0, 0.7, -0.05],
    head = (y: number): V => [0, y, axisAt(y)];
  tube([bottom, seat], 0.0155, black, shine.paint, 12);
  tube([[0, 0.69, -0.047], head(0.755)], 0.0145, black, shine.paint, 12);
  tube([bottom, head(0.69)], 0.0165, black, shine.paint, 12);
  tube([head(0.665), head(0.79)], 0.0195, black, shine.paint, 12);
  for (const y of [0.665, 0.78]) tube([head(y), head(y + 0.012)], 0.0235, silver, shine.metal, 12);
  tube([[-0.036, bottom[1], bottom[2]], [0.036, bottom[1], bottom[2]]], 0.022, black, shine.paint, 12);
  tube([[0, 0.69, -0.047], [0, 0.708, -0.052]], 0.02, silver, shine.metal, 12);
  tube([seat, [0, 0.775, -0.068]], 0.012, silver, shine.metal, 10);
  for (const s of [-1, 1]) {
    tube([[s * 0.022, crank[1], crank[2] - 0.02], [s * 0.052, hubs.y, hubs.rear]], [0.0105, 0.0075], black);
    tube([[s * 0.012, 0.685, -0.055], [s * 0.052, hubs.y, hubs.rear]], [0.009, 0.007], black);
    box(s * 0.05, hubs.y - 0.014, hubs.rear, 0.008, 0.032, 0.036, silver, shine.metal);
  }
  tube([[-0.03, 0.578, -0.183], [0.03, 0.578, -0.183]], 0.006, black);

  for (const s of [-1, 1]) {
    word('PHIRPHIRE', 0.0245, cream, onTube([bottom, head(0.69)], 0.0175, s, 0.55, 0.0245));
    word('HAWA', 0.019, cream, onTube([[0, 0.69, -0.047], head(0.755)], 0.0155, s, 0.78, 0.019));
  }

  // Rear brake over the wheel.
  brake(w, 0.575, hubs.rear + 0.26, 0.3);

  const saddle: Slice[] = [
    { z: 0.095, y: 0.796, w: 0.014, up: 0.008, down: 0.01 },
    { z: 0.05, y: 0.798, w: 0.02, up: 0.011, down: 0.018 },
    { z: -0.04, y: 0.798, w: 0.028, up: 0.012, down: 0.026 },
    { z: -0.12, y: 0.802, w: 0.064, up: 0.014, down: 0.03 },
    { z: -0.17, y: 0.806, w: 0.074, up: 0.014, down: 0.026 },
    { z: -0.19, y: 0.807, w: 0.056, up: 0.008, down: 0.014 },
  ];
  body(saddle, '#25242a', 0.42);
  for (const s of [-1, 1]) {
    tube(curve([[s * 0.01, 0.785, 0.075], [s * 0.02, 0.77, 0.0], [s * 0.02, 0.77, -0.1], [s * 0.03, 0.785, -0.165]]), 0.0036, silver, shine.metal, 5);
    for (const z of [-0.18, -0.13]) tube([[s * 0.048, 0.818, z], [s * 0.048, 0.822, z]], 0.0045, silver, shine.metal, 8);
  }

  bicycleDrive(w, { ring: 0.066, metal: silver, arm: silver, pedal: '#2a2a30', cog: 0.034 });
  cable(w, [[0.012, 0.75, 0.38], [0.016, 0.716, 0.2], [0.014, 0.7, 0], [0.01, 0.69, -0.1]]);

  moving(joints.fork, () => {
    tube([head(0.645), head(0.665)], 0.021, black, shine.paint, 12);
    for (const s of [-1, 1]) {
      tube(curve([[0, 0.66, axisAt(0.66)], [s * 0.034, 0.648, axisAt(0.648)], [s * 0.04, 0.52, axisAt(0.52) + 0.002], [s * 0.044, 0.4, axisAt(0.4) + 0.012], [s * 0.046, hubs.y, hubs.front]]), [0.014, 0.0135, 0.012, 0.0085], black, shine.paint, 10);
      // Drop bar: across the top, forward, then round and back underneath.
      const bar = curve([[0, 0.948, 0.44], [s * 0.12, 0.95, 0.44], [s * 0.2, 0.952, 0.442], [s * 0.232, 0.952, 0.47], [s * 0.238, 0.94, 0.535], [s * 0.24, 0.9, 0.562], [s * 0.243, 0.85, 0.545], [s * 0.246, 0.822, 0.49], [s * 0.25, 0.818, 0.42]], 5);
      tube(bar.slice(0, 7), 0.012, silver, shine.metal, 10);
      tube(bar.slice(6), 0.0155, '#1a1a1e', shine.rubber, 10);
      // Hood and lever.
      tube(curve([[s * 0.236, 0.955, 0.52], [s * 0.238, 0.975, 0.575], [s * 0.238, 1.005, 0.612]], 4), [0.016, 0.018, 0.015, 0.009], '#202026', shine.rubber, 10);
      tube(curve([[s * 0.238, 0.972, 0.6], [s * 0.241, 0.915, 0.617], [s * 0.246, 0.85, 0.592]], 5), [0.009, 0.007, 0.006], '#33333a', shine.metal, 6);
      cable(w, [[s * 0.232, 0.955, 0.57], [s * 0.14, 1.0, 0.56], [s * 0.05, 0.9, 0.54], [0, 0.69, axisAt(0.69) + 0.045]]);
    }
    // Quill stem.
    tube(curve([head(0.785), head(0.9), [0, 0.945, axisAt(0.945) + 0.012], [0, 0.948, 0.44]], 5), 0.013, silver, shine.metal, 12);
    tube([[-0.024, 0.948, 0.44], [0.024, 0.948, 0.44]], 0.018, silver, shine.metal, 12);
    brake(w, 0.645, axisAt(0.645) + 0.032, 0.36);
  });
  return w.mesh();
}

/** A silver caliper brake that hugs the wheel at a height and z, tilted with the frame. */
function brake({ tube, box }: ReturnType<typeof workshop>, y: number, z: number, tilt: number) {
  for (const s of [-1, 1]) {
    tube(curve([[0, y + 0.012, z], [s * 0.026, y + 0.008, z + tilt * 0.01], [s * 0.031, y - 0.022, z + tilt * 0.04], [s * 0.021, y - 0.05, z + tilt * 0.085]], 4), 0.0055, silver, shine.metal, 6);
    box(s * 0.019, y - 0.058, z + tilt * 0.09, 0.008, 0.011, 0.034, '#17161b');
  }
  tube([[0, y + 0.012, z - 0.012], [0, y + 0.012, z + 0.012]], 0.009, silver, shine.metal, 8);
}
