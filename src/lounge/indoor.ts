import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { steer, follow } from '../games/followCamera';
import { gait, withMoves } from '../character/moves';
import { rideDrawer } from '../vehicles/drawRide';
import { chase, controls, drive, parked, type Drive } from '../vehicles/drive';
import { specs } from '../vehicles/specs';
import type { Vehicle } from '../vehicles/garage';

export type IndoorPose = {
  x: number;
  z: number;
  yaw: number;
  angle: number;
  tilt: number;
  stride: number;
  phase?: number;
  run?: number;
  travel?: number;
  bike?: Vehicle;
  ride?: Drive;
  distanceScale?: number;
  emote?: string;
  time?: number;
};

export function indoorStep(
  p: IndoorPose,
  x: number,
  z: number,
  dt: number,
  speed: number,
  clear: (x: number, z: number) => boolean,
  locked: boolean,
  dragging: boolean,
  tilt: number,
) {
  if (p.bike) return indoorRide(p, x, z, dt, clear, dragging, tilt);
  p.ride = undefined;
  const sin = Math.sin(p.angle),
    cos = Math.cos(p.angle);
  const [sx, sz] = locked ? steer(p, x, z, dt) : [x * cos + z * sin, z * cos - x * sin];
  if (locked && !dragging) {
    follow(p, p.yaw, dt);
    p.tilt += (tilt - p.tilt) * (1 - Math.exp(-12 * dt));
  }
  const v = (dt * speed) / Math.max(1, Math.hypot(sx, sz));
  const dx = v * sx,
    dz = v * sz;
  const px = p.x,
    pz = p.z;
  if (clear(p.x + dx, p.z)) p.x += dx;
  if (clear(p.x, p.z + dz)) p.z += dz;
  const delta = Math.hypot(p.x - px, p.z - pz);
  if (delta && !locked) p.yaw = Math.atan2(dx, dz);
  p.travel = (p.travel ?? 0) + delta;
  gait(p, delta, dt);
  if (delta) p.emote = undefined;
  p.time = (p.time ?? 0) + dt;
  return { delta, dz };
}

// Bicycles indoors: the same physics as outside, held to a careful speed.
function indoorRide(p: IndoorPose, x: number, z: number, dt: number, open: (x: number, z: number) => boolean, dragging: boolean, tilt: number) {
  const { x: px, z: pz } = p;
  p.ride ??= parked();
  const spec = { ...specs[p.bike!], top: 5 };
  drive(p, p.ride, spec, controls(x, z, true, false), dt, { open });
  chase(p, p, p.ride, dt, dragging);
  if (!p.ride.look) p.tilt += (tilt - p.tilt) * (1 - Math.exp(-3 * dt));
  const dz = p.z - pz,
    delta = Math.hypot(p.x - px, dz),
    back = (p.x - px) * Math.sin(p.yaw) + dz * Math.cos(p.yaw) < 0;
  p.travel = (p.travel ?? 0) + (back ? -delta : delta);
  p.emote = undefined;
  p.time = (p.time ?? 0) + dt;
  gait(p, 0, dt);
  return { delta, dz };
}

/** Draws the player in any indoor world, on foot or on a bicycle. */
export function indoorRider<T>(
  gl: GL,
  u: Record<string, ReturnType<GL['getUniformLocation']>>,
  upload: (data: Float32Array) => T,
  draw: (part: T, x: number, y: number, z: number, size: number, yaw: number, stride: number) => void,
) {
  const ride = rideDrawer(gl, u, upload, (part, x, y, z, size, yaw) => draw(part, x, y, z, size, yaw, 0));
  return (p: IndoorPose, player: T) => {
    if (p.bike) ride(p, 0, player, 0.36, p.time ?? 0);
    else withMoves(gl, u, p, p.time ?? 0, () => draw(player, p.x, 0, p.z, 0.37, p.yaw, p.stride));
  };
}
