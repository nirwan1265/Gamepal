import { elevation, farmers } from './highlands';
import { fishers } from './pier';
import { lanePlayers } from './playLane';
import { busAt, clamp01, swingAt, type Gesture, type Point } from './life';
import { villageMesh, type V } from './mesh';

type Resident=Point & {y:number;yaw:number;stride:number;slot:number;size:number;gesture?:Gesture};
export const laneStart=9;
export const farmerStart=laneStart+lanePlayers;
export const residentCount=farmerStart+farmers.length+fishers.length;
export function residents(clock:number,rain:number,bus=busAt(clock)){
  const people:Resident[]=[];
  function add(slot:number,x:number,z:number,yaw:number,gesture?:Gesture,size=.36,y=0,stride=0){
    people.push({slot,x,z,yaw,gesture,size,y,stride});
  }
  add(0,-14.19,16.32,.54,'Tea');
  add(1,-10.1,16.32,-.6,'Tea');
  add(2,-12.2,14,0,'Wave');
  for(let i=0;i<2;i++){
    const t=clamp01((bus.time-9.3-i*1.4)/5);
    if(t===0)continue;
    const returnTrip=clamp01((bus.time-16-i*.7)/3);
    const f=t-returnTrip;
    if(f<=0)continue;
    add(3+i,-22.7-(3.05+i*1.55)*f,20.42+1.04*f,returnTrip>0?1.92:-1.22,undefined,.34,0,f<1?.65*Math.sin(clock*8):0);
  }
  const shelter=clamp01(rain);
  for(let i=0;i<4;i++){
    const x=[16.38,17.68,9,20][i], z=[15,15,14,13][i];
    add(5+i,x+(22+i*.94-x)*shelter,z+(12.99-z)*shelter,i===0?1.57:i===1?-1.57:0,
      shelter>0 && shelter<1?undefined:i<2?'Sit':'Wave',.26,0,shelter>0 && shelter<1?Math.sin(clock*11):0);
  }
  return people;
}

export function animalState(){
  return {dog:{x:-7,z:8},fright:Array(9).fill(-10) as number[]};
}

export function motionMesh(clock:number,dt:number,viewer:Point,state:ReturnType<typeof animalState>,rain:number,tea:boolean,bus=busAt(clock)){
  const m=villageMesh(true),{box,crown,branch,tri}=m;
  const swing=swingAt(clock);
  box(13,swing.y-.09,swing.z,1.04,.09,.47,'#914928');
  for(const side of [-1,1])branch([13+.42*side,4.6,15],[13+.49*side,swing.y,swing.z],.026,.026,'#f4d491');
  for(let i=0;i<2;i++){
    const x=(i?20:9)+Math.sin(clock*.8+i)*1.3+1,z=i?13:14,y=6+i+Math.sin(clock+i)*.51;
    if(rain>0)continue;
    branch([i?20:9,1.12,z],[x,y,z-1],.008,.008,'#f9edcb');
    const top:V=[x,y+.68,z-1], bottom:V=[x,y-.78,z-1];
    for(const side of [-1,1])tri(top,bottom,[x+side*.62,y+.05,z-1.1],side>0?'#ef4944':'#ffc738');
    branch(bottom,[x+.35*Math.sin(clock*4),y-1.63,z-1],.032,.016,'#d03941');
  }
  for(let i=0;i<5;i++){
    const t=(clock*.52+i/5)%1;
    crown(-11.53+.1*Math.sin(4*t+clock),1.57+.8*t,14.84,.06+t*.063,'#e7dfce');
  }
  for(const x of [-14.19,-10.1,...(tea?[-13.18]:[])]){
    box(x,.86,16.79,.14,.17,.14,'#e7d3ae');
    box(x,1.031,16.79,.114,.01,.114,'#94543a');
  }
  if(!bus.open && bus.x>-60 && bus.visible)box(bus.x+1.3,.56,bus.z+1.23,.92,2.42,.05,'#348a91');
  for(let i=0;i<9;i++){
    const bird=i>=4, homeX=bird?2+(i-6)*.57:-8+i*.68,homeZ=bird?5+i%2:9+i%2;
    if(Math.hypot(viewer.x-homeX,viewer.z-homeZ)<2 && clock-state.fright[i]>5)state.fright[i]=clock;
    const age=clock-state.fright[i],away=Math.sin(Math.PI*clamp01(age/5));
    const x=homeX+away*(i%2?2:-2),z=homeZ+away*2.1,y=.18+(bird?away*3.6:Math.abs(Math.sin(clock*13))*.1*away);
    crown(x,y,z,.19,bird?'#737889':'#fff0cf');
    crown(x+.12,y+.14,z,.111,bird?'#34545a':'#f3c476');
    crown(x+.22,y+.14,z,.052,'#f3ae32');
    if(!bird)crown(x+.12,y+.23,z,.077,'#bc3030');
    for(const s of [-1,1]){
      if(bird && away>.02)tri([x-.17,y,z],[x+.13,y,z],[x,y+Math.sin(clock*16)*.28,z+s*.42],'#8796a8');
      else box(x-.023,.01,z+s*.066,.03,.15,.025,'#be7436');
    }
  }
  const dog=state.dog;
  const distance=Math.hypot(viewer.x-dog.x,viewer.z-dog.z);
  const follow=distance<5 && viewer.z<11 && viewer.z>6 && viewer.x>-9 && viewer.x<6;
  const target=follow?viewer:{x:-7,z:8};
  const gap=Math.hypot(target.x-dog.x,target.z-dog.z);
  const speed=Math.min(3,Math.max(0,gap-(follow?1.18:0))*3);
  dog.x+=(target.x-dog.x)*speed*dt/(gap||1);
  dog.z+=(target.z-dog.z)*speed*dt/(gap||1);
  for(let i=0;i<4;i++){
    const goat=i>1, x=goat?i*2+2:i?-4:dog.x,z=goat?13+i: i?10:dog.z;
    const sleep=!goat && (i===1||!follow&&gap<.2);
    const y=sleep?.18:goat?.64:.45,color=['#ba7438','#efe1c5','#f5e9cf','#62473c'][i];
    const head=goat?y-.15+.31*Math.sin(clock*1.4+i):sleep?.16:y+.24;
    crown(x,y,z,.38,color);crown(x-.25,y,z,.32,color);
    crown(x+.38,head,z,.248,color);
    crown(x+.57,head-.05,z,.106,'#382930');
    for(const s of [-1,1]){
      crown(x+.47,head+.044,z+s*.18,.037,'#201c23');
      crown(x+.28,head+.075,z+s*.2,.106,'#482e25');
      if(goat)branch([x+.33,head+.1,z+s*.09],[x+.21,head+.38,z+s*.14],.05,.008,'#d3b489');
      for(const end of [-1,1])box(x-.11+end*.25+.06*speed*s*end*Math.sin(clock*10),0,z+s*.15,.089,y,.09,color);
    }
    branch([x-.42,y,z],[x-.72,y+(sleep?0:.28),z+.13*Math.sin(clock*7)],.07,.033,color);
  }
  // World-space rain disappears under roofs and behind the scenery.
  for(let i=0;i<240*rain;i++){
    const x=viewer.x+((i*31.81)%22)-11;
    const z=viewer.z+((i*23.53)%24)-12;
    const y=elevation(z)+8-((clock*8+i*5.39)%8);
    if(y<3 && ((Math.abs(x+12)<3 && Math.abs(z-14)<2) ||
       (Math.abs(x-23.4)<3.65 && Math.abs(z-14.55)<2.09)))continue;
    tri([x,y,z],[x+.016,y,z],[x-.065,y+.34,z+.028],'#d4e6ed');
  }
  return m.vertices();
}
