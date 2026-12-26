import { onTrailBridge, lakeRadius, hillside } from './highlands';
import { onPier } from './pier';
import { road, overWater, plankHeight } from './east';
import { bridgeHeight, river } from './life';
import { stationHeight } from './station';
import { atTennisTable } from './sportsCircles';
import { atGathering } from './gatherings';
import { bounds, onBuilding, porch, porchAt } from './village';
export type GroundPoint = { x: number; z: number };
export const tree = { x: -5.1, z: 2.1, radius: 1.07 };
export const platform = { half: 2.36, height: .76, steps: 3, tread: .36, width: 1.65 };
export const babaSeat = { x: tree.x + .62, z: tree.z + 1.61 };
export const babaName = 'Bishnu';
export function platformHeight(x:number,z:number) {
  const dx=x-tree.x, dz=Math.abs(z-tree.z);
  const {half,height,steps,tread,width}=platform;
  if(Math.max(Math.abs(dx),dz)<=half)return height;
  if(dx<=half || dz>width/2)return 0;
  const level=steps+1-Math.ceil((dx-half)/tread);
  return Math.max(0,level)*height/(steps+1);
}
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
  if(z>=46)return hillside(x,z);
  if(z>=24 && onTrailBridge(x))return 0;
  if(onPier(x,z))return .06;
  return (z>=24 || Math.abs(z-road.z)<road.half?0:plankHeight(x)) + bridgeHeight(z) + stationHeight(x,z) + terrainHeight(x, z) + platformHeight(x,z) + (porchAt(x, z) ? porch.rise : 0);
}

export function travel(from: GroundPoint, dx: number, dz: number) {
  let {x,z} = from;
  let bumped = false;
  function attempt(nx:number,nz:number) {
    nx=clamp(nx,bounds.west,bounds.east); nz=clamp(nz,bounds.north,bounds.south);
    if (overWater(nx,nz) || (nz>237 && lakeRadius(nx,nz)<1.01)) return;
    if (nz< -2.17 && nz>terraceEdge && nx>52.1 && nx<65.9) return;
    if (nz>river.near && nz<river.far && !onTrailBridge(nx) && !onPier(nx,nz) && Math.abs(nx)>river.width/2-.24) return;
    if (Math.hypot(nx-babaSeat.x,nz-babaSeat.z)<.8) return;
    if (onBuilding(nx,nz,.24) || atGathering(nx,nz) || atTennisTable(nx,nz)) return;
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
