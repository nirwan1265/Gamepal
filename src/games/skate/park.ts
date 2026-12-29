// The park is laid out in its own plan metres (as first built at the foot of the
// Swayambhu steps) and moved to New Road, beside the Juddha Shamsher statue, by
// `shift`. Exports below are world metres; `plan` keeps the original layout for
// the meshes, which are drawn at the shift.
export const shift = { x: 946.5, z: -20 };
const planCourt = { left: 14, right: 62, front: 30, back: -42 };
export const skateStop = { name: 'New Skate Park', local: 'न्यू स्केट पार्क', x: 9 + shift.x, z: 3 + shift.z };
export const court = {
  left: planCourt.left + shift.x,
  right: planCourt.right + shift.x,
  front: planCourt.front + shift.z,
  back: planCourt.back + shift.z,
};
export const inside = (x: number, z: number) =>
  x >= court.left && x <= court.right && z >= court.back && z <= court.front;
export const courtyard = (x: number, z: number) =>
  x >= court.left - 1 && x <= court.right && z >= court.back && z <= court.front;
export function parkWalkable(x: number, z: number) {
  if (!courtyard(x, z)) return false;
  if (x <= court.left + 0.35) return Math.abs(z - skateStop.z) < 2.55;
  if (rails.some((r) => Math.abs(x - r.x) < 0.39 && z > r.a - 0.35 && z < r.b + 0.35)) return false;
  return x < court.right - 0.35 && z > court.back + 0.35 && z < court.front - 0.35;
}
const planRails = [
  { x: 22, a: -10, b: -4, h: 0.48 },
  { x: 30, a: -12, b: -6, h: 0.64 },
  { x: 40, a: -12, b: 3, h: 0.8 },
  { x: 35, a: 10, b: 19, h: 0.56 },
  { x: 18, a: 12, b: 20, h: 0.42 },
  { x: 34, a: -38, b: -31, h: 0.53 },
];
const planPools = [
  { x: 22, z: -22, rx: 6.5, rz: 6, depth: 2.45, lobes: 0, accent: '#248e94' },
  { x: 37, z: -21, rx: 6.35, rz: 6.45, depth: 2.95, lobes: 2, accent: '#ee653c' },
  { x: 48, z: 16, rx: 9, rz: 8.5, depth: 3.65, lobes: 4, accent: '#e7a323' },
  { x: 53, z: -20, rx: 7, rz: 7, depth: 3.4, lobes: 3, accent: '#4959a3' },
];
export const rails = planRails.map((r) => ({ ...r, x: r.x + shift.x, a: r.a + shift.z, b: r.b + shift.z }));
export const pools = planPools.map((b) => ({ ...b, x: b.x + shift.x, z: b.z + shift.z }));
export function outline(lobes: number, angle: number) {
  if (lobes === 4) return 1 - 0.16 * Math.cos(2 * angle) + 0.1 * Math.sin(3 * angle);
  if (lobes === 2)
    return (
      1 +
      0.19 * Math.cos(2 * angle + 0.38) +
      0.09 * Math.sin(angle) -
      0.26 * Math.max(0, Math.sin(angle)) ** 10
    );
  return lobes === 3 ? 1 + 0.19 * Math.cos(3 * angle + 0.6) : 1;
}
export function radius(b: (typeof planPools)[number], x: number, z: number) {
  const u = (x - b.x) / b.rx,
    v = (z - b.z) / b.rz;
  return Math.hypot(u, v) / outline(b.lobes, Math.atan2(v, u));
}
export function height(x: number, z: number) {
  return planHeight(x - shift.x, z - shift.z);
}
function planHeight(x: number, z: number) {
  for (const b of planPools) {
    if (Math.abs(x - b.x) > b.rx * 1.32 || Math.abs(z - b.z) > b.rz * 1.32) continue;
    const r = radius(b, x, z);
    if (r < 1) {
      const t = Math.max(0, (r - 0.42) / 0.58);
      return -b.depth * Math.sqrt(1 - 0.99 * t * t) + b.depth * 0.1;
    }
  }
  // Street plaza. A funbox with banks, a stepped deck and a curved spine.
  const box = Math.max(0, Math.min(1.15, (4.4 - Math.abs(x - 30)) * 0.6, (6 - Math.abs(z + 3)) * 0.35));
  const spine =
    Math.max(0, 1 - Math.abs(x - 47) / 4.5) ** 2 * Math.min(1, Math.max(0, 6 - Math.abs(z + 4))) * 2.25;
  const kicker =
    Math.max(0, Math.min(1, (2.5 - Math.abs(x - 22)) * 2)) *
    Math.max(0, Math.min((-z - 11) * 0.48, (15.5 + z) * 2));
  const steps = Math.max(0, Math.min(1.08, (3.8 - Math.abs(x - 36)) * 0.6, (z + 12) * 0.46, (1 - z) * 0.26));
  const quarter =
    Math.max(0, (x - 57) / 4.6) ** 2 * Math.max(0, Math.min(1, (5.6 - Math.abs(z + 3)) * 0.5)) * 3.2;
  const bank =
    Math.max(0, 1 - Math.abs(z + 34) / 3) * Math.max(0, Math.min(1, (5 - Math.abs(x - 45)) * 0.6)) * 1.2;
  return Math.max(box, spine, kicker, steps, quarter, bank, planRamp(x, z));
}

// Opposing transitions with flat decks, bevelled sides and sloped roll-ins.
export function miniRamp(x: number, z: number) {
  return planRamp(x - shift.x, z - shift.z);
}
/** World z of the middle of the mini ramp. */
export const rampZ = 18 + shift.z;
function planRamp(x: number, z: number) {
  const across = Math.abs(x - 26);
  const along = Math.abs(z - 18);
  const lip = 2.55 * Math.min(1, Math.max(0, (along - 3) / 3.5)) ** 2;
  return lip * Math.min(1, Math.max(0, (6.8 - across) / 2), Math.max(0, (10 - along) / 2));
}
export function pitch(x: number, z: number, yaw: number) {
  const u = Math.sin(yaw) * 0.14,
    v = Math.cos(yaw) * 0.14;
  return Math.atan2(height(x + u, z + v) - height(x - u, z - v), 0.28);
}

/** The original layout, for meshes drawn at `shift`. */
export const plan = { court: planCourt, pools: planPools, rails: planRails, height: planHeight };
