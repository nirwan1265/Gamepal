import { shopWalk } from './shopWalk';
import { upperLevel } from './lakesidePath';
import { bridgeLevel,bridgeZ } from './jamalPath';
import { sukraVisitors } from './sukraPath';
import { displays as booths,terrace } from './gangaPath';
import { bhairav } from './northCourt';
import { shades,balloons,awning } from './maruCourt';
import { along, roadLength, roadPose } from './dallu';
import { squareX,squareZ,inSquare } from './oldTown';
import { margX } from './avenue';
import { canWalk,center,ground,run,top } from './hill';
import { promenades,stroller } from './courtLife';
import type { Frame,Part,Scene } from './scene';

/** Pedestrians, pilgrims, shoppers and the crowds and pigeons of the squares. */
export function peopleRenderer(
  { gl, u, draw, contact, cast: { people, locals, residents, pilgrims } }: Scene,
  { pigeons, flying }: { pigeons: Part[][]; flying: Part[] },
) {
  const routes = new Map<number, ReturnType<typeof shopWalk>>();
  function promenade(id:string,person:Part,x:number,z:number,dx:number,dz:number,phase:number,speed:number,size:number,y=.075){
    const q=contact.walker(id,t=>{
      const a=t*speed+phase;
      const yaw=Math.atan2(dx,dz)+(Math.cos(a)>0?0:Math.PI);
      return {x:x+dx*Math.sin(a),z:z+dz*Math.sin(a),yaw};
    },Math.abs(dz)>Math.abs(dx),canWalk);
    draw(person,q.x,y,q.z,size,q.yaw,.62*q.stride,true);
  }
  return {
    court({ p }: Frame) {
      if (p.z <= -run && p.x < 300) {
        for (let i = 0; i < promenades.length; i++) {
          const q=contact.follow('court'+i,t=>{
            const person=stroller(i,t);
            return {...person,z:person.z+center};
          });
          if (Math.hypot(p.x-q.x,p.z-q.z)>26) continue;
          draw(people[i % people.length], q.x, top, q.z, 0.32 + (i % 3) * 0.014, q.yaw, q.waiting?0:q.stride);
        }
      }
      if (p.z < -run + 45 && p.x < 300)
        pilgrims.forEach((part, i) => {
          const q=contact.follow('pilgrim'+i,t=>{
            const a=.82-t*.129+i*.062;
            return {x:14*Math.sin(a),z:center+14*Math.cos(a),yaw:a-Math.PI/2};
          });
          draw(part,q.x,top,q.z,.334-i*.014,q.yaw,q.waiting?0:Math.sin(q.clock*7+i)*.47);
        });
    },
    lanes({ cam, facing }: Frame) {
      for (let i = 0; i < 34; i++) {
        const q=contact.follow('walk'+i,t=>{
          const dist = 6 + (i * (roadLength - 12)) / 34 + 4 * Math.sin(t * 0.27 + i * 37);
          return {...roadPose(dist, (i % 2 ? 1 : -1) * (along(dist).width - 1.66)),dist};
        });
        if (!facing(q.x, q.z, 2) || Math.hypot(q.x-cam.x,q.z-cam.z)>31) continue;
        draw(
          residents[i % residents.length],
          q.x,
          ground(q.z, q.x),
          q.z,
          0.32 + (i % 3) * 0.017,
          q.yaw + (Math.cos(q.clock * 0.27 + i * 37) > 0 ? 0 : Math.PI),
          q.waiting ? 0 : 0.64 * Math.sin(q.dist * 5.2),
        );
      }
    },
    sukra({ cam, p, playerY, facing }: Frame) {
      const nearby = (x: number, z: number, range: number) =>
        facing(x, z, 3) && Math.hypot(x - cam.x, z - cam.z) < range;
      for (const [i, q] of sukraVisitors.entries()) {
        const homeX=squareX+q.x,homeZ=squareZ+q.z;
        if(Math.hypot(homeX-cam.x,homeZ-cam.z)>42) continue;
        // Bridge pedestrians follow the steps and stay on their own level.
        const span=q.x < -374 && Math.abs(q.z-bridgeZ)<1.25 && q.y>0;
        const flight=q.y>.1 && q.y<5.75 && q.z>=8 && q.x < -383 && upperLevel(q.x,q.z)>0;
        if(span || flight) {
          const route=(t:number)=>{
            const phase=t*.44+i*2.41;
            const distance=Math.sin(phase)*(span?1.28:2.1);
            const yaw=q.yaw+(Math.cos(phase)<0?Math.PI:0);
            const x=q.x+distance*Math.sin(q.yaw),z=q.z+distance*Math.cos(q.yaw);
            const level=span?bridgeLevel(x,z,true):upperLevel(x,z);
            return {x:squareX+x,z:squareZ+z,yaw,y:level+.075};
          };
          const id='bridge'+i;
          const person=contact.follow(id,route,.29,0,Infinity,!p.deck);
          if(nearby(person.x,person.z,34)) draw(residents[i%residents.length],person.x,person.y,person.z,
            .32+.012*(i%4),person.yaw,person.waiting?0:.57*Math.sin(person.clock*6+i),true);
          continue;
        }
        if (!routes.has(i)) routes.set(i, q.y <= 0.44 && q.y !== 0.33 ? shopWalk(i, q) : undefined);
        const route = routes.get(i);
        const sameLevel = Math.abs(q.y + 0.075 - playerY) < 1;
        const shopper = route && contact.walker('shop' + i, route.at, route.alongZ, route.clear, !sameLevel);
        const { x, z, yaw } = shopper ?? { x: homeX, z: homeZ, yaw: q.yaw };
        if (!shopper && sameLevel) contact.add({ x, z }, .29);
        if (nearby(x, z, 34)) {
          const stride = shopper?.stride ?? 0;
          draw(residents[i % residents.length], x, .075 + q.y, z, .32 + .012 * (i % 4), yaw, .57 * stride, true);
        }
      }
    },
    squares({ cam, p, time }: Frame) {
      if (inSquare(p) && p.x > squareX + 76) {
        for (const [i, q] of booths.entries()) {
          if (i % 3 !== 0) continue;
          const x = squareX + q.x - Math.sin(q.yaw) * 1.12,
            z = squareZ + q.z + 0.88;
          if (Math.hypot(x - cam.x, z - cam.z) < 44)
            draw(locals[(i / 3) % locals.length], x, 0.075 + terrace.height, z, 0.34, q.yaw);
        }
        people.forEach((person, i) => {
          promenade('booth'+i,person,squareX+(i%2?132:125.8),squareZ+72,0,20,i*3.44,.083,.33,.075+terrace.height);
        });
      }
      if (inSquare(p) && p.x < squareX + 58) {
        const x = squareX + bhairav.lookX,
          z = squareZ + bhairav.lookZ;
        gl.uniform4f(u.motion, 1, 0, 0, 0);
        draw(pilgrims[0], x - 3.33, 0.075, z - 1.53, 0.356, 1.32);
        draw(locals[2], x - 3.1, 0.075, z + 2.14, 0.34, 1.93);
        gl.uniform4f(u.motion, 0, 0, 0, 0);
        draw(people[2], x - 0.8, 0.075, z + 6.61, 0.35, -1.57);
        for (let i = 0; i < 12; i++) {
          const a = i * 7.97 + time * 0.74;
          const px = x - 10 + 1.8 * Math.cos(i * 7.67) + 0.39 * Math.cos(a),
            pz = z - 1 + 3.89 * Math.sin(i * 8.45) + 0.3 * Math.sin(a);
          if (Math.hypot(p.x - px, p.z - pz) > 0.41)
            draw(pigeons[0][Math.sin(4 * a) > 0.46 ? 1 : 0], px, 0.075, pz, 0.92, i + a * 0.27);
        }
        if (!p.race) people.forEach((part, i) => {
          promenade('square'+i,part,squareX+36,squareZ+127.11+.53*(i%2),9,0,i*.096,.206,.294+i*.01);
        });
      }
      if (p.x > squareX && p.z > squareZ + 115 && p.z < squareZ + 225) {
        // A small flock circles above the open market, banking away from the stairs.
        for (let i = 0; i < 5; i++) {
          const a = time * 0.48 + i * 0.18,
            x = 65 + (8 + i * 0.32) * Math.sin(a),
            z = 144 + 6 * Math.cos(a) + i * 0.5;
          const flap = Math.round(3 + 3 * Math.sin(time * 18 + i * 1.32));
          draw(
            flying[flap],
            squareX + x,
            5.64 + 1.1 * Math.sin(a * 2) + i * 0.21,
            squareZ + z,
            1,
            Math.atan2((8 + i * 0.32) * Math.cos(a), -6 * Math.sin(a)),
          );
        }
        for (let i = 0; i < 19; i++) {
          const phase = time * 1.84 + i * 4.35;
          const x = squareX + (i < 10 ? 62 : 48) + 2.32 * Math.sin(i * 7.23) + 0.31 * Math.cos(phase);
          const z = squareZ + (i < 10 ? 144 : 169.32) + 1.53 * Math.cos(i * 3.74) + 0.21 * Math.sin(phase);
          if (Math.hypot(x - p.x, z - p.z) > 0.39)
            draw(
              pigeons[i % 5 === 0 ? 1 : 0][Math.sin(phase * 2) > 0.33 ? 1 : 0],
              x,
              0.075,
              z,
              0.87,
              i + 0.59 * Math.sin(phase),
            );
        }
        for (const [x, y, z] of [
          [52, 8.21, 166.21],
          [51, 8.21, 166.21],
          [74, 10.09, 161.01],
          [72, 10.09, 161.01],
          [50.73, 9.05, 141],
          [50.73, 9.05, 142.31],
        ])
          draw(pigeons[0][0], squareX + x, y, squareZ + z, 1, x + 0.7 * Math.sin(time + y + x));
        pilgrims.forEach((part, i) => {
          const a = time * 0.227 + i * 0.14,
            x = 66.6 + 8.53 * Math.sin(a);
          draw(
            part,
            squareX + x,
            0.075,
            squareZ + 153.18 + i * 0.73,
            0.34,
            Math.cos(a) > 0 ? 1.57 : -1.57,
            Math.sin(time * 6.1 + i) * 0.58,
          );
        });
        gl.uniform4f(u.tablePose, 1, 1, 0.13 + 0.13 * Math.sin(time * 2), 0);
        shades.forEach(([x, z], i) =>
          draw(locals[i], squareX + x + 0.4, 0.024, squareZ + z + 0.28, 0.334, Math.PI),
        );
        draw(locals[1], squareX + 88.63, 0.04, squareZ + 172.51, 0.351, 0);
        draw(locals[0], squareX + 96.91, 0.04, squareZ + 172.51, 0.336, 0);
        draw(people[3], squareX + 88.6, 0.65, squareZ + 148.45, 0.342, 0);
        draw(locals[2], squareX + 50.09, 1.189, squareZ + 146, 0.34, 1.57);
        draw(people[2], squareX + 80, 0.132, squareZ + 159.26, 0.34, Math.PI);
        gl.uniform4f(u.tablePose, 0, 0, 0, 0);
        draw(people[3], squareX + awning[0] - 0.41, 0.075, squareZ + awning[1], 0.344, 1.57);
        draw(
          people[1],
          squareX + balloons[0] + 0.51,
          0.075,
          squareZ + balloons[1],
          0.337,
          0.2 * Math.sin(time),
        );
      }
    },
    promenades({ p, nearMarg }: Frame) {
      if (!p.race) people.forEach((part, i) => {
        if (p.x > squareX && p.z > squareZ + 115 && p.z < squareZ + 225) {
          promenade('market'+i,part,squareX+58.4+i*.85,squareZ+171,0,16,i*1.62,.214,.36);
          promenade('stalls'+i,part,squareX+48,squareZ+150.65+i*.98,6,0,i*1.62,.214,.346);
          promenade('laneWalk'+i,part,squareX+85.98+i*.29,squareZ+185,0,-3,i*1.62,.214,.34);
        }
        if (nearMarg) {
          const shopX = margX + (i % 2 ? 1 : -1) * (11.34 + i * 0.38);
          for (const [mid,radius,angle] of [[176,29,0],[239,31,2.8],[289,22,.81],[341,30,1.2]]) {
            if(Math.abs(mid-p.z)<65+radius)
              promenade('marg'+mid+'-'+i,part,shopX,mid,0,radius,i*2.1+angle,.083,.33);
          }
        }
        if (p.z < -run + 45 && p.x < 300){
          const q=contact.follow('ring'+i,t=>{
            const a=i*1.71-t*.129;
            return {x:14*Math.sin(a),z:center+14*Math.cos(a),yaw:a-Math.PI/2};
          });
          draw(part,q.x,top,q.z,.33,q.yaw,q.waiting?0:Math.sin(q.clock*7+i)*.69);
        }
      });
    },
  };
}
