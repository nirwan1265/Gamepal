import { ScoreTable } from '@/src/components/ScoreTable';
import { TableSeatAvatar } from '@/src/components/TableSeatAvatar';
import { CardTable } from '@/src/components/CardTable';
import { TableScenery } from '@/src/components/TableScenery';
import { ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PlayingCard } from '@/src/components/PlayingCard';
import { actor, advance, bet, finish, playable, start, type Table } from '@/src/games/inbetween/engine';

import {chooseInBetweenWager,observeInBetween,type Difficulty} from '@/src/games/inbetween/computer';

export default function InBetween() {
  const [count, setCount] = useState('4');
  const [boot, setBoot] = useState('5');
  const [doublePost, setDoublePost] = useState(false);
  const [table, setTable] = useState<Table>();
  const [ready, setReady] = useState(false);
  const [wager, setWager] = useState('5');
  const [error, setError] = useState('');
  const initialSolo = useInitialSolo();
  const { cue } = useGameFeedback();
  const [solo,setSolo]=useState(initialSolo),[difficulty,setDifficulty]=useState<Difficulty>('easy');
  const [retry,setRetry]=useState(0);
  const botTurn=!!table&&!table.ended&&solo&&actor(table)!==0;
  useFocusEffect(useCallback(()=>{
    if(!table||!botTurn)return;
    const timer=setTimeout(()=>{try{
      if(table.result){setTable(advance(table));setReady(false);setWager(String(table.boot));}
      else {
        const amount = chooseInBetweenWager(observeInBetween(table), difficulty);
        setTable(bet(table, amount));
        if (amount > 0) cue('chip');
      }
      setError('');
    }catch(e){setError((e as Error).message);}},table.result?1400:700);
    return ()=>clearTimeout(timer);
  },[table,botTurn,difficulty,retry,cue]));
  function action(fn: () => void) { try { fn(); setError(''); } catch(e) { setError((e as Error).message); } }
  const button = (label: string, fn: () => void) => <Pressable accessibilityRole="button" style={s.button} onPress={() => action(fn)}><Text style={s.buttonText}>{label}</Text></Pressable>;
  function placeWager(amount: number) {
    if (!table) return;
    setTable(bet(table, amount));
    if (amount > 0) cue('chip');
  }

  const topScore = table ? Math.max(...table.ledger) : 0;
  const leaders = table?.names.filter((_, i) => table.ledger[i] === topScore) ?? [];
  const signedChips = `${topScore >= 0 ? '+' : ''}${topScore.toFixed(2)} chips`;

  return <SafeAreaView style={s.page}><Stack.Screen options={{title: 'In Between'}}/>
    {table && ready && !table.ended && !botTurn && <TableScenery />}<ScrollView contentContainerStyle={s.content}>
    {!table ? <>
      <Text style={s.title}>इन बिट्विन · In Between</Text>
      <Text style={s.copy}>Two posts, one wager: will the next card fall strictly between? Aces high. Five rounds. Boot-only play-chip ledger; balances can go negative. Remaining pot is shared equally when the table ends.</Text>
      {button(solo?'Solo · switch to local friends':'Local friends · switch to solo',()=>setSolo(v=>!v))}
      {solo&&<>{button(`Difficulty: ${difficulty} · tap to change`,()=>setDifficulty(v=>v==='easy'?'medium':v==='medium'?'hard':'easy'))}<Text style={s.copy}>You and 1–16 computers. Easy bets casually; Medium favors wide gaps; Hard calculates odds and post penalties. Computers cannot see the next card.</Text></>}
      <Text>Players (2–17; 2–6 recommended)</Text><TextInput accessibilityLabel="Player count" style={s.input} keyboardType="number-pad" value={count} onChangeText={setCount}/>
      <Text>Boot (whole chips, 1–1000)</Text><TextInput accessibilityLabel="Boot" style={s.input} keyboardType="number-pad" value={boot} onChangeText={setBoot}/>
      {button(`Post penalty: ${doublePost ? 'double wager' : 'single wager'} · tap to switch`, () => setDoublePost(!doublePost))}
      {button('Shuffle & start table', () => { const n = Number(count); if(!Number.isInteger(n) || n<2 || n>17) throw new Error('Choose 2–17 players.'); setTable(start(Array.from({length:n},(_,i)=>solo?(i===0?'You':`Computer ${i}`):`Player ${i+1}`), Number(boot), doublePost)); setWager(boot); setReady(false); cue('card'); })}
    </> : table.ended ? <>
      <ResultPanel title={solo && leaders.length === 1 && table.ledger[0] === topScore ? 'You win!' : `${leaders.join(' & ')} ${leaders.length > 1 ? 'tie' : 'wins'}!`}
        detail="Final standings after the remaining pot was shared." score={signedChips} />
      <ScoreTable title="Final chip ledger" columns={['Net chips']} rows={table.names.map((name, id) => ({
        id,
        name,
        status: table.ledger[id] === topScore ? leaders.length === 1 ? 'Winner' : 'Tied first' : undefined,
        highlighted: table.ledger[id] === topScore,
        cells: [{ value: `${table.ledger[id] > 0 ? '+' : ''}${table.ledger[id].toFixed(2)}`, change: table.ledger[id] }],
      }))} />
      {button('New table',()=>setTable(undefined))}
    </> : botTurn ? <>
      <Text accessibilityLiveRegion="polite" style={s.title}>{table.names[actor(table)]} · {table.result?'Result':'Choosing a wager…'}</Text>
      <Text style={s.copy}>{difficulty} · Round {table.round}/5 · Pot {table.pot} · Post costs {table.doublePost?'2×':'1×'}</Text>
      <View style={s.cards}>{table.posts[actor(table)].map(c=><PlayingCard key={c.id} card={c}/>)}{table.result?.card&&<PlayingCard card={table.result.card} highlighted/>}</View>
      {table.result&&<Text style={s.copy}>{table.result.text}</Text>}
      {table.names.map((name,i)=><View key={name} style={s.row}><Text>{name}</Text><Text>{table.ledger[i].toFixed(2)} chips</Text></View>)}
      {!!error&&button('Retry computer turn',()=>setRetry(n=>n+1))}
      {button('End table & split pot',()=>setTable(finish(table)))}
    </> : !ready ? <>
      <Text style={s.title}>{solo?'Your turn':'Pass to '+table.names[actor(table)]}</Text><Text style={s.copy}>Round {table.round}/5 · Pot {table.pot} chips</Text>
      {button('Reveal my posts',()=>setReady(true))}
      {table.turn===0 && button('End table & split pot',()=>setTable(finish(table)))}
    </> : <>
      <CardTable viewer={actor(table)} current={actor(table)}
        seats={table.names.map((name, id) => ({ id, name, cards: 2, status: 'Waiting' }))}>
        <View style={s.cards}>
          {table.posts[actor(table)].map(card => <PlayingCard key={card.id} card={card} compact />)}
          {table.result?.card && <PlayingCard card={table.result.card} compact highlighted />}
        </View>
      </CardTable>
      <TurnPanel player={solo ? 'Your turn' : `${table.names[actor(table)]}’s turn`}
        instruction={`Round ${table.round}/5 · Pot ${table.pot} chips · Post costs ${table.doublePost ? '2×' : '1×'}`}>
      <TableSeatAvatar seat={actor(table)} active />
      {table.result ? <><Text style={s.copy}>{table.result.text}</Text>{button('Continue',()=>{setTable(advance(table));setReady(false);setWager(String(table.boot));})}</> : playable(table.posts[actor(table)]) ? <>
        <Text>Wager: {table.boot}–{table.pot} whole chips</Text><TextInput accessibilityLabel="Wager" style={s.input} keyboardType="number-pad" value={wager} onChangeText={setWager}/>
        {button('Bet & reveal', () => placeWager(Number(wager)))}{button('Bet the pot', () => placeWager(table.pot))}{button('Pass', () => placeWager(0))}
      </> : <><Text style={s.copy}>Equal or consecutive posts: no winning rank between them.</Text>{button('Pass this turn', () => placeWager(0))}</>}
      </TurnPanel>
      {table.names.map((name,i)=><View key={name} style={s.row}><Text>{name}</Text><Text>{table.ledger[i].toFixed(2)} chips</Text></View>)}
    </>}
    {!!error && <Text accessibilityRole="alert" style={s.copy}>{error}</Text>}
  </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#F4ECDD'},content:{padding:20,gap:12},title:{fontSize:25,fontWeight:'800',color:'#17261F'},copy:{fontSize:15,lineHeight:23,color:'#33443A'},input:{minHeight:48,borderWidth:1,borderColor:'#88765C',borderRadius:10,padding:12,backgroundColor:'#FFF8EA'},button:{minHeight:48,padding:14,backgroundColor:'#D5A94E',borderRadius:12,alignItems:'center'},buttonText:{color:'#17261F',fontWeight:'800'},cards:{flexDirection:'row',gap:15,backgroundColor:'#246B57',padding:20,borderRadius:16},row:{flexDirection:'row',justifyContent:'space-between',padding:12,backgroundColor:'#FFF8EA',borderRadius:8}});
