// Cheel Aandhi: a racing bicycle. Wing-shaped tubes in violet that fades to lilac, tall black rims,
// tan tyres, drop bars, disc brakes and two bottles.
import type { V } from '../../lounge/mesh';
import { bicycleDrive, bicycleWheel, cable } from './bicycle';
import { axisAt, crank, curve, hubs, joints, onTube, shine, workshop, type Slice } from './parts';

const violet = '#5a35d6',
  mid = '#8362ea',
  lilac = '#d3c4ff',
  black = '#17171c',
  silver = '#c9ced3',
  tan = '#c07b45';

export function aandhiMesh() {
  const w = workshop();
  const { tube, body, box, lathe, word, moving } = w;
  for (const front of [true, false]) {
    bicycleWheel(w, front, { half: 0.017, wall: tan, rim: black, spoke: '#7d8088', deep: 0.062 });
    // The maker's name twice round each rim.
    moving(front ? joints.front : joints.rear, () => {
      const z = front ? hubs.front : hubs.rear;
      for (const s of [-1, 1])
        for (const start of [0.25, 0.75])
          word('CHEEL', 0.036, lilac, (u, v) => {
            const r = 0.216 + v,
              a = start * Math.PI * 2 + (s * u) / 0.232;
            return [s * 0.0122, hubs.y + r * Math.sin(a), z + r * Math.cos(a)];
          });
    });
  }

  const bottom: V = [0, crank[1], crank[2]],
    head = (y: number, back = 0): V => [0, y, axisAt(y) - back],
    seat: V = [0, 0.675, -0.042];
  /** A wing-shaped tube painted in bands, from violet at the front to lilac at the back. */
  const wing = (from: V, to: V, r: number, colors: string[], flat = 0.5) =>
    colors.forEach((c, i) => {
      const at = (t: number): V => [0, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t];
      tube([at(i / colors.length), at((i + 1) / colors.length)], r, c, shine.paint, 16, flat);
    });
  wing(bottom, head(0.69, 0.01), 0.033, [mid, violet, violet, violet], 0.55);
  wing([0, 0.665, -0.04], head(0.775, 0.006), 0.021, [mid, violet, violet], 0.62);
  wing(bottom, seat, 0.027, [mid, mid, violet], 0.5);
  tube(curve([head(0.655), head(0.72), head(0.8)]), [0.028, 0.026, 0.029], violet, shine.paint, 16, 0.75);
  tube([seat, [0, 0.79, -0.075]], 0.021, black, shine.paint, 14, 0.42);
  tube([[-0.04, bottom[1], bottom[2]], [0.04, bottom[1], bottom[2]]], 0.029, violet, shine.paint, 16);
  for (const s of [-1, 1]) {
    tube(curve([[s * 0.024, crank[1] - 0.004, crank[2] - 0.02], [s * 0.044, 0.36, -0.2], [s * 0.05, hubs.y, hubs.rear]]), [0.017, 0.013, 0.012], mid, shine.paint, 10, 0.6);
    tube(curve([[s * 0.01, 0.6, -0.02], [s * 0.034, 0.53, -0.2], [s * 0.05, hubs.y, hubs.rear]]), [0.012, 0.0105, 0.01], lilac, shine.paint, 10, 0.6);
    box(s * 0.05, hubs.y - 0.016, hubs.rear, 0.009, 0.034, 0.036, black, shine.metal);
    word('CHEEL', 0.047, '#f5f1ff', onTube([bottom, head(0.69, 0.01)], 0.033, s, 0.7, 0.047, 0.55));
    word('AANDHI', 0.025, lilac, onTube([[0, 0.665, -0.04], head(0.775, 0.006)], 0.021, s, 0.68, 0.025, 0.62));
  }

  // Bottles in their cages.
  for (const [a, b] of [[[0, 0.48, 0.13], [0, 0.575, 0.22]], [[0, 0.5, 0.072], [0, 0.625, 0.03]]] as [V, V][]) {
    const at = (t: number): V => [0, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    tube([at(0), at(0.72)], 0.0285, '#25262d', 0.3, 16);
    tube([at(0.72), at(0.8), at(0.9)], [0.029, 0.026, 0.014], lilac, shine.satin, 16);
    tube([at(0.9), at(1)], 0.009, black, shine.satin, 10);
    tube([at(0.3), at(0.36)], 0.0305, black, shine.metal, 16);
  }

  // A short racing saddle.
  const saddle: Slice[] = [
    { z: 0.085, y: 0.797, w: 0.016, up: 0.008, down: 0.01 },
    { z: 0.04, y: 0.799, w: 0.022, up: 0.011, down: 0.016 },
    { z: -0.04, y: 0.799, w: 0.034, up: 0.012, down: 0.022 },
    { z: -0.12, y: 0.803, w: 0.066, up: 0.014, down: 0.024 },
    { z: -0.165, y: 0.807, w: 0.07, up: 0.012, down: 0.02 },
    { z: -0.18, y: 0.808, w: 0.05, up: 0.006, down: 0.01 },
  ];
  const top = body(saddle, '#1f1f25', 0.4);
  w.stripe(top, [[0.03, 0.25, 0.02], [-0.06, 0.25, 0.028], [-0.15, 0.25, 0.022]], '#0d0d10', 0.001, 0.2);
  for (const s of [-1, 1]) tube(curve([[s * 0.01, 0.787, 0.065], [s * 0.02, 0.774, 0.0], [s * 0.02, 0.774, -0.1], [s * 0.028, 0.788, -0.15]]), 0.0036, silver, shine.metal, 5);

  bicycleDrive(w, { ring: 0.078, metal: '#6a6d76', arm: black, pedal: black, cog: 0.036 });
  for (const front of [true, false])
    moving(front ? joints.front : joints.rear, () => {
      const z = front ? hubs.front : hubs.rear;
      lathe(hubs.y, z, [{ from: [0.062, 0.036], to: [0.049, 0.036], color: silver, finish: shine.metal }, { from: [0.036, 0.036], to: [0.02, 0.036], color: black, finish: shine.metal }], false, 28);
      for (let i = 0; i < 5; i++) tube([[0.036, hubs.y + 0.026 * Math.sin(i * 1.257), z + 0.026 * Math.cos(i * 1.257)], [0.036, hubs.y + 0.054 * Math.sin(i * 1.257 + 0.4), z + 0.054 * Math.cos(i * 1.257 + 0.4)]], 0.0035, silver, shine.metal, 5);
    });
  box(0.043, hubs.y + 0.04, hubs.rear + 0.04, 0.02, 0.034, 0.028, black, shine.metal);

  moving(joints.fork, () => {
    for (const s of [-1, 1]) {
      tube(curve([[0, 0.665, axisAt(0.665)], [s * 0.03, 0.655, axisAt(0.655)], [s * 0.042, 0.52, axisAt(0.52) + 0.002], [s * 0.044, 0.4, axisAt(0.4) + 0.008], [s * 0.046, hubs.y, hubs.front]]), [0.02, 0.021, 0.018, 0.012], violet, shine.paint, 12, 0.6);
      // Bar: a flat wing on top, then the drops.
      const bar = curve([[0, 0.93, 0.45], [s * 0.12, 0.932, 0.45], [s * 0.2, 0.938, 0.452], [s * 0.232, 0.94, 0.478], [s * 0.238, 0.93, 0.54], [s * 0.24, 0.89, 0.566], [s * 0.243, 0.84, 0.549], [s * 0.246, 0.812, 0.495], [s * 0.25, 0.808, 0.425]], 5);
      tube(bar.slice(0, 12), 0.0145, black, shine.paint, 12);
      tube(bar.slice(11), 0.0158, '#1a1a1e', shine.rubber, 10);
      tube(curve([[s * 0.236, 0.945, 0.525], [s * 0.238, 0.965, 0.58], [s * 0.238, 0.998, 0.617]], 4), [0.0165, 0.019, 0.016, 0.01], '#202026', shine.rubber, 10);
      tube(curve([[s * 0.238, 0.962, 0.605], [s * 0.241, 0.905, 0.622], [s * 0.246, 0.84, 0.597]], 5), [0.009, 0.007, 0.006], '#8a8d95', shine.metal, 6);
    }
    cable(w, [[0, 0.915, 0.46], [0.012, 0.87, 0.455], [0.012, 0.81, axisAt(0.81) + 0.028]]);
    tube(curve([head(0.795), head(0.88), [0, 0.92, axisAt(0.92) + 0.02], [0, 0.93, 0.45]], 5), 0.0195, black, shine.paint, 14, 0.85);
    // Small computer in front of the stem.
    box(0, 0.944, 0.492, 0.044, 0.01, 0.062, black, shine.paint);
    box(0, 0.9545, 0.492, 0.036, 0.0015, 0.044, '#8fe3d0', shine.paint);
    box(0.04, hubs.y + 0.034, hubs.front - 0.046, 0.018, 0.036, 0.026, black, shine.metal);
  });
  return w.mesh();
}
