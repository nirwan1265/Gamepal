import { DiceTray } from '@/src/components/dice/DiceTray';
import { LudoLook, LudoStyles, useLudoLook } from '@/src/components/ludo/LudoStyles';
import { useCompletedGame } from '@/src/arcade/ProgressProvider';
import { TableResult } from '@/src/components/TableResult';
import { ResultDetails, ResultPanel } from '@/src/components/GamePanels';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, boardRules, createLudo, legalTokens, square, type Ludo, type BoardSize } from '@/src/games/ludo/engine';
import { LUDO_COLORS as colors } from '@/src/components/LudoBoard';
import { LudoArena } from '@/src/components/ludo/LudoArena';
import { useWidePlay } from '@/src/components/PlayColumns';
import { useLudoPlayback } from '@/src/components/ludo/useLudoPlayback';
import { chooseToken, type Difficulty } from '@/src/games/ludo/computer';

export default function LudoScreen() {
  const appearance = useLudoLook();
  const { wide } = useWidePlay();
  const [count,setCount]=useState(2);
  const [names,setNames]=useState(['Player 1','Player 2','Player 3','Player 4','Player 5','Player 6']);
  const initialSolo = useInitialSolo();
  const [solo,setSolo]=useState(initialSolo);
  const [difficulty,setDifficulty]=useState<Difficulty>('medium');
  const [boardSize,setBoardSize]=useState<BoardSize>(4);
  const [error,setError]=useState('');
  const [game,setGame]=useState<Ludo>();
  const [confirmExit,setConfirmExit]=useState(false);
  useCompletedGame('ludo', solo, game?.winner === undefined ? undefined : { won: game.winner === 0 });
  const bot=Boolean(game && solo && game.current!==0 && game.winner===undefined);
  const {lane,finish,safe}=boardRules(game?.boardSize ?? boardSize);
  const onSettled = useCallback((before: Ludo, after: Ludo) => {
    setGame(current => current === before ? after : current);
  }, []);
  const { accept, frame, lastFace, playing, resetDie } = useLudoPlayback(onSettled);
  useFocusEffect(useCallback(()=>{
    if(!bot || !game || error || confirmExit || playing) return;
    const timer=setTimeout(()=>{
      try { accept(game, game.die === undefined ? undefined : chooseToken(game, difficulty)); }
      catch(e) { setError(e instanceof Error ? e.message : 'Computer turn failed.'); }
    },300);
    return ()=>clearTimeout(timer);
  },[accept,game,bot,difficulty,error,confirmExit,playing]));
  const legal=game ? legalTokens(game):[];
  const canChooseToken = game?.die !== undefined && !bot && !confirmExit && game.winner === undefined;
  const canRoll = !!game && game.die === undefined && game.winner === undefined && !bot && !confirmExit && !playing;
  const movableTokens = canChooseToken && !playing ? legal : [];
  function moveToken(token: number) {
    if (game && movableTokens.includes(token)) accept(game, token);
  }
  function button(label:string,action:()=>void,disabled=false) {return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={action} style={[s.button,disabled && s.disabled]}><Text style={s.buttonText}>{label}</Text></Pressable>;}
  const standings = game && (
    <>{game.players.map(p=><View key={p.color} style={s.score}><Text style={{color:colors[p.color],fontWeight:'800'}}>{p.name} · {COLORS[p.color]}</Text><Text>{p.tokens.filter(t=>t===finish).length}/4 home</Text><Text>{p.tokens.map((t,i)=>`${i+1}: ${t===-1 ? 'yard' : t===finish ? 'home' : t>=lane ? `lane ${t-lane+1}` : `track ${t+1}${safe.has(square(p.color,t,game.boardSize)) ? ' ★ safe' : ''}`}`).join(' · ')}</Text></View>)}</>
  );
  return <SafeAreaView edges={['left', 'right', 'bottom']} style={s.page}><Stack.Screen options={{title:'Ludo'}}/>
  <DiceTray toss={frame?.toss} face={frame?.face ?? lastFace}>
  <ScrollView key={game ? 'match' : 'setup'} contentContainerStyle={[s.content, game && s.matchContent, game && (wide ? { maxWidth: 1040 } : { padding: 4 })]}>
    {!game ? <>
      <Text style={s.title}>लुडो · Ludo</Text>
      <Text style={s.copy}>Race all four tokens home. Six to enter; stars are safe. Exact roll to finish. Six, capture, or home earns another roll. Third consecutive six forfeits the turn. No blockades.</Text>
      <View style={s.actions}>{button(`Solo practice${solo ? ' ✓':''}`,()=>setSolo(true))}{button(`Local players${!solo ? ' ✓':''}`,()=>setSolo(false))}</View>
      {solo && <><View style={s.actions}>{(['easy','medium','hard'] as const).map(d=><View key={d} style={s.grow}>{button(`${d}${difficulty===d ? ' ✓':''}`,()=>setDifficulty(d))}</View>)}</View><Text style={s.copy}>Easy: random moves. Medium: progress and safety. Hard: captures, escape threats and safe squares. Dice are equally random at every level.</Text></>}
      <View style={s.actions}>{([4,6] as const).map(size=><View key={size} style={s.grow}>{button(`${size===4 ? 'Classic' : 'Six-arm'} board${boardSize===size ? ' ✓':''}`,()=>{setBoardSize(size);setCount(n=>Math.min(n,size));})}</View>)}</View>
      {boardSize===6 && <Text style={s.copy}>Gamepal six-arm variant · 78 track squares and 12 safe stars. Same movement rules, longer race.</Text>}
      <View style={[s.actions,{flexWrap:'wrap'}]}>{Array.from({length:boardSize-1},(_,i)=>i+2).map(n=><View key={n} style={s.grow}>{button(`${n} players${count===n ? ' ✓':''}`,()=>setCount(n))}</View>)}</View>
      {!solo && names.slice(0,count).map((name,i)=><TextInput key={i} accessibilityLabel={`Player ${i+1} name`} value={name} onChangeText={text=>setNames(old=>old.map((n,j)=>i===j ? text:n))} style={s.input}/>)}
      <LudoStyles {...appearance} />
      {button('Start game · random first player', () => {
        const seats = solo ? Array.from({ length: count }, (_, i) => i === 0 ? 'You' : `Computer ${i}`) : names.slice(0, count);
        resetDie();
        setGame(createLudo(seats, Math.floor(Math.random() * count), boardSize));
        setConfirmExit(false);
        setError('');
      })}
    </> : <>
      <LudoLook.Provider value={appearance.look}>
      <LudoArena game={game} frame={frame} lastFace={lastFace} canRoll={canRoll}
        movableTokens={movableTokens} onRoll={launch => { if (canRoll) accept(game, undefined, launch); }} onMove={moveToken} />
      </LudoLook.Provider>
      {canChooseToken && <ResultDetails label="Choose a token by number"><View style={s.tokens}>
        {game.players[game.current].tokens.map((p, i) => <View key={i} style={s.tokenOption}>
          {button(`Token ${i + 1} · ${p === -1 ? 'Yard' : p === finish ? 'Home' : p >= lane ? `Home lane ${p - lane + 1}/5` : `Track ${p + 1}/${lane}`}${movableTokens.includes(i) ? ' · Move' : ''}`, () => moveToken(i), !movableTokens.includes(i))}
        </View>)}
      </View></ResultDetails>}
      {!!error && <><Text style={s.copy}>{error}</Text>{button('Retry computer turn',()=>setError(''))}</>}
      {game.winner === undefined && <ResultDetails label="Token positions">
        <Text style={s.copy}>★ Safe squares · Stacked tokens show +count.</Text>
        {standings}
      </ResultDetails>}
      {game.winner!==undefined ? null : confirmExit ? <>{button('Confirm end game',()=>{setGame(undefined);setConfirmExit(false);})}{button('Keep playing',()=>setConfirmExit(false))}</> : button('End game',()=>setConfirmExit(true),playing)}
    </>}
  </ScrollView>
  </DiceTray>
    {game?.winner !== undefined && <TableResult surface="board" winnerSeat={game.winner}>
      <ResultPanel
        title={game.players[game.winner].name === 'You' ? 'You win!' : `${game.players[game.winner].name} wins!`}
        detail={game.message} score="4 of 4 tokens home" />
      <ResultDetails label="Final token positions">{standings}</ResultDetails>
      {button('Play again', () => setGame(undefined))}
    </TableResult>}
  </SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#EEF2FF'},content:{padding:16,gap:12,alignItems:'stretch'},matchContent:{width:'100%',maxWidth:614,alignSelf:'center',padding:8},title:{fontSize:25,fontWeight:'800',color:'#211A54'},copy:{fontSize:14,lineHeight:21,color:'#393A77'},input:{minHeight:48,padding:12,borderWidth:1,borderColor:'#88765C',borderRadius:10},button:{minHeight:48,justifyContent:'center',alignItems:'center',padding:12,borderRadius:12,backgroundColor:'#FFBA36'},buttonText:{fontWeight:'800',color:'#211A54'},disabled:{backgroundColor:'#DDD5C4'},actions:{flexDirection:'row',gap:8},grow:{flex:1},tokens:{flexDirection:'row',flexWrap:'wrap',gap:8},tokenOption:{flexBasis:'46%',flexGrow:1},score:{padding:12,gap:4,backgroundColor:'#FFF8EA',borderRadius:10}});
