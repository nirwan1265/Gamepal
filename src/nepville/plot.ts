import { focal } from '../lounge/terrain';
import { catalog, type Plant } from './farm';

export const stageNames=['Sown','Seedling','Growing','Ripe'] as const;
export function growth(p:Plant,now:number){
  const remaining=(p.readyAt-now)/(catalog[p.id].seconds*1000);
  return remaining<=0?3:remaining<=.5?2:remaining<=.85?1:0;
}

export type Point={x:number;z:number};
export type Camera=Point & {y:number;angle:number;tilt:number};
export const barn={x:-4.7,z:-8.8};
export const pen={left:5.9,right:11.8,near:1.9,far:-5.5};
export const trees=[{x:-6.9,z:-2.95},{x:-10.1,z:-3.5},{x:-7.8,z:.65},{x:-11,z:.1}];
export const stock=['hen','cow','goat','yak'] as const;

// Extend the original rectangle a strip at a time so planted rows never shift.
const beds:Point[]=[];
function row(z:number,xs:number[]){for(const x of xs)beds.push({x:x*2.12,z});}
for(const z of [-1,1,-3])row(z,[-1,0,1]);
for(const z of [-3,-1,1])row(z,[2]);
row(3,[-1,0,1,2]);
for(const z of [-3,-1,1,3])row(z,[-2]);
row(-5,[-2,-1,0,1,2]);
export const plots:readonly Point[]=beds;
// Approach from a side, so the farmer works from a furrow rather than the crop centre.
export function tendingPoint(from:Point,index:number) {
  const {x,z}=plots[index],dx=from.x-x,dz=from.z-z;
  return Math.abs(dx)>Math.abs(dz)?{x:x+Math.sign(dx)*1.06,z}:{x,z:z+(dz<0?-1:1)};
}
export function animalAt(index:number,t:number){
  const phase=t*(index===0?.88:.49)+index*2.17;
  return {x:7.42+(index%2)*2.85+.57*Math.sin(phase),z:-.05-Math.floor(index/2)*3.57+.62*Math.cos(phase),
    yaw:phase+Math.PI/2,stride:Math.sin(phase*8)*.19};
}

export function canWalk(x:number,z:number){
  if(x>=-30.6&&x<=-27&&z>2&&z<5)return true;
  if(Math.abs(x)>28 || z< -14 || z>38 || x>24.3)return false;
  if(Math.abs(x-barn.x)<3.1 && Math.abs(z-barn.z)<2.37)return false;
  if(x>pen.left-.2&&x<pen.right+.2&&z>pen.far-.2&&z<pen.near+.2)return false;
  return true;
}

export function farmCamera(target:Point,angle:number,distance:number,tilt:number):Camera {
  const reach=distance*Math.cos(tilt);
  return {x:target.x+reach*Math.sin(angle),z:target.z+reach*Math.cos(angle),y:distance*Math.sin(tilt),angle,tilt};
}

// The tap ray and rendering share vertical field of view and camera rotation.
export function groundAt(cam:Camera,x:number,y:number,width:number,height:number,level=0){
  const vertical=(1-2*y/height)/focal;
  const down=Math.sin(cam.tilt)-vertical*Math.cos(cam.tilt);
  if(down<.01)return;
  const depth=(cam.y-level)/down;
  const side=(2*x-width)/height*depth/focal;
  const ahead=depth*(Math.cos(cam.tilt)+vertical*Math.sin(cam.tilt));
  return {x:cam.x+side*Math.cos(cam.angle)-ahead*Math.sin(cam.angle),
          z:cam.z-side*Math.sin(cam.angle)-ahead*Math.cos(cam.angle)};
}
export function bedAt(p:Point,count:number) {
  return plots.findIndex((b,i)=>i<count&&Math.abs(b.x-p.x)<=1.055&&Math.abs(b.z-p.z)<1);
}

// Search quarter-metre steps only when a player chooses a destination.
export function aisleRoute(start:Point,end:Point,clear:(x:number,z:number)=>boolean):Point[]{
  const queue=[{x:Math.round(start.x*4),z:Math.round(start.z*4),parent:-1}];
  const key=(x:number,z:number)=>(x+128)*256+z+80;
  const visited=new Set([key(queue[0].x,queue[0].z)]);
  for(let at=0;at<queue.length;at++){
    const node=queue[at];
    if(Math.hypot(node.x/4-end.x,node.z/4-end.z)<.26){
      const path=[end];
      for(let i=at;i>0;i=queue[i].parent)path.push({x:queue[i].x/4,z:queue[i].z/4});
      return path.reverse();
    }
    const directions=[[1,0],[-1,0],[0,1],[0,-1]];
    for(const [dx,dz] of directions){
      const x=node.x+dx,z=node.z+dz,k=key(x,z);
      if(visited.has(k)||!clear(x/4,z/4))continue;
      visited.add(k);queue.push({x,z,parent:at});
    }
  }
  return [];
}
