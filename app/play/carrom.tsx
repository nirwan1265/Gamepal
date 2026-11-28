import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { POCKETS, canPlace, createCarrom, directShotBlock, launch, ownKind, radius, resting, settle, strikerPosition, team, type Disc, type Match } from '@/src/games/carrom/engine';
import { chooseShot, type Difficulty, type Shot } from '@/src/games/carrom/computer';
import { CarromSimulation } from '@/src/games/carrom/physics';
import { CarromPower } from '@/src/components/CarromPower';
import { CarromBoardControls } from '@/src/components/CarromBoardControls';
import { CarromFineAim } from '@/src/components/CarromFineAim';
import { CarromAimGuide } from '@/src/components/CarromAimGuide';
import { CarromMarkings } from '@/src/components/CarromMarkings';

export default function CarromScreen() {
  const [count,setCount]=useState(2),[names,setNames]=useState(['Player 1','Player 2','Player 3','Player 4']);
  const [game,setGame]=useState<Match>(),[discs,setDiscs]=useState<Disc[]>([]),[busy,setBusy]=useState(false);
  const [solo,setSolo]=useState(true),[difficulty,setDifficulty]=useState<Difficulty>('medium'),[humanSeat,setHumanSeat]=useState(0);
  const bot=Boolean(game && solo && game.current!==humanSeat && game.winner===undefined);
  const [extraControls,setExtraControls]=useState(false);
  const [offset,setOffset]=useState(.5),[angle,setAngle]=useState(-Math.PI/2),[power,setPower]=useState(0),[size,setSize]=useState(340),[dragging,setDragging]=useState(false),[error,setError]=useState(''),[confirm,setConfirm]=useState(false);
  const frame=useRef<number|undefined>(undefined),powerRef=useRef(0),running=useRef(false);
  // Leaving mid-shot cancels the animation; the last settled board is retained.
  useFocusEffect(useCallback(()=>()=>{if(frame.current!==undefined)cancelAnimationFrame(frame.current);running.current=false;setBusy(false);setDragging(false);powerRef.current=0;setPower(0);},[]));
  useEffect(()=>setError(''),[angle,offset]);
  const pos=game ? strikerPosition(game,offset):[500,850];
  const available=game && canPlace(game,pos[0],pos[1]);
  const blocked=game && directShotBlock(game,offset,angle);
  const side=game?(game.names.length===2?game.current*2:game.current):0;
  function adjustPower(value:number){const p=Math.max(0,Math.min(1,value));powerRef.current=p;setPower(p);}
  const fireShot=useCallback((shot:Shot) => {
    if(!game || running.current || game.winner!==undefined)return;
    let simulation:Disc[];
    try{simulation=launch(game,shot.offset,shot.angle,shot.power);}catch(e){setPower(0);powerRef.current=0;setError((e as Error).message);return;}
    const physics=new CarromSimulation(simulation);
    const before=game;running.current=true;setBusy(true);setError('');let lastTime:number|undefined;
    function animate(time:number){
      if(!running.current)return;
      try {
        simulation=physics.advance(lastTime===undefined?0:(time-lastTime)/1000);lastTime=time;
        setDiscs(simulation);
        if(resting(simulation)){
          const next=settle(before,simulation);setGame(next);setDiscs(next.discs);setBusy(false);running.current=false;powerRef.current=0;setPower(0);
          if(next.current!==before.current){setOffset(.5);setAngle(-Math.PI/2+(next.names.length===2?next.current*2:next.current)*Math.PI/2);}
        } else frame.current=requestAnimationFrame(animate);
      } catch(e) {running.current=false;setBusy(false);setError((e as Error).message);}
    }
    frame.current=requestAnimationFrame(animate);
  },[game]);
  function shoot(p:number) {
    if(bot || confirm || p<.02)return;
    fireShot({offset,angle,power:p});
  }
  useFocusEffect(useCallback(()=>{
    if(!bot || !game || busy || error || confirm)return;
    let cancelled=false;
    const timer=setTimeout(async()=>{
      try {
        const shot=await chooseShot(game,difficulty,Math.random,()=>new Promise(resolve=>setTimeout(resolve,0)),()=>cancelled);
        if(cancelled)return;
        setOffset(shot.offset);setAngle(shot.angle);powerRef.current=shot.power;setPower(shot.power);
        await new Promise(resolve=>setTimeout(resolve,650));
        if(!cancelled)fireShot(shot);
      } catch(e) {if(!cancelled)setError((e as Error).message);}
    },500);
    return ()=>{cancelled=true;clearTimeout(timer);};
  },[bot,game,busy,error,confirm,difficulty,fireShot]));
  function button(label:string,fn:()=>void,disabled=false){return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} style={[s.button,disabled && s.disabled]} onPress={fn}><Text style={s.buttonText}>{label}</Text></Pressable>;}
  const setupNames=solo ? Array.from({length:count},(_,i)=>i===humanSeat ? 'You' : `Computer ${i+1}${count===4 && i%2===humanSeat%2 ? ' · partner' : ''}`) : names.slice(0,count);
  function start(){const g=createCarrom(setupNames);setGame(g);setDiscs(g.discs);setOffset(.5);setAngle(-Math.PI/2);adjustPower(0);setConfirm(false);setError('');}
  const displayed=busy?discs:game?.discs??[];
  return <SafeAreaView style={s.page}><Stack.Screen options={{title:'Carrom'}}/><ScrollView scrollEnabled={!dragging} contentContainerStyle={s.content}>
    <Text style={s.title}>क्यारम · Carrom</Text>
    {!game ? <>
      <Text style={s.copy}>One board: pocket your nine pieces and cover the queen. White breaks. Four players form two teams with partners opposite. Pocketing your own piece keeps the turn; the opponent’s piece ends it.</Text>
      <Text style={s.copy}>House rules · Protected baseline: pieces on or behind your baseline, or touching either of your corner arrows, need a cushion or another piece first. Blocked direct aims must be changed before shooting.</Text>
      <View style={s.row}>{button(`Solo practice${solo?' ✓':''}`,()=>setSolo(true))}{button(`Local players${!solo?' ✓':''}`,()=>setSolo(false))}</View>
      {solo && <>
        <View style={s.row}>{(['easy','medium','hard'] as const).map(level=><View key={level} style={s.grow}>{button(`${level}${difficulty===level?' ✓':''}`,()=>setDifficulty(level))}</View>)}</View>
        <Text style={s.copy}>Easy: rough aim. Medium: lines up pocket shots. Hard: tests shots and rebounds with the same physics. Four-player solo gives you a computer partner.</Text>
        <View style={s.row}>{button(`Play White${humanSeat===0?' ✓':''}`,()=>setHumanSeat(0))}{button(`Play Black${humanSeat===1?' ✓':''}`,()=>setHumanSeat(1))}</View>
      </>}
      <View style={s.row}>{[2,4].map(n=><View key={n} style={s.grow}>{button(`${n} players${count===n?' ✓':''}`,()=>setCount(n))}</View>)}</View>
      {!solo && names.slice(0,count).map((n,i)=><TextInput key={i} style={s.input} accessibilityLabel={`Player ${i+1} name`} value={n} onChangeText={text=>setNames(old=>old.map((v,j)=>i===j?text:v))}/>)}
      <Text style={s.copy}>White: {setupNames.filter((_,i)=>i%2===0).join(' + ')}{'\n'}Black: {setupNames.filter((_,i)=>i%2===1).join(' + ')}{'\n'}White starts; partners sit opposite. Striker foul returns your pocketed pieces plus one due and ends the turn. Queen requires an own piece from an earlier shot. Last own piece before queen cover loses the board.</Text>
      {button('Start board',start)}
    </> : <>
      <Text style={s.title}>{game.winner!==undefined ? `${ownKind(game.winner).toUpperCase()} wins · ${game.points} points` : `${game.names[game.current]} · ${ownKind(team(game))}`}</Text>
      <Text accessibilityLiveRegion="polite" style={s.notice}>{busy?'Pieces moving…':game.message}</Text>
      {bot && !busy && <Text accessibilityLiveRegion="polite" style={s.copy}>{game.names[game.current]} is lining up a {difficulty} shot…</Text>}
      <Text style={s.copy}>Slide the striker along your line. Tap to aim, then use the nearby ↶ ↷ for fine adjustment. Pull the striker backward and release to shoot. The small arrow on the first goti shows its initial direction; later collisions can change it.</Text>
      <View style={s.board} onLayout={e=>setSize(e.nativeEvent.layout.width-16)}>
        <CarromMarkings size={size}/>
        {POCKETS.map(([x,y],i)=><View key={i} style={[s.pocket,{left:`${x/10-3.6}%`,top:`${y/10-3.6}%`}]}/>)}

        {displayed.filter(d=>!d.pocketed).map(d=><View key={d.id} pointerEvents="none" style={[s.disc,{left:`${(d.x-radius(d))/10}%`,top:`${(d.y-radius(d))/10}%`,width:`${radius(d)/5}%`,height:`${radius(d)/5}%`,backgroundColor:d.kind==='queen'?'#C32B32':d.kind==='black'?'#252A29':d.kind==='striker'?'#F2CB5A':'#FFF5DE'}]}/>)}
        {!busy && game.winner===undefined && <CarromAimGuide discs={game.discs} origin={[pos[0],pos[1]]} angle={angle} size={size} blocked={Boolean(blocked)}/>}
        {!busy && blocked && <View pointerEvents="none" style={{position:'absolute',left:`${(blocked.x-26)/10}%`,top:`${(blocked.y-26)/10}%`,width:'5.2%',height:'5.2%',borderRadius:99,borderWidth:3,borderColor:'#A52828'}}/>}
        {!busy && game.winner===undefined && <View pointerEvents="none" style={[s.disc,{left:`${pos[0]/10-2.4}%`,top:`${pos[1]/10-2.4}%`,width:'4.8%',height:'4.8%',backgroundColor:available?'#F2CB5A':'#D24343',borderWidth:2}]}/>}
        {!busy && game.winner===undefined && <View pointerEvents="none" style={{position:'absolute',left:pos[0]/1000*size-24-power*14,top:pos[1]/1000*size-24-power*14,width:48+power*28,height:48+power*28,borderRadius:99,borderWidth:2+power*3,borderColor:power>.7?'#A52828':'#175F53'}}/>}
        {power>0 && !busy && <Text pointerEvents="none" style={{position:'absolute',left:Math.max(0,Math.min(size-70,pos[0]/1000*size-35)),top:Math.max(0,pos[1]/1000*size-60),backgroundColor:'#FFF8E9',color:'#302019',fontWeight:'900',padding:5,borderRadius:6}}>{Math.round(power*100)}%</Text>}
        <CarromBoardControls size={size} side={game.names.length===2?game.current*2:game.current} position={[pos[0],pos[1]]} offset={offset} angle={angle} disabled={busy||bot||confirm||game.winner!==undefined} onPlace={setOffset} onAim={setAngle} onPower={adjustPower} onShoot={shoot} onDragging={setDragging}/>
        {!busy && !bot && !confirm && !dragging && game.winner===undefined && <CarromFineAim position={[pos[0],pos[1]]} size={size} side={side} angle={angle} onAim={setAngle} disabled={false}/>}
      </View>
      {!busy && game.winner===undefined && blocked && <Text accessibilityLiveRegion="polite" style={s.error}>Protected piece in this aim. Hit a cushion or another piece first.</Text>}
      <Text style={s.copy}>White: {game.discs.filter(d=>d.kind==='white'&&d.pocketed).length}/9 · Black: {game.discs.filter(d=>d.kind==='black'&&d.pocketed).length}/9 · Queen: {game.queen}{'\n'}Due — white {game.due[0]}, black {game.due[1]}</Text>
      {game.winner===undefined && !bot && !confirm && <>
        {!available && <Text style={s.error}>Striker is blocked. Slide it to a clear position on your baseline.</Text>}
        {button(extraControls?'Hide precision / button controls':'Precision / button controls',()=>setExtraControls(v=>!v),busy)}
        {extraControls && <>
        <Text style={s.label}>1 · Place striker on your baseline</Text>
        <View style={s.row}>{button('◀ Position',()=>setOffset(v=>Math.max(0,v-.04)),busy)}<Text style={s.copy}>{Math.round(offset*100)}%</Text>{button('Position ▶',()=>setOffset(v=>Math.min(1,v+.04)),busy)}</View>
        {!available && <Text style={s.error}>Blocked placement: move the striker until it clears the pieces.</Text>}
        <Text style={s.label}>2 · Tap or drag on the board to aim</Text>
        <View style={s.arc}><View style={[s.needle,{transform:[{rotate:`${angle+Math.PI/2}rad`}]}]}/></View>
        <View style={s.row}>{button('↶ −0.25°',()=>setAngle(a=>a-Math.PI/720),busy)}<Text style={s.copy}>{((angle*180/Math.PI+360)%360).toFixed(2)}°</Text>{button('+0.25° ↷',()=>setAngle(a=>a+Math.PI/720),busy)}</View>
        <Text style={s.label}>3 · Pull DOWN for power; release to shoot</Text>
        <Text style={s.copy}>Grab anywhere in the bar and pull down. A longer pull gives more power; release to shoot. Return to where you grabbed to cancel. Aim stays locked.</Text>
        <CarromPower disabled={busy || !available} power={power} onPower={adjustPower} onDragging={setDragging} onShoot={shoot}/>
        <View style={s.row}>{button('− Power',()=>adjustPower(power-.1),busy)}{button('+ Power',()=>adjustPower(power+.1),busy)}{button('Shoot',()=>shoot(power),busy || !available || power<.02)}</View>
        </>}
      </>}
      {!!error && <><Text style={s.error}>{error}</Text>{bot && button('Retry computer shot',()=>setError(''))}</>}
      {game.winner!==undefined?<>{button('Play another board',start)}{button('Back to setup',()=>setGame(undefined))}</>:confirm?<>{button('Confirm end board',()=>{setGame(undefined);setConfirm(false);},busy)}{button('Keep playing',()=>setConfirm(false))}</>:button('End board',()=>setConfirm(true),busy)}
    </>}
  </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#F4E9D8'},content:{padding:16,gap:12},title:{fontSize:24,fontWeight:'900',color:'#302019'},copy:{fontSize:14,lineHeight:21,color:'#49372C'},notice:{padding:12,backgroundColor:'#FFF8E9',fontSize:15,lineHeight:22,color:'#302019',borderRadius:10},label:{fontSize:16,fontWeight:'800',color:'#302019'},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'},grow:{flex:1},input:{minHeight:48,padding:12,borderWidth:1,borderColor:'#89715A',borderRadius:10},button:{minHeight:48,padding:12,justifyContent:'center',alignItems:'center',backgroundColor:'#DAB05B',borderRadius:12},buttonText:{fontWeight:'800',color:'#302019'},disabled:{opacity:.45},board:{width:'100%',maxWidth:520,alignSelf:'center',aspectRatio:1,backgroundColor:'#DFB383',borderWidth:8,borderColor:'#6A3928',borderRadius:22,overflow:'hidden'},baseline:{position:'absolute',left:'15%',top:'15%',width:'70%',height:'70%',borderBottomWidth:6,borderColor:'#8C4732',borderRadius:12},centre:{position:'absolute',left:'38%',top:'38%',width:'24%',height:'24%',borderWidth:2,borderColor:'#8C4732',borderRadius:999},pocket:{position:'absolute',width:'7.2%',height:'7.2%',borderRadius:999,backgroundColor:'#201D1A',borderWidth:2,borderColor:'#6F4B38'},disc:{position:'absolute',borderRadius:999,borderWidth:1,borderColor:'#786252'},dot:{position:'absolute',width:3,height:3,borderRadius:2,backgroundColor:'#174A54'},arc:{width:160,height:70,alignSelf:'center',borderTopLeftRadius:100,borderTopRightRadius:100,borderWidth:2,borderBottomWidth:0,borderColor:'#8C4732',overflow:'hidden'},needle:{position:'absolute',bottom:-40,left:78,width:3,height:100,backgroundColor:'#174A54'},power:{height:140,width:100,alignSelf:'center',backgroundColor:'#D9CBB6',borderRadius:12,overflow:'hidden',borderWidth:2,borderColor:'#6A3928'},fill:{position:'absolute',top:0,left:0,right:0,backgroundColor:'#D9A232'},powerText:{textAlign:'center',paddingTop:55,fontSize:19,fontWeight:'900',color:'#302019'},error:{color:'#9C2020',fontSize:14}});
