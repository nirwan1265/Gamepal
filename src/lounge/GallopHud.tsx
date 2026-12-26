import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dusk } from './Dusk';
import { course, finished, finishTime, jump, placing, runnerAt, tickRace, type Race } from './gallop';

const key='gamepal.'+course.id;
export function GallopHud({race,leave,replay}:{race:Race;leave:()=>void;replay:()=>void}){
  const [best,setBest]=useState<number>();
  const [,refresh]=useState(0);
  const insets=useSafeAreaInsets();
  useEffect(()=>{
    let frame=0,last=Date.now(),live=true;
    const score=AsyncStorage.getItem(key).then(value=>Number(value)||Infinity).catch(()=>Infinity);
    score.then(n=>{if(live)setBest(n);});
    function step(){
      const now=Date.now();
      tickRace(race,(now-last)/1000);
      last=now;
      refresh(t=>t+1);
      if(!finished(race))frame=requestAnimationFrame(step);
      else score.then(previous=>{
        if(finishTime(race)>=previous)return;
        const time=finishTime(race);
        AsyncStorage.setItem(key,String(time)).then(()=>{if(live)setBest(time);}).catch(()=>{});
      });
    }
    function press(e:KeyboardEvent){
      if(e.code==='Space'&&!e.repeat&&!finished(race)){e.preventDefault();jump(race);}
    }
    frame=requestAnimationFrame(step);
    if(Platform.OS==='web')window.addEventListener('keydown',press);
    return ()=>{
      live=false;cancelAnimationFrame(frame);
      if(Platform.OS==='web')window.removeEventListener('keydown',press);
    };
  },[race]);
  const done=finished(race),distance=runnerAt(race).distance;
  const next=course.hurdles[race.checked]-distance;
  const ready=next>=1.5 && next<=5.5;
  const hint=race.time<0?String(Math.ceil(-race.time)):
    !Number.isFinite(next)?'Home stretch':ready?'Jump now!':'Next rail · '+Math.ceil(next)+' m';
  return <View style={[StyleSheet.absoluteFill,s.wrapper,{paddingTop:insets.top+10,paddingBottom:insets.bottom+12,
    paddingLeft:insets.left+12,paddingRight:insets.right+12}]}>
    {done?<View style={s.card}>
      <Text style={s.title}>{['','1st place','2nd place','3rd place'][placing(race)]} · {finishTime(race).toFixed(2)} s</Text>
      <Text style={s.copy}>{race.cleared}/{course.hurdles.length} rails cleared{best && isFinite(best)?' · Best '+best.toFixed(2)+' s':''}</Text>
      <View style={s.row}>
        <Pressable accessibilityRole="button" style={s.action} onPress={replay}><Text style={s.dark}>Race again</Text></Pressable>
        <Pressable accessibilityRole="button" style={s.button} onPress={leave}><Text style={s.copy}>Back to trail</Text></Pressable>
      </View>
    </View>:<>
      <View style={s.row}>
        <Text style={[s.copy,s.button]}>{Math.floor(distance)} / {course.length} m · {race.cleared} clear</Text>
        <Pressable accessibilityRole="button" style={s.button} onPress={leave}><Text style={s.copy}>Leave</Text></Pressable>
      </View>
      <Text style={[s.title,s.button]}>{hint}</Text>
      <View style={[s.row,{marginTop:'auto'}]}>
        <Text style={[s.copy,s.button]}>{Math.max(0,race.time).toFixed(1)} s</Text>
        <Pressable accessibilityRole="button" onPressIn={()=>jump(race)} style={[s.action,{paddingHorizontal:25}]}>
          <Text style={s.dark}>{Platform.OS==='web'?'Jump · Space':'Jump'}</Text>
        </Pressable>
      </View>
    </>}
  </View>;
}
const s=StyleSheet.create({
  wrapper:{alignItems:'center',justifyContent:'center',gap:6},
  card:{padding:18,backgroundColor:dusk.ink,gap:14,borderWidth:2,borderColor:dusk.gold,borderRadius:18,alignItems:'center'},
  row:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:10,alignSelf:'stretch'},
  button:{backgroundColor:dusk.ink,borderRadius:14,padding:12,minHeight:46,justifyContent:'center'},
  title:{fontFamily:'Lilita',color:dusk.gold,fontSize:22},
  action:{backgroundColor:dusk.gold,borderRadius:18,padding:15,minHeight:50},
  copy:{fontWeight:'800',color:dusk.paper},dark:{fontWeight:'900',color:dusk.ink,fontSize:17},
});
