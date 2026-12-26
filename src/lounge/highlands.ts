// Metres in the same coordinate system as the courtyard. The route crosses
// two short climbs, then levels out for the gallop and the alpine lake.
export const trailBridges = [-40, 76];
export const onTrailBridge = (x:number) => trailBridges.some(center => Math.abs(x-center) < 1.65);
export const lake = {x:12,z:258,rx:29,rz:20};
export const lakeRadius = (x:number,z:number) => Math.hypot((x-lake.x)/lake.rx,(z-lake.z)/lake.rz);
export function elevation(z:number) {
  return Math.min(3,Math.max(0,(z-48)/5)) + Math.min(5,Math.max(0,(z-92)/5));
}

export const highlands = {
  'Potato fields': {x:12,z:72},
  'Goat farm': {x:-40,z:77},
  'Chicken farm': {x:76,z:77},
  'Hill temple': {x:12,z:129},
  'Cow pasture': {x:-40,z:165},
  'Donkey stop': {x:-40,z:140},
  'Horse race': {x:42,z:128},
  'Ochre pass': {x:76,z:170},
  'Yak pasture': {x:-40,z:204},
  'Pine lake': {x:12,z:236},
} as const;
export type Highland = keyof typeof highlands;
export const stops = Object.keys(highlands) as Highland[];
export const isHighland = (name:string):name is Highland => Object.hasOwn(highlands,name);
export const pasture = {
  'Cow pasture':'cow','Goat farm':'goat','Chicken farm':'hen','Donkey stop':'donkey','Yak pasture':'yak',
} as const;
export const pens = Object.keys(pasture) as (keyof typeof pasture)[];
export const hillPens = ['Goat farm','Cow pasture','Yak pasture'] as const;
export function penSize(name:keyof typeof pasture){
  const large=['cow','goat','yak'].includes(pasture[name]);
  return {half:large?9:5,depth:large?14:10};
}

export function hillside(x:number,z:number){
  const lateral=Math.min(1,Math.max(0,(14-Math.abs(x+40))/5));
  if(!lateral)return elevation(z);
  for(const name of hillPens){
    const d=z-highlands[name].z;
    if(d> -1 && d<24)return elevation(z)+lateral*Math.min(3.08,(d+1)*.22,(24-d)*.28);
  }
  return elevation(z);
}

// Sample the actual direction of travel. Traversing a contour or descending
// keeps full pace. Only the positive component of grade costs speed.
export function gradeFactor(x:number,z:number,dx:number,dz:number,mode:'walk'|'cycle'|'motor'|'horse'){
  const length=Math.hypot(dx,dz);
  if(!length || z<46)return 1;
  const rise=hillside(x+dx/length,z+dz/length)-hillside(x,z);
  return 1/(1+Math.max(0,rise)*{walk:1.75,cycle:2.8,motor:.76,horse:1.1}[mode]);
}
export const farmers = [[9.6,74],[14.35,76],[-14,82],[37,71],[57,83],[-25,68]];

// Farmhouses and courtyards face down the trail. The pens have open gates.
export const lodges = [[-55,82],[-55,171],[84,82],[-49,145],[-55,209],[52,131],
  [28,84],[-10,65],[61,147],[94,185],[59,198],[-22,228],[53,272],[-28,269]];
export const crags = Array.from({length:60},(_,i)=>{
  const z=132+i%30*3.1, side=i<30?-1:1;
  return {x:76+side*(9+2*Math.sin(z*.21)+1.5*Math.sin(i*2.6)),z,
    r:2.4+Math.cos(i*4)*.58,h:8+4*Math.sin(i*1.63)+3*Math.cos(z*.15)};
});
const lakePines = Array.from({length:340},(_,i)=>{
  const x=-59+167*((i*.618034)%1), z=217+78*((i*.41421356)%1);
  return {x,z,h:3.3+4.3*(.5+.5*Math.cos(i*7))};
}).filter(({x,z})=>lakeRadius(x,z)>1.08 && Math.abs(x-12)>4 && Math.abs(x-42)>7 &&
  Math.abs(x+40)>3 && Math.abs(x-76)>3 && Math.abs(z-231)>3 && Math.abs(z-285)>2 &&
  !lodges.some(([a,b])=>Math.abs(x-a)<5 && Math.abs(z-b)<5));

// Groves shelter the pasture, leaving the main trail and field entrances open.
const groves = [[-50,58],[-21,58],[23,61],[50,58],[95,56],[-52,106],[-12,105],[25,102],[56,110],
  [-14,129],[26,135],[-53,164],[-19,153],[-4,167],[27,157],[-18,184],[54,180],[22,196],
  [-52,196],[-13,215],[29,218],[0,209],[51,206]];
export const pines = [...lakePines,...groves.flatMap(([x,z],i)=>Array.from({length:7},(_,j)=>({
  x:x+Math.cos(i+j*2.41)*j,z:z+Math.sin(i+j*2.41)*j,h:3.6+1.52*Math.cos(i-j)+j*.31,
}))).filter(t=>!hillPens.some(name=>Math.abs(t.x+40)<12 && Math.abs(t.z-highlands[name].z-6)<10))];

// Check only trunks in this section for each step and camera probe.
const treeBands = Array.from({length:30},(_,i)=>pines.filter(t=>t.z>=i*10-1 && t.z<=(i+1)*10+1));
export function highlandBlock(x:number,z:number,m:number) {
  if(z<46)return false;
  const stable=highlands['Horse race'];
  if(Math.abs(x-stable.x-8)<3.1+m && Math.abs(z-stable.z+2)<1.6+m)return true;
  if(Math.abs(x-12)<4.5+m && Math.abs(z-136)<4.5+m)return true;
  if(lodges.some(([a,b])=>Math.abs(x-a)<3.3+m && Math.abs(z-b)<2.4+m))return true;
  if(treeBands[Math.floor(z/10)]?.some(t=>Math.abs(t.z-z)<.27+m && Math.abs(t.x-x)<.27+m))return true;
  if(x>60 && z>128 && z<227 && crags.some(t=>Math.hypot(x-t.x,z-t.z)<t.r+m))return true;
  for(const name of pens){
    const {half,depth}=penSize(name);
    const p=highlands[name],dx=Math.abs(p.x-x),dz=z-p.z+1;
    if(dx<=half+m && dz>=-m && dz<=depth+m &&
      (dx>half-.15-m || dz>depth-.15-m || (dz<.15+m && dx>1.55-m)))return true;
  }
  return false;
}
