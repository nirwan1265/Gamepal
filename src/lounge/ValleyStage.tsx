import { art } from '@/src/arcade/art';
import { freeSpot, moveWalkers, type Walker } from './walking';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GLView, type ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { Stick } from '@/src/components/sports/Stick';
import { useJoystick } from '@/src/hooks/useJoystick';
import { useSaveStore } from '@/src/account/AccountProvider';
import { characterKey, readLook, shuffleLook, type Look } from '@/src/character/catalog';
import { tableCast } from '@/src/character/tableCast';
import { stageRenderer, type Figure, type Leaf } from './stageRenderer';
import { clamp, floorHeight, project, tree, focal, pitch, type GroundPoint } from './terrain';
import { bounds, houses, houseFront, porch, signHeight, enteredHouse, onBuilding, type VillageHouse } from './village';
import type { Game } from '@/src/data/games';

type Props={active:boolean;onEnter:(game:Game)=>void;guests:string[];members:string[];host?:string;partyLabel:string;visit?:{house:VillageHouse};paused:boolean;onDoor:(g:Game)=>void;onPerson:(name:string)=>void};
type Label={key:string;text:string;x:number;y:number;door?:Game;person?:string;gold?:boolean;scale?:number};
const homes=[[-2.6,1.3],[2.8,.75],[.3,-1.9],[7,3],[-7,5],[5,-4.8]];
const tau=2*Math.PI;

export function ValleyStage(props:Props){
  const current=useRef(props);current.current=props;
  const store=useSaveStore();
  const [spectators]=useState(()=>Array.from({length:13},(_,i)=>shuffleLook(i%2?'Male':'Female')));
  const [look,setLook]=useState<Look>();
  const [gl,connect]=useState<GL>();
  const [labels,setLabels]=useState<Label[]>([]);
  const [failed,setFailed]=useState(false);
  const [left]=useJoystick();
  const viewport=useRef({width:1,height:1});
  const player=useRef({x:0,z:5.8,yaw:Math.PI});
  const stick=useRef({x:0,z:0});
  const npcs=useRef(new Map<string,GroundPoint>()).current;
  const fastStick=useRef(false);
  const [sprinting,setSprinting]=useState(false);
  const keys=useRef(new Set<string>());
  const destination=useRef<GroundPoint|null>(null);
  const camera=useRef({x:0,y:4.2,z:13.6,angle:0});
  const drag=useRef({start:0,last:0,moved:false});
  useEffect(()=>{
    if (!props.visit) return;
    const { x, z } = props.visit.house;
    const lane = z + 5.7;
    player.current = { ...freeSpot({x,z:lane},Array.from(npcs.values())), yaw: Math.PI };
    camera.current = { x, y: floorHeight(x,lane)+4.2, z:lane+7.8, angle:0 };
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
    try{renderer=stageRenderer(gl,spectators);}catch{setFailed(true);return;}
    const looks:Record<string,Look>=Object.fromEntries(tableCast.map(p=>[p.id,p.look]));looks.You=look;

    let last=0,clock=0,phase=0,nextLabels=0,lastImpact=-5,contact=false,frame=0;
    let leaves:(Leaf & {vx:number;vz:number;age:number})[]=[];
    function draw(now:number){
      const dt=last?Math.min(.06,(now-last)/1000):0; last=now;clock+=dt;
      const p=player.current, c=current.current, v=viewport.current;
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
      const divisor=Math.max(1,Math.hypot(dx,dz));
      const fast = fastStick.current || keys.current.has('ShiftLeft') || keys.current.has('ShiftRight');
      const speed = fast ? 7.8 : 4.1;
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
      moveWalkers(walkers,dt);
      const moved=Math.hypot(runner.x-p.x,runner.z-p.z);
      const entered=enteredHouse(runner.x,p.z,runner.z);
      if(entered && !c.paused){
        destination.current=null;keys.current.clear();stick.current={x:0,z:0};
        runner.z=houseFront(entered)+.42;
        c.onEnter(entered.game);
      }
      if(dx||dz)p.yaw=Math.atan2(dx,dz);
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
      const figures:Figure[]=[{name:'You',...p,y:ground,stride:moved>.0001?Math.sin(phase)*(fast?1.14:.68):0,host:c.host==='You'}];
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
      renderer.draw(cam,figures,looks,leaves,clock);
      if(clock>=nextLabels){
        nextLabels=clock+.055;
        const tags:Label[]=[];
        const add=(item:Omit<Label,'x'|'y'>,pos:GroundPoint,y:number)=>{
          const projected=project(pos,y,cam,v.width/v.height);
          if(projected.depth>.2 && projected.x>-.03 && projected.x<1.03 && projected.y>.02 && projected.y<.96)
            tags.push({...item,scale:item.door?clamp(v.height*focal/(47*projected.depth),.6,1.25):1,x:projected.x*v.width,y:projected.y*v.height});
        };
        figures.forEach(f=>add({key:f.name,text:f.host?f.name+' · '+c.partyLabel:f.name,person:f.name,gold:f.host},f,f.y+2.2));
        for(const house of houses){
          const front=houseFront(house)+porch.depth+.06;
          if(cam.z<=front || Math.hypot(house.x-p.x,house.z-p.z)>23)continue;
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
        setLabels(tags);
      }
      frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
    return()=>{cancelAnimationFrame(frame);renderer.dispose();};
  },[gl,look,props.active,npcs,spectators]);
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
    {labels.map(tag=><Pressable key={tag.key} accessibilityRole="button" accessibilityLabel={tag.door?'Host '+tag.text:tag.text}
      style={[styles.label,{width:tag.gold?182:124,left:tag.x-(tag.gold?91:62),top:tag.y-22}]} onPress={()=>tag.door?props.onDoor(tag.door):props.onPerson(tag.person!)}>
      {tag.door ? <View style={[styles.board,{transform:[{scale:tag.scale || 1}]}]}>
        <Image source={art[tag.door.slug].image} resizeMode="contain" style={styles.emblem}/>
        <Text numberOfLines={1} adjustsFontSizeToFit style={styles.boardName}>{tag.text}</Text>
      </View> : <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.tag,tag.gold && styles.gold]}>{tag.text}</Text>}</Pressable>)}
    <View style={[styles.stick,left?{left:10}:{right:10}]}><Stick size={82} sprinting={sprinting} disabled={props.paused} onMove={onMove}/></View>
    <Text pointerEvents="none" style={[styles.help,left?{right:10}:{left:10}]}>{failed?'3D graphics unavailable':Platform.OS==='web'?'WASD / arrows · Shift to sprint · Drag to look':'Push stick to edge to sprint · Drag to look'}</Text>
  </View>;
}
const styles=StyleSheet.create({scene:{flex:1,overflow:'hidden',backgroundColor:'#80bed6'},label:{position:'absolute',width:124,height:44,alignItems:'center',justifyContent:'center'},tag:{fontWeight:'700',fontSize:11,color:'#fff8df',backgroundColor:'#183d37d9',paddingHorizontal:7,paddingVertical:2,borderRadius:6,overflow:'hidden'},gold:{backgroundColor:'#ffe099',color:'#422c15'},board:{flexDirection:'row',alignItems:'center',borderWidth:2,borderColor:'#d4ad68',backgroundColor:'#573521',borderRadius:5,paddingHorizontal:5,gap:4,maxWidth:145},emblem:{width:29,height:29},boardName:{fontFamily:'Lilita',fontSize:14,color:'#fff2d1',flexShrink:1},stick:{position:'absolute',bottom:9},help:{position:'absolute',bottom:10,fontSize:11,color:'#fff8e2',backgroundColor:'#163c36cb',borderRadius:5,padding:5}});
