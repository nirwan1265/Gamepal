import { useTutorial } from '../tutorial/TutorialProvider';
import { target as mark } from '../tutorial/targets';
import { wayTo } from '../tutorial/way';
import { GuideArrow, type Arrow } from '../tutorial/GuideArrow';
import { gait, type Steps } from '../character/moves';
import { runnerAt, type Race } from './gallop';
import { StreetContact } from '../games/streetContact';
import { medicAt, staff } from './healthCentre';
import { elevation } from './highlands';
import { vehicles,type Vehicle } from '../vehicles/garage';
import { aim, chase, controls, drive, parked, settle, speedOf } from '../vehicles/drive';
import { DriftButton, pedals } from '../vehicles/DriftButton';
import { specs } from '../vehicles/specs';
import { useProgress } from '../arcade/ProgressProvider';
import { gatherings } from './gatherings';
import {gate, landing, spawn, gradeFactor} from './foothills';
import { biyoView, challenges, isChallenge, type Round } from './challenges';
import { laneActors } from './playLane';
import { useGameFeedback } from '../components/GameFeedback';
import { arrival, driveBus, initialTraffic, busAt, nearby, patrol, places, placeNames, stores, storeHalf, isStore, weather, type Action, type Gesture, type Place } from './life';
import { residents } from './ambient';
import { station, stationView } from './station';
import { art } from '@/src/arcade/art';
import { freeSpot, moveWalkers, type Walker } from './walking';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GLView, type ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { WorldZoom } from '@/src/components/WorldZoom';
import { CameraLock, useCameraLock } from '@/src/components/CameraLock';
import { follow, steer } from '@/src/games/followCamera';
import { Stick } from '@/src/components/sports/Stick';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dusk } from './Dusk';
import { useSaveStore } from '@/src/account/AccountProvider';
import { characterKey, readLook, type Look } from '@/src/character/catalog';
import { villageCrowd } from './crowd';
import { circles, rallyAt } from './sportsCircles';
import { tableCast } from '@/src/character/tableCast';
import { stageRenderer, type Figure, type Leaf } from './stageRenderer';
import { clamp, floorHeight, project, travel, tree, focal, pitch, type GroundPoint } from './terrain';
import { bounds, houses, houseView, facing, houseFront, houseDepth, porch, signHeight, enteredHouse, onBuilding, type VillageHouse } from './village';
import type { Game } from '@/src/data/games';

function ActivityBadge({game,door=false}:{game:boolean;door?:boolean}) {
  return <View pointerEvents="none" style={[styles.badge,!game && styles.interact,door && {top:-19}]}>
    <Text style={styles.badgeText}>{game?'▶  PLAY':'✦  VISIT'}</Text>
  </View>;
}

const playable = (name:string) => isChallenge(name) || name==='Horse race' || name==='Fishing pier';

export type Visit={house:VillageHouse}|{place:Place;reverse?:boolean;/** Face this much to one side, in radians. */turn?:number}|'station';
type Props={/** Where the tutorial's arrow leads. */guide?:GroundPoint;sampleSpeed:(meters:number,dt:number)=>void;holdBus:boolean;onBusDoors:(open:boolean)=>void;race?:Race;horse:boolean;bike?:Vehicle;round?:Round;left:boolean;speech?:{who:string;text:string};teaGuests:string[];action?:Action;onPhoto:(uri:string)=>void;onGame:(g:Game|undefined)=>void;onNear:(p:Place|undefined)=>void;onPlace:(p:Place)=>void;active:boolean;onEnter:(game:Game)=>void;guests:string[];members:string[];host?:string;partyLabel:string;visit?:Visit;paused:boolean;onDoor:(g:Game)=>void;onPerson:(name:string)=>void};
type Label={key:string;text:string;x:number;y:number;door?:Game;person?:string;gold?:boolean;scale?:number;compact?:boolean};
const homes=[[-17,9],[-7,15],[-17,20],[27,6],[36,14],[31,18]];
const tau=2*Math.PI;

export function ValleyStage(props:Props){
  const {walk}=useProgress();
  const {cue}=useGameFeedback();
  const {did,active:learning}=useTutorial();
  const [arrow,setArrow]=useState<Arrow>();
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
  const player=useRef({...spawn,yaw:Math.PI});
  const stick=useRef({x:0,z:0});
  const npcs=useRef(new Map<string,GroundPoint>()).current;
  const fastStick=useRef(false);
  const [sprinting,setSprinting]=useState(false);
  const keys=useRef(new Set<string>());
  const destination=useRef<GroundPoint|null>(null);
  const camera=useRef({x:spawn.x,y:landing+2.65,z:spawn.z+10.5,angle:0,tilt:-.045});
  const zoom = useRef(1);
  const lock=useCameraLock();
  const drag=useRef({start:0,last:0,moved:false});
  useEffect(()=>{
    if (!props.visit) return;
    setHelp(false);
    const house=props.visit!=='station' && 'house' in props.visit?props.visit.house:null;
    const point=props.visit!=='station' && 'place' in props.visit?arrival(props.visit.place):stationView;
    const turn=props.visit!=='station' && 'reverse' in props.visit && props.visit.reverse;
    const aside=props.visit!=='station' && 'turn' in props.visit && props.visit.turn || 0;
    const {x,z,angle}=turn?{...player.current,angle:camera.current.angle+Math.PI}:house?houseView(house):{...point,angle:point.angle+aside};
    player.current = { ...(turn?{x,z}:freeSpot({x,z},Array.from(npcs.values()))), yaw: Math.PI+angle };
    camera.current = { x:x+7.8*Math.sin(angle), y:floorHeight(x,z)+4.2, z:z+7.8*Math.cos(angle), angle, tilt:pitch };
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
    let wheelTravel=0,wheels=parked();
    const villageContact=new StreetContact();
    let traffic=initialTraffic,hornUntil=0;
    const walker:Steps={stride:0};
    let way:ReturnType<typeof wayTo>|undefined,wayFor:GroundPoint|undefined,nextWay=0;
    let last=0,clock=0,nextLabels=0,lastImpact=-5,contact=false,frame=0;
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
        if(gesture==='Tea')Object.assign(p,{x:21.82,z:12.32,yaw:-.48});
        else if(gesture==='Sit' && nearby(p)==='Bishnu Baba')Object.assign(p,{x:tree.x-.68,z:tree.z+1.64,yaw:.22});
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
      const pedal=controls(dx,dz,fastStick.current||!!held('KeyW','ArrowUp'),pedals.drift);
      const following=!c.bike && lock.enabled.current && !destination.current && !c.paused && !gesture;
      if(following) [dx,dz]=steer(p,dx,dz,dt);
      else [dx,dz]=[dx*Math.cos(angle)+dz*Math.sin(angle),-dx*Math.sin(angle)+dz*Math.cos(angle)];
      const target=destination.current;
      if(target && !dx && !dz){
        const dist=Math.hypot(target.x-p.x,target.z-p.z);
        if(dist<(c.bike?.7:.12))destination.current=null;
        else {dx=(target.x-p.x)/dist;dz=(target.z-p.z)/dist;}
      }
      if(c.paused)dx=dz=0;
      if(dx || dz)gesture=undefined;
      const divisor=Math.max(1,Math.hypot(dx,dz));
      const fast = fastStick.current || keys.current.has('ShiftLeft') || keys.current.has('ShiftRight');
      const bike=c.bike;
      let speed=c.horse?(fast?14:9):fast?7.8:4.1;
      speed*=gradeFactor(p.x,p.z,dx,dz,c.horse?'horse':'walk');
      if(target&&dt>0)speed=Math.min(speed,Math.hypot(target.x-p.x,target.z-p.z)/dt);
      const runner: Walker = {x:p.x,z:p.z,vx:dx/divisor*speed,vz:dz/divisor*speed,bumped:false};
      if(!bike)wheels=parked();
      else if(dt>0){
        // The bike moves by its own physics; people and the bus may still hold it back below.
        const next={...p}, go=c.paused?{gas:0,steer:0,drift:false}:target&&!stick.current.x&&!stick.current.z?aim(p,wheels,specs[bike],target):pedal;
        drive(next,wheels,specs[bike],go,dt,{
          open:(x,z)=>{const end=travel(next,x-next.x,z-next.z);return Math.hypot(end.x-x,end.z-z)<.004;},
          climb:gradeFactor(p.x,p.z,Math.sin(p.yaw),Math.cos(p.yaw),vehicles[bike].motor?'motor':'cycle'),
        });
        runner.vx=(next.x-p.x)/dt;runner.vz=(next.z-p.z)/dt;p.yaw=next.yaw;
      }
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
      const rain=weather(clock).rain;
      const previousBus=busAt(traffic.time);
      villageContact.begin(clock,p,!!bike);
      const guard=villageContact.follow('guard',patrol);
      const medics=staff.map((_,i)=>villageContact.follow('medic'+i,t=>medicAt(t,i)));
      const villagePeople={guard,medics};
      for(const person of [guard,...medics,...residents(clock,rain,previousBus)]){
        if(Math.hypot(person.x-p.x,person.z-p.z)<5)
          walkers.push({...person,vx:0,vz:0,bumped:false});
      }
      const pedestrians=walkers.slice(0,1+c.guests.length);
      if(previousBus.visible && pedestrians.some(w=>Math.hypot(w.z-previousBus.z,w.x-previousBus.x)<7)){
        const ride=previousBus;
        for(let i=-4;i<=4;i++)for(const side of [-1,1])
          walkers.push({x:ride.x+i*.82*Math.cos(ride.yaw)+side*.84*Math.sin(ride.yaw),z:ride.z-i*.82*Math.sin(ride.yaw)+side*.84*Math.cos(ride.yaw),vx:0,vz:0,bumped:false});
      }
      if (!c.paused && dt>0) {
        const idle = !dx && !dz && speedOf(wheels)<.3;
        const push = villageContact.yieldStep(p,idle,()=>true);
        if(push) {
          runner.vx=(push.x-p.x)/dt;
          runner.vz=(push.z-p.z)/dt;
        }
        if (idle && traffic.waiting>1.35) {
          const {x,z,yaw}=previousBus;
          const nx=Math.sin(yaw), nz=Math.cos(yaw);
          const lateral=(p.x-x)*nx+(p.z-z)*nz;
          const ahead=(p.x-x)*nz-(p.z-z)*nx;
          if (ahead>=3.4 && ahead<5.4 && Math.abs(lateral)<1.72) {
            const pace=(Math.sign(lateral)||1)*2.7;
            runner.vx=pace*nx;
            runner.vz=pace*nz;
          }
        }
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
      c.sampleSpeed(bike ? moved : 0,dt);
      if(bike&&dt>0)settle(runner,p,wheels,dt);
      const rolling=(runner.x-p.x)*Math.sin(p.yaw)+(runner.z-p.z)*Math.cos(p.yaw)<0?-1:1;
      if(bike||c.horse)wheelTravel+=moved*(bike?rolling:1);
      else if(dx||dz)distance.current+=Math.min(moved,speed*dt);
      const entered=enteredHouse(runner.x,p.z,runner.z);
      if(entered && !c.paused){
        destination.current=null;keys.current.clear();stick.current={x:0,z:0};
        runner.z=houseFront(entered)+facing(entered)*.42;
        c.onEnter(entered.game);
      }
      if(!bike && !following && (dx||dz)){
        const heading=Math.atan2(dx,dz),delta=heading-p.yaw;
        p.yaw=c.horse?p.yaw+Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-18*dt)):heading;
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
      if(!bike && moved){did('walked',moved);if(fast)did('ran',moved);}
      if(target && (dx||dz) && !moved)destination.current=null;
      p.x=runner.x;p.z=runner.z;gait(walker,bike||c.horse?0:moved,dt);
      const ground=floorHeight(p.x,p.z);
      const cam=camera.current, blend=1-Math.exp(-6*dt);
      if(bike){if(!c.paused)chase(cam,p,wheels,dt,lock.dragging.current);}
      else if(lock.enabled.current && !lock.dragging.current && !gesture && !c.paused) follow(cam,p.yaw,dt);
      const sx=Math.sin(cam.angle), sz=Math.cos(cam.angle);
      const vista=clamp((gate.foot+5-p.z)/8,0,1)*clamp((sz-.3)/.58,0,1);
      let reach=(7.8+2.7*vista)*zoom.current*(bike?1+.14*Math.min(1.2,speedOf(wheels)/specs[bike].top)+.16*wheels.rush:1);
      for(let d=.65;d<=reach;d+=.35){
        const x=p.x+sx*d,z=p.z+sz*d;
        const underAwning=stores.some(name=>Math.abs(x-places[name].x)<storeHalf[name]+.25 && Math.abs(z-places[name].z)<2.8);
        if(underAwning || onBuilding(x,z,.12) || (d>3.8 && Math.hypot(p.x+sx*d-tree.x,p.z+sz*d-tree.z)<4.8)){reach=Math.max(.8,d-.4);break;}
      }
      cam.x+=(p.x+reach*sx-cam.x)*blend;cam.z+=(p.z+reach*sz-cam.z)*blend;
      cam.tilt+=(pitch-.27*vista-cam.tilt)*blend;
      const desired=ground+1.05+reach*(.405-.253*vista);
      cam.y+=(Math.max(desired,floorHeight(cam.x,cam.z)+1)-cam.y)*blend;
      const figures:Figure[]=[{name:'You',...p,y:ground,bike,ride:bike?wheels:undefined,horse:c.horse?'horse':undefined,travel:c.horse && !moved?0:wheelTravel,stride:walker.stride,phase:walker.phase,run:bike||c.horse?0:walker.run,host:c.host==='You'}];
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
        renderer.draw(view,[{...actor,...stance,stance,gesture:undefined}],looks,[],clock,rallies,ride,c.round,false,villagePeople);
        frame=requestAnimationFrame(draw);
        return;
      }
      renderer.draw(cam,figures,looks,leaves,clock,rallies,ride,undefined,false,villagePeople);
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
        if(clock<hornUntil&&traffic.waiting)add({key:'horn',text:'Beep beep!',gold:true},{x:ride.x,z:ride.z},floorHeight(ride.x,ride.z)+3.75);
        figures.filter(f=>(f.name!=='You'||f.host) && Math.hypot(f.x-p.x,f.z-p.z)<16).forEach(f=>add({key:f.name,text:f.host?f.name+' · '+c.partyLabel:f.name,person:f.name,gold:f.host},f,f.y+(f.horse?3.15:f.bike?2.5:f.gesture==='Sit'||f.gesture==='Picnic'?1.63:2.2)));
        const near=nearby(p);
        for(const house of houses){
          const dir=facing(house);
          const fromRear=(cam.z-house.z)*dir<0;
          const front=fromRear ? house.z-dir*(houseDepth/2+.18) : houseFront(house)+dir*(porch.depth+.06);
          if(p.z>10 && house.game.kind==='Outdoor' && isChallenge(near??''))continue;
          if((cam.z-front)*dir*(fromRear?-1:1)<=0 || Math.hypot(house.x-p.x,house.z-p.z)>23)continue;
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
        let closest:Game|undefined;
        let best=near?Math.min(5.2,Math.hypot(p.x-places[near].x,p.z-places[near].z)):5.2;
        for(const h of houses){
          const field=circles.find(c=>c.sport===h.game.slug);
          const table=gatherings.find(t=>t.slug===h.game.slug);
          const front=(p.z-h.z)*facing(h)>0;
          const dist=Math.min(
            Math.hypot(h.x-p.x,(front?houseFront(h):2*h.z-houseFront(h))-p.z),
            field?Math.hypot(field.x-p.x,field.z-p.z):Infinity,
            table?Math.hypot(table.x-p.x,table.z-p.z)+1.5:Infinity
          );
          if(dist<best){closest=h.game;best=dist;}
        }
        c.onGame(closest);
        c.onNear(near);
        const shop=stores.find(name=>Math.abs(p.x-places[name].x)<.82 && Math.abs(p.z-places[name].z)<2.14);
        if(shop && dz*(p.z-places[shop].z)<0 && !c.paused){
          destination.current=null; keys.current.clear();stick.current={x:0,z:0};
          p.z=places[shop].z+Math.sign(p.z-places[shop].z)*2.52;
          c.onPlace(shop);
        }
        for(const name of placeNames){
          if(name==='Mountain gate'||name==='Terraces')continue;
          if(isChallenge(name) && p.z<4.5)continue;
          const target=places[name];
          const store=isStore(name);

          if(Math.hypot(target.x-p.x,target.z-p.z)>(store?16:12))continue;
          add({key:name,text:name},{...target,z:target.z+(store?Math.sign(cam.z-target.z)*1.74:0)},floorHeight(target.x,target.z)+(store?3.42:name==='Bishnu Baba'?1.61:3.12));
        }
        // Keep adjacent signs and their tap targets distinct on small screens.
        const signs=tags.filter(tag=>isStore(tag.key));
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
          c.teaGuests.forEach((name,i)=>add({key:'tea'+i,text:name,person:name},{x:i?24.9:20.81,z:12.32},2.01));
        }
        // Keep the action nearest the camera legible when several lanes line up.
        const visible:Label[]=[];
        for(const tag of tags.sort((a,b)=>Number(b.key===near)-Number(a.key===near))){
          if(visible.some(other=>Math.abs(other.y-tag.y)<(tag.person && other.person?20:45) &&
            Math.abs(other.x-tag.x)<(tag.door||other.door?118:tag.person && other.person?62:86)))continue;
          visible.push(tag);
        }
        setLabels(visible);
        if(c.guide){
          if(c.guide!==wayFor || clock>=nextWay){wayFor=c.guide;nextWay=clock+.5;way=wayTo(p,c.guide);}
          const feet=project(p,ground+.1,cam,v.width/v.height),gx=way!.point.x-p.x,gz=way!.point.z-p.z;
          setArrow(way!.metres<2.5?undefined:{x:feet.x*v.width,y:Math.min(feet.y*v.height,v.height-118),metres:way!.metres,
            turn:Math.atan2(gx*Math.cos(cam.angle)-gz*Math.sin(cam.angle),-gx*Math.sin(cam.angle)-gz*Math.cos(cam.angle))});
        }else setArrow(undefined);
      }
      frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
    return()=>{cancelAnimationFrame(frame);renderer.dispose();};
  },[gl,look,props.active,npcs]);
  function walkTo(x:number,y:number){
    const v=viewport.current,cam=camera.current,pitch=cam.tilt;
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
      onResponderGrant={e=>{lock.dragging.current=true;const x=e.nativeEvent.pageX;drag.current={start:x,last:x,moved:false};}}
      onResponderMove={e=>{const x=e.nativeEvent.pageX,d=drag.current;if(Math.abs(x-d.start)>5)d.moved=true;
        if(d.moved){camera.current.angle-=(x-d.last)*.006;did('looked',Math.abs(x-d.last)*.006);}d.last=x;}}
      onResponderTerminate={()=>{lock.dragging.current=false;}}
      onResponderRelease={e=>{lock.dragging.current=false;if(!drag.current.moved)walkTo(e.nativeEvent.locationX,e.nativeEvent.locationY);}}/>
    {!props.round && !props.race && <>
    {labels.map(tag=>placeNames.includes(tag.key as Place)?
      <Pressable ref={mark('sign '+tag.key)} accessibilityRole="button" key={tag.key} accessibilityLabel={(playable(tag.key)?'Play ':'Visit ')+tag.text} style={[styles.label,{width:tag.compact?70:160,left:tag.x-(tag.compact?35:80),top:tag.y-22}]} onPress={()=>props.onPlace(tag.key as Place)}>
        {tag.compact?<>
          <ActivityBadge game={playable(tag.key)}/>
          <View style={[styles.board,{backgroundColor:dusk.ink,paddingHorizontal:2,paddingVertical:4}]}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.boardName,{fontSize:11}]}>{tag.text}</Text>
          </View></>:
          // Places get the same board as game houses, so VISIT reads as clearly as PLAY.
          <View style={[styles.board,isStore(tag.key)&&{backgroundColor:dusk.ink}]}>
            <ActivityBadge game={playable(tag.key)} door/>
            <Text style={styles.placeMark}>{playable(tag.key)?'▶':'✦'}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.boardName,tag.text.length>13 && {fontSize:12}]}>{tag.text}</Text>
          </View>}
      </Pressable>:tag.key==='horn'||tag.key.startsWith('trail')?
      <View key={tag.key} pointerEvents="none" style={[styles.label,{width:124,left:tag.x-62,top:tag.y-22}]}>
        <Text style={[styles.tag,styles.gold]}>{tag.text}</Text>
      </View>:tag.key==='police'?
      <Text key={tag.key} pointerEvents="none" style={{position:'absolute',left:tag.x-41,top:tag.y-9,width:82,textAlign:'center',fontSize:12,fontWeight:'bold',color:'#ffdf80',backgroundColor:'#142951',borderRadius:3}}>{tag.text}</Text>
      :<Pressable ref={tag.door?mark('sign '+tag.key):undefined} key={tag.key} accessibilityRole="button" accessibilityLabel={tag.door?'Play '+tag.text:tag.text}
      style={[styles.label,{width:tag.gold?182:tag.door?160:124,left:tag.x-(tag.gold?91:tag.door?80:62),top:tag.y-22}]} onPress={()=>tag.door?props.onDoor(tag.door):props.onPerson(tag.person!)}>
      {tag.door ? <View style={[styles.board,{transform:[{scale:tag.scale || 1}]}]}>
        <ActivityBadge game door/>
        <Image source={art[tag.door.slug].image} resizeMode="contain" style={styles.emblem}/>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.boardName,tag.text.length>13 && {fontSize:12}]}>{tag.text}</Text>
      </View> : <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.tag,tag.gold && styles.gold]}>{tag.text}</Text>}</Pressable>)}
    {props.speech && labels.filter(tag=>tag.person===props.speech?.who).map(tag=>
      <View pointerEvents="none" key={'speech'+tag.key} style={{position:'absolute',bottom:viewport.current.height-tag.y+16,left:clamp(tag.x-85,4,viewport.current.width-174),width:170,alignItems:'center'}}>
        <Text numberOfLines={3} style={styles.speech}>{props.speech?.text}</Text>
      </View>)}
    {arrow && <GuideArrow {...arrow}/>}
    <WorldZoom zoom={zoom} onZoom={()=>did('zoomed')} reset={()=>{camera.current.angle=player.current.yaw-Math.PI;}}/>
    <View style={[styles.stick,{bottom:insets.bottom+10},left?{left:insets.left+10}:{right:insets.right+10}]}><CameraLock {...lock}/><View ref={mark('stick')} collapsable={false}><Stick size={82} sprinting={sprinting} disabled={props.paused} onMove={onMove}/></View></View>
    {props.bike && <View style={{position:'absolute',bottom:insets.bottom+74,...(left?{right:insets.right+14}:{left:insets.left+14})}}><DriftButton paused={props.paused}/></View>}
    {(failed||(help&&!learning)) && <Text pointerEvents="none" style={[styles.help,{top:insets.top+20}]}>{failed?'3D graphics unavailable':Platform.OS==='web'?'Arrows to walk · Drag to look':'Stick to walk · Drag to look'}</Text>}
    </>}
  </View>;
}
const styles=StyleSheet.create({
  badge:{position:'absolute',alignSelf:'center',left:'50%',marginLeft:-27,top:-12,backgroundColor:'#ffca52',borderRadius:12,borderWidth:2,borderColor:'#201931',paddingHorizontal:7},
  interact:{backgroundColor:'#7be8cd',marginLeft:-31},
  badgeText:{fontFamily:'Lilita',fontSize:10,lineHeight:15,color:'#201931',letterSpacing:.5},
  scene:{flex:1,overflow:'hidden',backgroundColor:'#80bed6'},label:{position:'absolute',width:124,height:44,alignItems:'center',justifyContent:'center'},tag:{fontWeight:'700',fontSize:11,color:'#fff8df',backgroundColor:'#191838DD',paddingHorizontal:7,paddingVertical:2,borderRadius:6,overflow:'hidden'},gold:{backgroundColor:dusk.gold,color:dusk.ink},board:{flexDirection:'row',alignItems:'center',borderWidth:2,borderColor:dusk.gold,backgroundColor:dusk.plum,borderRadius:10,paddingHorizontal:6,gap:4,maxWidth:160},emblem:{width:29,height:29},placeMark:{width:29,height:29,lineHeight:29,textAlign:'center',fontSize:20,color:dusk.gold},boardName:{fontFamily:'Lilita',fontSize:14,color:'#fff2d1',flexShrink:1},speech:{color:dusk.ink,backgroundColor:dusk.paper,padding:8,borderRadius:12,overflow:'hidden',fontWeight:'600',fontSize:13},stick:{position:'absolute'},help:{position:'absolute',alignSelf:'center',fontSize:12,color:dusk.paper,backgroundColor:'#191838CC',borderRadius:10,overflow:'hidden',padding:7}});
