import { Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { POCKETS, canPlace, createCarrom, launch, ownKind, radius, resting, settle, step, strikerPosition, team, type Disc, type Match } from '@/src/games/carrom/engine';

export default function CarromScreen() {
  const [count,setCount]=useState(2),[names,setNames]=useState(['Player 1','Player 2','Player 3','Player 4']);
  const [game,setGame]=useState<Match>(),[discs,setDiscs]=useState<Disc[]>([]),[busy,setBusy]=useState(false);
  const [offset,setOffset]=useState(.5),[angle,setAngle]=useState(-Math.PI/2),[power,setPower]=useState(0),[size,setSize]=useState(340),[dragging,setDragging]=useState(false),[error,setError]=useState(''),[confirm,setConfirm]=useState(false);
  const frame=useRef<number|undefined>(undefined),powerRef=useRef(0),running=useRef(false);
  useEffect(()=>()=>{if(frame.current!==undefined)cancelAnimationFrame(frame.current);running.current=false;},[]);
  const pos=game ? strikerPosition(game,offset):[500,850];
  const available=game && canPlace(game,pos[0],pos[1]);
  function aim(x:number,y:number){if(!busy)setAngle(Math.atan2(y/size*1000-pos[1],x/size*1000-pos[0]));}
  function adjustPower(value:number){const p=Math.max(0,Math.min(1,value));powerRef.current=p;setPower(p);}
  function shoot(p:number) {
    if(!game || running.current || game.winner!==undefined || p<.02)return;
    let simulation:Disc[];
    try{simulation=launch(game,offset,angle,p);}catch(e){setError((e as Error).message);return;}
    const before=game;running.current=true;setBusy(true);setError('');let ticks=0;
    function animate(){
      for(let i=0;i<4;i++){simulation=step(simulation);ticks++;}
      setDiscs(simulation);
      if(resting(simulation) || ticks>=3600){
        const next=settle(before,simulation);setGame(next);setDiscs(next.discs);setBusy(false);running.current=false;adjustPower(0);
        if(next.current!==before.current){setOffset(.5);setAngle(-Math.PI/2+(next.names.length===2?next.current*2:next.current)*Math.PI/2);}
      } else frame.current=requestAnimationFrame(animate);
    }
    frame.current=requestAnimationFrame(animate);
  }
  function button(label:string,fn:()=>void,disabled=false){return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} style={[s.button,disabled && s.disabled]} onPress={fn}><Text style={s.buttonText}>{label}</Text></Pressable>;}
  function start(){const g=createCarrom(names.slice(0,count));setGame(g);setDiscs(g.discs);setOffset(.5);setAngle(-Math.PI/2);adjustPower(0);setConfirm(false);setError('');}
  const displayed=busy?discs:game?.discs??[];
  return <SafeAreaView style={s.page}><Stack.Screen options={{title:'Carrom'}}/><ScrollView scrollEnabled={!dragging} contentContainerStyle={s.content}>
    <Text style={s.title}>क्यारम · Carrom</Text>
    {!game ? <>
      <Text style={s.copy}>One board: pocket your nine pieces and cover the queen. White breaks. Four players form two teams with partners opposite. Pocketing your own piece keeps the turn; the opponent’s piece ends it.</Text>
      <View style={s.row}>{[2,4].map(n=><View key={n} style={s.grow}>{button(`${n} players${count===n?' ✓':''}`,()=>setCount(n))}</View>)}</View>
      {names.slice(0,count).map((n,i)=><TextInput key={i} style={s.input} accessibilityLabel={`Player ${i+1} name`} value={n} onChangeText={text=>setNames(old=>old.map((v,j)=>i===j?text:v))}/>)}
      <Text style={s.copy}>White: {names.filter((_,i)=>i<count && i%2===0).join(' + ')}{ '\n'}Black: {names.filter((_,i)=>i<count && i%2===1).join(' + ')}{ '\n'}Striker foul returns your pocketed pieces plus one due and ends the turn. Queen requires an own piece from an earlier shot. Last own piece before queen cover loses the board.</Text>
      {button('Start board',start)}
    </> : <>
      <Text style={s.title}>{game.winner!==undefined ? `${ownKind(game.winner).toUpperCase()} wins · ${game.points} points` : `${game.names[game.current]} · ${ownKind(team(game))}`}</Text>
      <Text accessibilityLiveRegion="polite" style={s.notice}>{busy?'Pieces moving…':game.message}</Text>
      <View style={s.board} onLayout={e=>setSize(e.nativeEvent.layout.width)}>
        {[0,1,2,3].map(i=><View key={i} pointerEvents="none" style={[s.baseline,{transform:[{rotate:`${i*90}deg`}]}]}/>)}
        <View pointerEvents="none" style={s.centre}/>
        {POCKETS.map(([x,y],i)=><View key={i} style={[s.pocket,{left:`${x/10-3.6}%`,top:`${y/10-3.6}%`}]}/>)}
        {!busy && game.winner===undefined && Array.from({length:22},(_,i)=>{const d=30+i*15,x=pos[0]+Math.cos(angle)*d,y=pos[1]+Math.sin(angle)*d;return x>20&&x<980&&y>20&&y<980?<View key={`aim${i}`} pointerEvents="none" style={[s.dot,{left:`${x/10}%`,top:`${y/10}%`}]}/>:null;})}
        {displayed.filter(d=>!d.pocketed).map(d=><View key={d.id} pointerEvents="none" style={[s.disc,{left:`${(d.x-radius(d))/10}%`,top:`${(d.y-radius(d))/10}%`,width:`${radius(d)/5}%`,height:`${radius(d)/5}%`,backgroundColor:d.kind==='queen'?'#C32B32':d.kind==='black'?'#252A29':d.kind==='striker'?'#F2CB5A':'#FFF5DE'}]}/>)}
        {!busy && game.winner===undefined && <View pointerEvents="none" style={[s.disc,{left:`${pos[0]/10-2.4}%`,top:`${pos[1]/10-2.4}%`,width:'4.8%',height:'4.8%',backgroundColor:available?'#F2CB5A':'#D24343',borderWidth:2}]}/>}
        <View style={StyleSheet.absoluteFill} onStartShouldSetResponder={()=>!busy && game.winner===undefined} onResponderGrant={e=>{setDragging(true);aim(e.nativeEvent.locationX,e.nativeEvent.locationY);}} onResponderMove={e=>aim(e.nativeEvent.locationX,e.nativeEvent.locationY)} onResponderRelease={()=>setDragging(false)} onResponderTerminate={()=>setDragging(false)}/>
      </View>
      <Text style={s.copy}>White: {game.discs.filter(d=>d.kind==='white'&&d.pocketed).length}/9 · Black: {game.discs.filter(d=>d.kind==='black'&&d.pocketed).length}/9 · Queen: {game.queen}{'\n'}Due — white {game.due[0]}, black {game.due[1]}</Text>
      {game.winner===undefined && <>
        <Text style={s.label}>1 · Place striker on your baseline</Text>
        <View style={s.row}>{button('◀ Position',()=>setOffset(v=>Math.max(0,v-.04)),busy)}<Text style={s.copy}>{Math.round(offset*100)}%</Text>{button('Position ▶',()=>setOffset(v=>Math.min(1,v+.04)),busy)}</View>
        {!available && <Text style={s.error}>Blocked placement: move the striker until it clears the pieces.</Text>}
        <Text style={s.label}>2 · Tap or drag on the board to aim</Text>
        <View style={s.arc}><View style={[s.needle,{transform:[{rotate:`${angle+Math.PI/2}rad`}]}]}/></View>
        <View style={s.row}>{button('↶ −0.25°',()=>setAngle(a=>a-Math.PI/720),busy)}<Text style={s.copy}>{((angle*180/Math.PI+360)%360).toFixed(2)}°</Text>{button('+0.25° ↷',()=>setAngle(a=>a+Math.PI/720),busy)}</View>
        <Text style={s.label}>3 · Pull DOWN for power; release to shoot</Text>
        <Text style={s.copy}>Start near the top and pull farther for more power. Return to the top to cancel. Aim stays locked while pulling.</Text>
        <View accessibilityLabel="Drag down to build power; release to shoot" style={s.power}
          onStartShouldSetResponder={()=>!busy && !!available}
          onMoveShouldSetResponder={()=>!busy && !!available}
          onResponderTerminationRequest={()=>false}
          onResponderGrant={e=>{setDragging(true);adjustPower(e.nativeEvent.locationY/140);}}
          onResponderMove={e=>adjustPower(e.nativeEvent.locationY/140)}
          onResponderRelease={()=>{setDragging(false);shoot(powerRef.current);}}
          onResponderTerminate={()=>{setDragging(false);adjustPower(0);}}>
          <View pointerEvents="none" style={[s.fill,{height:`${power*100}%`}]}/><Text pointerEvents="none" style={s.powerText}>⇣ {Math.round(power*100)}%</Text>
        </View>
        <View style={s.row}>{button('− Power',()=>adjustPower(power-.1),busy)}{button('+ Power',()=>adjustPower(power+.1),busy)}{button('Shoot',()=>shoot(power),busy || !available || power<.02)}</View>
      </>}
      {!!error && <Text style={s.error}>{error}</Text>}
      {game.winner!==undefined?button('Play another board',start):confirm?<>{button('Confirm end board',()=>{setGame(undefined);setConfirm(false);},busy)}{button('Keep playing',()=>setConfirm(false))}</>:button('End board',()=>setConfirm(true),busy)}
    </>}
  </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#F4E9D8'},content:{padding:16,gap:12},title:{fontSize:24,fontWeight:'900',color:'#302019'},copy:{fontSize:14,lineHeight:21,color:'#49372C'},notice:{padding:12,backgroundColor:'#FFF8E9',fontSize:15,lineHeight:22,color:'#302019',borderRadius:10},label:{fontSize:16,fontWeight:'800',color:'#302019'},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'},grow:{flex:1},input:{minHeight:48,padding:12,borderWidth:1,borderColor:'#89715A',borderRadius:10},button:{minHeight:48,padding:12,justifyContent:'center',alignItems:'center',backgroundColor:'#DAB05B',borderRadius:12},buttonText:{fontWeight:'800',color:'#302019'},disabled:{opacity:.45},board:{width:'100%',maxWidth:520,alignSelf:'center',aspectRatio:1,backgroundColor:'#DFB383',borderWidth:8,borderColor:'#6A3928',borderRadius:22,overflow:'hidden'},baseline:{position:'absolute',left:'15%',top:'15%',width:'70%',height:'70%',borderBottomWidth:6,borderColor:'#8C4732',borderRadius:12},centre:{position:'absolute',left:'38%',top:'38%',width:'24%',height:'24%',borderWidth:2,borderColor:'#8C4732',borderRadius:999},pocket:{position:'absolute',width:'7.2%',height:'7.2%',borderRadius:999,backgroundColor:'#201D1A',borderWidth:2,borderColor:'#6F4B38'},disc:{position:'absolute',borderRadius:999,borderWidth:1,borderColor:'#786252'},dot:{position:'absolute',width:3,height:3,borderRadius:2,backgroundColor:'#174A54'},arc:{width:160,height:70,alignSelf:'center',borderTopLeftRadius:100,borderTopRightRadius:100,borderWidth:2,borderBottomWidth:0,borderColor:'#8C4732',overflow:'hidden'},needle:{position:'absolute',bottom:-40,left:78,width:3,height:100,backgroundColor:'#174A54'},power:{height:140,width:100,alignSelf:'center',backgroundColor:'#D9CBB6',borderRadius:12,overflow:'hidden',borderWidth:2,borderColor:'#6A3928'},fill:{position:'absolute',top:0,left:0,right:0,backgroundColor:'#D9A232'},powerText:{textAlign:'center',paddingTop:55,fontSize:19,fontWeight:'900',color:'#302019'},error:{color:'#9C2020',fontSize:14}});
