import { useLoungeCount } from '@/src/lounge/useLoungeMatch';
import { useComputerTimer } from '@/src/hooks/matchClock';
import { useAvatars } from '@/src/components/AvatarProfile';
import { nameBadge, playerHighlight } from '@/src/components/playerHighlight';
import { GameSetup, SetupPlayers, SetupDifficulty, SetupOptions, setupStyles } from '@/src/components/GameSetup';
import { useGameMenu } from '@/src/components/useGameMenu';
import { useCompletedGame } from '@/src/arcade/ProgressProvider';
import { TableResult } from '@/src/components/TableResult';
import { TableSeatAvatar } from '@/src/components/TableSeatAvatar';
import { ResultDetails, ResultPanel } from '@/src/components/GamePanels';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { POCKETS, canPlace, createCarrom, directShotBlock, launch, ownKind, settle, strikerPosition, type Disc, type Match } from '@/src/games/carrom/engine';
import { chooseShot, type Difficulty, type Shot } from '@/src/games/carrom/computer';
import { CarromPower } from '@/src/components/CarromPower';
import { CarromBoardControls } from '@/src/components/CarromBoardControls';
import { CarromAimGuide } from '@/src/components/CarromAimGuide';
import { CarromMarkings } from '@/src/components/CarromMarkings';
import { CarromPieces, type CarromShot } from '@/src/components/CarromPieces';

type AcceptedShot = { before: Match; motion: CarromShot };

export default function CarromScreen() {
  const { avatarForSeat } = useAvatars();
  const [area, setArea] = useState({width: 0, height: 0});
  const wide = area.width > area.height && area.width >= 520;
  const boardSize = Math.max(0, Math.min(
    wide ? Math.min(area.width, 1250) * .57 : area.width - 12,
    wide ? area.height - 12 : Math.max(230, area.height - 198),
  ));
  const [count,setCount]=useState(useLoungeCount(2, 4)),[names,setNames]=useState(['Player 1','Player 2','Player 3','Player 4']);
  const [game,setGame]=useState<Match>();
  const menu = useGameMenu(!!game);
  const [playing,setPlaying]=useState<AcceptedShot>();
  const pendingShot=useRef<AcceptedShot | undefined>(undefined);
  const busy=playing!==undefined;
  const initialSolo = useInitialSolo();
  const [solo,setSolo]=useState(initialSolo),[difficulty,setDifficulty]=useState<Difficulty>('medium'),[humanSeat,setHumanSeat]=useState(0);
  useCompletedGame('carrom', solo, game?.winner === undefined ? undefined : { won: game.winner === humanSeat });
  const bot=Boolean(game && solo && game.current!==humanSeat && game.winner===undefined);
  const [extraControls,setExtraControls]=useState(false);
  const [strikerHeld, setStrikerHeld] = useState(false);
  const [offset,setOffset]=useState(.5),[angle,setAngle]=useState(-Math.PI/2),[power,setPower]=useState(0),[dragging,setDragging]=useState(false),[error,setError]=useState('');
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
    if(bot || menu.paused || p<.02)return;
    fireShot({offset,angle,power:p});
  }
  const computerTimer = useComputerTimer(Boolean(bot) && !menu.paused);
  useFocusEffect(useCallback(()=>{
    if(!bot || !game || busy || error || menu.paused)return;
    let cancelled=false;
    const timer = computerTimer(async()=>{
      try {
        const shot=await chooseShot(game,difficulty,Math.random,()=>new Promise(resolve=>setTimeout(resolve,0)),()=>cancelled);
        if(cancelled)return;
        setOffset(shot.offset);setAngle(shot.angle);setPower(shot.power);
        await new Promise(resolve=>setTimeout(resolve,650));
        if(!cancelled)fireShot(shot);
      } catch(e) {if(!cancelled)setError((e as Error).message);}
    },500);
    return ()=>{cancelled=true;clearTimeout(timer);};
  },[bot,game,busy,error,menu.paused,difficulty,fireShot]));
  function button(label:string,fn:()=>void,disabled=false){return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} style={[s.button,disabled && s.disabled]} onPress={fn}><Text style={s.buttonText}>{label}</Text></Pressable>;}
  // Selecting black exchanges the first two portraits. Partners retain their own seats.
  const portraitSeat = (seat: number) => solo && humanSeat === 1 && seat < 2 ? 1 - seat : seat;
  const setupNames=(seat = humanSeat) => solo ? Array.from({length:count},(_,i)=>i===seat ? 'You' : `${avatarForSeat(seat === 1 && i < 2 ? 1-i : i).label}${count===4 && i%2===seat%2 ? ' · partner' : ''}`) : names.slice(0,count);
  function start(seat = humanSeat){setHumanSeat(seat);const g=createCarrom(setupNames(seat));setGame(g);setOffset(.5);setAngle(-Math.PI/2);adjustPower(0);setError('');}
  const boardScore = game && (
    <Text style={s.copy}>White: {game.discs.filter(d=>d.kind==='white'&&d.pocketed).length}/9 · Black: {game.discs.filter(d=>d.kind==='black'&&d.pocketed).length}/9 · Queen: {game.queen}{'\n'}Due — white {game.due[0]}, black {game.due[1]}</Text>
  );

  if (!game) return <GameSetup title="Carrom" solo={solo} setSolo={setSolo}
    start="Start board" onStart={() => start()}>
    <SetupPlayers solo={solo} count={count} sizes={[2,4]} onChange={setCount} names={names} setNames={setNames} />
    {solo && <SetupDifficulty value={difficulty} onChange={setDifficulty} />}
    {solo && <SetupOptions title="Play as" options={[0,1]} value={humanSeat} label={n=>n===0?'White':'Black'} onChange={setHumanSeat} />}
    <Text style={setupStyles.hint}>White · {setupNames().filter((_,i)=>i%2===0).join(' + ')}{'\n'}Black · {setupNames().filter((_,i)=>i%2===1).join(' + ')}</Text>
    <Text style={setupStyles.hint}>White breaks. Cover the queen before pocketing your last piece.</Text>
  </GameSetup>;
  const seats = (side: number) => <CarromSeats game={game} side={side} portraitSeat={portraitSeat} />;
  const bottom = solo ? humanSeat : 0;
  const board = (
      <View testID="carrom-board" style={[s.board, { width: boardSize }]}>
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
        <CarromBoardControls side={side} position={[pos[0],pos[1]]} angle={angle} disabled={busy||bot||menu.paused||game.winner!==undefined}
          onPlace={setOffset} onAim={setAngle} onPower={adjustPower} onShoot={shoot} onDragging={setDragging} onStrikerHeld={setStrikerHeld}/>
      </View>
  );
  const controls = <>
      {game.winner === undefined && <Text accessibilityLiveRegion="polite" style={s.status}>
        {busy ? 'Pieces moving…' : bot ? 'Lining up a shot…' : game.message}
      </Text>}
      {!busy && game.winner===undefined && blocked && <Text accessibilityLiveRegion="polite" style={s.error}>Protected piece in this aim. Hit a cushion or another piece first.</Text>}
      {game.winner===undefined && !bot && !menu.paused && <>
        {!available && <Text style={s.error}>Striker is blocked. Slide it to a clear position on your baseline.</Text>}
        {extraControls && <>
        <View style={s.row}>{button('◀ Position',()=>setOffset(v=>Math.max(0,v-.04)),busy)}<Text style={s.status}>{Math.round(offset*100)}%</Text>{button('Position ▶',()=>setOffset(v=>Math.min(1,v+.04)),busy)}</View>
        <CarromPower disabled={busy || !available || Boolean(blocked)} power={power} onPower={adjustPower} onDragging={setDragging} onShoot={shoot}/>
        <View style={s.row}>{button('− Power',()=>adjustPower(power-.1),busy)}{button('+ Power',()=>adjustPower(power+.1),busy)}{button('Shoot',()=>shoot(power),busy || !available || Boolean(blocked) || power<.02)}</View>
        </>}
      </>}
      {!!error && <><Text style={s.error}>{error}</Text>{bot && button('Retry computer shot',()=>setError(''))}</>}
  </>;
  return <SafeAreaView style={s.page} edges={['left', 'right', 'bottom']}>
    <Stack.Screen options={{title:'Carrom'}}/>
    {menu.dialog(<>
      {button(extraControls ? 'Hide button controls' : 'Show button controls', () => setExtraControls(v => !v))}
      <View style={s.help}>
        <Text style={s.copy}>Slide the striker along the baseline. Tap to aim, then pull back and release.</Text>
        {boardScore}
      </View>
    </>)}
    <View style={{flex: 1}} onLayout={({nativeEvent: {layout}}) => setArea({width: layout.width, height: layout.height})}>
      {boardSize > 0 && (wide ?
        <View style={s.wide}>
          {board}
          <ScrollView style={{flex: 1}} scrollEnabled={!dragging} contentContainerStyle={s.content}>
            {seats(1-bottom)}
            {seats(bottom)}
            {controls}
          </ScrollView>
        </View> :
        <ScrollView scrollEnabled={!dragging} contentContainerStyle={s.content}>
          {seats(1-bottom)}
          {board}
          {seats(bottom)}
          {controls}
        </ScrollView>)}
    </View>
    {game?.winner !== undefined && <TableResult leave={menu.leave} castWinner={solo} surface="board" winnerSeat={portraitSeat(game.winner)}>
      <ResultPanel
        title={`${ownKind(game.winner) === 'white' ? 'White' : 'Black'} wins!`}
        detail={`${game.names.filter((_, seat) => seat % 2 === game.winner).join(' + ')} · ${game.message}`}
        score={`+${game.points} points`} />
      <ResultDetails label="Board scores and queen status">{boardScore}</ResultDetails>
      {button('Play again', () => start())}{solo && button('Play again · swap colours', () => start(1-humanSeat))}
      {button('Back to setup', () => setGame(undefined))}
    </TableResult>}
  </SafeAreaView>;
}

function CarromSeats({ game, side, portraitSeat }: { game: Match; side: number; portraitSeat: (seat: number) => number }) {
  const counts = game.names.map(() => 0);
  for (const disc of game.discs) {
    if (disc.pocketed && disc.pocketedBy !== undefined) counts[disc.pocketedBy]++;
  }
  return <View style={seatStyles.list}>{game.names.map((name, seat) => {
    if (seat % 2 !== side) return null;
    const white = ownKind(seat % 2) === 'white';
    const current = game.winner === undefined && game.current === seat;
    return <View key={seat} accessible accessibilityLabel={`${name}, ${white ? 'white' : 'black'}, ${counts[seat]} gotis pocketed${current ? ', current turn' : ''}`}
      style={[seatStyles.seat, current && seatStyles.active]} testID={`carrom-seat-${seat}`}>
      <TableSeatAvatar compact seat={portraitSeat(seat)} active={current} />
      <Text style={[seatStyles.name, nameBadge, white ? playerHighlight.white : playerHighlight.black]} numberOfLines={2} adjustsFontSizeToFit>{name}</Text>
      {current && game.names.length === 2 && <Text style={seatStyles.turn}>Turn</Text>}
      <View style={seatStyles.pocket}><Text style={seatStyles.count}>{current && game.names.length === 4 ? '▶ ' : ''}{counts[seat]}</Text></View>
    </View>;
  })}</View>;
}

const seatStyles = StyleSheet.create({
  list: { flexDirection: 'row', gap: 5, width: '100%' },
  seat: { flex: 1, minHeight: 54, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap',
    gap: 4, padding: 4, borderWidth: 2, borderRadius: 15, borderColor: '#484573', backgroundColor: '#302d60' },
  active: { borderColor: '#ffce49', backgroundColor: '#50449a' },
  turn: {color: '#ffe595', fontSize: 12, fontWeight: '800'},
  name: { flex: 1, minWidth: 0, fontSize: 14, fontWeight: '800', color: '#432B1E' },
  pocket: { minWidth: 27, minHeight: 27, paddingHorizontal: 3, borderRadius: 12, borderWidth: 2,
    borderColor: '#9A6E4D', backgroundColor: '#231C18', alignItems: 'center', justifyContent: 'center' },
  count: { color: '#FFF4D6', fontSize: 14, fontWeight: '900' },
});

const s=StyleSheet.create({page:{flex:1,backgroundColor:'#191639'},
  wide:{flex:1,flexDirection:'row',alignItems:'center',padding:6,gap:6,maxWidth:1250,width:'100%',alignSelf:'center'},
  content:{flexGrow:1,justifyContent:'center',padding:6,gap:8},
  status:{color:'#fff2c6',fontSize:15,fontWeight:'700',textAlign:'center'},
  help:{backgroundColor:'#fff8e9',padding:10,borderRadius:12,gap:6},copy:{fontSize:14,lineHeight:21,color:'#49372C'},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'},button:{minHeight:48,padding:12,justifyContent:'center',alignItems:'center',backgroundColor:'#DAB05B',borderRadius:12},buttonText:{fontWeight:'800',color:'#302019'},disabled:{opacity:.45},board:{alignSelf:'center',aspectRatio:1,backgroundColor:'#DFB383',borderWidth:8,borderColor:'#663A26',borderRadius:22,overflow:'hidden'},surface:{width:'100%',height:'100%'},boardInset:{...StyleSheet.absoluteFill,borderWidth:2,borderColor:'#A3693D',borderRadius:13},pocket:{position:'absolute',width:'7.2%',height:'7.2%',borderRadius:999,backgroundColor:'#201D1A',borderWidth:2,borderColor:'#6F4B38'},pocketWell:{...StyleSheet.absoluteFill,margin:1,borderRadius:999,backgroundColor:'#100D0C',borderTopWidth:2,borderTopColor:'#36271F'},pullRing:{position:'absolute',borderRadius:99,borderWidth:2},powerLabel:{position:'absolute',width:44,marginLeft:-22,textAlign:'center',backgroundColor:'#FFF8E9',color:'#302019',fontWeight:'900',paddingVertical:4,borderRadius:6},error:{color:'#ffa599',fontSize:14}});
