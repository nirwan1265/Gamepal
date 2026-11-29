import { ResultDetails, ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlayingCard } from '@/src/components/PlayingCard';
import { callBreakTrickWinner, legalCallBreakCards, sortCallBreakHand } from '@/src/games/callbreak/engine';
import type { FlashCard } from '@/src/games/flash/engine';

import {createCallBreakRound,playCallBreak,type Round,type Action} from '@/src/games/callbreak/table';
import {chooseCallBreakAction,observeCallBreak,type Difficulty} from '@/src/games/callbreak/computer';

export default function CallBreakScreen() {
  const [names, setNames] = useState(['Player 1', 'Player 2', 'Player 3', 'Player 4']);
  const [totals, setTotals] = useState([0, 0, 0, 0]);
  const [dealNumber, setDealNumber] = useState(1);
  const [round, setRound] = useState<Round>();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [message, setMessage] = useState<string>();

  const initialSolo = useInitialSolo();
  const { cue } = useGameFeedback();
  const [solo,setSolo]=useState(initialSolo),[difficulty,setDifficulty]=useState<Difficulty>('easy');
  const [botError,setBotError]=useState(''),[retry,setRetry]=useState(0);
  const botTurn=!!round&&!round.result&&solo&&round.current!==0;
  useFocusEffect(useCallback(()=>{
    if(!round||!botTurn)return;
    const timer=setTimeout(()=>{try{
      const next=playCallBreak(round,chooseCallBreakAction(observeCallBreak(round),difficulty),totals);
      cue('card');
      if(next.result)setTotals(next.result.totals);
      setRound(next);setBotError('');
    }catch(e){setBotError((e as Error).message);}},700);
    return ()=>clearTimeout(timer);
  },[round,botTurn,difficulty,totals,retry,cue]));

  const active = round?.players[round.current];
  const legalIds = useMemo(() => new Set(round && active && round.phase === 'playing' ? legalCallBreakCards(active.hand, round.trick).map((card) => card.id) : []), [round, active]);

  function startDeal(dealer = Math.floor(Math.random() * 4), reset = true) {
    setBotError('');
    if (reset) { setTotals([0, 0, 0, 0]); setDealNumber(1); }
    cue('card');
    setRound(createCallBreakRound(names.map((name,id)=>solo?(id===0?'You':`Computer ${id}`):(name.trim()||`Player ${id+1}`)),dealer));
    setSelectedIds([]); setMessage(undefined);
  }

  function beginTurn() { if (round) { setRound({ ...round, privateReady: true }); setSelectedIds([]); } }

  function act(action:Action){
    if(!round||botTurn)return;
    try{const next=playCallBreak(round,action,totals);cue('card');if(next.result)setTotals(next.result.totals);setRound(next);setSelectedIds([]);setMessage(undefined);}
    catch(e){setMessage((e as Error).message);}
  }
  function bid(value:number){act({type:'bid',value});}
  function playCard(card:FlashCard){act({type:'play',id:card.id});}

  function toggleForSwitch(id: string) { setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < 2 ? [...current, id] : current); }
  function switchCards() {
    if (!round || !active || selectedIds.length !== 2) return;
    const players = round.players.map((player) => {
      if (player.id !== active.id) return player;
      const hand = [...player.hand]; const first = hand.findIndex((card) => card.id === selectedIds[0]); const second = hand.findIndex((card) => card.id === selectedIds[1]);
      [hand[first], hand[second]] = [hand[second], hand[first]]; return { ...player, hand };
    });
    setRound({ ...round, players }); setSelectedIds([]); setMessage('Selected cards switched.');
  }
  function sortHand() { if (round && active) { setRound({ ...round, players: round.players.map((p) => p.id === active.id ? { ...p, hand: sortCallBreakHand(p.hand) } : p) }); setSelectedIds([]); } }

  function nextDeal() {
    if (!round) return;
    if (dealNumber >= 5) { setRound(undefined); return; }
    setDealNumber((value) => value + 1); startDeal((round.dealer + 1) % 4, false);
  }

  if (!round) return <SafeAreaView style={s.safe}><Stack.Screen options={{ title: 'Call Break' }} /><ScrollView contentContainerStyle={s.setup}><Text style={s.eyebrow}>CALL BREAK · कल ब्रेक</Text><Text style={s.title}>Four players, five deals</Text><Pressable accessibilityRole="button" style={s.gold} onPress={()=>setSolo(v=>!v)}><Text style={s.goldText}>{solo?'Solo · switch to local friends':'Local friends · switch to solo'}</Text></Pressable>{solo&&<><View style={s.actions}>{(['easy','medium','hard'] as Difficulty[]).map(level=><Pressable accessibilityRole="button" accessibilityState={{selected:level===difficulty}} key={level} style={s.small} onPress={()=>setDifficulty(level)}><Text style={s.smallText}>{level===difficulty?'✓ ':''}{level}</Text></Pressable>)}</View><Text style={s.copy}>You against three computers. Easy plays casually; Medium values high cards; Hard tracks played cards and revealed suit shortages. No opponent can see your hand.</Text></>}<Text style={s.copy}>Call your tricks, follow and beat the led suit when required, and remember that spades always trump.</Text>{!solo&&<Text style={s.label}>Player names</Text>}{!solo&&names.map((name, id) => <TextInput key={id} style={s.input} value={name} onChangeText={(value) => setNames((current) => current.map((item, index) => index === id ? value : item))} />)}<Pressable style={s.gold} onPress={() => startDeal()}><Text style={s.goldText}>Random dealer, shuffle & deal</Text></Pressable></ScrollView></SafeAreaView>;

  if (round.result) {
    const matchDone = dealNumber === 5;
    const { totals: resultTotals, points } = round.result;
    const highest = Math.max(...resultTotals);
    const leaders = round.players.filter(player => resultTotals[player.id] === highest);
    const leaderNames = leaders.map(player => player.name).join(' & ');
    const lastTrick = round.history.at(-1);
    const lastWinner = lastTrick && callBreakTrickWinner(lastTrick);
    return <SafeAreaView style={s.dark}>
      <Stack.Screen options={{ title: `Call Break · Deal ${dealNumber}` }} />
      <ScrollView contentContainerStyle={s.result}>
        <ResultPanel title={matchDone ? `${leaderNames} ${leaders.length > 1 ? 'tie' : 'wins'}!` : `Deal ${dealNumber} complete`}
          detail={lastWinner === undefined ? '' : `${round.players[lastWinner].name} took the final trick.`}
          score={`${highest.toFixed(1)} points${matchDone ? '' : ` · ${leaderNames} ${leaders.length > 1 ? 'lead' : 'leads'}`}`}>
          {lastTrick && <View style={s.trickCards}>{lastTrick.map(entry => <PlayingCard key={entry.playerId}
            card={entry.card} compact highlighted={entry.playerId === lastWinner} />)}</View>}
        </ResultPanel>
        <ResultDetails label="Calls, tricks and score changes">
          <View style={s.scoreTable}>
            {round.players.map(player => <View key={player.id} style={s.scoreRow}>
              <View><Text style={s.scoreName}>{player.name}</Text><Text style={s.scoreMeta}>Call {player.bid} · won {player.tricks}</Text></View>
              <Text style={[s.dealPoint, points[player.id] >= 0 ? s.pos : s.neg]}>{points[player.id] >= 0 ? '+' : ''}{points[player.id].toFixed(1)}</Text>
              <Text style={s.total}>{resultTotals[player.id].toFixed(1)}</Text>
            </View>)}
          </View>
        </ResultDetails>
        <Pressable style={s.gold} onPress={nextDeal}><Text style={s.goldText}>{matchDone ? 'New match' : 'Rotate dealer & deal again'}</Text></Pressable>
      </ScrollView>
    </SafeAreaView>;
  }

  const lastTrick=round.history.at(-1);
  const publicTricks=<><View style={s.trick}><Text style={s.trickTitle}>Current trick</Text><View style={s.trickCards}>{round.trick.map(p=><View key={p.playerId}><Text style={s.playedName}>{round.players[p.playerId].name}</Text><PlayingCard card={p.card} compact/></View>)}</View></View>{lastTrick&&<View style={s.trick}><Text style={s.trickTitle}>Last trick · {round.players[callBreakTrickWinner(lastTrick)].name} won</Text><View style={s.trickCards}>{lastTrick.map(p=><PlayingCard key={p.playerId} card={p.card} compact/>)}</View></View>}</>;
  if(botTurn)return <SafeAreaView style={s.dark}><Stack.Screen options={{title:'Call Break · computer turn'}}/><ScrollView contentContainerStyle={s.result}><Text accessibilityLiveRegion="polite" style={s.handoffName}>{active?.name} · {botError?'Paused':round.phase==='bidding'?'Calling…':'Thinking…'}</Text><Text style={s.copyLight}>{difficulty} · Deal {dealNumber}/5 · Trick {round.trickNumber}/13</Text>{round.phase==='playing'?publicTricks:<PlayingCard faceDown/>}{!!botError&&<><Text style={s.copyLight}>{botError}</Text><Pressable style={s.gold} onPress={()=>{setBotError('');setRetry(n=>n+1);}}><Text style={s.goldText}>Retry computer turn</Text></Pressable></>}<Pressable style={s.gold} onPress={()=>setRound(undefined)}><Text style={s.goldText}>End practice · back to setup</Text></Pressable></ScrollView></SafeAreaView>;

  if (!round.privateReady) return <SafeAreaView style={s.dark}><Stack.Screen options={{ title: solo?'Your turn':`${active?.name}'s turn` }} /><View style={s.handoff}><Text style={s.nepali}>कल ब्रेक</Text><Text style={s.eyebrow}>{solo?'YOUR TURN':'PASS THE PHONE'}</Text><Text style={s.handoffName}>{active?.name}</Text><Text style={s.copyLight}>{round.phase === 'bidding' ? 'Your call and hand are private until you choose.' : `Trick ${round.trickNumber} of 13 · ${active?.tricks} won so far.`}</Text><Pressable style={s.gold} onPress={beginTurn}><Text style={s.goldText}>{round.phase === 'bidding' ? 'See hand & make call' : 'Play my card'}</Text></Pressable></View></SafeAreaView>;

  return <SafeAreaView style={s.safe}><Stack.Screen options={{ title: `${active?.name} · ${round.phase}` }} /><ScrollView contentContainerStyle={s.play}><TurnPanel player={solo ? 'Your turn' : `${active?.name}’s turn`}
    instruction={round.phase === 'bidding' ? 'Look at your hand, then call 1 to 8 tricks.' : 'Tap a legal card to play to the current trick.'}>
    <View style={s.status}><Text style={s.statusText}>Deal {dealNumber}/5</Text><Text style={s.statusText}>{round.phase === 'playing' ? `Trick ${round.trickNumber}/13` : 'Bidding'}</Text><Text style={s.statusText}>♠ Trump</Text></View><ScrollView horizontal contentContainerStyle={s.players}>{round.players.map((player) => <View key={player.id} style={[s.player, player.id === active?.id && s.playerActive]}><Text style={s.playerName}>{player.name}</Text><Text style={s.playerMeta}>{player.bid === undefined ? 'Call —' : `Call ${player.bid}`} · {player.tricks} tricks</Text></View>)}</ScrollView>{round.phase === 'playing' && <View style={s.trick}><Text style={s.trickTitle}>Current trick</Text><View style={s.trickCards}>{round.trick.map((played) => <View key={played.playerId} style={s.played}><Text style={s.playedName}>{round.players[played.playerId].name}</Text><PlayingCard card={played.card} compact /></View>)}</View></View>}{lastTrick&&<View style={s.trick}><Text style={s.trickTitle}>Last trick · {round.players[callBreakTrickWinner(lastTrick)].name} won</Text><View style={s.trickCards}>{lastTrick.map(p=><PlayingCard key={p.playerId} card={p.card} compact/>)}</View></View>}<Text style={s.handTitle}>Your hand</Text><View style={s.hand}>{active?.hand.map((card) => <PlayingCard key={card.id} card={card} compact selected={selectedIds.includes(card.id)} disabled={round.phase === 'playing' && !legalIds.has(card.id)} onPress={() => round.phase === 'playing' ? playCard(card) : toggleForSwitch(card.id)} />)}</View>{round.phase === 'bidding' ? <><Text style={s.help}>Choose your call from 1 to 8. Before bidding, select two cards if you want to switch their positions.</Text><View style={s.actions}><Pressable disabled={selectedIds.length !== 2} style={[s.small, selectedIds.length !== 2 && s.disabled]} onPress={switchCards}><Text style={s.smallText}>Switch selected cards</Text></Pressable><Pressable style={s.small} onPress={sortHand}><Text style={s.smallText}>Sort hand</Text></Pressable></View><View style={s.bidGrid}>{[1,2,3,4,5,6,7,8].map((value) => <Pressable key={value} style={s.bid} onPress={() => bid(value)}><Text style={s.bidText}>{value}</Text></Pressable>)}</View></> : <Text style={s.help}>Only legal cards are active. Follow, beat, trump, or overtrump when the rules require it.</Text>}{!!message && <Text style={s.message}>{message}</Text>}</TurnPanel></ScrollView></SafeAreaView>;
}

const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:'#F4ECDD'},dark:{flex:1,backgroundColor:'#17261F'},setup:{padding:20,paddingBottom:45},play:{padding:12,paddingBottom:45},result:{padding:18,paddingBottom:45},eyebrow:{color:'#D5A94E',fontSize:10,fontWeight:'900',letterSpacing:1.4,textAlign:'center'},title:{color:'#17261F',fontSize:34,fontWeight:'900',textAlign:'center',marginTop:7},copy:{color:'#425047',fontSize:15,lineHeight:22,textAlign:'center',marginTop:8,marginBottom:16},label:{color:'#17261F',fontSize:11,fontWeight:'900',marginTop:14,marginBottom:7},input:{minHeight:48,backgroundColor:'#FFF8EA',borderWidth:1,borderColor:'#DCCFB9',borderRadius:12,paddingHorizontal:13,color:'#17261F',fontSize:15,marginBottom:8},gold:{minHeight:52,backgroundColor:'#D5A94E',borderRadius:14,alignItems:'center',justifyContent:'center',marginTop:15,paddingHorizontal:18},goldText:{color:'#17261F',fontSize:14,fontWeight:'900'},nepali:{color:'#D5A94E',fontSize:30,fontWeight:'900',textAlign:'center',marginBottom:18},handoff:{flex:1,alignItems:'center',justifyContent:'center',padding:24},handoffName:{color:'#FFF8EA',fontSize:37,fontWeight:'900',textAlign:'center',marginTop:7},copyLight:{color:'#C8D3CC',fontSize:15,lineHeight:22,textAlign:'center',marginTop:9},status:{flexDirection:'row',justifyContent:'space-between',backgroundColor:'#17261F',borderRadius:13,padding:12},statusText:{color:'#FFF8EA',fontWeight:'900',fontSize:11},players:{gap:7,paddingVertical:10},player:{backgroundColor:'#FFF8EA',borderRadius:10,padding:10,minWidth:100,borderWidth:1,borderColor:'#DCCFB9'},playerActive:{backgroundColor:'#F4DCA6',borderColor:'#D5A94E'},playerName:{color:'#17261F',fontSize:10,fontWeight:'900'},playerMeta:{color:'#786C5E',fontSize:8,marginTop:2},trick:{backgroundColor:'#246B57',borderRadius:17,padding:13},trickTitle:{color:'#FFF8EA',fontWeight:'900',fontSize:11},trickCards:{flexDirection:'row',gap:9,marginTop:9,flexWrap:'wrap'},played:{alignItems:'center'},playedName:{color:'#C8D3CC',fontSize:7,marginBottom:3},handTitle:{color:'#17261F',fontSize:17,fontWeight:'900',marginTop:16,marginBottom:12},hand:{flexDirection:'row',flexWrap:'wrap',gap:7,paddingTop:8},help:{color:'#603B16',fontSize:11,lineHeight:17,marginTop:13,textAlign:'center'},actions:{flexDirection:'row',gap:8,marginTop:10},small:{flex:1,minHeight:44,backgroundColor:'#E7DDC9',borderRadius:11,alignItems:'center',justifyContent:'center'},smallText:{color:'#603B16',fontSize:11,fontWeight:'900'},disabled:{opacity:.4},bidGrid:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:12},bid:{width:'23%',minHeight:50,backgroundColor:'#A93831',borderRadius:12,alignItems:'center',justifyContent:'center'},bidText:{color:'#FFF8EA',fontSize:18,fontWeight:'900'},message:{color:'#246B57',fontSize:11,textAlign:'center',marginTop:8},scoreTable:{backgroundColor:'#FFF8EA',borderRadius:15,overflow:'hidden'},scoreRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:14,borderTopWidth:1,borderTopColor:'#E3D7C2'},scoreName:{color:'#17261F',fontWeight:'900'},scoreMeta:{color:'#786C5E',fontSize:9,marginTop:3},dealPoint:{fontWeight:'900'},total:{color:'#17261F',fontWeight:'900',minWidth:45,textAlign:'right'},pos:{color:'#246B57'},neg:{color:'#A93831'}
});
