import { barGroup } from '../lounge/barGuests';
import { clearOfDoor, type Exit } from '../world/exitDoor';
export const tables = (['pool', 'snooker'] as const).flatMap((game) =>
  Array.from({ length: 5 }, (_, i) => ({
    game,
    number: i + 1,
    x: game === 'pool' ? -3.85 : 3.85,
    z: -4 - i * 5.4,
    half: game === 'pool' ? 1.48 : 1.91,
  })),
);
export type Table = (typeof tables)[number];
export const nameOf = (s: Station) =>
  (s.game === 'pool' ? 'Pool' : s.game === 'darts' ? 'Darts' : 'Snooker') + ' ' + s.number;
export const entrance = { x: 0, z: -1.75, angle: 0, tilt: 0.26 };
export const approach = (t: Table) => ({
  x: t.x * 0.29,
  z: t.z + 1.2,
  angle: Math.atan2(-t.x * 0.71, 1.2),
  tilt: 0.32,
});
export const nearTable = (x: number, z: number) =>
  tables.find(
    (t) =>
      Math.hypot(Math.max(0, Math.abs(x - t.x) - t.half), Math.max(0, Math.abs(z - t.z) - t.half * 0.53)) <
      1.55,
  );
export const doorView = { x: 0, z: -2.35, angle: Math.PI, tilt: 0.19 };
export const exit: Exit = { z: 1.86, side: 1, to: 'Jamal' };
export function cameraFor(p: typeof entrance) {
  const s = Math.sin(p.angle),
    c = Math.cos(p.angle);
  const back = Math.min(
    3.15,
    s ? (Math.sign(s) * 10.9 - p.x) / s : Infinity,
    c ? ((c > 0 ? 1.32 : -31.3) - p.z) / c : Infinity,
  );
  const boom = Math.max(0.12, back);
  const lift = Math.min(1.25, Math.max(0, (3.15 - boom) * 0.58));
  const tilt = Math.atan2(1.28 + lift, boom) - Math.atan2(1.28, 3.15) + p.tilt;
  return { x: p.x + s * boom, y: 2.42 + lift, z: p.z + c * boom, tilt: Math.min(1.49, tilt) };
}
export const players = tables
  .filter((t) => t.number % 2 === 1)
  .map((t) => {
    const sign = t.game === 'pool' ? 1 : -1;
    return { t, sign, x: t.x - 0.71 - 0.22 * sign, z: t.z - sign * (t.half * 0.53 + 0.43) };
  });
export const guests = barGroup(-28.78, 1);
export function openFloor(x: number, z: number) {
  if (Math.abs(x) > 10.05 || z > 1.48 || z < -28.65 || !clearOfDoor(exit, x, z)) return false;
  if (
    lanes.some((t) => Math.abs(z - t.z) < 0.72 && t.side * x > 8.12) ||
    throwers.some((q) => Math.hypot(q.x - x, q.z - z) < 0.61) ||
    companions.some((q) => Math.hypot(q.x - x, q.z - z) < 0.55) ||
    players.some((q) => Math.hypot(q.x - x, q.z - z) < 0.56) ||
    guests.some((q) => Math.hypot(q.x - x, q.z - z) < 0.61)
  )
    return false;
  return tables.every((t) => Math.abs(x - t.x) > t.half + 0.34 || Math.abs(z - t.z) > t.half * 0.53 + 0.34);
}

// Board face at 10.94 m, with the line 2.37 m into the room. Keep the
// approach on the spectator side of each thrower, outside the throwing lane.
export const lanes = [-1, 1].flatMap((side) =>
  [1, 2, 4].map((gap, i) => ({
    game: 'darts' as const,
    number: i + 1 + (side > 0 ? 3 : 0),
    side,
    x: side * 8.57,
    z: -1.3 - gap * 5.4,
  })),
);
export type Lane = (typeof lanes)[number];
export type Station = Table | Lane;
export function dartView(t: Lane) {
  return { x: 7.66 * t.side, z: t.z + 1.16, angle: -t.side * 1.55, tilt: 0.18 };
}
export const nearStation = (x: number, z: number): Station | undefined =>
  lanes.find((t) => Math.abs(x - t.x) < 1.85 && Math.abs(z - t.z) < 1.68) ?? nearTable(x, z);
export const throwers = lanes.map((t) => ({ t, x: t.x - 0.26 * t.side, z: t.z + 0.26 * t.side }));
export const companions = players.flatMap(({ t, sign }, i) => {
  const others = [
    { x: t.x + 0.58, z: t.z + sign * (t.half * 0.53 + 0.56) },
    { x: t.x + 1.17, z: t.z - sign * (t.half * 0.53 + 0.58) },
    { x: t.x - 0.56, z: t.z + sign * (t.half * 0.53 + 0.61) },
  ];
  return others.slice(0, 1 + (i % 3)).map((q) => ({ ...q, t, yaw: Math.atan2(t.x - q.x, t.z - q.z) }));
});
