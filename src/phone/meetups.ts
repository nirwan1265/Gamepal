// Where a friend stands in Kathmandu for each meeting spot in friends.ts.
import { canWalk } from "../kathmandu/hill";
import { heritageStops } from "../kathmandu/oldTown";

export type Meetup = { x: number; z: number; yaw: number; stop: { x: number; z: number; lookX: number; lookZ: number; name: string } };
/** A few steps ahead and to one side of the stop you arrive at, so that you see each other. */
export function meetupAt(name: string): Meetup | undefined {
  const stop = heritageStops.find((s) => s.name === name);
  if (!stop) return;
  const facing = Math.atan2(stop.lookX - stop.x, stop.lookZ - stop.z);
  for (const reach of [3.4, 2.8, 3.8, 2])
    for (const turn of [0.75, -0.75, 1.1, -1.1, 0.4, -0.4, 1.6, -1.6, 0, 2.4, -2.4, Math.PI]) {
      const x = stop.x + reach * Math.sin(facing + turn),
        z = stop.z + reach * Math.cos(facing + turn);
      // Clear all round, so that nobody stands inside a wall or a stall.
      if ([[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([u, v]) => canWalk(x + u, z + v)))
        return { x, z, yaw: facing + turn + Math.PI, stop };
    }
}
/** Near enough to say hello. */
export const metUp = (m: { x: number; z: number }, p: { x: number; z: number }) =>
  Math.hypot(m.x - p.x, m.z - p.z) < 4.2;
