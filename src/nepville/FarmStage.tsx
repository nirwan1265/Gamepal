import { gait, type Steps } from '../character/moves';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GLView, type ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { useIsFocused } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stick } from '../components/sports/Stick';
import { useJoystick } from '../hooks/useJoystick';
import { useSaveStore } from '../account/AccountProvider';
import { characterKey, readLook, type Look } from '../character/catalog';
import { type Farm } from './farm';
import { farmRenderer } from './renderer';
import { aisleRoute, growth, tendingPoint, animalAt, barn, bedAt, canWalk, farmCamera, groundAt, pen, plots, trees, type Point } from './plot';

import {sites,layout,level,requiredLevel} from './land';
type Props={ preview?:number; choose:(id:number)=>void; fish:()=>void;
  data:Farm; paused:boolean; seed:number;
  onTap:(area:'beds'|'yard',index:number)=>Promise<boolean|void>;
  open:(panel:'Barn'|'Trees'|'Animals'|'Bus'|'Mills')=>void;
};
const clamp=(n:number,low:number,high:number)=>Math.max(low,Math.min(high,n));
const home=()=>({x:0,z:-1.45,angle:-.19,tilt:.525,zoom:1});
type Task=Point & {bed?:number;next?:Task};
const keyboard=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'];

function bedsUnderfoot(data:Farm,p:Point){
  return layout(data).map(id=>sites[id]).find(b=>Math.abs(p.x-b.x)<.66&&Math.abs(p.z-b.z)<.623);
}
function walkable(data:Farm){
  const beds=layout(data),lv=level(data.xp);
  const limit=lv>=30?38:lv>=15?26:lv>=5?18:10;
  return (x:number,z:number)=>canWalk(x,z)&&z<limit&&(x<21||lv>=10)&&
    !beds.some(id=>Math.abs(x-sites[id].x)<.66&&Math.abs(z-sites[id].z)<.623);
}
export function FarmStage(props:Props){
  const current=useRef(props);current.current=props;
  const store=useSaveStore(),focused=useIsFocused();
  const [gl,connect]=useState<GL>();
  const [look,setLook]=useState<Look>();
  const [failed,setFailed]=useState(false);
  const [left]=useJoystick();
  const inset=useSafeAreaInsets();
  const [size,resize]=useState({width:1,height:1});
  const viewport=useRef(size);viewport.current=size;
  const view=useRef(home());
  const camera=useRef(farmCamera(view.current,.24,10.6,.61));
  const farmer=useRef<Point&Steps&{yaw:number;work:number}>({x:-30.25,z:3.8,yaw:2.28,stride:0,work:0});
  const time=useRef(0);
  const arriving=useRef(true);
  const keys=useRef(new Set<string>());
  const stick=useRef({x:0,z:0,fast:false});
  const [sprinting,setSprint]=useState(false);
  const target=useRef<Task|null>({x:-27.2,z:3.8});
  const reduced=useRef(false);
  const drag=useRef({x:0,y:0,moved:false});
  const [help,setHelp]=useState(true);
  const move=useCallback((x:number,z:number,fast=false)=>{
    stick.current={x,z,fast};setSprint(fast);
    if(x||z)target.current=null;
  },[]);
  useEffect(()=>{
    let live=true;
    store.getItem(characterKey).catch(()=>null).then(raw=>{if(live)setLook(readLook(raw));});
    void AccessibilityInfo.isReduceMotionEnabled().then(value=>reduced.current=value);
    const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',v=>reduced.current=v);
    const timeout=setTimeout(()=>setHelp(false),7000);
    return ()=>{live=false;sub.remove();clearTimeout(timeout);};
  },[store]);
  useEffect(()=>{
    function clear(){keys.current.clear();target.current=null;stick.current={x:0,z:0,fast:false};}
    if(props.paused||!focused)clear();
    if(props.paused||!focused)return;
    function key(e:KeyboardEvent){
      if(e.ctrlKey||e.metaKey||!keyboard.includes(e.code))return;
      e.preventDefault();
      if(e.type==='keyup')keys.current.delete(e.code);
      else {keys.current.add(e.code);target.current=null;}
    }
    const sub=AppState.addEventListener('change',clear);
    if(Platform.OS==='web'){
      window.addEventListener('keydown',key);window.addEventListener('keyup',key);window.addEventListener('blur',clear);
    }
    return ()=>{
      sub.remove();clear();
      if(Platform.OS==='web'){
        window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',clear);
      }
    };
  },[props.paused,focused,props.seed]);

  useEffect(()=>{
    if(!gl||!look||!focused)return;
    let scene:ReturnType<typeof farmRenderer>;
    try{scene=farmRenderer(gl,look);}catch(error){console.warn('Farm renderer unavailable',error);setFailed(true);return;}
    let frame=0,last=0,work=0,burst:(Point & {age:number})|undefined;
    const p=farmer.current,held=(a:string,b:string)=>Number(keys.current.has(a)||keys.current.has(b));
    function tick(ms:number){
      const dt=Math.min(.06,(ms-last)*.001);
      last=ms;
      const {data,paused,onTap}=current.current;
      const v=view.current,{width,height}=viewport.current;
      if(arriving.current&&!paused){
        if(time.current<5&&!reduced.current){v.x=-31;v.z=1;target.current=null;}
        else{arriving.current=false;target.current={x:-27.2,z:3.8};}
      }
      const task=target.current;
      const axis=stick.current;
      let dx=axis.x+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
      let dz=axis.z+held('KeyS','ArrowDown')-held('KeyW','ArrowUp');
      const c=Math.cos(v.angle),s=Math.sin(v.angle);
      [dx,dz]=[dx*c+dz*s,-dx*s+dz*c];
      const pace=task||axis.fast||held('ShiftLeft','ShiftRight')?6.6:4;
      let travel=pace*dt;
      if(task&&!paused){
        const x=task.x-p.x,z=task.z-p.z,d=Math.hypot(x,z);
        if(d<.04){
          target.current=task.next??null;
          if(task.bed!==undefined){
            const bed=sites[layout(data)[task.bed]];
            p.yaw=Math.atan2(bed.x-p.x,bed.z-p.z);work=.55;
            void onTap('beds',task.bed).then(saved=>{if(saved)burst={...bed,age:0};});
          }
        }else{
          travel=Math.min(d,travel);
          dx=x/d;dz=z/d;
        }
      }
      if(paused)dx=dz=0;
      const step=travel/Math.max(1,Math.hypot(dx,dz));
      const prevX=p.x,prevZ=p.z;
      const clear=walkable(data);
      if(!clear(p.x,p.z)){
        const under=bedsUnderfoot(data,p);
        if(under){
          for(let d=.2;d<32;d+=.2){
            const free=[[p.x,p.z+d],[p.x,p.z-d],[p.x+d,p.z],[p.x-d,p.z]].find(([x,z])=>clear(x,z));
            if(free){[p.x,p.z]=free;break;}
          }
        }
      }
      if(clear(p.x+dx*step,p.z))p.x+=dx*step;
      if(clear(p.x,p.z+dz*step))p.z+=dz*step;
      const distance=Math.hypot(p.x-prevX,p.z-prevZ);
      if(distance){
        work=0;
        p.yaw=Math.atan2(dx,dz);
        // Hold the overview steady when tending adjacent beds.
        if(task?.bed===undefined || v.zoom<1 || Math.hypot(p.x-v.x,p.z-v.z)>5.85){
          const blend=1-Math.exp(-dt*6);
          v.x+=(p.x-v.x-s*1.4)*blend;
          v.z+=(p.z-v.z-c*1.4)*blend;
        }
      }else if(task&&target.current===task&&!paused)target.current=null;
      work=Math.max(0,work-dt);
      p.work=reduced.current?0:Math.sin(work/.55*Math.PI);
      gait(p,distance,dt);
      if(!paused&&!reduced.current)time.current+=dt;
      const expanded=data.beds.length>12;
      const scale=(expanded?14:10.7)*v.zoom;
      // Frame the extra front row above the toolbar in the field overview.
      const offset=expanded?clamp((v.zoom-.77)/.23,0,1):0;
      const focus={x:v.x+s*.75*offset,z:v.z+c*.75*offset};
      camera.current=farmCamera(focus,v.angle,scale*clamp(1.04*height/width,1,1.62),v.tilt+.085*offset);
      if(burst)burst.age+=dt;
      if(!paused||!frame)scene.draw(camera.current,p,data,Date.now(),reduced.current?0:time.current,reduced.current?undefined:burst,current.current.preview);
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>{cancelAnimationFrame(frame);scene.dispose();};
  },[gl,look,focused]);

  function tap(x:number,y:number){
    const {data,onTap,open}=current.current;
    const at=(level:number)=>groundAt(camera.current,x,y,size.width,size.height,level);
    const ground=at(.12);
    if(!ground)return;
    if(props.preview===undefined&&ground.z>1.6&&ground.z<4.9&&Math.abs(ground.x+31)<3.4)return open('Bus');
    if(props.preview===undefined&&ground.z< -7&&ground.x>-.3&&ground.x<8.4)return open('Mills');
    if(ground.x>24.8&&farmer.current.x>20&&level(data.xp)>=10){current.current.fish();return;}
    const positions=layout(data).map(id=>sites[id]);
    const pick=(p:Point)=>positions.findIndex(b=>Math.abs(p.x-b.x)<.59&&Math.abs(p.z-b.z)<.56);
    setHelp(false);
    const near=(pt:Point,h:number,r:number)=>{
      const p=at(h);
      return p&&Math.hypot(pt.x-p.x,pt.z-p.z)<r;
    };
    target.current=null;
    for(let i=0;i<4;i++){
      const a=animalAt(i,reduced.current?0:time.current);
      if(data.yard[i+4]&&(near(a,.44,.87)||near(a,1,.84)))return void onTap('yard',i+4);
      if(data.yard[i]&&(near(trees[i],2,1.49)||near(trees[i],.4,.63)))return void onTap('yard',i);
    }
    if(ground.x>pen.left&&ground.x<pen.right&&ground.z>pen.far&&ground.z<pen.near)return open('Animals');
    for(const h of [0,1.5,3,4.5]){
      const p=at(h);
      if(p&&Math.abs(p.x-barn.x)<3&&Math.abs(p.z-barn.z)<2.4)return open('Barn');
    }
    // Pick the foliage as well as the earth under it. Test the near leaves first.
    let bed=-1;
    for(let h=1.45;h>.15;h-=.14){
      const p=at(h);
      if(!p)continue;
      const i=pick(p),plant=data.beds[i];
      if(!plant)continue;
      const tall=[3,4,19,20].includes(plant.id);
      const height=[.18,.35,tall?1.02:.57,tall?1.45:.81][growth(plant,Date.now())];
      if(h<=height){bed=i;break;}
    }
    if(bed<0)bed=pick(ground);
    function walkTo(end:Point,bedIndex?:number){
      const clear=walkable(data);
      if(!clear(end.x,end.z))return;
      const route=aisleRoute(farmer.current,end,clear);
      let next:Task|undefined;
      for(let i=route.length-1;i>=0;i--)next={...route[i],next,bed:i===route.length-1?bedIndex:undefined};
      target.current=next??null;
    }
    if(bed>=0){
      return void onTap('beds',bed);
    }
    walkTo(ground);
  }
  function placeAt(x:number,y:number){
    const p=groundAt(camera.current,x,y,size.width,size.height);
    if(!p)return;
    let best=0;
    for(let i=1;i<sites.length;i++)if(Math.hypot(p.x-sites[i].x,p.z-sites[i].z)<Math.hypot(p.x-sites[best].x,p.z-sites[best].z))best=i;
    props.choose(best);
  }
  const small=size.width<630;
  return <View style={StyleSheet.absoluteFill} onLayout={e=>resize(e.nativeEvent.layout)}>
    <GLView style={StyleSheet.absoluteFill} onContextCreate={connect}/>
    <View style={StyleSheet.absoluteFill} accessible accessibilityLabel="Tap a bed to tend it, tap grass to walk, drag to look around"
      onStartShouldSetResponder={()=>!props.paused}
      onResponderGrant={e=>{if(props.preview!==undefined)placeAt(e.nativeEvent.locationX,e.nativeEvent.locationY);drag.current={x:e.nativeEvent.pageX,y:e.nativeEvent.pageY,moved:false};}}
      onResponderMove={e=>{
        if(props.preview!==undefined){placeAt(e.nativeEvent.locationX,e.nativeEvent.locationY);return;}
        const d=drag.current,v=view.current;
        const x=e.nativeEvent.pageX,y=e.nativeEvent.pageY;
        if(Math.hypot(x-d.x,y-d.y)>5)d.moved=true;
        if(d.moved){v.angle-=(x-d.x)*.006;v.tilt=clamp(v.tilt+(y-d.y)*.004,.24,1.22);d.x=x;d.y=y;}
      }}
      onResponderRelease={e=>{if(props.preview===undefined&&!drag.current.moved)tap(e.nativeEvent.locationX,e.nativeEvent.locationY);}}/>
    {failed?<Text style={s.hint}>3D farm unavailable</Text>:
      help&&!props.paused&&<Text pointerEvents="none" style={s.hint}>{small?'Tap soil to plant · Drag to look':'Tap soil to plant  ·  Tap a ripe crop to harvest  ·  Drag to look'}</Text>}
    <View style={[s.stick,{bottom:inset.bottom+(small?65:12)},left?{left:inset.left+10}:{right:inset.right+10}]}>
      <Stick size={82} onMove={move} disabled={props.paused} sprinting={sprinting}/>
    </View>
    <View style={[s.tools,{top:inset.top+64,right:inset.right+9}]}>
      {['Zoom in','Zoom out','Field view'].map((label,i)=>
        <Pressable key={i} accessibilityLabel={label} accessibilityRole="button" style={s.tool} onPress={()=>{
          const v=view.current;
          if(i===2)view.current=home();
          else v.zoom=clamp(v.zoom*(i===0?.77:1.3),.54,2.67);
        }}><Text style={s.glyph}>{['+','−','◎'][i]}</Text></Pressable>)}
    </View>
  </View>;
}
const s=StyleSheet.create({
  stick:{position:'absolute'},tools:{position:'absolute',gap:3},
  tool:{backgroundColor:'#311f19CF',borderColor:'#ffe29a',borderWidth:1,borderRadius:14,width:44,height:44,alignItems:'center',justifyContent:'center'},
  glyph:{color:'#fff5cf',fontWeight:'700',fontSize:23},
  hint:{position:'absolute',alignSelf:'center',bottom:66,backgroundColor:'#2c1b10D6',borderRadius:10,overflow:'hidden',padding:6,color:'#fff4cd',fontWeight:'700',fontSize:12},
});
