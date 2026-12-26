import { Fish } from './Fish';
import { useProgress } from '../arcade/ProgressProvider';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop, Text as Label } from 'react-native-svg';
import { useWallet } from '../arcade/WalletProvider';
import { fishNames, aimPoint, cooldown, earnings, fishing, hooked, remaining, rest, targets, type Cast, type Point, type RodAction, fishTypes, spearRound, swimming, thrust, type Round } from './fishing';
import { dusk } from './Dusk';

function Button({label,press,disabled=false,gold=false}:{label:string;press:()=>void;disabled?:boolean;gold?:boolean}){
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={press}
    style={({pressed})=>[s.button,gold&&{backgroundColor:dusk.gold},(pressed||disabled)&&{opacity:.55}]}>
    <Text style={[s.bold,gold&&{color:dusk.ink}]}>{label}</Text>
  </Pressable>;
}

function Rod({cast,now,w,h,aim}:{cast:Cast;now:number;w:number;h:number;aim?:Point}){
  const spots=useMemo(()=>targets(cast),[cast.seed,cast.start]);
  const line=cast.line;
  const age=line?now-line.time:0;
  const pull=line?.returned===undefined?0:Math.min(1,(now-line.returned)/260);
  const travel=Math.min(1,Math.max(0,age/fishing.flight))*(1-pull);
  const bite=hooked(cast,now);
  const bx=w*(rest.x+((line?.x??rest.x)-rest.x)*travel);
  const by=h*(rest.y+((line?.y??rest.y)-rest.y)*travel-.16*Math.sin(Math.PI*travel))
    +Math.sin(now/(bite?41:240))*(bite?6:2);
  const tipX=w*.73+(bx-w*.5)*.48,tipY=h*.42+by*.18+Math.sin(travel*Math.PI)*27;
  const pole=`M${w*.92} ${h+20} Q${(tipX+w*.92)/2} ${tipY-18} ${tipX} ${tipY}`;
  return <G>
    {spots.filter(t=>now>=t.start&&now<t.end&&!(line?.spot===t.start&&line.returned!==undefined)).map(t=>{
      const progress=(now-t.start)/(t.end-t.start);
      const rare=t.value===25,c=rare?'#FFDB50':'#D8FFFF';
      const rx=t.radius*w/2,ry=t.radius*h;
      return <G key={t.start} x={t.x*w} y={t.y*h}>
        <Ellipse rx={rx} ry={ry} stroke={c} fill={c} fillOpacity={.16} strokeWidth={2} strokeDasharray="5 4"/>
        <G scale={Math.min(.88,h/470)} opacity={.64} rotation={18*Math.sin(progress*5)}>
          <Fish species={t.species} beat={Math.sin(now/90)}/>
        </G>
        {Array.from({length:8},(_,i)=>{
          const f=(i*.127+now/860)%1;
          return <Circle key={i} cx={Math.sin(i*5+f)*rx*.72} cy={ry*(.6-1.97*f)}
            r={2+f*4} stroke={c} strokeWidth={1.5} fill={c} fillOpacity={.35} opacity={1-f*.84}/>;
        })}
        <Rect x={-20} y={-ry-20} width={40} height={19} fill="#122643" rx={9}/>
        <Label textAnchor="middle" y={-ry-6} fontSize={13} fontWeight="bold" fill={c}>+{t.value}</Label>
        <Rect x={-rx} y={ry+5} width={2*rx*(1-progress)} height={3} fill={c}/>
      </G>;
    })}
    {aim&&<G>
      <Path d={`M${rest.x*w} ${rest.y*h} Q${aim.x*w} ${rest.y*h} ${aim.x*w} ${aim.y*h}`} fill="none" stroke="white" strokeWidth={2} strokeDasharray="4 6"/>
      <Circle cx={aim.x*w} cy={aim.y*h} r={12} fill="none" stroke="white" strokeWidth={2}/>
      <Circle cx={aim.x*w} cy={aim.y*h} r={3} fill="white"/>
    </G>}
    <Path d={pole} stroke="#633724" strokeWidth={12} fill="none"/>
    <Path d={pole} stroke="#F3AE49" strokeWidth={6} fill="none"/>
    <Path d={`M${tipX} ${tipY} Q${(tipX+bx)/2} ${(tipY+by)/2+(bite?0:15)} ${bx} ${by}`} stroke="white" fill="none" strokeWidth={1.5}/>
    {[0,1].map(i=><Ellipse key={i} cx={bx} cy={by} rx={12+((now/700+i)%2)*14} ry={5+((now/700+i)%2)*6}
      fill="none" stroke="white" strokeWidth={2} opacity={.68-((now/700+i)%2)*.3}/>)}
    <Ellipse cx={bx} cy={by-(bite?0:7)} rx={7} ry={bite?6:12} fill="#FF483D" stroke="white" strokeWidth={2}/>
    {bite&&<G x={bx} y={by+12}>
      <Rect x={-46} width={92} height={25} rx={12} fill="#FFDA55"/>
      <Label y={17} textAnchor="middle" fill="#231938" fontSize={14} fontWeight="bold">Reel ↓</Label>
    </G>}
    {line?.returned!==undefined&&now-line.returned<1350&&<G x={w*.5} y={h*.68}>
      {!!line.paid&&<G y={-25}><Fish species={line.species??(line.paid===25?12:0)} beat={.6}/></G>}
      <Label y={15} fill="#FFF7C4" fontWeight="bold" fontSize={19} textAnchor="middle">{line.paid?'+'+line.paid+' coins':'Empty hook'}</Label>
    </G>}
  </G>;
}

function Water({round,now,cast,act}:{round?:Round;now:number;cast?:Cast;act:(action:RodAction)=>void}){
  const {collect}=useProgress();
  const origin=useRef<Point|undefined>(undefined);
  const [aim,setAim]=useState<Point>();
  const [size,resize]=useState({width:1,height:1});
  const {width:w,height:h}=size;
  const strike=round?.strike;
  const elapsed=strike?now-strike.time:Infinity;
  const phase=Math.min(1,elapsed/fishing.recovery);
  const u=Math.min(1,Math.max(.68,h/390));
  const t=now/1000;
  const extend=Math.min(1,phase*6,2-2*phase);
  const sx=w*.68+((strike?.x??.68)-.68)*w*extend;
  const sy=h*.68+((strike?.y??.68)-.68)*h*extend;
  return <View style={s.water} onLayout={e=>resize(e.nativeEvent.layout)}
    onStartShouldSetResponder={()=>true}
    onResponderGrant={({nativeEvent:e})=>{
      if(round){
        const species=thrust(round,Date.now(),e.locationX/w,e.locationY/h,w,h);
        if(species!==undefined)collect(species);
      }
      else origin.current={x:e.pageX,y:e.pageY};
    }}
    onResponderMove={({nativeEvent:e})=>{
      const from=origin.current;
      if(from&&cast&&!cooldown(cast,now)&&e.pageY<from.y-6)setAim(aimPoint((e.pageX-from.x)/w,(e.pageY-from.y)/h));
      else setAim(undefined);
    }}
    onResponderTerminate={()=>{origin.current=undefined;setAim(undefined);}}
    onResponderRelease={({nativeEvent:e})=>{
      const from=origin.current;
      origin.current=undefined;setAim(undefined);
      if(!cast||!from)return;
      const dy=e.pageY-from.y,time=Date.now();
      if(dy>14&&cast.line&&cast.line.returned===undefined&&time>=cast.line.time+fishing.flight)act('reel');
      if(dy< -12&&!cooldown(cast,time))act(aimPoint((e.pageX-from.x)/w,dy/h));
    }}>
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <Svg width={w} height={h}>
      <Defs><LinearGradient id="stream" x1="0%" y1="0%" x2="15%" y2="100%">
        <Stop offset="0%" stopColor="#59CDC0"/><Stop offset="48%" stopColor="#16869A"/><Stop offset="100%" stopColor="#0A465D"/>
      </LinearGradient></Defs>
      <Rect width={w} height={h} fill="url(#stream)"/>
      {Array.from({length:34},(_,i)=><G key={i} x={(i*137)%w} y={i%2?h-(i*27)%(h*.21):(i*41)%(h*.16)} opacity={.49}>
        <Ellipse rx={13+i%5*7} ry={8+i%5*4} fill="#154F5D"/>
        <Ellipse cy={-6} rx={12+i%5*7} ry={7+i%5*4} fill={i%3?'#669B95':'#93B9A8'}/>
        <Path d="M-9 -10 Q-4 -16 7 -14" stroke="#C4EEDA" strokeWidth={3} fill="none"/>
      </G>)}
      {Array.from({length:26},(_,i)=><Path key={i} d={`M${(i*109+t*(20+i%5*5))%(w+145)-145} ${(i*71.7)%h} q34 -8 59 0 t58 0`} fill="none" stroke="#C7FFEF" opacity={.22} strokeWidth={i%3+1}/>)}
      {round&&swimming(round,now).map(f=>{
        const type=fishTypes[f.kind],scale=u*type.size;
        return <G key={f.id} x={f.x*w} y={f.y*h}>
          <Ellipse cy={10} rx={scale*36} ry={scale*11} fill="#063E54" opacity={.46}/>
          <G transform={`scale(${scale*f.dir} ${scale})`}>
            <G rotation={Math.atan(f.slope*h/w)*57.3}><Fish species={f.species} beat={Math.sin(t*(8+f.kind*3)+f.id)}/></G>
          </G>
          <Circle cy={-26*u} r={11} fill="#121B38" stroke={type.color}/>
          <Label y={-26*u+4} textAnchor="middle" fontSize={12} fontWeight="bold" fill="white">{type.points}</Label>
        </G>;
      })}
      {round?<G>
        <Path d={`M${w*.81} ${h+20} L${sx} ${sy}`} stroke="#523027" strokeWidth={13}/>
        <Path d={`M${w*.81} ${h+20} L${sx} ${sy}`} stroke="#CA8036" strokeWidth={7}/>
        <G x={sx} y={sy} rotation={Math.atan2(sx-w*.81,h+20-sy)*57.3}>
          <Path d="M0 -8 L-11 28 L0 23 L11 28 Z" fill="#FFF9DB" stroke="#102E45" strokeWidth={2}/>
          <Path d="M0 -5 L0 23 L10 27Z" fill="#81AEC0"/>
          <Path d="M-7 30 h14 M-7 35 h14 M-7 40 h14" stroke="#46211B" strokeWidth={3}/>
        </G>
        <G x={w*.81+(sx-w*.81)*.14} y={h+20+(sy-h-20)*.14} rotation={Math.atan2(sx-w*.81,h+20-sy)*57.3}>
          <Path d="M-9 7 Q-26 -23 -6 -29 L11 -25 Q28 -21 23 2 L32 50 H-4Z" fill="#BA683F" stroke="#703F38" strokeWidth={2}/>
          {[0,1,2,3].map(i=><Rect key={i} x={-12+i} y={-28+7*i} rx={4} width={25-i} height={8} fill="#EB995F" stroke="#88402E"/>)}
          <Path d="M15 -2 Q28 -26 5 -34 Q-6 -35 0 -26 L10 -16" fill="#FFB574" stroke="#87402E" strokeWidth={2}/>
          <Path d="M-10 8 L24 4 L31 30 H-5Z" fill="#393664" stroke="#E59934" strokeWidth={4}/>
        </G>
        {strike&&elapsed<510&&<G x={strike.x*w} y={strike.y*h}>
          <Circle r={7+phase*41} stroke="white" strokeWidth={3} fill="none" opacity={1-phase}/>
          <Label textAnchor="middle" y={-8-phase*30} fontWeight="bold" fontSize={23} fill="#FFF2A0">{strike.points?'+'+strike.points:'Miss'}</Label>
        </G>}
      </G>:cast&&<Rod cast={cast} now={now} w={w} h={h} aim={aim}/>}
    </Svg>
    </View>
  </View>;
}

export function FishingPier({close,returnLabel='Back to Chautari'}:{close:()=>void;returnLabel?:string}){
  const {wallet,fish,busy,ready}=useWallet();
  const [now,tick]=useState(Date.now);
  const [round,setRound]=useState<Round>();
  const [result,setResult]=useState<Cast>();
  const [error,setError]=useState('');
  const settling=useRef(false);
  const safe=useSafeAreaInsets();
  const [rodOpen,setRodOpen]=useState(false);
  const cast=rodOpen?wallet.cast:undefined;
  const left=cast?remaining(cast,now):round?Math.max(0,round.start+fishing.duration-now):0;
  const active=!!cast||!!round&&left>0;
  const pad={paddingTop:safe.top+6,paddingBottom:safe.bottom+6,paddingLeft:safe.left+10,paddingRight:safe.right+10};
  useEffect(()=>{
    if(!active)return;
    const timer=setInterval(()=>tick(Date.now()),33);
    return ()=>clearInterval(timer);
  },[active]);
  useEffect(()=>{
    if(!cast||left||busy||settling.current||error)return;
    settling.current=true;
    fish('finish').then(ok=>{
      if(ok){setResult(cast);setRodOpen(false);}
      else setError('Could not save the result.');
      settling.current=false;
    });
  },[cast,left,busy,error,fish]);
  async function act(action:RodAction){
    if(busy)return;
    setError('');
    if(action==='start'){
      setRound(undefined);setResult(undefined);tick(Date.now());
    }
    if(!await fish(action))setError('Could not save. Try again.');
    else if(action==='start')setRodOpen(true);
  }
  function spear(){
    setRodOpen(false);setResult(undefined);setError('');
    const time=Date.now();
    tick(time);setRound(spearRound(Math.floor(Math.random()*4294967296),time));
  }
  const seconds=Math.ceil(left/1000);
  const wait=cast?cooldown(cast,now):0;
  const bite=cast&&hooked(cast,now);
  const latest=cast?.line?.paid && cast.line.returned && now-cast.line.returned<2000
    ?cast.line.species:round?.strike && now-round.strike.time<1200?round.strike.species:undefined;
  const hint=bite?'Bite! Flick down now ↓':wait?
    'Next cast in '+(wait/1000).toFixed(1)+'s'+(cast?.line?.returned===undefined?'  ·  Flick down to retrieve':''):
    'Flick up toward bubbles · Longer swipe casts farther';
  const time=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  if(active)return <View style={[StyleSheet.absoluteFill,pad,{backgroundColor:dusk.ink}]}>
    <View style={s.row}>
      <Text style={[s.bold,{flex:1}]}>{cast?(cast.silver+cast.gold)+' fish · +'+earnings(cast)+' coins':round?.taken.size+' fish  ·  '+round?.points+' pts'}</Text>
      <Text style={s.title}>{cast?time:seconds+'s'}</Text>
      <Button label="Leave" press={close}/>
    </View>
    <View style={s.track}><View style={{height:4,width:`${100*left/(cast?fishing.session:fishing.duration)}%`,backgroundColor:dusk.gold}}/></View>
    <Water round={round} now={now} cast={cast} act={act}/>
    {error?<Button label={error+' · OK'} press={()=>setError('')}/>:
      <Text style={[s.copy,bite&&{color:dusk.gold,fontWeight:'bold'}]}>{latest!==undefined?
        fishNames[latest]+' · '+(cast?'+'+cast.line?.paid+' coins · Recast in '+(wait/1000).toFixed(1)+'s':'+'+round?.strike?.points+' pts'):cast?
        hint:
        'Tap a fish to spear it   ·   Silver 1   /   Orange 3   /   Purple 5   /   Gold 10'}</Text>}
  </View>;
  return <View style={[StyleSheet.absoluteFill,pad,{backgroundColor:'#11133076'}]}>
    <ScrollView contentContainerStyle={s.center}>
      <View style={s.panel}>
        <Text style={s.title}>{round||result?'Time’s up!':'Fishing pier'}</Text>
        {round&&<Text style={s.bold}>{round.points} points  ·  {round.taken.size} fish</Text>}
        {result&&<Text style={s.bold}>{result.silver} silver · {result.gold} gold · +{earnings(result)} coins</Text>}
        <Text style={s.copy}>{wallet.coins} play coins · One entry covers 5 minutes</Text>
        {wallet.cast?<Button gold label={remaining(wallet.cast,Date.now())?'Resume rod fishing':'View rod results'} press={()=>{
          setRound(undefined);setError('');tick(Date.now());setRodOpen(true);
        }}/>:<Button gold label={wallet.coins<fishing.cost?'Need 5 coins':'Rod fishing · 5 coins'} disabled={busy||!ready||wallet.coins<fishing.cost} press={()=>act('start')}/>}
        <Text style={s.copy}>Flick up toward bubbles. Flick down on a bite.{'\n'}Silver lasts 3s (+5) · Gold lasts 1s (+25){'\n'}5s between casts. The clock runs while away.</Text>
        <Button label="Spear fishing · Free" disabled={busy} press={spear}/>
        <Text style={s.copy}>Tap swimming fish for 60 seconds. Faster fish earn more points. Watch for gold!</Text>
        {!!error&&<Text style={s.bold}>{error}</Text>}
        <Button label={returnLabel} disabled={busy} press={close}/>
      </View>
    </ScrollView>
  </View>;
}

const s=StyleSheet.create({
  center:{flexGrow:1,justifyContent:'center',alignItems:'center'},
  panel:{width:'96%',maxWidth:404,padding:16,gap:8,backgroundColor:dusk.ink,borderRadius:22,borderWidth:2,borderColor:dusk.gold},
  title:{fontFamily:'Lilita',color:dusk.gold,fontSize:25,textAlign:'center'},
  bold:{color:dusk.paper,fontSize:16,fontWeight:'800',textAlign:'center'},
  copy:{color:dusk.paper,fontSize:13,textAlign:'center',paddingVertical:4},
  row:{flexDirection:'row',alignItems:'center',gap:20},
  button:{justifyContent:'center',minHeight:44,paddingHorizontal:14,borderRadius:14,backgroundColor:dusk.plum,borderWidth:1,borderColor:'#9175DC'},
  track:{height:4,backgroundColor:dusk.plum,marginVertical:5},
  water:{flex:1,overflow:'hidden',borderRadius:16,backgroundColor:'#178697',...{touchAction:'none'}},
});
