import { inCameraPath,margLoop,margTraffic,van } from './jamalPath';
import { gap,speed,streams,vehicleAt } from './cityTraffic';
import { sukraVehicles,sukraRicks,sukraBikes } from './sukraPath';
import { trafficAt,trafficLength } from './dallu';
import { squareX,squareZ } from './oldTown';
import { microvan as microvanMesh,tempo as tempoMesh } from './kantiPathStreet';
import type { Camera,Frame,Part,Scene } from './scene';

export type Fleet = {
  minivan: Part;
  taxi: Part;
  taxiAt: (distance: number) => Part;
  cars: Part[];
  closeCars: Part[];
  bus: Part;
  cab: Part;
};

// Where a vehicle waits between leaving one end of its lane and joining the other.
const offRoad = { x: 1e6, z: 1e6, yaw: 0 };

/** Moving and parked vehicles on the Dallu road, Durbar Marg, Sukra Path and the two-way
 * road from New Road and Kanti Path through Jamal to Mayalu. */
export function trafficRenderer(
  { gl, u, draw, upload, bikeMesh, trim, contact, cast: { people } }: Scene,
  { minivan, taxi, taxiAt, cars, closeCars, bus, cab }: Fleet,
) {
  // Kathmandu's electric tempos and microvans for Kanti Path.
  const tempo = upload(tempoMesh()), microbus = upload(microvanMesh('#2f8a4c')());
  // A motorbike and its rider; the wheels and pedalling follow the traffic clock.
  function rider(cam: Camera, x: number, z: number, yaw: number, clock: number, i: number) {
    gl.uniform3f(u.riding, 0, clock * 18, clock * 6);
    draw(bikeMesh('street'), x, 0.08, z, 1, yaw);
    if (Math.hypot(x-cam.x,z-cam.z)<11) trim(true,x,.08,z,1,yaw);
    gl.uniform3f(u.riding, 2, 0, clock * 6);
    draw(people[i % 4], x, 0.326, z, 0.36, yaw);
    gl.uniform3f(u.riding, 0, 0, 0);
  }
  return {
    dallu({ cam, facing }: Frame) {
      const trafficCount = 22;
      for (let i = 0; i < trafficCount; i++) {
        const car=i%3===0;
        const q = contact.traffic('dallu',i,trafficCount,trafficLength,5.2,t=>trafficAt(t * 5.2 + i * trafficLength / trafficCount - 12),car?.94:.44,car?1.45:.55);
        const angle = q.yaw;
        if (!facing(q.x, q.z, 3) || Math.hypot(q.x - cam.x, q.z - cam.z) > 58) continue;
        if (i % 3 === 0) draw(i % 2 ? minivan : taxiAt(Math.hypot(q.x-cam.x, q.z-cam.z)), q.x, 0.08, q.z, 0.89, angle);
        else rider(cam, q.x, q.z, angle, q.clock, i);
      }
    },
    jamal({ cam, p, playerY, facing }: Frame) {
      const nearby = (x: number, z: number, range: number) =>
        facing(x, z, 3) && Math.hypot(x - cam.x, z - cam.z) < range;
      const obscures = (x: number, z: number, radius: number) =>
        cam.y < 6 && !p.deck && inCameraPath(cam, p, x, z, radius);
      const parked = (row: number[][], range: number, clearance: number, model: Part, size = 1) => {
        for (const [u, v, yaw] of row) {
          const x = squareX + u,
            z = squareZ + v;
          if (playerY<1.6) {
            if (row===sukraBikes) {
              // Ason and Jamal already check these parked bikes in canWalk.
              if (u > -185) contact.add({x,z},.22,yaw,.56);
            } else contact.add({x,z},clearance*.42,yaw,clearance*.58);
          }
          if (nearby(x, z, range) && (row === sukraBikes || !obscures(x, z, clearance)))
            draw(model === taxi ? taxiAt(Math.hypot(x-cam.x,z-cam.z)) : model, x, 0.075, z, size, yaw);
        }
      };
      parked([van], 51, 2.4, minivan, 0.86);
      const near = (x: number, z: number) => Math.hypot(cam.x - x, cam.z - z) < 19;
      if (cam.x < squareX - 320) {
        // The stream that circles Mayalu and Durbar Marg.
        const count = Math.floor(margLoop / 13);
        for (let i = 0; i < count; i++) {
          const isBike = (i + 1) % 3 !== 0;
          const at = (t: number) => {
            const q = margTraffic((t * 8.46 + (margLoop * i) / count + 16) % margLoop);
            return { x: q.x + squareX, z: q.z + squareZ, yaw: q.yaw };
          };
          const { x, z, yaw, clock } = contact.traffic('marg', i, count, margLoop, 8.46, at, isBike ? .45 : .97, isBike ? .57 : 1.25, playerY > 1.7);
          if (!nearby(x, z, 82)) continue;
          if (isBike) rider(cam, x, z, yaw, clock, i);
          else draw(i === 3 ? minivan : (near(x, z) ? closeCars : cars)[(i + 1) % cars.length], x, 0.08, z, 0.97, yaw);
        }
      }
      // Four lanes, two each way, from Kanti Path and New Road round the bend to Jamal and
      // Mayalu. See cityTraffic.ts for who goes where and why nobody meets at the crossing.
      if (cam.x < squareX - 90 || cam.z < squareZ - 40) {
        for (const stream of streams) {
          const { name, count } = stream;
          for (let i = 0; i < count; i++) {
            const isBus = name === 'c' && i % 8 === 4;
            const isBike = !isBus && i % 3 !== 0;
            const at = (t: number) => {
              const q = vehicleAt(stream, i, t);
              return q ? { x: q.x + squareX, z: q.z + squareZ, yaw: q.yaw } : offRoad;
            };
            const { x, z, yaw, clock } = contact.traffic('two' + name, i, count, count * gap, speed, at,
              isBus ? 1.3 : isBike ? 0.45 : 0.97, isBus ? 3.44 : isBike ? 0.57 : 1.25, playerY > 1.7);
            if (x > 1e5 || !nearby(x, z, 92)) continue;
            if (isBus) draw(bus, x, 0.08, z, 0.97, yaw - Math.PI / 2);
            else if (isBike) rider(cam, x, z, yaw, clock, i + 1);
            else if (name !== 'a' && i % 12 === 3) draw(tempo, x, 0.08, z, 1, yaw);
            else if (name !== 'a' && i % 12 === 9) draw(microbus, x, 0.08, z, 1, yaw);
            else if (i % 4 === 3) draw(minivan, x, 0.08, z, 0.86, yaw);
            else draw(i % 2 ? taxiAt(Math.hypot(cam.x - x, cam.z - z)) : (near(x, z) ? closeCars : cars)[i % cars.length], x, 0.08, z, 0.95, yaw);
          }
        }
      }
      parked(sukraVehicles, 61, 2.25, taxi, 0.93);
      parked(sukraRicks, 42, 1.6, cab);
      parked(sukraBikes, 35, 1.1, bikeMesh('street'));
    },
  };
}
