import {useState} from 'react';
import {Image,Pressable,Text,View} from 'react-native';
import Svg from 'react-native-svg';
import {useRouter} from 'expo-router';
import {games} from '../data/games';
import {tableCast} from '../character/tableCast';
import {gameXP,emptyStats,initialProgress,type Progress} from '../arcade/progress';
import {useProgress} from '../arcade/ProgressProvider';
import {Fish} from '../lounge/Fish';
import {fishNames,type CatchBook} from '../lounge/fishing';
import {totals} from './model';
import {Button,ui} from './Controls';

export function FishBoard({data,rod={},mine,preview}:{data:Progress;rod?:CatchBook;mine:boolean;preview?:()=>void}){
  const {feature}=useProgress();
  const counts=fishNames.map((_,i)=>(rod[i]??0)+(data.spearBook?.[i]??0));
  const caught=counts.filter(Boolean).length;
  const star=data.featuredFish!==undefined&&counts[data.featuredFish]?data.featuredFish:counts.findIndex(Boolean);
  if(preview)return <Pressable accessibilityRole="button" onPress={preview}
    style={[ui.row,{padding:8,borderRadius:12,backgroundColor:'#201947',justifyContent:'center'}]}>
    <Svg width={82} height={44} viewBox="-48 -25 96 50" opacity={star<0?.4:1}><Fish species={star<0?0:star}/></Svg>
    <View style={{flex:1}}>
      <Text style={ui.note}>{star<0?'Visit the pier to start collecting':'★ '+fishNames[star]}</Text>
      <Text style={ui.text}>Fish collected · {caught}/{counts.length} varieties ›</Text>
    </View>
  </Pressable>;
  return <View style={ui.card}>
    <Text style={ui.title}>River collection · {caught}/{counts.length}</Text>
    <Text style={ui.note}>{counts.reduce((a,b)=>a+b,0)} caught · {star<0?'No featured catch':'★ '+fishNames[star]}</Text>
    {mine&&<Text style={ui.text}>Tap a catch to feature it. Find silver and gold fish with either tool. Orange and purple fish require a spear.</Text>}
    <View style={ui.row}>{fishNames.map((name,i)=>{
      const found=counts[i]>0;
      return <Pressable key={name} accessibilityRole="button" accessibilityState={{selected:i===star}}
        disabled={!mine||!found} onPress={()=>feature(i)}
        style={{flexGrow:1,flexBasis:132,alignItems:'center',padding:6,borderRadius:14,
          backgroundColor:found?'#164966':'#201947',borderWidth:2,borderColor:i===star?'#FFCD54':'#494185'}}>
        <Svg width={88} height={46} opacity={found?1:.29} viewBox="-48 -25 96 50"><Fish species={i}/></Svg>
        <Text style={ui.bold}>{name}</Text>
        <Text style={found?ui.note:ui.text}>{found?(i===star?'★ ':'')+'× '+counts[i]:'Undiscovered'}</Text>
      </Pressable>;
    })}</View>
  </View>;
}

export function Activity({data,farmXP=0}:{data:Progress;farmXP?:number}){
  const [filter,setFilter]=useState('All');
  const {played,xp,favorite,wins,rate}=totals(data,farmXP);
  const metres=data.metres??0;
  const ranked=games.map(g=>({...g,n:data.stats[g.slug]?.played??0})).sort((a,b)=>b.n-a.n);
  const rows=ranked.filter(g=>filter==='All'||filter===g.kind);
  const started=data.started?.split('-').map(Number);
  return <>
    <View style={ui.card}>
      <Text style={ui.title}>Total activity</Text>
      <View style={ui.row}>{[
        [played,'Games played'],[xp.toLocaleString(),'Total XP'],[farmXP.toLocaleString(),'Nepville XP'],
        [metres<1000?Math.floor(metres)+' m':(metres/1000).toFixed(2)+' km','Walked in Chautari'],
        [wins,'Solo wins'],[rate+'%','Solo win rate'],
        [started?new Date(started[0],started[1]-1,started[2]).toLocaleDateString():'—',data.estimatedStart?'On record since':'Started'],
      ].map(([value,label])=><View key={label} style={{flexBasis:150,flexGrow:1,padding:10,backgroundColor:'#21194F',borderRadius:12}}>
        <Text style={[ui.title,{color:'#FFE188'}]}>{value}</Text><Text style={ui.text}>{label}</Text>
      </View>)}</View>
      <Text style={ui.note}>Most played · {games.find(g=>g.slug===favorite)?.name??'No games yet'}</Text>
    </View>
    <View style={ui.card}>
      <Text style={ui.title}>Games played</Text>
      <View style={ui.row}>{['All','Board','Outdoor','Card'].map(k=>
        <Button key={k} primary={k===filter} onPress={()=>setFilter(k)}
          label={(k==='Card'?'Cards':k)+' · '+ranked.reduce((n,g)=>n+(k==='All'||g.kind===k?g.n:0),0)}/>)}</View>
      <Text style={ui.text}>XP per completion · Solo wins earn 15 extra XP. Football pays more for longer matches.</Text>
      {rows.map(g=><View key={g.slug} style={{gap:5}}>
        <View style={ui.row}><Text style={[ui.bold,{flex:1,textAlign:'left'}]}>{g.name}</Text>
          <Text style={ui.text}>{gameXP(g.slug)}{g.slug==='football'?'–35':''} XP</Text>
          <Text style={[ui.note,{minWidth:36,textAlign:'right'}]}>{g.n}</Text></View>
        <View style={{height:5,backgroundColor:'#1B1746',borderRadius:4}}>
          <View style={{height:5,borderRadius:4,backgroundColor:'#FFCA59',width:`${100*g.n/Math.max(1,rows[0].n)}%`}}/>
        </View>
      </View>)}
    </View>
  </>;
}

// Local cast members have reproducible demo records, independent of player saves.
export function villageRecord(index:number):Progress{
  const stats:Progress['stats']={},spearBook:CatchBook={};
  games.forEach((g,i)=>{
    const played=(i*11+index*7+i*index)%23;
    stats[g.slug]={...emptyStats,played,solo:played,wins:Math.floor(played*.53)};
  });
  fishNames.forEach((_,i)=>{if((i+index)%3)spearBook[i]=(i*7+index)%9+1;});
  return {...initialProgress,stats,spearBook,metres:1275+index*309,started:'2026-12-'+(index+1)};
}

export function VillageFriends(){
  const {data,friendship}=useProgress();
  const router=useRouter();
  const ids=data.villageFriends??[];
  return <View style={ui.card}>
    <Text style={ui.title}>Chautari friends · {ids.length}</Text>
    <Text style={ui.text}>Simulated villagers · Saved on this device. Tap a name to visit their profile.</Text>
    {[...tableCast].sort((a,b)=>Number(ids.includes(b.id))-Number(ids.includes(a.id))).map(person=>
      <View key={person.id} style={ui.row}>
        <Pressable accessibilityRole="button" onPress={()=>router.push({pathname:'/profile',params:{guest:person.id}})}
          style={[ui.row,{flex:1,minHeight:48}]}>
          <Image source={person.image} style={{width:44,height:44,borderRadius:22}}/>
          <Text style={ui.bold}>{person.id} ›</Text>
        </Pressable>
        <Button label={ids.includes(person.id)?'Remove':'Add friend'} primary={!ids.includes(person.id)} onPress={()=>friendship(person.id)}/>
      </View>)}
  </View>;
}
