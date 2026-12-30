// Draws a rider on a vehicle in any world: turning wheels, leaning, braking dive, the drift hop,
// and the smoke and sparks at the back wheel. Every renderer uses this one.
import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { cycleMesh, cycleTrim } from '../lounge/cycles';
import { villageMesh } from '../lounge/mesh';
import { vehicles, type Vehicle } from '../lounge/rentals';
import { hopHeight, speedOf, tierOf, type Drive } from './drive';

export type Ridden = { x: number; z: number; yaw: number; bike?: Vehicle; travel?: number; ride?: Drive };
const seat = 0.246;
const smoke = '#cfc9c2',
  sparks = ['#4fc3ff', '#ff9d2e', '#c86bff'];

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
  return (p: Ridden, ground: number, rider: T, riderSize: number, time: number) => {
    const { bike, ride: d, travel = 0 } = p;
    if (!bike) return;
    const { motor } = vehicles[bike];
    const lean = d?.lean ?? 0,
      pitch = d?.pitch ?? 0;
    // Tipping back or forward turns about a wheel, so lift the middle to match.
    const y = ground + (d ? hopHeight(d) : 0) + 0.5 * Math.abs(Math.sin(pitch));
    const s = Math.sin(p.yaw),
      c = Math.cos(p.yaw);

    gl.uniform4f(u.motion, 0, 0, 0, lean);
    gl.uniform1f(u.dive, pitch);
    gl.uniform3f(u.riding, 0, travel / 0.32, travel / 0.89);
    draw(part(bike, () => cycleMesh(bike)), p.x, y, p.z, 1, p.yaw);
    draw(part(motor ? 'motor' : 'cycle', () => cycleTrim(motor)), p.x, y, p.z, 1, p.yaw);
    gl.uniform3f(u.riding, motor ? 2 : 1, 0, travel / 0.89);
    // Keep the rider on the seat while it leans.
    const up = seat * Math.cos(pitch),
      left = -up * Math.sin(lean),
      front = seat * Math.sin(pitch);
    draw(rider, p.x + left * c + front * s, y + up * Math.cos(lean), p.z - left * s + front * c, riderSize, p.yaw);
    gl.uniform3f(u.riding, 0, 0, 0);
    gl.uniform1f(u.dive, 0);
    gl.uniform4f(u.motion, 0, 0, 0, 0);

    if (!d || (!d.drift && !d.boost)) return;
    const tier = tierOf(d),
      pace = speedOf(d);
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
