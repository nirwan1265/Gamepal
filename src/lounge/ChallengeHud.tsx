import AsyncStorage from '@react-native-async-storage/async-storage';
import {cutsRing,nextRing,ringLifetime,ringShape} from './challenges';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { advance, aim, swing, challengePreset, challenges, flick, period, rules, scoreText, tap, sweetSpot, windowSize, type Challenge, type Round } from './challenges';
import { dusk } from './Dusk';

type Records=Partial<Record<Challenge,number>>;
const recordKey='gamepal.'+challengePreset;
export function useLaneRecords(){
  const [records,setRecords]=useState<Records>({});
  const [error,setError]=useState(false);
  const [loaded,setLoaded]=useState(false);
  useEffect(()=>{
    AsyncStorage.getItem(recordKey).then(value=>{
      const saved=JSON.parse(value||'{}');
      const board:Records={};
      for(const game of challenges)if(Number.isSafeInteger(saved?.[game])&&saved[game]>=0)board[game]=saved[game];
      setRecords(board);
    }).catch(()=>setError(true)).finally(()=>setLoaded(true));
  },[]);
  function post(game:Challenge,n:number){
    if(n<=(records[game]??-1))return;
    const board={...records,[game]:n};
    setRecords(board);
    if(!error)AsyncStorage.setItem(recordKey,JSON.stringify(board)).catch(()=>setError(true));
  }
  return {records,error,loaded,post};
}
type Board=ReturnType<typeof useLaneRecords>;

function Key({title,press,primary=false}:{title:string;press:()=>void;primary?:boolean}){
  return <Pressable accessibilityRole="button" onPress={press} style={({pressed})=>[s.key,primary&&s.gold,pressed&&{opacity:.75}]}>
    <Text style={[s.bold,primary&&{color:dusk.ink}]}>{title}</Text>
  </Pressable>;
}
export function RecordBoard({board,close,visit}:{board:Board;close:()=>void;visit?:(name:Challenge)=>void}){
  return <ScrollView contentContainerStyle={s.scrim}>
    <View style={s.card}>
      <Text style={s.title}>Chautari records</Text>
      <Text style={s.copy}>{board.error?'Storage unavailable · This visit only':'Personal bests on this device'}</Text>
      {challenges.map(game=><View key={game} style={s.line}>
        <View style={{flex:1}}><Text style={s.bold}>{game}</Text>
          <Text style={s.copy}>Beat {scoreText(game,rules[game].target)}</Text></View>
        <Text style={s.title}>{board.records[game]===undefined?'—':scoreText(game,board.records[game])}</Text>
        {visit && <Key title="Visit" press={()=>visit(game)}/>}
      </View>)}
      <Key primary title="Back" press={close}/>
    </View>
  </ScrollView>;
}

export function ChallengeHud({round:r,board,leave,replay}:{round:Round;board:Board;leave:()=>void;replay:(firstScore?:number)=>void}){
  const {game}=r,marbles=game==='Guchha',dandi=game==='Dandi Biyo',chungi=game==='Chungi';
  const [field,setField]=useState({width:1,height:1});
  const ring=ringShape(r,field.width,field.height);
  const stroke=useRef<{x:number;y:number;distance:number;scored:boolean;crossed:boolean}|undefined>(undefined);
  const flash=useRef<{x:number;y:number;angle:number} | undefined>(undefined);
  function swipe(x:number,y:number){
    const prev=stroke.current;
    if(!prev||prev.scored||r.phase!=='play')return;
    const angle=Math.atan2(y-prev.y,x-prev.x);
    prev.distance+=Math.hypot(x-prev.x,y-prev.y);
    prev.crossed ||= cutsRing(prev.x,prev.y,x,y,ring.x,ring.y,ring.radius);
    prev.x=x;prev.y=y;
    if(prev.crossed&&prev.distance>=14){prev.scored=true;flash.current={x:ring.x,y:ring.y,angle};r.score++;nextRing(r);refresh(n=>n+1);}
  }
  const target=r.firstScore??rules[game].target;
  const first=r.duel && r.firstScore===undefined;
  const {width,height}=useWindowDimensions();
  const safe=useSafeAreaInsets();
  const [show,setShow]=useState(false);
  const [,refresh]=useState(0);
  const last=useRef(0);
  const posted=useRef(false);
  const [prior]=useState(board.records[game]??0);
  const drag=useRef<{x:number;y:number;time:number}[]>([]);
  const done=r.phase==='done',ready=r.phase==='ready';
  const rule=rules[game];
  function hit(){
    if(marbles||show)return;
    if(r.phase==='ready')last.current=performance.now();
    if(dandi)swing(r,.78);
    else if(ready){r.slash=true;r.seed=Math.floor(Math.random()*4294967296);nextRing(r);tap(r);}
    refresh(n=>n+1);
  }
  useEffect(()=>{
    if(done){
      if(!posted.current){posted.current=true;board.post(game,r.score);}
      return;
    }
    if(ready)return;
    let frame=0;
    function tick(){
      const now=performance.now();
      advance(r,Math.min(.09,Math.max(0,(now-last.current)/1000)));
      last.current=now;
      refresh(n=>n+1);
      if(r.phase!=='done')frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[r,ready,done]);
  useEffect(()=>{
    if(Platform.OS!=='web'||done||show||marbles)return;
    function key(e:KeyboardEvent){
      if(e.code==='Space'&&e.type==='keydown'&&!e.repeat){e.preventDefault();hit();}

    }
    window.addEventListener('keydown',key);
    window.addEventListener('keyup',key);
    return ()=>{window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);};
  },[done,show,r]);
  function track(x:number,y:number,release=false){
    const points=drag.current,start=points[0];
    if(!start)return;
    const time=performance.now();
    points.push({x,y,time});
    const recent=points.slice(0,-1).find(p=>time-p.time<110)??start;
    const up=start.y-y;
    const speed=Math.hypot(x-recent.x,y-recent.y)/Math.max(16,time-recent.time);
    const power=speed*480/height;
    if(marbles)aim(r,y-start.y,x-start.x,power);
    if(release){
      if(marbles && x-start.x>16){last.current=time;flick(r);}
      if(dandi && up>14){
        if(r.phase==='ready')last.current=time;
        swing(r,power/1.7,(start.x-width/2)/(height*.16));
      }
      drag.current=[];
    }
    refresh(n=>n+1);
  }
  const error=r.age-period(r);
  const inZone=Math.abs(error)<=sweetSpot(r);
  const compact=height<440||width<600;
  const playing=r.phase==='play';
  const result=first?'Player 1 finished':r.score===target?'Tie game':
    r.duel?(r.score>target?'Player 2 wins!':'Player 1 wins!'):r.score>target?'You win!':'Village wins';
  return <View style={StyleSheet.absoluteFill}>
    {chungi&&playing&&<View style={{position:'absolute',top:safe.top+82,bottom:safe.bottom+18,left:safe.left+12,right:safe.right+12,...{touchAction:'none'}}}
      onLayout={e=>setField(e.nativeEvent.layout)} onStartShouldSetResponder={()=>true}
      onResponderGrant={e=>{stroke.current={x:e.nativeEvent.locationX,y:e.nativeEvent.locationY,distance:0,scored:false,crossed:false};}}
      onResponderMove={e=>swipe(e.nativeEvent.locationX,e.nativeEvent.locationY)}
      onResponderRelease={e=>{swipe(e.nativeEvent.locationX,e.nativeEvent.locationY);stroke.current=undefined;}}
      onResponderTerminate={()=>{stroke.current=undefined;}}>
      {flash.current&&r.ringAge<.3&&<View pointerEvents="none" style={{position:'absolute',left:flash.current.x-25,top:flash.current.y-18,alignItems:'center',width:50,opacity:1-r.ringAge/.3}}>
        <Text style={s.bold}>+1</Text><View style={{width:48,height:3,backgroundColor:'#ffe19d',transform:[{rotate:flash.current.angle+'rad'}]}}/>
      </View>}
      {field.width>1&&<View pointerEvents="none" style={{position:'absolute',left:ring.x-ring.radius,top:ring.y-ring.radius,width:ring.radius*2,height:ring.radius*2,opacity:1-.5*r.ringAge/ringLifetime(r.score),borderRadius:ring.radius,borderWidth:3,borderColor:'#fff8dc',backgroundColor:'#13445a55',alignItems:'center',justifyContent:'center'}}>
        {[.67,.32].map(f=><View key={f} style={{position:'absolute',width:ring.radius*2*f,height:ring.radius*2*f,borderRadius:ring.radius,borderColor:'#ffda70',borderWidth:2}}/>)}
        <View style={{width:7,height:7,borderRadius:4,backgroundColor:'white',opacity:1-.7*r.ringAge/ringLifetime(r.score)}}/>
      </View>}
    </View>}
    {((marbles&&ready)||(dandi&&(ready||playing)))&&!show&&<View style={{...StyleSheet.absoluteFill,...{touchAction:'none'}}} accessibilityLabel={marbles?'Flick right to shoot':'Flick up to toss or strike'}
      onStartShouldSetResponder={()=>true}
      onResponderGrant={e=>{drag.current=[{x:e.nativeEvent.pageX,y:e.nativeEvent.pageY,time:performance.now()}];}}
      onResponderMove={e=>track(e.nativeEvent.pageX,e.nativeEvent.pageY)}
      onResponderRelease={e=>track(e.nativeEvent.pageX,e.nativeEvent.pageY,true)}
      onResponderTerminate={()=>{drag.current=[];}}/>}
    {dandi && playing && <View pointerEvents="none" style={[s.sight,inZone&&{borderColor:'white'}]}>
      <View style={s.cross}/>
    </View>}
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill,{top:safe.top+8,bottom:safe.bottom+8,left:safe.left+10,right:safe.right+10}]}>
    <View pointerEvents="box-none" style={s.line}>
      <View pointerEvents="none" style={s.label}><Text style={s.title}>{game}{chungi&&playing?' · '+r.score:''}{r.duel?(first?' · P1':' · P2'):''}</Text>
        <Text style={s.copy}>Beat {scoreText(game,target)} · Best {scoreText(game,board.records[game]??0)}</Text>
      </View>
      {dandi&&ready&&r.firstScore===undefined&&<Key title={r.duel?'2 players ✓':'2 players'} primary={r.duel} press={()=>{r.duel=!r.duel;refresh(n=>n+1);}}/>}
      <View style={{flex:1}}/>
      {ready&&!compact&&<Key title="Records" press={()=>setShow(true)}/>}
      <Key title="Leave" press={leave}/>
    </View>
    {done?<ScrollView contentContainerStyle={s.scrim}>
      <View style={s.card}>
        <Text style={s.title}>{result}</Text>
        <Text style={s.bold}>{r.reason} · {scoreText(game,r.score)}</Text>
        {r.duel&&<Text style={s.copy}>{first?'Pass the phone to Player 2':'P1 '+scoreText(game,target)+'   ·   P2 '+scoreText(game,r.score)}</Text>}
        <Text style={s.copy}>{r.score>prior?'New personal best!':'Best · '+scoreText(game,Math.max(prior,r.score))}</Text>
        <View style={s.line}><Key primary title={first?'Player 2 turn':'Play again'} press={()=>replay(first?r.score:undefined)}/><Key title="Records" press={()=>setShow(true)}/><Key title="Exit" press={leave}/></View>
      </View>
    </ScrollView>:<View pointerEvents="box-none" style={s.bottom}>
      {marbles&&ready&&<>
        <Text pointerEvents="none" style={s.hint}>Flick right → Speed sets power</Text>
        <View style={s.line}>
          <Key title="Aim up" press={()=>{r.angle=Math.max(-.55,r.angle-.035);refresh(n=>n+1);}}/>
          <Key primary title="Shoot" press={()=>{last.current=performance.now();r.power=.87;flick(r);refresh(n=>n+1);}}/>
          <Key title="Aim down" press={()=>{r.angle=Math.min(.55,r.angle+.035);refresh(n=>n+1);}}/>
        </View>
      </>}
      {dandi&&r.phase!=='flight'&&<View pointerEvents="box-none" style={s.line}>
        <Text pointerEvents="none" style={[s.hint,{maxWidth:'68%'}]}>{ready?'Flick up to toss · Flick from the side for more spin':error<-.18?'Flick up as it falls through the mark':inZone?'Strike!':'Aim for the center'}</Text>
        <Key title={ready?'Toss':'Strike'} primary press={hit}/>
      </View>}
      {chungi&&ready&&<><Text style={s.hint}>{rule.hint}</Text><Key primary title="Start" press={hit}/></>}
    </View>}
    {show&&<View style={StyleSheet.absoluteFill}><RecordBoard board={board} close={()=>setShow(false)}/></View>}
    </View>
  </View>;
}
const s=StyleSheet.create({
  line:{flexDirection:'row',gap:7,alignItems:'center',justifyContent:'center',flexWrap:'wrap'},
  bottom:{position:'absolute',bottom:0,left:0,right:0,alignItems:'center',gap:6},
  controls:{width:'100%',flexDirection:'row',justifyContent:'space-between',gap:8,alignItems:'center'},
  sight:{position:'absolute',top:'50%',left:'50%',width:40,height:40,marginLeft:-20,marginTop:-20,borderWidth:2,borderRadius:24,borderColor:dusk.gold,alignItems:'center',justifyContent:'center'},
  cross:{height:3,width:10,backgroundColor:'white',borderRadius:2},
  arrows:{position:'absolute',color:'white',fontSize:14,fontWeight:'900',paddingHorizontal:3},
  key:{minHeight:46,minWidth:48,justifyContent:'center',alignItems:'center',borderRadius:15,paddingHorizontal:14,backgroundColor:dusk.plum,borderWidth:1,borderColor:'#9680DA'},
  gold:{backgroundColor:dusk.gold,borderColor:'#E3A53C'},
  label:{paddingHorizontal:14,paddingVertical:7,backgroundColor:'#191838F2',borderRadius:16},
  title:{fontFamily:'Lilita',fontSize:21,color:dusk.gold},
  bold:{fontSize:15,fontWeight:'800',color:dusk.paper},
  copy:{fontSize:13,color:dusk.paper},
  hint:{padding:8,backgroundColor:'#191838EF',color:dusk.paper,borderRadius:12,overflow:'hidden',textAlign:'center',fontWeight:'600',maxWidth:510},
  meter:{width:'100%',height:23,borderRadius:10,backgroundColor:dusk.ink,borderWidth:2,borderColor:dusk.ink},
  needle:{position:'absolute',width:5,marginLeft:-2.5,top:-4,bottom:-4,backgroundColor:'white',borderRadius:2,borderWidth:1,borderColor:dusk.ink},
  zone:{position:'absolute',height:'100%',backgroundColor:dusk.gold,borderRadius:6},
  scrim:{flexGrow:1,backgroundColor:'#16133370',alignItems:'center',justifyContent:'center'},
  card:{width:'95%',maxWidth:400,padding:16,borderWidth:2,borderColor:dusk.gold,borderRadius:20,backgroundColor:dusk.ink,gap:12},
});
