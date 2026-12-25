import { atGathering } from './gatherings';
import { bounds, onBuilding, porch, porchAt } from './village';
export type GroundPoint = { x: number; z: number };
export const tree = { x: -5.1, z: 2.1, radius: 1.07 };
export const stair = { left: 3, right: 8.5, front: -.4, count: 7, tread: .43, rise: .19 };
export const terraceEdge = stair.front - stair.tread * stair.count;
export const stairways = [-32, 0, 27].map(offset => ({ left: stair.left + offset, right: stair.right + offset }));
export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

export function terrainHeight(x: number, z: number) {
  if (z <= terraceEdge) return stair.count * stair.rise;
  if (!stairways.some(s => x >= s.left && x <= s.right)) return 0;
  return clamp(Math.ceil((stair.front - z) / stair.tread), 0, stair.count) * stair.rise;
}
export function floorHeight(x: number, z: number) {
  return terrainHeight(x, z) + (porchAt(x, z) ? porch.rise : 0);
}

export function travel(from: GroundPoint, dx: number, dz: number) {
  let {x,z} = from;
  let bumped = false;
  function attempt(nx:number,nz:number) {
    nx=clamp(nx,bounds.west,bounds.east); nz=clamp(nz,bounds.north,bounds.south);
    if (onBuilding(nx,nz,.24) || atGathering(nx,nz)) return;
    if (Math.hypot(nx-tree.x,nz-tree.z)<tree.radius+.26) { bumped=true; return; }
    if (Math.abs(floorHeight(nx,nz)-floorHeight(x,z))>stair.rise+.001) return;
    x=nx; z=nz;
  }
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));
  for(let i=0;i<steps;i++){ attempt(x+dx/steps,z); attempt(x,z+dz/steps); }
  return {x,z,bumped};
}

export const pitch=.225;
export const focal=1.76;
export function project(p: GroundPoint,y:number,camera:{x:number;y:number;z:number},aspect:number) {
  const angle=(camera as {angle?:number}).angle || 0;
  const deltaX=p.x-camera.x, deltaZ=p.z-camera.z;
  const horizontal=deltaX*Math.cos(angle)-deltaZ*Math.sin(angle);
  const dz=-deltaX*Math.sin(angle)-deltaZ*Math.cos(angle), dy=y-camera.y;
  const depth=dz*Math.cos(pitch)-dy*Math.sin(pitch);
  return {x:.5+horizontal*focal/(2*depth*aspect),y:.5-(dy*Math.cos(pitch)+dz*Math.sin(pitch))*focal/(2*depth),depth};
}
