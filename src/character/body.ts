// The body types: how wide, deep and strong each part is, and the curves of the torso.
// To change a body type, change its row. To add one, add it to `build` in catalog.ts too.
import type { Look } from './catalog';
import type { Model } from './geometry';

export type Body = {
  /** Widths against an average body of the same frame (1 is average). */
  shoulders: number;
  waist: number;
  hips: number;
  /** Front to back, and the size of the skirt or gown. */
  bulk: number;
  /** Thickness of the upper arm, forearm, hand, thigh, calf and neck. */
  arm: number;
  forearm: number;
  hand: number;
  thigh: number;
  calf: number;
  neck: number;
  /** How clearly the muscles show, 0 to 1. */
  muscle: number;
  /** Curves in side view, in head-height units: chest, seat, belly and the hollow of the back. */
  chest: number;
  seat: number;
  belly: number;
  back: number;
};

type Row = [
  shoulders: number, waist: number, hips: number, bulk: number,
  arm: number, forearm: number, hand: number, thigh: number, calf: number, neck: number,
  muscle: number, chest: number, seat: number, belly: number, back: number,
];
//                  shoulders waist hips  bulk  arm  fore  hand thigh calf neck muscle chest seat belly back
const women: Record<Look['build'], Row> = {
  Petite:          [0.88, 0.93, 0.87, 0.88, 0.78, 0.8, 0.88, 0.84, 0.86, 0.9, 0, 0.06, 0.055, 0, 0.05],
  Regular:         [0.98, 1.07, 1, 1, 0.92, 0.92, 0.95, 1, 0.98, 0.96, 0, 0.1, 0.09, 0, 0.06],
  Athletic:        [1.11, 1.06, 1, 0.98, 1.04, 1.02, 0.98, 1.08, 1.12, 1.04, 0.45, 0.085, 0.11, 0, 0.07],
  Muscular:        [1.27, 1.19, 1.06, 1.08, 1.36, 1.24, 1.08, 1.24, 1.22, 1.24, 1, 0.09, 0.12, 0, 0.07],
  Full:            [1.1, 1.62, 1.3, 1.26, 1.2, 1.1, 1.02, 1.28, 1.16, 1.1, 0, 0.16, 0.15, 0.15, 0.03],
  Hourglass:       [1.05, 0.99, 1.27, 1.07, 0.98, 0.94, 0.96, 1.24, 1.06, 0.96, 0, 0.175, 0.2, 0, 0.09],
  Powerhouse:      [1.27, 1.19, 1.06, 1.08, 1.36, 1.24, 1.08, 1.24, 1.22, 1.24, 1, 0.09, 0.12, 0, 0.07],
};
const men: Record<Look['build'], Row> = {
  Petite:          [0.88, 0.87, 0.92, 0.88, 0.8, 0.84, 0.92, 0.86, 0.88, 0.95, 0, 0.005, 0.03, 0, 0.03],
  Regular:         [1, 1, 1, 1, 0.98, 1, 1, 1, 1, 1.06, 0.15, 0.03, 0.05, 0, 0.04],
  Athletic:        [1.15, 0.98, 1.02, 0.99, 1.14, 1.1, 1.03, 1.1, 1.12, 1.2, 0.6, 0.055, 0.07, 0, 0.055],
  Muscular:        [1.3, 1.08, 1.1, 1.1, 1.42, 1.3, 1.12, 1.28, 1.24, 1.42, 1, 0.09, 0.09, 0, 0.06],
  Full:            [1.13, 1.52, 1.34, 1.28, 1.24, 1.16, 1.08, 1.3, 1.18, 1.3, 0, 0.07, 0.08, 0.24, 0.01],
  Hourglass:       [1.44, 1.28, 1.24, 1.22, 1.6, 1.46, 1.22, 1.46, 1.38, 1.7, 1, 0.12, 0.1, 0.03, 0.05],
  Powerhouse:      [1.44, 1.28, 1.24, 1.22, 1.6, 1.46, 1.22, 1.46, 1.38, 1.7, 1, 0.12, 0.1, 0.03, 0.05],
};
export function bodyOf(frame: Look['frame'], build: Look['build']): Body {
  const [shoulders, waist, hips, bulk, arm, forearm, hand, thigh, calf, neck, muscle, chest, seat, belly, back] = (frame === 'Male' ? men : women)[build];
  return { shoulders, waist, hips, bulk, arm, forearm, hand, thigh, calf, neck, muscle, chest, seat, belly, back };
}

const bump = (y: number, middle: number, below: number, above: number) => {
  const t = (y - middle) / (y < middle ? below : above);
  return Math.abs(t) >= 1 ? 0 : Math.cos((t * Math.PI) / 2) ** 2;
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** Round the chest, belly, seat and back of a finished body, with whatever it wears, so clothes,
 *  trims and necklaces follow the same curves. Arms keep their own shape. */
export function sculpt(m: Model, b: Body, fit: { chest: number; mid: number; hip: number; depth: number }, male: boolean, flatChest = false) {
  const v = m.vertices;
  const arm = new Uint8Array(v.length / 11);
  for (const limb of m.limbs) if (limb.arm) arm.fill(1, limb.first, limb.end);
  // How far a point moves forward, by its height and how far from the middle it is.
  const front = (x: number, y: number) => {
    const across = x / fit.chest;
    let z = 0;
    if (!flatChest && across < 1.05) {
      if (male) {
        // Two flat plates with a crease between and a clear lower edge.
        const plate = bump(y, 2.83, 0.26, 0.36) * clamp((1.02 - across) * 2.6);
        z += b.chest * plate * (1 - 0.42 * b.muscle * Math.exp(-((across / 0.13) ** 2)));
      } else {
        const rise = bump(y, 2.7, 0.35, 0.52);
        z += b.chest * rise * (1 - across ** 2) * (0.8 + 0.42 * Math.sin(Math.PI * clamp(across)) ** 2);
      }
    }
    const w = x / (fit.mid * 1.1);
    if (b.belly && w < 1) z += b.belly * bump(y, 2.16, 0.42, 0.52) * (1 - w * w);
    return z;
  };
  const behind = (x: number, y: number, z: number) => {
    // By direction, so cloth and the body under it move together.
    const w = x / fit.hip / Math.hypot(x / fit.hip, z / fit.depth);
    const cheeks = (1 - w ** 4) * (0.8 + 0.2 * Math.sin(Math.PI * w) ** 2);
    const hollow = Math.max(0, 1 - (x / fit.chest) ** 2);
    return b.seat * bump(y, 1.74, 0.42, 0.42) * cheeks - b.back * bump(y, 2.3, 0.3, 0.42) * hollow + 0.045 * bump(y, 2.9, 0.44, 0.3) * hollow;
  };
  const step = 0.004;
  for (let i = 0; i < v.length; i += 11) {
    if (arm[i / 11]) continue;
    const y = v[i + 1] / m.height,
      z = v[i + 2],
      x = Math.abs(v[i]);
    if (y < 1.28 || y > 3.24 || !z) continue;
    const move = z > 0 ? front : behind,
      way = Math.sign(z);
    // Points deep inside the body move less than the ones on the outside.
    // Loose cloth hanging well clear of the body, like a cape, moves less too.
    const reach = clamp(Math.abs(z) / fit.depth) * clamp(1.15 - (Math.abs(z) - fit.depth - 0.17) / 0.2);
    const by = move(x, y, z);
    if (!by) continue;
    const dx = ((move(x + step, y, z) - by) / step) * Math.sign(v[i]),
      dy = (move(x, y + step, z) - by) / step / m.height;
    v[i + 2] += way * by * reach;
    const nz = v[i + 5] / Math.max(0.35, 1 + (reach < 1 ? by / fit.depth : 0));
    v[i + 3] -= nz * way * dx * reach;
    v[i + 4] -= nz * way * dy * reach;
    v[i + 5] = nz;
  }
}
