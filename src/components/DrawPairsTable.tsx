import { ResultDetails, ResultPanel, TurnPanel } from './GamePanels';
import { useGameFeedback } from './GameFeedback';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import {Stack,useFocusEffect} from 'expo-router';
import {useState,useCallback} from 'react';
import {ScrollView,View,Text,Pressable,StyleSheet,TextInput} from 'react-native';
import {PlayingCard} from './PlayingCard';
import {deal,draw,discard,declare,total,type Mode,type Table} from '../games/drawpairs/engine';
import {turnInstruction} from '../games/drawpairs/instructions';
import {chooseAction,observe,type Difficulty} from '../games/drawpairs/computer';
export function DrawPairsTable({mode}:{mode:Mode}){
  const title=mode==='dhumbal'?'Dhumbal / Jhyap':'Joot Paati / Jutpatti';
  const [count,setCount]=useState(2),[names,setNames]=useState(['Player 1','Player 2','Player 3','Player 4','Player 5','Player 6']);
  const [game,setGame]=useState<Table>(),[visible,setVisible]=useState(false),[selected,setSelected]=useState<string[]>([]),[error,setError]=useState(''),[scores,setScores]=useState<number[]>([]),[round,setRound]=useState(1),[exit,setExit]=useState(false);
  const initialSolo = useInitialSolo();
  const { cue } = useGameFeedback();
  const [solo,setSolo]=useState(initialSolo),[difficulty,setDifficulty]=useState<Difficulty>('easy'),[retry,setRetry]=useState(0);
  const botTurn=!!game&&game.winner===undefined&&solo&&game.current!==0;
  const playerName=(i:number)=>solo?(i===0?'You':`Computer ${i}`):names[i];
  useFocusEffect(useCallback(()=>{
    if(!game||!botTurn||exit)return;
    const timer=setTimeout(()=>{try{
      const action=chooseAction(observe(game),difficulty);
      const next=action.type==='declare'?declare(game):action.type==='draw'?draw(game,action.source):discard(game,action.ids);
      cue('card');
      if(next.winner!==undefined)setScores(old=>old.map((n,i)=>n+next.changes![i]));
      setGame(next);setSelected([]);setVisible(false);setError('');
    }catch(e){setError((e as Error).message);}},650);
    return ()=>clearTimeout(timer);
  },[game,botTurn,exit,difficulty,retry,cue]));
  const button=(label:string,fn:()=>void)=><Pressable accessibilityRole="button" style={s.button} onPress={fn}><Text style={s.bold}>{label}</Text></Pressable>;
  function update(fn:()=>Table){try{const next=fn();cue('card');if(next.winner!==undefined)setScores(old=>old.map((n,i)=>n+next.changes![i]));if(next.current!==game?.current)setVisible(false);setGame(next);setSelected([]);setError('');}catch(e){setError((e as Error).message);}}
  function start(next=false){setGame(deal(mode,count,next&&game?(game.dealer+1)%count:count-1));cue('card');if(!next){setScores(Array(count).fill(0));setRound(1);}else setRound(n=>n+1);setVisible(false);setSelected([]);setError('');setExit(false);}
  return <ScrollView contentContainerStyle={s.page}><Stack.Screen options={{title}}/>
    {!game && <><Text style={s.title}>{title}</Text><Text>{mode==='dhumbal'?'Draw one, discard one or a same-rank set. A=1, J/Q/K=10. Call before drawing at 5 or less; tied or beaten calls cost 25.':'Draw one, then discard one. Declare Jut instead of discarding when all six cards make three pairs. Same ranks pair; wild cards pair with anything.'}</Text></>}
    {!game?<>{button(solo?'Solo · play against computers':'Local · pass and play',()=>setSolo(v=>!v))}{solo&&<>{button(`Difficulty: ${difficulty}`,()=>setDifficulty(v=>v==='easy'?'medium':v==='medium'?'hard':'easy'))}<Text>Easy makes random choices. Medium builds pairs or reduces points. Hard compares possible future draws using only public information and its own hand.</Text></>}{button(`${count} players · tap to change (2–6)`,()=>setCount(n=>n===6?2:n+1))}{!solo&&names.slice(0,count).map((n,i)=><TextInput key={i} accessibilityLabel={`Player ${i+1} name`} style={s.input} value={n} onChangeText={text=>setNames(old=>old.map((v,j)=>i===j?text:v))}/>)}{button('Deal cards',()=>start())}</>:
    game.winner !== undefined ? <>
      <ResultPanel title={`${playerName(game.winner)} wins round ${round}`}
        detail={mode === 'dhumbal' ? `Winning hand · ${total(game.hands[game.winner])} points` : 'Declared Jut with three pairs'}
        score={mode === 'dhumbal' ? `+${game.changes![game.winner]} points this round` : '+1 round win'}>
        <View style={s.cards}>{game.hands[game.winner].map(card => <PlayingCard compact key={card.id} card={card} />)}</View>
      </ResultPanel>
      {mode === 'dhumbal' && round === 3 && <Text style={s.bold}>
        Match complete · {scores.flatMap((score, i) => score === Math.max(...scores) ? [playerName(i)] : []).join(' & ')} · {Math.max(...scores)} points
      </Text>}
      <ResultDetails label="Hands and total scores">
        {game.caught !== undefined && <Text>{playerName(game.caught)} was caught calling and paid a 25-point penalty.</Text>}
        {game.hands.map((hand, i) => <View key={i} style={s.panel}>
          <Text style={s.bold}>{playerName(i)} · {mode === 'dhumbal' ? `Hand ${total(hand)} · Round ${game.changes![i]}` : `Round wins +${game.changes![i]}`} · Total {scores[i]}</Text>
          <View style={s.cards}>{hand.map(card => <PlayingCard compact key={card.id} card={card} />)}</View>
        </View>)}
      </ResultDetails>
      {!(mode === 'dhumbal' && round === 3) && button('Next round', () => start(true))}
      {button('Back to setup', () => setGame(undefined))}
    </> :
    botTurn?<View style={s.panel}><Text accessibilityLiveRegion="polite" style={s.title}>{playerName(game.current)} · {game.drawn?'Choosing a discard…':'Thinking…'}</Text><Text>Round {round} · {difficulty} · {game.hands[game.current].length} cards</Text><PlayingCard faceDown/><Text>Top discard</Text><PlayingCard card={game.pile.at(-1)}/><Text>Your hand stays private. Computer hands are revealed at the end of the round.</Text></View>:
    !visible?<><Text style={s.title}>{solo?'Your turn':'Pass to'} {solo?'':playerName(game.current)}</Text><Text>Round {round}. {solo?'Ready to play?':'Other players should look away.'}</Text>{button('Reveal my hand',()=>setVisible(true))}</>:
    <TurnPanel player={`${solo ? 'Your turn' : playerName(game.current)} · Round ${round}`}
      instruction={turnInstruction(mode, game.drawn)}>
      {game.indicator && <Text>Indicator {game.indicator.rank} of {game.indicator.suit} · {game.wild}s are wild.</Text>}
      <View style={s.cards}><PlayingCard faceDown/><PlayingCard card={game.pile.at(-1)}/></View><Text>Stock {game.stock.length} · Discard {game.pile.length}</Text>
      {!game.drawn&&<>{button('Draw stock',()=>update(()=>draw(game,'stock')))}{button('Take top discard',()=>update(()=>draw(game,'pile')))}</>}
      <Text style={s.bold}>Your hand {mode==='dhumbal'?`· ${total(game.hands[game.current])} points`:''}</Text><View style={s.cards}>{game.hands[game.current].map(c=><PlayingCard key={c.id} card={c} selected={selected.includes(c.id)} onPress={()=>setSelected(old=>old.includes(c.id)?old.filter(id=>id!==c.id):[...old,c.id])}/>)}</View>
      {game.drawn&&button('Discard selected',()=>update(()=>discard(game,selected)))}{button(mode==='dhumbal'?'Call Dhumbal':'Declare Jut',()=>update(()=>declare(game)))}
      {button('Hide hand',()=>setVisible(false))}</TurnPanel>}
    {!!error&&<Text accessibilityLiveRegion="polite" style={{color:'#9C2020'}}>{error}</Text>}
    {botTurn&&!!error&&button('Retry computer turn',()=>{setError('');setRetry(n=>n+1);})}
    {game&&game.winner===undefined&&(exit?<>{button('Confirm end table',()=>{setGame(undefined);setExit(false);})}{button('Keep playing',()=>setExit(false))}</>:button('End table',()=>setExit(true)))}
  </ScrollView>;
}
const s=StyleSheet.create({page:{padding:20,gap:14,backgroundColor:'#F4ECDD',flexGrow:1},title:{fontSize:24,fontWeight:'800',color:'#17261F'},bold:{fontWeight:'800',color:'#17261F'},button:{minHeight:48,padding:14,backgroundColor:'#D5A94E',borderRadius:12,alignItems:'center',justifyContent:'center'},cards:{flexDirection:'row',flexWrap:'wrap',gap:8},panel:{padding:12,gap:10,backgroundColor:'#FFFBF3',borderRadius:12},input:{minHeight:48,padding:12,borderWidth:1,borderRadius:8}});
