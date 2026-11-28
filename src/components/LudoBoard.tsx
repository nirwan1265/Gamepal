import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { boardRules, COLORS, type Ludo } from '../games/ludo/engine';
import { TRACK, SIX_TRACK, position, rotate, sixPosition, sixYard, type Point } from '../games/ludo/board';
export const LUDO_COLORS=['#BD2626','#187332','#967000','#1D61BA','#73429B','#AE4F09'];
const fills=['#ED4242','#24AB42','#FFD326','#2686EE','#A178D0','#F29239'];

export function LudoBoard({game}: {game:Ludo}) {
  const [width,setWidth]=useState(350);
  const six=game.boardSize===6;
  const units=six ? 20 : 15, cell=width/units;
  const {lane,finish,safe}=boardRules(game.boardSize);
  const coord=(color:number,token:number,progress:number):Point=>six ? sixPosition(color,token,progress) : rotate(position(color,token,progress),3).map(v=>v+0.5) as Point;
  const track=six ? SIX_TRACK : TRACK.map(p=>rotate(p,3).map(v=>v+0.5) as Point);
  function tile(key:string,point:Point,color:string,label='',angle=0) {
    return <View key={key} style={{position:'absolute',left:(point[1]-0.5)*cell,top:(point[0]-0.5)*cell,width:cell,height:cell,backgroundColor:color,borderWidth:0.5,borderColor:'#38443C',alignItems:'center',justifyContent:'center',transform:[{rotate:`${angle}deg`}]}}><Text style={{fontSize:cell*0.65,color:'#17261F',transform:[{rotate:`${-angle}deg`}]}}>{label}</Text></View>;
  }
  const tokens=new Map<string,{point:Point; labels:string[]; color:number; active:boolean}>();
  game.players.forEach((p,seat)=>p.tokens.forEach((progress,t)=>{
    const point=coord(p.color,t,progress), key=point.map(n=>n.toFixed(3)).join(',');
    const old=tokens.get(key);
    const label=`${COLORS[p.color][0]}${t+1}`;
    if(old) old.labels.push(label);
    else tokens.set(key,{point,labels:[label],color:p.color,active:seat===game.current});
  }));
  return <View onLayout={e=>setWidth(e.nativeEvent.layout.width)} style={[s.board,{borderRadius:six ? 999 : 3}]} accessibilityLabel={`${six ? 'Six-arm' : 'Classic'} Ludo board. Stars protect tokens. Full token positions and move controls below.`}>
    {Array.from({length:game.boardSize},(_,color)=>{
      const center=six ? sixYard(color) : rotate([2.5,2.5],(color+3)%4).map(v=>v+0.5) as Point;
      const size=six ? 3.5 : 6;
      return <View key={color} style={{position:'absolute',left:(center[1]-size/2)*cell,top:(center[0]-size/2)*cell,width:size*cell,height:size*cell,backgroundColor:fills[color],borderRadius:six ? size*cell/2 : 0,borderWidth:1,borderColor:'#33443A',alignItems:'center',justifyContent:'center'}}><View style={{width:'72%',height:'72%',borderRadius:cell*0.6,backgroundColor:'#FFF'}}/><Text style={{position:'absolute',bottom:2,fontSize:Math.max(9,cell*0.45),fontWeight:'800',color:'#17261F'}}>{COLORS[color]}</Text></View>;
    })}
    {six && track.map((point,i)=>{
      const next=track[(i+1)%track.length];
      const dx=(next[1]-point[1])*cell,dy=(next[0]-point[0])*cell;
      const length=Math.hypot(dx,dy);
      return <View key={`link${i}`} style={{position:'absolute',left:(point[1]+next[1])*cell/2-length/2,top:(point[0]+next[0])*cell/2-cell*0.18,width:length,height:cell*0.36,backgroundColor:'#FFFDF6',transform:[{rotate:`${Math.atan2(dy,dx)*180/Math.PI}deg`}]}}/>;
    })}
    {track.map((point,i)=>tile(`track${i}`,point,i%13===0 ? fills[Math.floor(i/13)] : '#FFFDF6',safe.has(i) ? '★' : '',six ? Math.floor(((i+8)%78)/13)*60 : 0))}
    {Array.from({length:game.boardSize},(_,color)=>Array.from({length:finish-lane},(_,j)=>tile(`lane${color}-${j}`,coord(color,0,lane+j),fills[color],'',six ? color*60 : 0)))}
    {!six && <View style={{position:'absolute',left:6*cell,top:6*cell,width:3*cell,height:3*cell,borderTopWidth:1.5*cell,borderRightWidth:1.5*cell,borderBottomWidth:1.5*cell,borderLeftWidth:1.5*cell,borderTopColor:fills[2],borderRightColor:fills[3],borderBottomColor:fills[0],borderLeftColor:fills[1]}}/>}
    {six && <View style={{position:'absolute',left:8.3*cell,top:8.3*cell,width:3.4*cell,height:3.4*cell,borderRadius:2*cell,backgroundColor:'#FFF5CB',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:cell*0.6,fontWeight:'800'}}>HOME</Text></View>}
    {[...tokens.entries()].map(([key,t])=><View key={key} style={{position:'absolute',left:(t.point[1]-0.48)*cell,top:(t.point[0]-0.48)*cell,width:cell*0.96,height:cell*0.96,borderRadius:cell/2,borderWidth:t.active ? 2 : 1,borderColor:t.active ? '#101C15' : LUDO_COLORS[t.color],backgroundColor:'#FFF',alignItems:'center',justifyContent:'center'}}><Text adjustsFontSizeToFit numberOfLines={2} style={{fontSize:cell*0.44,fontWeight:'900',color:LUDO_COLORS[t.color],textAlign:'center'}}>{t.labels.length>1 ? `${t.labels[0]} +${t.labels.length-1}` : t.labels[0]}</Text></View>)}
  </View>;
}
const s=StyleSheet.create({board:{width:'100%',maxWidth:560,aspectRatio:1,alignSelf:'center',backgroundColor:'#D7E9E8',overflow:'hidden'}});
