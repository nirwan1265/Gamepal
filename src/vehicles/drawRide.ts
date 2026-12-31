// Draws a rider on a vehicle in any world: turning wheels, steering, leaning, braking dive, the
// drift hop and landing, tyre marks, and the smoke and sparks at the back wheel. Every renderer
// uses this one.
import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { villageMesh } from '../lounge/mesh';
import { hopHeight, speedOf, tierOf, type Drive } from './drive';
import { vehicles, type Vehicle } from './garage';
import { bikeModel } from './models';

export type Ridden = { x: number; z: number; yaw: number; bike?: Vehicle; travel?: number; ride?: Drive };
const seat = 0.246;
const smoke = '#cfc9c2',
  sparks = ['#4fc3ff', '#ff9d2e', '#c86bff'];

/** Tyre marks: one is left every so many metres of drifting, and shrinks away after some seconds. */
const marks = { every: 0.4, last: 2.6, most: 60 };
/** One metre long; drawn as long as the gap it fills. */
function mark() {
  const m = villageMesh(true);
  m.quad([-0.06, 0, -0.55], [-0.06, 0, 0.55], [0.06, 0, 0.55], [0.06, 0, -0.55], '#2c2a2b');
  return m.vertices();
}

function ball(color: string) {
  const m = villageMesh(true);
  m.crown(0, 0, 0, 1, color);
  return m.vertices();
}

export function rideDrawer<T>(
  gl: GL,
  u: Record<string, ReturnType<GL['getUniformLocation']>>,
  upload: (data: Float32Array) => T,
  draw: (part: T, x: number, y: number, z: number, size: number, yaw: number) => void,
) {
  const parts = new Map<string, T>();
  const part = (key: string, make: () => Float32Array) => {
    if (!parts.has(key)) parts.set(key, upload(make()));
    return parts.get(key)!;
  };
  let trail: { x: number; y: number; z: number; yaw: number; long: number; at: number }[] = [];
  let from: { x: number; z: number } | undefined; // where the last mark ended
  return (p: Ridden, ground: number, rider: T, riderSize: number, time: number) => {
    const { bike, ride: d, travel = 0 } = p;
    if (!bike) return;
    const { motor } = vehicles[bike];
    const lean = d?.lean ?? 0,
      pitch = d?.pitch ?? 0,
      wheel = d?.wheel ?? 0;
    // Tipping back or forward turns about a wheel, so lift the middle to match.
    const y = ground + (d ? hopHeight(d) : 0) + 0.5 * Math.abs(Math.sin(pitch));
    const s = Math.sin(p.yaw),
      c = Math.cos(p.yaw);

    gl.uniform4f(u.motion, 0, 0, 0, lean);
    gl.uniform1f(u.dive, pitch);
    gl.uniform3f(u.riding, wheel, travel / 0.32, travel / 0.89);
    draw(part(bike, () => bikeModel(bike)), p.x, y, p.z, 1, p.yaw);
    gl.uniform3f(u.riding, motor ? 2 : 1, wheel, travel / 0.89);
    // Keep the rider on the seat while it leans, and let them sink a little as it lands.
    const up = (seat - 0.03 * (d?.squash ?? 0)) * Math.cos(pitch),
      left = -up * Math.sin(lean),
      front = seat * Math.sin(pitch);
    draw(rider, p.x + left * c + front * s, y + up * Math.cos(lean), p.z - left * s + front * c, riderSize, p.yaw);
    gl.uniform3f(u.riding, 0, 0, 0);
    gl.uniform1f(u.dive, 0);
    gl.uniform4f(u.motion, 0, 0, 0, 0);

    if (!d) return;
    const tier = tierOf(d),
      pace = speedOf(d);
    const rear = { x: p.x - s * 0.49, z: p.z - c * 0.49 };
    if (!d.drift || d.hop || pace < 1) from = undefined;
    else {
      from ??= rear;
      const [dx, dz] = [rear.x - from.x, rear.z - from.z],
        long = Math.hypot(dx, dz);
      if (long > marks.every) {
        if (long < 3) trail.push({ x: from.x + dx / 2, y: ground + 0.02, z: from.z + dz / 2, yaw: Math.atan2(dx, dz), long, at: time });
        from = rear;
      }
    }
    trail = trail.filter((t) => time >= t.at && time - t.at < marks.last).slice(-marks.most);
    for (const t of trail) draw(part('mark', mark), t.x, t.y, t.z, t.long * Math.min(1, (marks.last - (time - t.at)) * 1.6), t.yaw);
    if (!d.drift && !d.boost) return;
    for (let k = 0; k < 9; k++) {
      const spark = k > 3;
      if (spark ? !tier && !d.boost : !d.drift) continue;
      const age = (time * (spark ? 3.4 : 1.9) + k * 0.37) % 1,
        wide = Math.sin(k * 5.3 + Math.floor(time * 3 + k)) * age * (spark ? 0.5 : 0.3);
      const back = 0.52 + age * (spark ? 0.7 : 0.9);
      const size = Math.sin(Math.PI * age) * (spark ? 0.05 : 0.17);
      const color = spark ? sparks[Math.max(0, (d.boost ? 2 : tier) - 1)] : smoke;
      if (pace > 1)
        draw(
          part(color, () => ball(color)),
          p.x - s * back + c * wide,
          ground + 0.05 + age * (spark ? 0.34 * Math.abs(Math.sin(k * 3)) : 0.2),
          p.z - c * back - s * wide,
          size,
          k,
        );
    }
  };
}
