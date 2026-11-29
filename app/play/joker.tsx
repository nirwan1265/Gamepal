import { ScoreTable } from '@/src/components/ScoreTable';
import { TableSeatAvatar } from '@/src/components/TableSeatAvatar';
import { useHandOrder } from '@/src/hooks/useHandOrder';
import { CardTable } from '@/src/components/CardTable';
import { TableScenery } from '@/src/components/TableScenery';
import { sortCardsBySuit } from '@/src/games/cardOrder';
import { ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlayingCard } from '@/src/components/PlayingCard';
import { nextJokerPlayer, shuffleJokerCards } from '@/src/games/joker/engine';

import {createJokerGame,prepareJokerTurn,drawJokerCard,type Game} from '@/src/games/joker/table';
import {playJokerComputer} from '@/src/games/joker/computer';

export default function JokerScreen() {
  const [names, setNames] = useState(['Player 1', 'Player 2', 'Player 3', 'Player 4']);
  const [game, setGame] = useState<Game>();
  const [selectedOwn, setSelectedOwn] = useState<string[]>([]);
  const [message, setMessage] = useState<string>();
  const initialSolo = useInitialSolo();
  const { cue } = useGameFeedback();
  const [solo,setSolo]=useState(initialSolo);
  const [botError,setBotError]=useState(''),[retry,setRetry]=useState(0);
  const botTurn=!!game&&game.loserId===undefined&&solo&&game.current!==0;
  useFocusEffect(useCallback(()=>{
    if(!game||!botTurn)return;
    const timer=setTimeout(()=>{try{const next=playJokerComputer(game);cue('card');setGame(next);setMessage(next.message);setBotError('');}catch(e){setBotError((e as Error).message);}},650);
    return ()=>clearTimeout(timer);
  },[game,botTurn,retry,cue]));
  const active = game?.players[game.current];
  const handOrder = useHandOrder(active?.id, active?.hand);
  const targetId = game ? nextJokerPlayer(game.players, game.current) : undefined;
  const target = targetId === undefined || targetId === game?.current ? undefined : game?.players[targetId];

  function start() {
    const deal = createJokerGame(names.map((name, id) => solo ? id === 0 ? 'You' : `Computer ${id}` : name.trim() || `Player ${id + 1}`));
    setGame(deal);
    handOrder.resetDeal();
    cue('card');
    setSelectedOwn([]);setMessage(undefined);setBotError('');
  }
  function beginTurn(){if(game)setGame(prepareJokerTurn(game));}
  function drawAt(index:number){
    if(!game||botTurn)return;
    try{const next=drawJokerCard(game,index);cue('card');setGame(next);setSelectedOwn([]);setMessage(next.message);}catch(e){setMessage((e as Error).message);}
  }
  function randomDraw(){
    if(!game||!target||botTurn)return;
    const shuffled={...game,players:game.players.map(p=>p.id===target.id?{...p,hand:shuffleJokerCards(p.hand)}:p)};
    const next=drawJokerCard(shuffled,Math.floor(Math.random()*target.hand.length));cue('card');setGame(next);setSelectedOwn([]);setMessage(next.message);
  }

  function arrangeOwn(hand: NonNullable<typeof active>['hand']) {
    if (!game || !active) return;
    setGame({ ...game, players: game.players.map(player => player.id === active.id ? { ...player, hand } : player) });
    handOrder.setOrder(hand.map(card => card.id));
    setSelectedOwn([]);
  }

  function shuffleOwn() {
    if (active) arrangeOwn(shuffleJokerCards(active.hand));
  }

  function toggleOwn(id: string) {
    setSelectedOwn(current => current.includes(id) ? current.filter(item => item !== id) : current.length < 2 ? [...current, id] : current);
  }

  function switchOwn() {
    if (!game || !active || selectedOwn.length !== 2) return;
    const hand = [...handOrder.ordered];
    const [first, second] = selectedOwn.map(id => hand.findIndex(card => card.id === id));
    if (first < 0 || second < 0) return;
    [hand[first], hand[second]] = [hand[second], hand[first]];
    arrangeOwn(hand);
    setMessage('Selected cards switched.');
  }

  if (!game) return <SafeAreaView style={s.safe}><Stack.Screen options={{ title: 'Joker' }} /><ScrollView contentContainerStyle={s.setup}><Text style={s.eyebrow}>JOKER · गुलाम चोर</Text><Text style={s.title}>Do not hold the Joker</Text><Pressable accessibilityRole="button" style={s.gold} onPress={()=>setSolo(v=>!v)}><Text style={s.goldText}>{solo?'Solo · switch to local friends':'Local friends · switch to solo'}</Text></Pressable>{solo&&<Text style={s.copy}>You against three random computer opponents. No computer can peek at hidden cards.</Text>}<Text style={s.copy}>Four players discard matching ranks, then draw hidden cards from the next player. The final Joker holder loses.</Text>{!solo&&<Text style={s.label}>Player names</Text>}{!solo&&names.map((name,id)=><TextInput key={id} style={s.input} value={name} onChangeText={(value)=>setNames((current)=>current.map((item,index)=>index===id?value:item))}/>) }<Pressable style={s.gold} onPress={start}><Text style={s.goldText}>Random shuffle & deal</Text></Pressable></ScrollView></SafeAreaView>;

  if (game.loserId !== undefined) {
    const loser = game.players[game.loserId];
    const safe = game.players.filter(player => player.id !== loser.id).map(player => player.name);
    return <SafeAreaView style={s.dark}>
      <Stack.Screen options={{ title: 'Joker result' }} />
      <ScrollView contentContainerStyle={s.result}>
        <ResultPanel title={solo && game.loserId !== 0 ? 'You’re safe!' : `${safe.join(' · ')} are safe`}
          detail={solo && game.loserId === 0 ? 'You have the final Joker.' : `${loser.name} has the final Joker.`}>
          <View style={s.jokerCard}><Text style={s.jokerSmall}>🃏</Text><Text style={s.jokerText}>JOKER</Text></View>
        </ResultPanel>
        <ScoreTable title="Round results" columns={['Pairs discarded']} rows={game.players.map(player => ({
          id: player.id,
          name: player.name,
          status: player.id === game.loserId ? 'Lost · final Joker' : 'Safe',
          highlighted: player.id !== game.loserId,
          cells: [{ value: player.pairs }],
        }))} />
        <Pressable style={s.gold} onPress={start}><Text style={s.goldText}>Shuffle & play again</Text></Pressable>
        <Pressable style={s.gold} onPress={() => setGame(undefined)}><Text style={s.goldText}>Back to setup</Text></Pressable>
      </ScrollView>
    </SafeAreaView>;
  }

  if(botTurn)return <SafeAreaView style={s.dark}><Stack.Screen options={{title:'Joker · computer turn'}}/><ScrollView contentContainerStyle={s.result}><Text accessibilityLiveRegion="polite" style={s.handoffName}>{active?.name} · {botError?'Paused':'Drawing…'}</Text><Text style={s.copyLight}>Random draw · Drawing from {target?.name}</Text>{!game.players[0].hand.length&&<Text style={s.copyLight}>You are safe! Watching the remaining players.</Text>}<View style={s.cards}><PlayingCard faceDown/><PlayingCard faceDown/></View><Text style={s.copyLight}>{message}</Text><View style={s.table}>{game.players.map(p=><View style={s.row} key={p.id}><Text style={s.rowName}>{p.name} · {p.hand.length?`${p.hand.length} cards`:'Safe'}</Text><Text style={s.rowMeta}>{p.pairs} pairs discarded</Text></View>)}</View>{!!botError&&<><Text style={s.copyLight}>{botError}</Text><Pressable style={s.gold} onPress={()=>{setBotError('');setRetry(n=>n+1);}}><Text style={s.goldText}>Retry computer turn</Text></Pressable></>}<Pressable style={s.gold} onPress={()=>setGame(undefined)}><Text style={s.goldText}>End practice · back to setup</Text></Pressable></ScrollView></SafeAreaView>;

  if (!game.privateReady) return <SafeAreaView style={s.dark}><Stack.Screen options={{ title: solo?'Your turn':`${active?.name}'s turn` }} /><View style={s.handoff}><Text style={s.joker}>🃏</Text><Text style={s.eyebrow}>{solo?'YOUR TURN':'PASS THE PHONE'}</Text><Text style={s.handoffName}>{active?.name}</Text><Text style={s.copyLight}>{message ?? `You have ${active?.hand.length} cards. Keep your hand private.`}</Text><Pressable style={s.gold} onPress={beginTurn}><Text style={s.goldText}>Begin my turn</Text></Pressable></View></SafeAreaView>;

  return <SafeAreaView style={s.safe}>
    <Stack.Screen options={{ title: 'Joker table' }} /><TableScenery />
    <ScrollView contentContainerStyle={s.play}>
      <CardTable viewer={game.current} current={game.current}
        seats={game.players.map(player => ({ id: player.id, name: player.name, cards: player.hand.length,
          status: player.hand.length ? `${player.hand.length} cards` : 'Safe' }))}>
        <Text style={s.centerLabel}>Draw from {target?.name}</Text>
        <View style={s.cards}>{target?.hand.map((_, index) => <PlayingCard key={index} faceDown compact onPress={() => drawAt(index)} />)}</View>
      </CardTable>
      <TurnPanel player={solo ? 'Your turn' : `${active?.name}’s turn`} instruction="Pick a face-down card or draw at random.">
        <Pressable style={s.gold} onPress={randomDraw}><Text style={s.goldText}>Random shuffle & draw</Text></Pressable>
        <View style={s.selfSeat}><TableSeatAvatar seat={game.current} active /><Text style={s.panelTitle}>Your hand</Text></View>
        <View style={s.cards}>{handOrder.ordered.map(card => card.rank === 'JOKER'
          ? <Pressable key={card.id} accessibilityRole="button" accessibilityLabel="Joker" onPress={() => toggleOwn(card.id)}
              style={[s.jokerCard, selectedOwn.includes(card.id) && s.selected]}><Text style={s.jokerSmall}>🃏</Text><Text style={s.jokerText}>JOKER</Text></Pressable>
          : <PlayingCard key={card.id} card={card} compact selected={selectedOwn.includes(card.id)} onPress={() => toggleOwn(card.id)} />)}
        </View>
        <View style={s.actions}>
          <Pressable style={s.small} onPress={shuffleOwn}><Text style={s.smallText}>Shuffle my hand</Text></Pressable>
          <Pressable disabled={selectedOwn.length !== 2} style={[s.small, selectedOwn.length !== 2 && s.disabled]} onPress={switchOwn}>
            <Text style={s.smallText}>Switch 2 cards</Text>
          </Pressable>
          <Pressable style={s.small} onPress={() => active && arrangeOwn(sortCardsBySuit(active.hand))}><Text style={s.smallText}>Sort by suit</Text></Pressable>
        </View>
      </TurnPanel>
    </ScrollView>
  </SafeAreaView>;
}

const s=StyleSheet.create({
  selfSeat: { flexDirection: 'row', alignItems: 'center', gap: 8 },centerLabel:{color:'#FFF7E5',fontWeight:'800',marginBottom:5},safe:{flex:1,backgroundColor:'#F4ECDD'},dark:{flex:1,backgroundColor:'#17261F'},setup:{padding:20,paddingBottom:45},play:{padding:12,paddingBottom:45},result:{padding:20,paddingBottom:45},eyebrow:{color:'#D5A94E',fontSize:10,fontWeight:'900',letterSpacing:1.4,textAlign:'center'},title:{color:'#17261F',fontSize:34,fontWeight:'900',textAlign:'center',marginTop:7},copy:{color:'#425047',fontSize:15,lineHeight:22,textAlign:'center',marginTop:8,marginBottom:16},label:{color:'#17261F',fontSize:11,fontWeight:'900',marginTop:14,marginBottom:7},input:{minHeight:48,backgroundColor:'#FFF8EA',borderWidth:1,borderColor:'#DCCFB9',borderRadius:12,paddingHorizontal:13,color:'#17261F',fontSize:15,marginBottom:8},gold:{minHeight:52,backgroundColor:'#D5A94E',borderRadius:14,alignItems:'center',justifyContent:'center',marginTop:15,paddingHorizontal:18},goldText:{color:'#17261F',fontSize:14,fontWeight:'900'},joker:{fontSize:52,textAlign:'center',marginBottom:15},handoff:{flex:1,alignItems:'center',justifyContent:'center',padding:24},handoffName:{color:'#FFF8EA',fontSize:37,fontWeight:'900',textAlign:'center',marginTop:7},copyLight:{color:'#C8D3CC',fontSize:15,lineHeight:22,textAlign:'center',marginTop:9},table:{backgroundColor:'#FFF8EA',borderRadius:15,overflow:'hidden',marginTop:22},row:{padding:14,borderTopWidth:1,borderTopColor:'#E3D7C2'},loser:{backgroundColor:'#F4DCA6'},rowName:{color:'#17261F',fontWeight:'900'},rowMeta:{color:'#786C5E',fontSize:9,marginTop:3},playerStrip:{flexDirection:'row',flexWrap:'wrap',gap:7},pill:{flexGrow:1,minWidth:'46%',backgroundColor:'#FFF8EA',borderWidth:1,borderColor:'#DCCFB9',borderRadius:11,padding:10},activePill:{backgroundColor:'#F4DCA6',borderColor:'#D5A94E'},safePill:{opacity:.45},pillName:{color:'#17261F',fontSize:10,fontWeight:'900'},pillMeta:{color:'#786C5E',fontSize:8,marginTop:2},ownPanel:{backgroundColor:'#246B57',borderRadius:18,padding:14,marginTop:10},panelTitle:{color:'#FFF8EA',fontSize:16,fontWeight:'900'},cards:{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:12,paddingTop:7},actions:{flexDirection:'row',gap:8,marginTop:14},small:{flex:1,minHeight:45,backgroundColor:'#FFF8EA',borderRadius:11,alignItems:'center',justifyContent:'center'},smallText:{color:'#603B16',fontSize:11,fontWeight:'900'},disabled:{opacity:.4},jokerCard:{width:50,height:70,backgroundColor:'#FFFDF8',borderWidth:1,borderColor:'#D7C9B2',borderRadius:9,alignItems:'center',justifyContent:'center'},selected:{borderColor:'#D5A94E',borderWidth:3,transform:[{translateY:-8}]},jokerSmall:{fontSize:25},jokerText:{color:'#A93831',fontSize:7,fontWeight:'900'}});
