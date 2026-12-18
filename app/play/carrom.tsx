import { useCompletedGame } from '@/src/arcade/ProgressProvider';
import { TableResult } from '@/src/components/TableResult';
import { PlayColumns, useWidePlay } from '@/src/components/PlayColumns';
import { ResultDetails, ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { POCKETS, canPlace, createCarrom, directShotBlock, launch, ownKind, settle, strikerPosition, team, type Disc, type Match } from '@/src/games/carrom/engine';
import { chooseShot, type Difficulty, type Shot } from '@/src/games/carrom/computer';
import { CarromPower } from '@/src/components/CarromPower';
import { CarromBoardControls } from '@/src/components/CarromBoardControls';
import { CarromAimGuide } from '@/src/components/CarromAimGuide';
import { CarromMarkings } from '@/src/components/CarromMarkings';
import { CarromPieces, type CarromShot } from '@/src/components/CarromPieces';

type AcceptedShot = { before: Match; motion: CarromShot };

export default function CarromScreen() {
  const { wide, boardSize } = useWidePlay();
  const [count,setCount]=useState(2),[names,setNames]=useState(['Player 1','Player 2','Player 3','Player 4']);
  const [game,setGame]=useState<Match>();
  const [playing,setPlaying]=useState<AcceptedShot>();
  const pendingShot=useRef<AcceptedShot | undefined>(undefined);
  const busy=playing!==undefined;
  const initialSolo = useInitialSolo();
  const [solo,setSolo]=useState(initialSolo),[difficulty,setDifficulty]=useState<Difficulty>('medium'),[humanSeat,setHumanSeat]=useState(0);
  useCompletedGame('carrom', solo, game?.winner === undefined ? undefined : { won: game.winner === humanSeat });
  const bot=Boolean(game && solo && game.current!==humanSeat && game.winner===undefined);
  const [extraControls,setExtraControls]=useState(false);
  const [strikerHeld, setStrikerHeld] = useState(false);
  const [offset,setOffset]=useState(.5),[angle,setAngle]=useState(-Math.PI/2),[power,setPower]=useState(0),[dragging,setDragging]=useState(false),[error,setError]=useState(''),[confirm,setConfirm]=useState(false);
  // Settings can clear a pull while the board continues any accepted shot.
  useFocusEffect(useCallback(() => () => {
    setDragging(false);
    setStrikerHeld(false);
    setPower(0);
  }, []));
  useEffect(()=>setError(''),[angle,offset]);
  const pos=game ? strikerPosition(game,offset):[500,850];
  const available=game && canPlace(game,pos[0],pos[1]);
  const blocked=game && directShotBlock(game,offset,angle);
  const side=game?(game.names.length===2?game.current*2:game.current):0;
  const pullRadius = 2.4 + power * 3;
  function adjustPower(value:number){const p=Math.max(0,Math.min(1,value));setPower(p);}
  const finishShot = useCallback((motion: CarromShot, discs: Disc[]) => {
    const accepted = pendingShot.current;
    if (accepted?.motion !== motion) return;
    try {
      const next = settle(accepted.before, discs);
      setGame(next);
      if (next.current !== accepted.before.current) {
        setOffset(.5);
        setAngle(-Math.PI / 2 + (next.names.length === 2 ? next.current * 2 : next.current) * Math.PI / 2);
      }
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      pendingShot.current = undefined;
      setPlaying(undefined);
    }
  }, []);
  const failShot = useCallback((motion: CarromShot, failure: unknown) => {
    if (pendingShot.current?.motion !== motion) return;
    pendingShot.current = undefined;
    setPlaying(undefined);
    setError((failure as Error).message);
  }, []);
  const fireShot = useCallback((shot: Shot) => {
    if (!game || pendingShot.current || game.winner !== undefined) return;
    try {
      const discs = launch(game, shot.offset, shot.angle, shot.power);
      const accepted = { before: game, motion: { discs, angle: shot.angle, power: shot.power } };
      pendingShot.current = accepted;
      setPlaying(accepted);
      setError('');
    } catch (failure) {
      setError((failure as Error).message);
    }
    setPower(0);
  }, [game]);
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
        setOffset(shot.offset);setAngle(shot.angle);setPower(shot.power);
        await new Promise(resolve=>setTimeout(resolve,650));
        if(!cancelled)fireShot(shot);
      } catch(e) {if(!cancelled)setError((e as Error).message);}
    },500);
    return ()=>{cancelled=true;clearTimeout(timer);};
  },[bot,game,busy,error,confirm,difficulty,fireShot]));
  function button(label:string,fn:()=>void,disabled=false){return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} style={[s.button,disabled && s.disabled]} onPress={fn}><Text style={s.buttonText}>{label}</Text></Pressable>;}
  const setupNames=solo ? Array.from({length:count},(_,i)=>i===humanSeat ? 'You' : `Computer ${i+1}${count===4 && i%2===humanSeat%2 ? ' · partner' : ''}`) : names.slice(0,count);
  function start(){const g=createCarrom(setupNames);setGame(g);setOffset(.5);setAngle(-Math.PI/2);adjustPower(0);setConfirm(false);setError('');}
  const boardScore = game && (
    <Text style={s.copy}>White: {game.discs.filter(d=>d.kind==='white'&&d.pocketed).length}/9 · Black: {game.discs.filter(d=>d.kind==='black'&&d.pocketed).length}/9 · Queen: {game.queen}{'\n'}Due — white {game.due[0]}, black {game.due[1]}</Text>
  );

  return <SafeAreaView style={s.page} edges={['left', 'right', 'bottom']}><Stack.Screen options={{title:'Carrom'}}/><PlayColumns key={game ? 'match' : 'setup'} square locked={dragging} contentStyle={s.content} board={game && (
      <View testID="carrom-board" style={[s.board, wide && { maxWidth: boardSize }]}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Image source={require('../../assets/boards/polished-maple.jpg')} style={s.surface} />
          <View style={s.boardInset} />
        </View>
        <CarromMarkings/>
        {POCKETS.map(([x,y],i)=><View key={i} pointerEvents="none" style={[s.pocket,{left:`${x/10-3.6}%`,top:`${y/10-3.6}%`}]}>
          <View style={s.pocketWell} />
        </View>)}

        <CarromPieces discs={game.discs} shot={playing?.motion} angle={angle} power={power}
          striker={!busy && game.winner===undefined ? { x: pos[0], y: pos[1], blocked: !available, held: strikerHeld } : undefined}
          onSettled={finishShot} onFailure={failShot} />
        {!busy && available && game.winner===undefined && <CarromAimGuide discs={game.discs} origin={[pos[0],pos[1]]} angle={angle} blocked={Boolean(blocked)}/>}
        {!busy && blocked && <View pointerEvents="none" style={{position:'absolute',left:`${(blocked.x-26)/10}%`,top:`${(blocked.y-26)/10}%`,width:'5.2%',height:'5.2%',borderRadius:99,borderWidth:3,borderColor:'#A52828'}}/>}
        {power>0 && !busy && game.winner===undefined && <>
          <View pointerEvents="none" style={[s.pullRing,{
            left:`${pos[0]/10-pullRadius}%`,top:`${pos[1]/10-pullRadius}%`,
            width:`${pullRadius*2}%`,height:`${pullRadius*2}%`,
            borderColor:power>.7?'#A52828':'#175F53',
          }]}/>
          <Text pointerEvents="none" style={[s.powerLabel,{
            left:`${Math.max(10,Math.min(90,pos[0]/10))}%`,
            top:`${pos[1]/10}%`,marginTop:pos[1]<300?20:-45,
          }]}>{Math.round(power*100)}%</Text>
        </>}
        <CarromBoardControls side={side} position={[pos[0],pos[1]]} angle={angle} disabled={busy||bot||confirm||game.winner!==undefined}
          onPlace={setOffset} onAim={setAngle} onPower={adjustPower} onShoot={shoot} onDragging={setDragging} onStrikerHeld={setStrikerHeld}/>
      </View>
    )}>
    {!game ? <>
      <Text style={s.title}>क्यारम · Carrom</Text>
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
      <CarromSeats game={game} />
      {game.winner !== undefined ? null
      : <TurnPanel seat={game.current} player={`${game.names[game.current]} · ${ownKind(team(game))}`}
        instruction={busy ? 'Pieces moving…' : confirm ? 'Board paused.' : bot
          ? `${game.names[game.current]} is lining up a ${difficulty} shot.`
          : 'Drag the striker along the baseline. Tap the board to aim, then pull back and release.'}>
        {!busy && <Text style={s.copy}>{game.message}</Text>}
      </TurnPanel>}
      {!busy && game.winner===undefined && blocked && <Text accessibilityLiveRegion="polite" style={s.error}>Protected piece in this aim. Hit a cushion or another piece first.</Text>}
      {game.winner === undefined && boardScore}
      {game.winner===undefined && !bot && !confirm && <>
        {!available && <Text style={s.error}>Striker is blocked. Slide it to a clear position on your baseline.</Text>}
        {button(extraControls?'Hide button controls':'Button controls',()=>setExtraControls(v=>!v),busy)}
        {extraControls && <>
        <View style={s.row}>{button('◀ Position',()=>setOffset(v=>Math.max(0,v-.04)),busy)}<Text style={s.copy}>{Math.round(offset*100)}%</Text>{button('Position ▶',()=>setOffset(v=>Math.min(1,v+.04)),busy)}</View>
        <CarromPower disabled={busy || !available || Boolean(blocked)} power={power} onPower={adjustPower} onDragging={setDragging} onShoot={shoot}/>
        <View style={s.row}>{button('− Power',()=>adjustPower(power-.1),busy)}{button('+ Power',()=>adjustPower(power+.1),busy)}{button('Shoot',()=>shoot(power),busy || !available || Boolean(blocked) || power<.02)}</View>
        </>}
      </>}
      {!!error && <><Text style={s.error}>{error}</Text>{bot && button('Retry computer shot',()=>setError(''))}</>}
      {game.winner!==undefined?null:confirm?<>{button('Confirm end board',()=>{setGame(undefined);setConfirm(false);},busy)}{button('Keep playing',()=>setConfirm(false))}</>:button('End board',()=>setConfirm(true),busy)}
    </>}
  </PlayColumns>
    {game?.winner !== undefined && <TableResult surface="board" winnerSeat={game.winner}>
      <ResultPanel
        title={`${ownKind(game.winner) === 'white' ? 'White' : 'Black'} wins!`}
        detail={`${game.names.filter((_, seat) => seat % 2 === game.winner).join(' + ')} · ${game.message}`}
        score={`+${game.points} points`} />
      <ResultDetails label="Board scores and queen status">{boardScore}</ResultDetails>
      {button('Play another board', start)}
      {button('Back to setup', () => setGame(undefined))}
    </TableResult>}
  </SafeAreaView>;
}

function CarromSeats({ game }: { game: Match }) {
  const counts = game.names.map(() => 0);
  for (const disc of game.discs) {
    if (disc.pocketed && disc.pocketedBy !== undefined) counts[disc.pocketedBy]++;
  }
  return <View style={seatStyles.list}>{game.names.map((name, seat) => {
    const white = ownKind(seat % 2) === 'white';
    const current = game.winner === undefined && game.current === seat;
    return <View key={seat} accessible accessibilityLabel={`${name}, ${white ? 'white' : 'black'}, ${counts[seat]} gotis pocketed${current ? ', current turn' : ''}`}
      style={[seatStyles.seat, current && seatStyles.active]} testID={`carrom-seat-${seat}`}>
      <View style={[seatStyles.goti, !white && seatStyles.black]} />
      <Text style={seatStyles.name} numberOfLines={2}>{name}</Text>
      <View style={seatStyles.pocket}><Text style={seatStyles.count}>{counts[seat]}</Text></View>
    </View>;
  })}</View>;
}

const seatStyles = StyleSheet.create({
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  seat: { flexBasis: '46%', flexGrow: 1, minWidth: 90, minHeight: 34, flexDirection: 'row', alignItems: 'center',
    gap: 4, paddingHorizontal: 4, borderWidth: 1, borderRadius: 9, borderColor: '#CAB499', backgroundColor: '#FFF8E9' },
  active: { borderColor: '#AD7938', backgroundColor: '#FFEAC0' },
  goti: { width: 17, height: 17, borderRadius: 9, borderWidth: 1, borderColor: '#987149', backgroundColor: '#FFFDF5' },
  black: { borderColor: '#191B18', backgroundColor: '#313633' },
  name: { flex: 1, minWidth: 0, fontSize: 14, fontWeight: '800', color: '#432B1E' },
  pocket: { minWidth: 27, minHeight: 27, paddingHorizontal: 3, borderRadius: 12, borderWidth: 2,
    borderColor: '#9A6E4D', backgroundColor: '#231C18', alignItems: 'center', justifyContent: 'center' },
  count: { color: '#FFF4D6', fontSize: 14, fontWeight: '900' },
});

const s=StyleSheet.create({page:{flex:1,backgroundColor:'#F4E9D8'},content:{padding:16,gap:12},title:{fontSize:24,fontWeight:'900',color:'#302019'},copy:{fontSize:14,lineHeight:21,color:'#49372C'},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'},grow:{flex:1},input:{minHeight:48,padding:12,borderWidth:1,borderColor:'#89715A',borderRadius:10},button:{minHeight:48,padding:12,justifyContent:'center',alignItems:'center',backgroundColor:'#DAB05B',borderRadius:12},buttonText:{fontWeight:'800',color:'#302019'},disabled:{opacity:.45},board:{width:'100%',maxWidth:520,alignSelf:'center',aspectRatio:1,backgroundColor:'#DFB383',borderWidth:8,borderColor:'#663A26',borderRadius:22,overflow:'hidden'},surface:{width:'100%',height:'100%'},boardInset:{...StyleSheet.absoluteFill,borderWidth:2,borderColor:'#A3693D',borderRadius:13},pocket:{position:'absolute',width:'7.2%',height:'7.2%',borderRadius:999,backgroundColor:'#201D1A',borderWidth:2,borderColor:'#6F4B38'},pocketWell:{...StyleSheet.absoluteFill,margin:1,borderRadius:999,backgroundColor:'#100D0C',borderTopWidth:2,borderTopColor:'#36271F'},pullRing:{position:'absolute',borderRadius:99,borderWidth:2},powerLabel:{position:'absolute',width:44,marginLeft:-22,textAlign:'center',backgroundColor:'#FFF8E9',color:'#302019',fontWeight:'900',paddingVertical:4,borderRadius:6},error:{color:'#9C2020',fontSize:14}});
