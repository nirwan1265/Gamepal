import type { VillageMesh, V } from './mesh';

// The entrance looks east along the sports lane. Depth is positive toward
// the village, and lateral offsets run to the right when looking at the door.
export const station = { x: -53, z: 6.3, half: 5.65, depth: 5.2 };
const van = { x: station.x + 1, z: station.z + 7.75 };
export const stationView = {x:station.x+6.3,z:station.z+1.6,angle:Math.PI/2};
export const officers = [
  { x:-50.9, z:3.2, yaw:1.15, stick:true },
  { x:-49.6, z:4.2, yaw:3.78, stick:false },
  { x:-50.4, z:8.6, yaw:1.83, stick:true },
  { x:-48.1, z:10.7, yaw:2.54, stick:false },
  { x:-49.6, z:12, yaw:1.35, stick:true },
];

export function stationHeight(x:number,z:number) {
  const d=x-station.x;
  if(d<0 || d>=2.25 || Math.abs(z-station.z)>2.05)return 0;
  return d<1.55 ? .51 : d<1.9 ? .34 : .17;
}

export function stationObstacle(x:number,z:number,margin:number) {
  const d=x-station.x, side=Math.abs(z-station.z);
  return (d>=-station.depth-margin && d<margin && side<station.half+margin) ||
    (Math.hypot(d-1.32,side-1.8)<.13+margin) ||
    (Math.abs(x-van.x)<2.55+margin && Math.abs(z-van.z)<1.12+margin) ||
    officers.some((p,i)=>i!==3 && Math.hypot(x-p.x,z-p.z)<.57+margin);
}

export function drawStation(m:VillageMesh) {
  const {x,z,depth,half}=station;
  const plaster='#fff2d6', blue='#178ecc', navy='#142951', gold='#ffc452';
  function wall(u:number,y:number,d:number,w:number,h:number,t:number,color:string) {
    m.box(x+d,y,z-u,t,h,w,color);
  }
  function front(u:number,y:number,d:number):V {return [x+d,y,z-u];}
  for(let level=0;level<3;level++){
    const width=level===2?7.5:half*2, y=level*2.64;
    wall(0,y,-depth/2,width,2.64,depth,plaster);
    wall(0,y+2.53,-depth/2,width+.48,.14,depth+.46,blue);
    wall(0,y+2.47,-depth/2,width+.36,.06,depth+.34,'#dfcea8');
    for(const u of level===2?[-2.55,0,2.55]:[-4.32,-2.62,2.62,4.32]){
      wall(u,y+1.03,.028,1.31,1.22,.07,'#dfd8c7');
      wall(u,y+1.1,.065,1.18,1.08,.035,'#284663');
      for(const offset of [-.2,.2])wall(u+offset,y+1.1,.09,.04,1.08,.03,'#b8bec2');
      wall(u,y+1,.095,1.42,.08,.19,'#fdf4e0');
    }
    for(const side of [-1,1])for(const offset of [-1.35,-3.9]){
      wall(side*width/2,y+1.07,offset,.055,1.09,1.35,'#304b5e');
      wall(side*width/2,y+1.07,offset,.08,1.09,.07,plaster);
    }
  }
  wall(0,0,-depth/2,half*2+.06,.87,depth+.06,blue);
  wall(0,7.96,-depth/2,7.5,.35,depth,plaster);
  wall(0,8.31,-depth/2,7.6,.07,depth+.12,blue);
  wall(0,.51,.04,1.96,1.99,.12,navy);
  for(const side of [-1,1]){
    wall(side*.46,.55,.11,.85,1.86,.04,'#355568');
    wall(side*.1,1.3,.15,.04,.34,.05,gold);
    wall(side*1.8,.5,1.32,.23,2.36,.23,blue);
    for(const y of [.51,2.7])wall(side*1.8,y,1.32,.34,.14,.34,plaster);
  }
  for(const [d,h] of [[2.25,.17],[1.9,.34],[1.55,.51]]){
    wall(0,0,d/2,4.1,h-.04,d,'#9d7758');
    wall(0,h-.04,d/2,4.1,.04,d,'#e6c79f');
  }
  wall(0,2.84,.8,4.84,.15,1.8,navy);
  m.tri(front(-2.42,2.98,1.7),front(2.42,2.98,1.7),front(0,4.02,1.7),navy);
  for(const side of [-1,1]){
    m.quad(front(0,4.02,1.7),front(side*2.42,2.98,1.7),front(side*2.42,2.98,0),front(0,4.02,0),'#295c82');
    m.branch(front(0,4.02,1.71),front(side*2.42,2.98,1.71),.055,.055,gold);
  }
  wall(0,2.96,1.72,4.82,.055,.06,gold);
  m.crown(x+1.74,3.64,z,.165,gold);
  // Two pennants on the flagpole beside the portico.
  wall(-3.49,0,.7,.046,4.84,.046,'#626268');
  for(const y of [3.43,4.03]){
    m.tri(front(-3.49,y,.73),front(-2.38,y,.73),front(-3.49,y+.81,.73),navy);
    m.tri(front(-3.45,y+.044,.74),front(-2.53,y+.044,.74),front(-3.45,y+.71,.74),'#d11d40');
    m.crown(x+.75,y+.26,z+3.22,.093,'#fffbee');
  }
  drawVan(m);
}

function drawVan(m:VillageMesh) {
  const {x,z}=van;
  const blue='#193967', glass='#6695ae', steel='#b3c2c7', tire='#1d222c';
  function part(dx:number,y:number,dz:number,w:number,h:number,d:number,color:string){
    m.box(x+dx,y,z+dz,w,h,d,color);
  }
  part(0,.43,0,4.78,.82,2,blue);
  part(-1.27,1.24,0,2.23,1.23,1.98,'#1f3350');
  part(-1.27,2.46,0,2.32,.09,2.05,'#304865');
  part(.62,1.25,0,1.56,1.02,1.96,blue);
  part(.62,2.26,0,1.7,.08,2.06,blue);
  part(1.41,1.42,0,.04,.73,1.82,glass);
  part(1.41,2.07,0,.065,.13,1.82,'#219bc8');
  part(2.4,.69,0,.06,.48,1.04,tire);
  for(let i=-3;i<=3;i++)part(2.44,.7,i*.14,.04,.44,.035,steel);
  part(2.43,.45,0,.21,.16,2.08,'#374251');
  part(2.55,.47,0,.02,.14,.56,'#eeeeef');
  part(.6,2.34,0,.34,.06,1.17,tire);
  for(const side of [-1,1]){
    part(.6,2.4,side*.3,.31,.17,.55,side>0?'#ff3739':'#328eff');
    part(2.41,.87,side*.76,.065,.26,.38,'#ffe6ad');
    part(.62,1.42,side*.99,1.29,.73,.035,glass);
    part(1.29,1.47,side*1.08,.17,.21,.23,tire);
    part(-1.26,1.66,side,1.38,.5,.024,'#101e33');
    part(0,1.16,side*1.01,4.65,.06,.025,'#f3ecce');
    part(.58,.69,side*1.02,.39,.39,.025,'#225b99');
    m.crown(x+.58,.89,z+side*1.046,.13,'#eac459');
    for(const axle of [-1.54,1.55]){
      const wheel=(i:number,offset:number,r:number):V=>{
        const angle=i*Math.PI/10;
        return [x+axle+r*Math.cos(angle),.46+r*Math.sin(angle),z+side*offset];
      };
      for(let i=0;i<20;i++){
        m.quad(wheel(i,.78,.46),wheel(i+1,.78,.46),wheel(i+1,1.1,.46),wheel(i,1.1,.46),tire);
        for(const [offset,r,color] of [[1.1,.46,tire],[1.11,.25,steel],[1.12,.11,tire]] as const)
          m.tri(wheel(i,offset,r),wheel(i+1,offset,r),wheel(i,offset,0),color);
      }
    }
  }
}
