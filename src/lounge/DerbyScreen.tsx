import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { advance, boost, finish, lapLength, leap, newRider, rails, type Rider } from './derby';

const paints = ['#ffee89','#e88691','#85dcff','#d7a8ff'];
const key = 'gamepal.highland-derby.v1';
function point(distance:number,lane:number) {
  const angle=distance/lapLength*Math.PI*2+Math.PI/2;
  return {x:400+(278+lane*35)*Math.cos(angle),y:170+(95+lane*33)*Math.sin(angle),angle};
}
function horse(r:Rider,i:number) {
  const p=point(r.distance,r.lane), rise=Math.sin(r.jump/.85*Math.PI)*7;
  const facing=Math.atan2((95+r.lane*33)*Math.cos(p.angle),-(278+r.lane*35)*Math.sin(p.angle))*180/Math.PI;
  return <G key={i} transform={`translate(${p.x} ${p.y}) rotate(${facing})`}>
    <Ellipse rx={10} ry={5} fill="#684e3b"/>
    <G transform={`translate(0 ${-rise})`}>
      <Path d="M-6 -3 Q-14 -8 -16 -4 L-6 1 M3 -3 L10 -7 L14 -5 L14 -2 L8 0 L4 4Z" fill="#55301e"/>
      <Ellipse rx={8} ry={4.7} fill={i%2?'#b97843':'#855033'}/>
      <Circle r={4} fill={paints[i]} stroke="#342736" strokeWidth={1}/>
    </G>
  </G>;
}
export function DerbyScreen({leave,replay}:{leave:()=>void;replay:()=>void}) {
  const [riders]=useState(()=>[.2,.42,.68,.9].map(newRider));
  const [clock,setClock]=useState(-3);
  const [best,setBest]=useState<number>();
  const [ghost,setGhost]=useState<number[][]>([]);
  const me=riders[0];
  useEffect(()=>{
    let live=true,frame=0,time=-3,last=Date.now(),bank=0;
    const samples:number[][]=[];
    const record=AsyncStorage.getItem(key).then(raw=>{
      const saved=JSON.parse(raw || 'null');
      if(live && Array.isArray(saved?.samples))setGhost(saved.samples);
      return Number(saved?.time)||Infinity;
    }).catch(()=>Infinity);
    record.then(v=>{if(live)setBest(v);});
    function step(){
      const now=Date.now(); bank+=Math.min(.12,(now-last)/1000); last=now;
      while(bank>=1/60 && me.distance<finish){
        bank-=1/60;time+=1/60;
        if(time<0)continue;
        riders.forEach((r,i)=>{
          if(i){
            const gap=rails[r.next]-r.distance;
            r.target=i===2 && r.next%2===0?.85:i*.09;
            if(gap<4+i*.4 && gap>0 && !(i===3 && r.next===1))leap(r);
            if(r.clean===2)boost(r);
          }
          advance(r,1/60);
        });
        if(samples.length<=Math.floor(time*10))samples.push([me.distance,me.lane]);
      }
      setClock(time);
      if(me.distance<finish)frame=requestAnimationFrame(step);
      else record.then(prior=>{if(me.time<prior){if(live)setBest(me.time);return AsyncStorage.setItem(key,JSON.stringify({time:me.time,samples}));}}).catch(()=>{});
    }
    frame=requestAnimationFrame(step);
    return ()=>{live=false;cancelAnimationFrame(frame);};
  },[riders,me]);
  function button(label:string,action:()=>void,disabled=false){
    return <Pressable accessibilityRole="button" disabled={disabled} onPress={action} style={[s.button,disabled&&{opacity:.55}]}><Text style={s.text}>{label}</Text></Pressable>;
  }
  const done=me.distance>=finish, place=1+riders.slice(1).filter(r=>r.distance>me.distance || (r.distance===finish&&r.time<me.time)).length;
  const gap=rails[me.next]-me.distance;
  const sample=ghost[Math.min(ghost.length-1,Math.floor(Math.max(0,clock)*10))];
  return <View style={s.screen}>
    <View style={s.row}><Text style={s.title}>Highland Derby</Text><Text style={s.text}>Lap {me.distance<lapLength?1:2}/2 · {['1st','2nd','3rd','4th'][place-1]} · {Math.max(0,clock).toFixed(1)} s</Text>{button('Stables',leave)}</View>
    <View style={{flex:1}}><Svg width="100%" height="100%" viewBox="0 0 800 340">
      <Rect width={800} height={340} rx={20} fill="#849d70"/>
      <Path d="M0 83L77 18L118 47L173 9L240 67L320 17L385 73L472 8L557 61L636 23L700 59L755 10L800 47V0H0Z" fill="#526977"/>
      <Ellipse cx={400} cy={170} rx={331} ry={144} fill="#594434"/>
      <Ellipse cx={400} cy={170} rx={327} ry={140} fill="#cb9765"/>
      <Ellipse cx={400} cy={170} rx={296} ry={112} fill="none" stroke="#e9c398" strokeDasharray="6 8"/>
      <Ellipse cx={400} cy={170} rx={263} ry={82} fill="#779765"/>
      <Path d="M230 147Q282 101 340 144T455 153Q510 137 552 159Q492 146 454 166T339 155Q281 114 230 153Z" fill="#9adbd2"/>
      <Line x1={400} x2={400} y1={254} y2={309} stroke="#fff7db" strokeWidth={4}/>
      {rails.slice(0,2).map(d=>{const a=point(d,-.35),b=point(d,.53);return <Line key={d} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#59534d" strokeWidth={6}/>;})}
      {sample && <G opacity={.4}>{horse({...me,distance:sample[0],lane:sample[1],jump:0},0)}</G>}
      {riders.map(horse)}
    </Svg></View>
    <Text style={s.text}>{done?`Finished in ${me.time.toFixed(2)} s · ${me.cleared} clean jumps${best&&isFinite(best)?' · Best '+best.toFixed(2)+' s':''}`:clock<0?`You ride in gold · Start in ${Math.ceil(-clock)}`:me.stumble?'Missed wall · recovering':gap>0&&gap<8?'Wall ahead · jump or take the outside':'Inside is shorter · two clean jumps charge a burst'}</Text>
    <View style={s.controls}>{done?button('Race again',replay):<>
      {button(me.target<.53?'✓ Inside':'Inside',()=>{me.target=.2;})}
      {button(me.target>.53?'✓ Outside':'Outside',()=>{me.target=.88;})}
      {button('Jump',()=>leap(me),clock<0)}
      {button('Burst '+me.clean+'/2',()=>boost(me),me.clean<2)}
    </>}</View>
  </View>;
}
const s=StyleSheet.create({
  screen:{position:"absolute",top:0,left:0,right:0,bottom:0,backgroundColor:'#192634',padding:10,gap:5,justifyContent:'space-between'},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6},
  controls:{flexDirection:'row',justifyContent:'center',gap:6},
  button:{minHeight:44,paddingHorizontal:11,justifyContent:'center',backgroundColor:'#41465e',borderRadius:10},
  text:{color:'#fff5df',fontWeight:'700',textAlign:'center'},title:{color:'#ffcf78',fontFamily:'Lilita',fontSize:22},
});
