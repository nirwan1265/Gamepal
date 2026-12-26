import { runnerAt, type Race } from './gallop';
import { gradeFactor, elevation, farmers, isHighland, trailBridges } from './highlands';
import { vehicles,type Vehicle } from './rentals';
import { useProgress } from '../arcade/ProgressProvider';
import { fishers } from './pier';
import { biyoView, challenges, isChallenge, type Round } from './challenges';
import { laneActors } from './playLane';
import { useGameFeedback } from '../components/GameFeedback';
import { arrival, driveBus, initialTraffic, busAt, nearby, patrol, places, placeNames, stores, swingAt, weather, type Action, type Gesture, type Place } from './life';
import { residents } from './ambient';
import { station, stationView } from './station';
import { art } from '@/src/arcade/art';
import { freeSpot, moveWalkers, type Walker } from './walking';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GLView, type ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { Stick } from '@/src/components/sports/Stick';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dusk } from './Dusk';
import { useSaveStore } from '@/src/account/AccountProvider';
import { characterKey, readLook, type Look } from '@/src/character/catalog';
import { villageCrowd } from './crowd';
import { circles, rallyAt } from './sportsCircles';
import { tableCast } from '@/src/character/tableCast';
import { stageRenderer, type Figure, type Leaf } from './stageRenderer';
import { clamp, floorHeight, project, tree, focal, pitch, type GroundPoint } from './terrain';
import { bounds, houses, facing, houseFront, porch, signHeight, enteredHouse, onBuilding, type VillageHouse } from './village';
import type { Game } from '@/src/data/games';

export type Visit={house:VillageHouse}|{place:Place}|'station';
type Props={holdBus:boolean;onBusDoors:(open:boolean)=>void;race?:Race;horse:boolean;bike?:Vehicle;round?:Round;left:boolean;speech?:{who:string;text:string};teaGuests:string[];action?:Action;onPhoto:(uri:string)=>void;onNear:(p:Place|undefined)=>void;onPlace:(p:Place)=>void;active:boolean;onEnter:(game:Game)=>void;guests:string[];members:string[];host?:string;partyLabel:string;visit?:Visit;paused:boolean;onDoor:(g:Game)=>void;onPerson:(name:string)=>void};
type Label={key:string;text:string;x:number;y:number;door?:Game;person?:string;gold?:boolean;scale?:number;compact?:boolean};
const homes=[[-1.55,.38],[2.8,.75],[.3,-1.9],[7,3],[-7,5],[5,-4.8]];
const tau=2*Math.PI;

export function ValleyStage(props:Props){
  const {walk}=useProgress();
  const {cue}=useGameFeedback();
  const sound=useRef(cue);
  sound.current=cue;
  const distance=useRef(0);
  useEffect(()=>{
    const flush=()=>{walk(distance.current);distance.current=0;};
    const timer=setInterval(flush,3000);
    const sub=AppState.addEventListener('change',flush);
    return ()=>{clearInterval(timer);sub.remove();flush();};
  },[walk,props.active]);
  const current=useRef(props);current.current=props;
  const store=useSaveStore();
  const crowd=useRef<Look[] | null>(null);
  const [look,setLook]=useState<Look>();
  const [gl,connect]=useState<GL>();
  const [labels,setLabels]=useState<Label[]>([]);
  const [failed,setFailed]=useState(false);
  const {left}=props;
  const insets=useSafeAreaInsets();
  const [help,setHelp]=useState(true);
  useEffect(()=>{const timer=setTimeout(()=>setHelp(false),6000);return ()=>clearTimeout(timer);},[]);
  const viewport=useRef({width:1,height:1});
  const player=useRef({x:8,z:10,yaw:Math.PI-.48});
  const stick=useRef({x:0,z:0});
  const npcs=useRef(new Map<string,GroundPoint>()).current;
  const fastStick=useRef(false);
  const [sprinting,setSprinting]=useState(false);
  const keys=useRef(new Set<string>());
  const destination=useRef<GroundPoint|null>(null);
  const camera=useRef({x:8-7.8*Math.sin(.48),y:4.2,z:10+7.8*Math.cos(.48),angle:-.48});
  const drag=useRef({start:0,last:0,moved:false});
  useEffect(()=>{
    if (!props.visit) return;
    setHelp(false);
    const house=props.visit!=='station' && 'house' in props.visit?props.visit.house:null;
    const point=props.visit!=='station' && 'place' in props.visit?arrival(props.visit.place):stationView;
    const {x,z,angle}=house?{x:house.x,z:house.z+facing(house)*(house.game.kind==='Outdoor'?9.4:5.7),angle:facing(house)<0?Math.PI:0}:point;
    player.current = { ...freeSpot({x,z},Array.from(npcs.values())), yaw: Math.PI+angle };
    camera.current = { x:x+7.8*Math.sin(angle), y:floorHeight(x,z)+4.2, z:z+7.8*Math.cos(angle), angle };
    destination.current = null;
    keys.current.clear();
    stick.current = { x:0, z:0 };
  },[props.visit]);
  const onMove=useCallback((x:number,z:number,fast=false)=>{fastStick.current=fast;setSprinting(fast);stick.current={x,z};if(x||z)destination.current=null;},[]);
  useEffect(()=>{if(!props.active)return;let live=true;store.getItem(characterKey).then(s=>{if(live)setLook(readLook(s));}).catch(()=>{if(live)setLook(readLook(null));});return()=>{live=false;};},[store,props.active]);
  useEffect(()=>{
    function clear(){keys.current.clear();stick.current={x:0,z:0};destination.current=null;}
    if(props.paused)clear();
    const sub=AppState.addEventListener('change',state=>{if(state!=='active')clear();});
    if(Platform.OS!=='web')return ()=>sub.remove();
    function key(e:KeyboardEvent){
      if(e.type==='keyup'){keys.current.delete(e.code);return;}
      if(current.current.paused || /INPUT|TEXTAREA/.test((e.target as HTMLElement)?.tagName)||e.metaKey||e.ctrlKey)return;
      if(!['ShiftLeft','ShiftRight','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return;
      e.preventDefault();keys.current.add(e.code);destination.current=null;
    }
    window.addEventListener('keydown',key);window.addEventListener('keyup',key);window.addEventListener('blur',clear);
    return()=>{sub.remove();window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',clear);clear();};
  },[props.paused]);
  useEffect(()=>{
    if(!props.active||!gl||!look)return;
    let renderer:ReturnType<typeof stageRenderer>;
    crowd.current ??= villageCrowd([look,...tableCast.map(p=>p.look)]);
    try{renderer=stageRenderer(gl,crowd.current);}catch{setFailed(true);return;}
    const looks:Record<string,Look>=Object.fromEntries(tableCast.map(p=>[p.id,p.look]));looks.You=look;

    const context=gl;
    let lastAction=current.current.action, started=0, gesture:Gesture|undefined;
    let captured=false, previousVisit=current.current.visit;
    let wheelTravel=0,pace=0;
    let traffic=initialTraffic,hornUntil=0;
    let last=0,clock=0,phase=0,nextLabels=0,lastImpact=-5,contact=false,frame=0;
    let leaves:(Leaf & {vx:number;vz:number;age:number})[]=[];
    function draw(now:number){
      const elapsed=last?Math.min(.25,(now-last)/1000):0;
      const dt=Math.min(.06,elapsed);
      last=now;clock+=elapsed;
      const p=player.current, c=current.current, v=viewport.current;
      if(previousVisit!==c.visit){gesture=undefined;previousVisit=c.visit;}
      if(c.action && c.action!==lastAction){
        lastAction=c.action; gesture=c.action.name; started=clock; captured=false;
        destination.current=null;
        if(gesture==='Tea')Object.assign(p,{x:-13.18,z:16.32,yaw:-.48});
        else if(gesture==='Swing')Object.assign(p,{x:13,z:15,yaw:0});
        else if((gesture==='Sit'||gesture==='Picnic') && nearby(p)==='Pine lake'){
          Object.assign(p,{x:12,z:235.55,yaw:0});
          camera.current.angle=Math.PI;
        }
        else if(gesture==='Sit' && nearby(p)==='Bishnu Baba')Object.assign(p,{x:-5.78,z:3.74,yaw:.22});
        else p.yaw=camera.current.angle;
      }
      if(c.race){
        const riders:Figure[]=[0,-1,1].map(lane=>{
          const a=runnerAt(c.race!,lane);
          return {name:lane===0?'You':tableCast[lane<0?1:2].id,x:a.x,y:elevation(a.z)+.045,z:a.z,
            horse:lane===0?'horse':lane<0?'grey':'bay',travel:a.distance,lift:a.height,yaw:0,host:false,stride:0};
        });
        const lead=riders[0];
        renderer.draw({x:lead.x,y:lead.y+4.7,z:lead.z-8.3,angle:Math.PI},riders,looks,[],clock,[],busAt(traffic.time),undefined,true);
        frame=requestAnimationFrame(draw);
        return;
      }
      if(c.bike||c.horse)gesture=undefined;
      if(clock-started>3 && gesture!=='Picnic' && gesture!=='Tea' && gesture!=='Sit' && gesture!=='Swing')gesture=undefined;
      const held=(a:string,b:string)=>Number(keys.current.has(a)||keys.current.has(b));
      let dx=stick.current.x+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
      let dz=stick.current.z+held('KeyS','ArrowDown')-held('KeyW','ArrowUp');
      const angle=camera.current.angle;
      [dx,dz]=[dx*Math.cos(angle)+dz*Math.sin(angle),-dx*Math.sin(angle)+dz*Math.cos(angle)];
      const target=destination.current;
      if(target && !dx && !dz){
        const dist=Math.hypot(target.x-p.x,target.z-p.z);
        if(dist<.12)destination.current=null;
        else {dx=(target.x-p.x)/dist;dz=(target.z-p.z)/dist;}
      }
      if(c.paused)dx=dz=0;
      if(dx || dz)gesture=undefined;
      const divisor=Math.max(1,Math.hypot(dx,dz));
      const fast = fastStick.current || keys.current.has('ShiftLeft') || keys.current.has('ShiftRight');
      const bike=c.bike;
      const max=bike?vehicles[bike].speed:0;
      pace=bike&&(dx||dz)?Math.min(max,pace+dt*max*2.8):0;
      let speed=c.horse?(fast?14:9):bike?pace*(fast?1:.76):fast?7.8:4.1;
      speed*=gradeFactor(p.x,p.z,dx,dz,c.horse?'horse':bike?(vehicles[bike].motor?'motor':'cycle'):'walk');
      if(target&&dt>0)speed=Math.min(speed,Math.hypot(target.x-p.x,target.z-p.z)/dt);
      const runner: Walker = {x:p.x,z:p.z,vx:dx/divisor*speed,vz:dz/divisor*speed,bumped:false};
      const walkers = [runner];
      for(const name of npcs.keys())if(!c.guests.includes(name))npcs.delete(name);
      for(const [i,name] of c.guests.entries()){
        const home = homes[i%homes.length];
        let npc = npcs.get(name);
        if(!npc){
          npc = freeSpot({x:home[0],z:home[1]},[p,...npcs.values()]);
          npcs.set(name,npc);
        }
        let tx=home[0]+.75*Math.sin(clock*.28+i),tz=home[1]+.46*Math.cos(clock*.31+i);
        if(c.members.includes(name) && c.members.includes('You') && name!==c.host){
          const leader=c.host==='You'?p:npcs.get(c.host||'');
          if(leader){tx=leader.x+1.6*Math.cos(i*2.4);tz=leader.z+1.6*Math.sin(i*2.4);}
        }
        const x=tx-npc.x,z=tz-npc.z,d=Math.hypot(x,z);
        const pace=d ? Math.min(.83,d/Math.max(dt,.001))/d : 0;
        walkers.push({...npc,vx:x*pace,vz:z*pace,bumped:false});
      }
      const rallies=circles.map(c=>rallyAt(c.sport,clock));
      circles.forEach((circle,i)=>{
        if(Math.hypot(circle.x-p.x,circle.z-p.z)>8)return;
        for(const actor of rallies[i].players)walkers.push({x:circle.x+actor.x,z:circle.z+actor.z,vx:0,vz:0,bumped:false});
      });
      for(const game of challenges){
        if(Math.hypot(p.x-places[game].x,p.z-places[game].z)>8)continue;
        for(const actor of laneActors(game))walkers.push({...actor,vx:0,vz:0,bumped:false});
      }
      for(const [x,z] of farmers)if(Math.hypot(x-p.x,z-p.z)<4)
        walkers.push({x,z,vx:0,vz:0,bumped:false});
      const rain=weather(clock).rain;
      const previousBus=busAt(traffic.time);
      for(const person of [patrol(clock),...residents(clock,rain,previousBus),...fishers]){
        if(Math.hypot(person.x-p.x,person.z-p.z)<5)
          walkers.push({...person,vx:0,vz:0,bumped:false});
      }
      const pedestrians=walkers.slice(0,1+c.guests.length);
      if(previousBus.visible && pedestrians.some(w=>Math.abs(w.z-previousBus.z)<3 && Math.abs(w.x-previousBus.x)<6)){
        const ride=previousBus;
        for(let i=-4;i<=4;i++)for(const side of [-1,1])
          walkers.push({x:ride.x+i*.82,z:ride.z+side*.84,vx:0,vz:0,bumped:false});
      }
      moveWalkers(walkers,dt);
      if(!(c.holdBus && previousBus.open))traffic=driveBus(traffic,elapsed,pedestrians);
      const ride=busAt(traffic.time);
      if(ride.open!==previousBus.open)c.onBusDoors(ride.open);
      if(traffic.honk&&Math.hypot(ride.x-p.x,ride.z-p.z)<16&&!c.paused){
        sound.current('horn');
        hornUntil=clock+.85;
      }
      const moved=Math.hypot(runner.x-p.x,runner.z-p.z);
      if(bike||c.horse)wheelTravel+=moved;
      else if(dx||dz)distance.current+=Math.min(moved,speed*dt);
      const entered=enteredHouse(runner.x,p.z,runner.z);
      if(entered && !c.paused){
        destination.current=null;keys.current.clear();stick.current={x:0,z:0};
        runner.z=houseFront(entered)+facing(entered)*.42;
        c.onEnter(entered.game);
      }
      if(dx||dz){
        const heading=Math.atan2(dx,dz),delta=heading-p.yaw;
        p.yaw=bike||c.horse?p.yaw+Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-18*dt)):heading;
      }
      if(runner.bumped && !contact && clock-lastImpact>.9){
        lastImpact=clock;
        for(let i=0;i<15;i++){
          const a=(i*.618+clock)*tau;
          leaves.push({x:tree.x+1.65*Math.sin(a),z:tree.z+1.65*Math.cos(a),y:4.35+(i%4)*.29,
            angle:a,scale:.12+(i%3)*.035,vx:Math.sin(a)*.42,vz:Math.cos(a)*.38,age:0});
        }
      }
      contact=runner.bumped;
      if(target && (dx||dz) && !moved)destination.current=null;
      p.x=runner.x;p.z=runner.z;phase+=moved*(fast?3.65:4.65);
      const ground=floorHeight(p.x,p.z);
      const cam=camera.current, blend=1-Math.exp(-6*dt);
      const sx=Math.sin(cam.angle), sz=Math.cos(cam.angle);
      let reach=7.8;
      for(let d=.65;d<=7.8;d+=.35){
        if(onBuilding(p.x+sx*d,p.z+sz*d,.12)){reach=Math.max(.8,d-.4);break;}
      }
      cam.x+=(p.x+reach*sx-cam.x)*blend;cam.z+=(p.z+reach*sz-cam.z)*blend;
      cam.y+=(ground+1.05+reach*.405-cam.y)*blend;
      const figures:Figure[]=[{name:'You',...p,y:ground,bike,horse:c.horse?'horse':undefined,travel:c.horse && !moved?0:wheelTravel,stride:bike||c.horse?0:moved>.0001?Math.sin(phase)*(fast?1.14:.68):0,host:c.host==='You'}];
      c.guests.forEach((name,i)=>{
        const step=walkers[i+1], moving=Math.hypot(step.vx,step.vz)>.18;
        npcs.set(name,{x:step.x,z:step.z});
        figures.push({name,x:step.x,z:step.z,y:floorHeight(step.x,step.z),
          yaw:moving?Math.atan2(step.vx,step.vz):.25*Math.sin(i),
          stride:moving?.5*Math.sin(clock*5+i):0,host:name===c.host});
      });
      for(const leaf of leaves){
        leaf.age+=dt;leaf.x+=(leaf.vx+.55*Math.sin(leaf.age*4+leaf.angle))*dt;leaf.z+=leaf.vz*dt;
        leaf.y-=dt*(.75+leaf.age*.42);leaf.angle+=dt*2.8;
      }
      leaves=leaves.filter(l=>l.y>.05);
      const actor=figures[0];
      actor.gesture=gesture;
      if(gesture==='Tea')actor.y=.54;
      if(gesture==='Sit')actor.y+=.025;
      if(gesture==='Picnic')actor.y+=.065;
      if(gesture==='Swing')Object.assign(actor,swingAt(clock));
      if(gesture==='Dance')actor.stride=.52*Math.sin(clock*7);
      if(gesture==='Laugh')actor.y+=.06*Math.abs(Math.sin(clock*12));
      if(gesture==='Group selfie'){
        // Pose the group for a single photograph without moving the guest simulation.
        const group=figures.slice(0,5);
        group.forEach((person,i)=>{
          const offset=(i-(group.length-1)/2)*.92;
          Object.assign(person,{x:p.x+offset*sz,z:p.z-offset*sx,y:ground,yaw:cam.angle,stride:0,gesture:'Wave'});
        });
        figures.splice(group.length);
      }
      if(c.round){
        gesture=undefined;
        const game=c.round.game,center=places[game];
        const aspect=v.width/v.height;
        const distance=Math.max(4.9,4.4/aspect);
        const view=game==='Guchha'
          ? {x:center.x-.35,y:Math.max(4.65,6.55/aspect),z:center.z+.1,angle:0}
          : game==='Dandi Biyo'
          ? {x:center.x-2.5-biyoView.depth,y:biyoView.eye,z:center.z,angle:-Math.PI/2}
          : {x:center.x,y:1.08+distance*Math.tan(pitch),z:center.z+distance,angle:0};
        const stance=laneActors(game,c.round)[0];
        renderer.draw(view,[{...actor,...stance,stance,gesture:undefined}],looks,[],clock,rallies,ride,c.round);
        frame=requestAnimationFrame(draw);
        return;
      }
      renderer.draw(cam,figures,looks,leaves,clock,rallies,ride);
      if(gesture==='Group selfie' && !captured && clock-started>.55){
        captured=true;
        if(Platform.OS==='web'){
          try{
            const canvas=context.canvas as HTMLCanvasElement;
            c.onPhoto(canvas.toDataURL('image/jpeg',.91));
          }catch{c.onPhoto('');}
        }else GLView.takeSnapshotAsync(context,{format:'jpeg'}).then(photo=>c.onPhoto(typeof photo.uri==='string'?photo.uri:'')).catch(()=>c.onPhoto(''));
      }
      if(clock>=nextLabels){
        nextLabels=clock+.055;
        const tags:Label[]=[];
        const add=(item:Omit<Label,'x'|'y'>,pos:GroundPoint,y:number)=>{
          const projected=project(pos,y,cam,v.width/v.height);
          if(projected.depth>.2 && projected.x>-.03 && projected.x<1.03 && projected.y>.02 && projected.y<.96)
            tags.push({...item,scale:item.door?clamp(v.height*focal/(47*projected.depth),.6,1.25):1,x:projected.x*v.width,y:projected.y*v.height});
        };
        if(clock<hornUntil&&traffic.waiting)add({key:'horn',text:'Beep beep!',gold:true},{x:ride.x+3.52,z:ride.z},2.86);
        figures.filter(f=>Math.hypot(f.x-p.x,f.z-p.z)<16).forEach(f=>add({key:f.name,text:f.host?f.name+' · '+c.partyLabel:f.name,person:f.name,gold:f.host},f,f.y+(f.horse?3.15:f.bike?2.5:f.gesture==='Sit'||f.gesture==='Picnic'?1.63:2.2)));
        for(const house of houses){
          const front=houseFront(house)+facing(house)*(porch.depth+.06);
          if((cam.z-front)*facing(house)<=0 || Math.hypot(house.x-p.x,house.z-p.z)>23)continue;
          const boardY=floorHeight(house.x,house.z)+signHeight;
          // Hide projected signs behind nearer buildings and the courtyard tree.
          const distance=Math.hypot(cam.x-house.x,cam.z-front);
          let hidden=false;
          for(let d=.5;d<distance-.4;d+=.65){
            const t=d/distance, x=cam.x+(house.x-cam.x)*t, z=cam.z+(front-cam.z)*t;
            const y=cam.y+(boardY-cam.y)*t;
            const trunkDistance=Math.hypot(x-tree.x,z-tree.z);
            if((onBuilding(x,z) && y<floorHeight(x,z)+4.6) ||
                (trunkDistance<.6 && y<3.2) || (trunkDistance<2.8 && y>4 && y<6.7)){
              hidden=true;break;
            }
          }
          if(hidden)continue;
          add({key:house.game.slug,text:house.game.name.split(' / ')[0],door:house.game},
            {x:house.x,z:front},boardY);
        }
        if(cam.x>station.x+1.8 && Math.hypot(p.x-station.x,p.z-station.z)<26){
          add({key:'police',text:'Police'}, {x:station.x+1.75,z:station.z},3.24);
        }
        for(const x of trailBridges){
          if(p.z<32 && Math.hypot(p.x-x,p.z-25)<24)
            add({key:'trail'+x,text:'Highlands ↑',gold:true},{x,z:25},2.43);
        }
        const near=nearby(p);
        c.onNear(near);
        const shop=stores.find(name=>Math.abs(p.x-places[name].x)<.82 && Math.abs(p.z-places[name].z)<2.14);
        if(shop && dz*(p.z-places[shop].z)<0 && !c.paused){
          destination.current=null; keys.current.clear();stick.current={x:0,z:0};
          p.z=places[shop].z+Math.sign(p.z-places[shop].z)*2.52;
          c.onPlace(shop);
        }
        for(const name of placeNames){
          const target=places[name];
          const store=stores.includes(name);
          if(isHighland(name) && Math.hypot(target.x-p.x,target.z-p.z)<3.1)continue;
          if(Math.hypot(target.x-p.x,target.z-p.z)>(isHighland(name)?31:store?22:15))continue;
          add({key:name,text:isChallenge(name)?'Play '+name:name},{...target,z:target.z+(store?Math.sign(cam.z-target.z)*1.74:0)},isHighland(name)?elevation(target.z)+3:store?3.42:name==='Cycle rental'?4.22:name==='Suspension bridge'?4.9:name==='Bishnu Baba'?2.37:3.12);
        }
        // Keep adjacent signs and their tap targets distinct on small screens.
        const signs=tags.filter(tag=>stores.includes(tag.key as Place));
        for(const sign of signs){
          sign.compact=signs.some(other=>other!==sign && Math.abs(other.x-sign.x)<116);
        }
        signs.sort((a,b)=>a.x-b.x);
        for(const [i,sign] of signs.entries()){
          const prev=signs[i-1];
          if(prev && sign.x-prev.x>=50 && sign.x-prev.x<70)sign.x=prev.x+70;
          while(signs.slice(0,i).some(other=>Math.abs(other.x-sign.x)<69.9 && Math.abs(other.y-sign.y)<44)){
            sign.y-=44;
          }
        }
        if(near==='Chiya Pasal'){
          c.teaGuests.forEach((name,i)=>add({key:'tea'+i,text:name,person:name},{x:i?-10.1:-14.19,z:16.32},2.01));
        }
        setLabels(tags);
      }
      frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
    return()=>{cancelAnimationFrame(frame);renderer.dispose();};
  },[gl,look,props.active,npcs]);
  function walkTo(x:number,y:number){
    const v=viewport.current,cam=camera.current;
    // Intersect the screen ray with the same stepped ground used for walking.
    for(let depth=.4;depth<38;depth+=.085){
      const horizontal=(x/v.width-.5)*2*depth*v.width/v.height/focal;
      const vertical=(.5-y/v.height)*2*depth/focal;
      const forward=depth*Math.cos(pitch)+vertical*Math.sin(pitch);
      const wx=cam.x+horizontal*Math.cos(cam.angle)-forward*Math.sin(cam.angle);
      const wz=cam.z-horizontal*Math.sin(cam.angle)-forward*Math.cos(cam.angle);
      const rayHeight=cam.y+vertical*Math.cos(pitch)-depth*Math.sin(pitch);
      if(rayHeight<=floorHeight(wx,wz)){destination.current={x:clamp(wx,bounds.west,bounds.east),z:clamp(wz,bounds.north,bounds.south)};return;}
    }
  }
  return <View style={styles.scene} onLayout={e=>{viewport.current=e.nativeEvent.layout;}}>
    <GLView style={StyleSheet.absoluteFill} onContextCreate={connect}/>
    <View accessible accessibilityLabel="Walk or drag to look around" style={StyleSheet.absoluteFill}
      onStartShouldSetResponder={()=>!props.paused}
      onResponderGrant={e=>{const x=e.nativeEvent.pageX;drag.current={start:x,last:x,moved:false};}}
      onResponderMove={e=>{const x=e.nativeEvent.pageX,d=drag.current;if(Math.abs(x-d.start)>5)d.moved=true;
        if(d.moved)camera.current.angle-=(x-d.last)*.006;d.last=x;}}
      onResponderRelease={e=>{if(!drag.current.moved)walkTo(e.nativeEvent.locationX,e.nativeEvent.locationY);}}/>
    {!props.round && !props.race && <>
    {labels.map(tag=>placeNames.includes(tag.key as Place)?
      <Pressable accessibilityRole="button" key={tag.key} accessibilityLabel={tag.text} style={[styles.label,{width:tag.compact?70:124,left:tag.x-(tag.compact?35:62),top:tag.y-22}]} onPress={()=>props.onPlace(tag.key as Place)}>
        {stores.includes(tag.key as Place)?
          <View style={[styles.board,{backgroundColor:dusk.ink,paddingHorizontal:tag.compact?2:10,paddingVertical:4}]}>
            {!tag.compact && <Text style={{color:dusk.gold}}>✦</Text>}
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.boardName,tag.compact && {fontSize:11}]}>{tag.text}</Text>
          </View>:<Text style={[styles.tag,styles.gold]}>{tag.text}</Text>}
      </Pressable>:tag.key==='horn'||tag.key.startsWith('trail')?
      <View key="horn" pointerEvents="none" style={[styles.label,{width:124,left:tag.x-62,top:tag.y-22}]}>
        <Text style={[styles.tag,styles.gold]}>{tag.text}</Text>
      </View>:tag.key==='police'?
      <Text key={tag.key} pointerEvents="none" style={{position:'absolute',left:tag.x-41,top:tag.y-9,width:82,textAlign:'center',fontSize:12,fontWeight:'bold',color:'#ffdf80',backgroundColor:'#142951',borderRadius:3}}>{tag.text}</Text>
      :<Pressable key={tag.key} accessibilityRole="button" accessibilityLabel={tag.door?'Host '+tag.text:tag.text}
      style={[styles.label,{width:tag.gold?182:tag.door?160:124,left:tag.x-(tag.gold?91:tag.door?80:62),top:tag.y-22}]} onPress={()=>tag.door?props.onDoor(tag.door):props.onPerson(tag.person!)}>
      {tag.door ? <View style={[styles.board,{transform:[{scale:tag.scale || 1}]}]}>
        <Image source={art[tag.door.slug].image} resizeMode="contain" style={styles.emblem}/>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.boardName,tag.text.length>13 && {fontSize:12}]}>{tag.text}</Text>
      </View> : <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.tag,tag.gold && styles.gold]}>{tag.text}</Text>}</Pressable>)}
    {props.speech && labels.filter(tag=>tag.person===props.speech?.who).map(tag=>
      <View pointerEvents="none" key={'speech'+tag.key} style={{position:'absolute',bottom:viewport.current.height-tag.y+16,left:clamp(tag.x-85,4,viewport.current.width-174),width:170,alignItems:'center'}}>
        <Text numberOfLines={3} style={styles.speech}>{props.speech?.text}</Text>
      </View>)}
    <View style={[styles.stick,{bottom:insets.bottom+10},left?{left:insets.left+10}:{right:insets.right+10}]}><Stick size={82} sprinting={sprinting} disabled={props.paused} onMove={onMove}/></View>
    {(failed||help) && <Text pointerEvents="none" style={[styles.help,{top:insets.top+72}]}>{failed?'3D graphics unavailable':Platform.OS==='web'?'WASD / arrows · Shift to sprint · Drag to look':'Push stick to edge to sprint · Drag to look'}</Text>}
    </>}
  </View>;
}
const styles=StyleSheet.create({scene:{flex:1,overflow:'hidden',backgroundColor:'#80bed6'},label:{position:'absolute',width:124,height:44,alignItems:'center',justifyContent:'center'},tag:{fontWeight:'700',fontSize:11,color:'#fff8df',backgroundColor:'#191838DD',paddingHorizontal:7,paddingVertical:2,borderRadius:6,overflow:'hidden'},gold:{backgroundColor:dusk.gold,color:dusk.ink},board:{flexDirection:'row',alignItems:'center',borderWidth:2,borderColor:dusk.gold,backgroundColor:dusk.plum,borderRadius:10,paddingHorizontal:6,gap:4,maxWidth:160},emblem:{width:29,height:29},boardName:{fontFamily:'Lilita',fontSize:14,color:'#fff2d1',flexShrink:1},speech:{color:dusk.ink,backgroundColor:dusk.paper,padding:8,borderRadius:12,overflow:'hidden',fontWeight:'600',fontSize:13},stick:{position:'absolute'},help:{position:'absolute',alignSelf:'center',fontSize:12,color:dusk.paper,backgroundColor:'#191838CC',borderRadius:10,overflow:'hidden',padding:7}});
