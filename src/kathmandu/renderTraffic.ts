import { inCameraPath,lakeTraffic,trafficLengths,van } from './jamalPath';
import { sukraVehicles,sukraRicks,sukraBikes } from './sukraPath';
import { trafficAt,trafficLength } from './dallu';
import { squareX,squareZ } from './oldTown';
import { newRoadLoop,kantiLoops,hiddenStretch } from './newRoadPath';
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

/** Moving and parked vehicles on the Dallu road, Jamal's lake lanes, Sukra Path, New Road and Kanti Path. */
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
      if (cam.x < squareX - 320) {
        for (let lane = 0; lane < trafficLengths.length; lane++) {
          const loop = trafficLengths[lane],
            count = Math.floor(loop / 13);
          for (let i = 0; i < count; i++) {
            const isBus = lane === 2 && i % 8 === 2;
            const isBike = lane === 0 || lane === 3 || (i + lane) % 3 !== 0;
            const at=(t:number)=>{
              const q=lakeTraffic(lane,(t*(5.9+.64*lane)+(loop*i)/count+lane*4)%loop);
              return {x:q.x+squareX,z:q.z+squareZ,yaw:q.yaw};
            };
            const q=contact.traffic('lane'+lane+'-',i,count,loop,5.9+.64*lane,at,
              isBus?1.3:isBike?.45:.97,isBus?3.44:isBike?.57:1.25,playerY>1.7);
            const {x,z}=q;
            if (!nearby(x,z,82)) continue;
            if (isBus) draw(bus, x, 0.08, z, 0.97, q.yaw - Math.PI / 2);
            else if (isBike) rider(cam, x, z, q.yaw, q.clock, i);
            else draw(i === 3 ? minivan : (Math.hypot(cam.x-x,cam.z-z)<19?closeCars:cars)[(i + lane) % cars.length], x, 0.08, z, 0.97, q.yaw);
          }
        }
      }
      // New Road keeps left: along Kanti Path from the right, in through the gate, round
      // the statue and out again to the left; other traffic runs both ways on Kanti Path.
      if (cam.z < squareZ - 40 && (cam.x > squareX + 20 || cam.z < squareZ - 300)) {
        for (const [name, loop, speed] of [
          ['newroad', newRoadLoop, 5.4],
          ['kanti0', kantiLoops[0], 6.4],
          ['kanti1', kantiLoops[1], 6.1],
          ['kanti2', kantiLoops[2], 5.2],
        ] as const) {
          const count = Math.floor(loop.length / 15);
          for (let i = 0; i < count; i++) {
            const isBike = i % 3 !== 0;
            const at = (t: number) => {
              const q = loop.at(t * speed + (loop.length * i) / count);
              return { x: q.x + squareX, z: q.z + squareZ, yaw: q.yaw };
            };
            const q = contact.traffic(name, i, count, loop.length, speed, at, isBike ? 0.45 : 0.97, isBike ? 0.57 : 1.25);
            if (hiddenStretch(q.x - squareX) || !nearby(q.x, q.z, 90)) continue;
            if (isBike) rider(cam, q.x, q.z, q.yaw, q.clock, i + 1);
            else if (name !== 'newroad' && i % 6 === 3) draw(i % 12 === 3 ? tempo : microbus, q.x, 0.08, q.z, 1, q.yaw);
            else
              draw(i % 4 === 3 ? minivan : i % 2 ? taxiAt(Math.hypot(cam.x - q.x, cam.z - q.z))
                : (Math.hypot(cam.x - q.x, cam.z - q.z) < 19 ? closeCars : cars)[i % cars.length], q.x, 0.08, q.z, i % 4 === 3 ? 0.86 : 0.95, q.yaw);
          }
        }
      }
      parked(sukraVehicles, 61, 2.25, taxi, 0.93);
      parked(sukraRicks, 42, 1.6, cab);
      parked(sukraBikes, 35, 1.1, bikeMesh('street'));
    },
  };
}
