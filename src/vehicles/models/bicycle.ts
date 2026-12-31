// Parts every bicycle shares: spoked wheels, the chain and pedals, and cables.
import type { V } from '../../lounge/mesh';
import { crank, curve, hubs, joints, shine, type Workshop } from './parts';

const tyre = '#1d1b20',
  chain = '#6f6a64';

export function bicycleWheel({ lathe, tube, box, moving }: Workshop, front: boolean, look: { half: number; wall: string; rim: string; spoke: string; deep?: number; knobs?: boolean }) {
  // `deep` makes a tall racing rim, `knobs` a chunky tread.
  const z = front ? hubs.front : hubs.rear,
    { half, deep = 0 } = look,
    inner = 0.253 - deep;
  moving(front ? joints.front : joints.rear, () => {
    lathe(hubs.y, z, [
      { from: [0.32, 0], to: [0.314, half * 0.6], color: tyre, finish: shine.rubber },
      { from: [0.314, half * 0.6], to: [0.304, half], color: tyre, finish: shine.rubber },
      { from: [0.304, half], to: [0.281, half * 0.8], color: look.wall, finish: shine.satin },
      { from: [0.281, half * 0.8], to: [0.277, half * 0.62], color: tyre, finish: shine.rubber },
      { from: [0.278, half * 0.62], to: [0.255 - deep, half * 0.55], color: look.rim, finish: shine.paint },
      { from: [0.255 - deep, half * 0.55], to: [inner, 0], color: look.rim, finish: shine.paint },
    ]);
    if (look.knobs)
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        for (const s of [-1, 1]) {
          const at = (r: number, x: number, k: number): V => [s * x, hubs.y + r * Math.sin(a + k), z + r * Math.cos(a + k)];
          tube([at(0.3165, half * 0.12, i % 2 ? 0.03 : 0), at(0.3125, half * 0.56, 0.02)], 0.0034, '#2b292f', shine.rubber, 4);
          tube([at(0.311, half * 0.78, 0.05), at(0.3, half * 1.0, 0.05)], 0.004, '#2b292f', shine.rubber, 4);
        }
      }
    // Crossed spokes from each side of the hub to the rim.
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2,
        s = i % 2 ? 1 : -1,
        b = a + (i % 4 < 2 ? 0.95 : -0.95);
      tube([[s * 0.026, hubs.y + 0.021 * Math.sin(b), z + 0.021 * Math.cos(b)], [0, hubs.y + (inner + 0.003) * Math.sin(a), z + (inner + 0.003) * Math.cos(a)]], 0.0022, look.spoke, shine.metal, 4);
    }
    tube([[-0.03, hubs.y, z], [0.03, hubs.y, z]], 0.017, look.spoke, shine.metal, 12);
    for (const s of [-1, 1]) tube([[s * 0.024, hubs.y, z], [s * 0.03, hubs.y, z]], 0.026, look.spoke, shine.metal, 14);
    // One valve and two reflectors make the turning easy to see.
    tube([[0, hubs.y - 0.002 - inner, z], [0, hubs.y - inner + 0.028, z]], 0.004, tyre, shine.rubber, 5);
    for (const a of deep ? [] : [1.2, 1.2 + Math.PI]) box(0, hubs.y + 0.17 * Math.sin(a) - 0.012, z + 0.17 * Math.cos(a), 0.012, 0.024, 0.07, '#f3efe4', shine.paint);
  });
  for (const s of [-1, 1]) tube([[s * 0.045, hubs.y, z], [s * 0.074, hubs.y, z]], 0.011, '#c9ced3', shine.metal, 6);
}

/** Chainring, cranks, pedals, chain and rear cogs. The chain is on the right, as on a real one. */
export function bicycleDrive(
  { lathe, tube, box, moving }: Workshop,
  look: { ring: number; metal: string; arm: string; pedal: string; cog: number; plateGuard?: boolean },
) {
  const [, y, z] = crank,
    x = 0.062;
  moving(joints.left, () => {
    lathe(y, z, [{ from: [look.ring, -x], to: [look.ring, -x - 0.004], color: look.metal, finish: shine.metal }, { from: [look.ring, -x - 0.004], to: [look.ring - 0.014, -x - 0.004], color: look.metal, finish: shine.metal }, { from: [look.ring, -x], to: [look.ring - 0.014, -x], color: look.metal, finish: shine.metal }], false, 32);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      tube([[-x - 0.002, y, z], [-x - 0.002, y + (look.ring - 0.008) * Math.sin(a), z + (look.ring - 0.008) * Math.cos(a)]], [0.012, 0.006], look.metal, shine.metal, 6);
    }
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      box(-x - 0.002, y + (look.ring + 0.003) * Math.sin(a) - 0.003, z + (look.ring + 0.003) * Math.cos(a), 0.003, 0.006, 0.006, look.metal, shine.metal);
    }
    if (look.plateGuard) lathe(y, z, [{ from: [look.ring + 0.008, -x - 0.012], to: [look.ring - 0.02, -x - 0.014], color: look.metal, finish: shine.metal }], false, 32);
  });
  for (const s of [1, -1])
    moving(s > 0 ? joints.left : joints.right, () => {
      const end: V = [s * 0.1, y + s * 0.095, z];
      tube([[s * 0.045, y, z], [s * 0.082, y, z]], 0.014, look.arm, shine.metal);
      tube([[s * 0.08, y, z], end], [0.013, 0.009], look.arm, shine.metal);
      tube([end, [s * 0.2, end[1], z]], 0.005, look.arm, shine.metal, 6);
      for (const k of [-1, 1]) box(s * 0.157, end[1] - 0.009, z + k * 0.03, 0.088, 0.018, 0.018, look.pedal, shine.rubber);
      for (const k of [-1, 1]) box(s * 0.157 + k * 0.042, end[1] - 0.007, z, 0.008, 0.014, 0.07, look.pedal, shine.rubber);
      for (const k of [-1, 1]) box(s * 0.157, end[1] - 0.004, z + k * 0.0395, 0.05, 0.01, 0.004, '#ffb03a', shine.paint);
    });
  // Cogs turn with the back wheel; the chain runs over them and back under.
  moving(joints.rear, () => {
    for (let i = 0; i < 6; i++) {
      const r = look.cog - i * 0.0042;
      lathe(hubs.y, hubs.rear, [{ from: [r, -0.034 - i * 0.004], to: [r - 0.012, -0.035 - i * 0.004], color: i % 2 ? '#8d8a86' : '#b5b2ac', finish: shine.metal }], false, 20);
    }
  });
  const cx = -0.05;
  tube([[-x, y + look.ring, z], [cx, hubs.y + 0.028, hubs.rear]], 0.0038, chain, shine.metal, 4);
  tube(curve([[-x, y - look.ring, z], [cx, hubs.y - 0.06, hubs.rear + 0.12], [cx, hubs.y - 0.098, hubs.rear + 0.03]], 4), 0.0038, chain, shine.metal, 4);
  // Derailleur.
  for (const [dy, dz, r] of [[-0.05, 0.035, 0.013], [-0.095, 0.02, 0.013]] as const) tube([[cx - 0.006, hubs.y + dy, hubs.rear + dz], [cx + 0.006, hubs.y + dy, hubs.rear + dz]], r, '#23222a', shine.satin, 10);
  tube([[cx - 0.01, hubs.y - 0.012, hubs.rear + 0.005], [cx - 0.012, hubs.y - 0.05, hubs.rear + 0.035], [cx - 0.012, hubs.y - 0.095, hubs.rear + 0.02]], 0.0065, look.metal, shine.metal, 6);
}

export function cable({ tube }: Workshop, points: V[]) {
  tube(curve(points, 5), 0.0032, '#17161b', shine.satin, 4);
}
