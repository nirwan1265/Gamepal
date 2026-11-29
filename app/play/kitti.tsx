import { TableSeatAvatar } from '@/src/components/TableSeatAvatar';
import { CardTable } from '@/src/components/CardTable';
import { TableScenery } from '@/src/components/TableScenery';
import { HandOrderControls } from '@/src/components/HandOrderControls';
import { useHandOrder } from '@/src/hooks/useHandOrder';
import { ResultDetails, ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlayingCard } from '@/src/components/PlayingCard';
import { flashHandLabels, rankFlashHand, type FlashCard, type FlashSequenceRule } from '@/src/games/flash/engine';
import { dealKitti, resolveKitti, splitCarriedPot, validateKittiGroups, type KittiGroups, type KittiResolution } from '@/src/games/kitti/engine';

import {chooseKittiGroups,type Difficulty} from '@/src/games/kitti/computer';

type KittiPlayer = { id: number; name: string; hand: FlashCard[]; groups: FlashCard[][]; status: 'arranging' | 'ready' | 'packed' };
type KittiResult = { resolution: KittiResolution; ledgers: number[]; wonByPacking?: boolean };
type KittiRound = { players: KittiPlayer[]; dealer: number; currentPlayer: number; boot: number; pot: number; carriedIn: number; turnReady: boolean; result?: KittiResult };
type FinalSummary = { names: string[]; ledgers: number[]; sharedPot: number };

export default function KittiPlayScreen() {
  const [playerCount, setPlayerCount] = useState(4);
  const [names, setNames] = useState(Array.from({ length: 5 }, (_, index) => `Player ${index + 1}`));
  const [bootInput, setBootInput] = useState('10');
  const [sequenceRule, setSequenceRule] = useState<FlashSequenceRule>('akq-high');
  const [ledgers, setLedgers] = useState<number[]>([]);
  const [round, setRound] = useState<KittiRound>();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [message, setMessage] = useState<string>();
  const [finalSummary, setFinalSummary] = useState<FinalSummary>();

  const initialSolo = useInitialSolo();
  const { cue } = useGameFeedback();
  const [solo,setSolo]=useState(initialSolo),[difficulty,setDifficulty]=useState<Difficulty>('easy');
  const [botError,setBotError]=useState(''),[retry,setRetry]=useState(0);
  const botTurn=!!round&&!round.result&&solo&&round.currentPlayer!==0;
  useFocusEffect(useCallback(()=>{
    if(!round||!botTurn)return;
    const timer=setTimeout(()=>{try{
      const p=round.players[round.currentPlayer];
      const groups=chooseKittiGroups(p.hand,difficulty,sequenceRule,round.players.filter(v=>v.id!==p.id&&v.status!=='packed').length);
      const validation=validateKittiGroups(groups,sequenceRule);
      if(!validation.valid)throw Error(validation.reason);
      const players=round.players.map(v=>v.id===p.id?{...v,hand:[],groups,status:'ready' as const}:v);
      cue('card');
      continueArranging({...round,players});setBotError('');
    }catch(e){setBotError((e as Error).message);}},650);
    return ()=>clearTimeout(timer);
  },[round,botTurn,difficulty,sequenceRule,ledgers,retry,cue]));

  const activePlayer = round?.players[round.currentPlayer];
  const handOrder = useHandOrder(activePlayer?.id, activePlayer?.hand);
  const selectedCards = useMemo(() => activePlayer?.hand.filter((card) => selectedIds.includes(card.id)) ?? [], [activePlayer, selectedIds]);

  function startDeal(preserve = false, carriedPot = 0, requestedDealer = playerCount - 1) {
    const boot = Math.max(1, Math.floor(Number(bootInput) || 10));
    const baseLedgers = preserve ? ledgers.slice(0, playerCount) : Array.from({ length: playerCount }, () => 0);
    const hands = dealKitti(playerCount);
    cue('card');
    const dealer = normalizeSeat(requestedDealer, playerCount);
    const nextLedgers = baseLedgers.map((value) => value - boot);
    handOrder.resetDeal();
    setLedgers(nextLedgers);
    setFinalSummary(undefined);
    setBotError('');
    setRound({
      players: hands.map((hand, id) => ({ id, name: solo?(id===0?'You':`Computer ${id}`):(names[id].trim() || `Player ${id + 1}`), hand, groups: [], status: 'arranging' })),
      dealer,
      currentPlayer: normalizeSeat(dealer + 1, playerCount),
      boot,
      pot: carriedPot + boot * playerCount,
      carriedIn: carriedPot,
      turnReady: false,
    });
    setSelectedIds([]);
    setMessage(undefined);
  }

  function beginTurn() {
    if (!round) return;
    setRound({ ...round, turnReady: true });
    setMessage(undefined);
  }

  function toggleCard(cardId: string) {
    setSelectedIds((current) => current.includes(cardId) ? current.filter((id) => id !== cardId) : current.length < 3 ? [...current, cardId] : current);
  }

  function addGroup() {
    if (!round || !activePlayer || selectedCards.length !== 3 || activePlayer.groups.length >= 3) return;
    const selected = new Set(selectedIds);
    const players = round.players.map((player) => player.id === activePlayer.id ? { ...player, hand: player.hand.filter((card) => !selected.has(card.id)), groups: [...player.groups, selectedCards] } : player);
    cue('card');
    setRound({ ...round, players });
    setSelectedIds([]);
    setMessage(undefined);
  }

  function undoLastGroup() {
    if (!round || !activePlayer || !activePlayer.groups.length) return;
    const restored = activePlayer.groups[activePlayer.groups.length - 1];
    const players = round.players.map((player) => player.id === activePlayer.id ? { ...player, hand: [...player.hand, ...restored], groups: player.groups.slice(0, -1) } : player);
    setRound({ ...round, players });
    setMessage(undefined);
  }

  function commitSplit() {
    if (!round || !activePlayer) return;
    const validation = validateKittiGroups(activePlayer.groups, sequenceRule);
    if (!validation.valid) {
      setMessage(validation.reason);
      return;
    }
    const players = round.players.map((player) => player.id === activePlayer.id ? { ...player, status: 'ready' as const } : player);
    handOrder.close();
    continueArranging({ ...round, players });
  }

  function pack() {
    if (!round || !activePlayer || activePlayer.groups.length) return;
    handOrder.close();
    const players = round.players.map((player) => player.id === activePlayer.id ? { ...player, status: 'packed' as const } : player);
    const remaining = players.filter((player) => player.status !== 'packed');
    if (remaining.length === 1) finishWithWinner({ ...round, players }, remaining[0].id);
    else continueArranging({ ...round, players });
  }

  function continueArranging(nextRound: KittiRound) {
    const pending = nextRound.players.filter((player) => player.status === 'arranging').map((player) => player.id);
    setSelectedIds([]);
    setMessage(undefined);
    if (!pending.length) {
      finishComparisons(nextRound);
      return;
    }
    const nextPlayer = nextSeatFrom(pending, nextRound.currentPlayer);
    setRound({ ...nextRound, currentPlayer: nextPlayer, turnReady: false });
  }

  function finishComparisons(nextRound: KittiRound) {
    const contenders = nextRound.players.filter((player) => player.status === 'ready').map((player) => ({ id: player.id, groups: player.groups as KittiGroups }));
    const resolution = resolveKitti(contenders, sequenceRule);
    if (resolution.winnerId !== undefined) {
      finishWithWinner(nextRound, resolution.winnerId, resolution);
      return;
    }
    // The boot was already recorded in the ledger; a Kitti leaves the pot untouched for the next deal.
    setRound({ ...nextRound, turnReady: false, result: { resolution, ledgers } });
  }

  function finishWithWinner(nextRound: KittiRound, winnerId: number, existingResolution?: KittiResolution) {
    const wonByPacking = existingResolution === undefined;
    const resolution = existingResolution ?? { roundWinners: [undefined, undefined, undefined], winnerId, isKitti: false, isSalami: false };
    const nextLedgers = ledgers.map((value, id) => id === winnerId ? value + nextRound.pot : value);
    setLedgers(nextLedgers);
    setRound({ ...nextRound, turnReady: false, result: { resolution, ledgers: nextLedgers, wonByPacking } });
  }

  function nextDeal() {
    if (!round?.result) return;
    const carry = round.result.resolution.isKitti ? round.pot : 0;
    startDeal(true, carry, normalizeSeat(round.dealer + 1, playerCount));
  }

  function endTable() {
    if (!round?.result) return;
    const sharedPot = round.result.resolution.isKitti ? round.pot : 0;
    const finalLedgers = splitCarriedPot(ledgers, sharedPot);
    setLedgers(finalLedgers);
    setFinalSummary({ names: round.players.map((player) => player.name), ledgers: finalLedgers, sharedPot });
    setRound(undefined);
  }

  if (finalSummary) {
    return <SafeAreaView style={styles.darkSafe} edges={['bottom']}><Stack.Screen options={{ title: 'Kitti table settled' }} /><ScrollView contentContainerStyle={styles.finalPage}><Text style={styles.nepali}>किट्टी</Text><Text style={styles.eyebrow}>TABLE CLOSED</Text><Text style={styles.finalTitle}>Final ledger</Text><Text style={styles.finalCopy}>{finalSummary.sharedPot ? `${formatChips(finalSummary.sharedPot)} accumulated in the pot was divided equally.` : 'The pot had already been won, so there was nothing left to divide.'}</Text><View style={styles.finalLedger}>{finalSummary.names.map((name, id) => <View key={id} style={styles.ledgerRow}><Text style={styles.ledgerName}>{name}</Text><Text style={[styles.ledgerValue, finalSummary.ledgers[id] >= 0 ? styles.positive : styles.negative]}>{formatSigned(finalSummary.ledgers[id])}</Text></View>)}</View><Pressable style={styles.goldButton} onPress={() => { setFinalSummary(undefined); setLedgers([]); }}><Text style={styles.goldText}>Start a new table</Text></Pressable></ScrollView></SafeAreaView>;
  }

  if (!round) {
    return <SafeAreaView style={styles.safeArea} edges={['bottom']}><Stack.Screen options={{ title: 'Kitti table' }} /><ScrollView contentContainerStyle={styles.setupPage}><Text style={styles.eyebrow}>KITTI · NAU PATTI</Text><Text style={styles.setupTitle}>Nine cards, three hands</Text><View style={styles.choiceRow}><Choice selected={solo} label="Solo" onPress={()=>setSolo(true)}/><Choice selected={!solo} label="Local friends" onPress={()=>setSolo(false)}/></View>{solo&&<><Text style={styles.label}>Computer difficulty</Text><View style={styles.choiceRow}>{(['easy','medium','hard'] as Difficulty[]).map(level=><Choice key={level} selected={difficulty===level} label={level} onPress={()=>setDifficulty(level)}/>)}</View><Text style={styles.hint}>You and 1–4 computers. Easy splits randomly, Medium builds strong hands, Hard searches for two consecutive wins. Computers cannot see your cards.</Text></>}<Text style={styles.setupCopy}>Arrange strongest to weakest. Win rounds 1–2 or 2–3 to take the pot.</Text><Text style={styles.label}>Players</Text><View style={styles.stepper}><Pressable style={styles.stepButton} onPress={() => setPlayerCount(Math.max(2, playerCount - 1))}><Text style={styles.stepText}>−</Text></Pressable><Text style={styles.stepValue}>{playerCount}</Text><Pressable style={styles.stepButton} onPress={() => setPlayerCount(Math.min(5, playerCount + 1))}><Text style={styles.stepText}>+</Text></Pressable></View><Text style={styles.hint}>Two to five players. Five hands use 45 of the 52 cards.</Text><Text style={styles.label}>Boot / ante</Text><TextInput value={bootInput} onChangeText={setBootInput} keyboardType="number-pad" style={styles.input} /><Text style={styles.label}>Best run</Text><View style={styles.choiceRow}><Choice selected={sequenceRule === 'akq-high'} label="A-K-Q" onPress={() => setSequenceRule('akq-high')} /><Choice selected={sequenceRule === 'a23-high'} label="A-2-3" onPress={() => setSequenceRule('a23-high')} /></View>{!solo&&<Text style={styles.label}>Player names</Text>}{!solo&&names.slice(0, playerCount).map((name, index) => <TextInput key={index} value={name} onChangeText={(value) => setNames((current) => current.map((item, itemIndex) => itemIndex === index ? value : item))} style={styles.input} />)}<Pressable style={styles.goldButton} onPress={() => startDeal()}><Text style={styles.goldText}>Pay boot & deal nine cards</Text></Pressable><Text style={styles.hintCenter}>Play chips are only a score and have no real-money value.</Text></ScrollView></SafeAreaView>;
  }

  if (round.result) {
    const { resolution, ledgers: resultLedgers, wonByPacking } = round.result;
    const winner = resolution.winnerId === undefined ? undefined : round.players[resolution.winnerId];
    const roundWinners = resolution.roundWinners.map((id, index) => winner && id === winner.id ? index + 1 : undefined)
      .filter((index): index is number => index !== undefined);
    const detail = winner
      ? wonByPacking ? 'Everyone else packed.' : resolution.isSalami ? 'Salami · won all three comparisons' : `Won comparisons ${roundWinners.join(' and ')}`
      : `No consecutive winner. ${formatChips(round.pot)} carry into the next deal.`;
    return <SafeAreaView style={styles.darkSafe} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Kitti result' }} />
      <ScrollView contentContainerStyle={styles.resultPage}>
        <ResultPanel title={winner ? `${winner.name} wins!` : 'The pot carries!'} detail={detail}
          score={winner ? `${formatSigned(round.pot - round.boot)} chips this deal` : undefined}>
          {winner && !wonByPacking && <View style={styles.winningTypes}>
            {roundWinners.map(index => (
              <View key={index} style={styles.winningType}>
                <Text style={styles.winningTypeLabel}>{flashHandLabels[rankFlashHand(winner.groups[index - 1], sequenceRule).category]}</Text>
                <View style={styles.tinyCards}>{winner.groups[index - 1].map(card => <PlayingCard key={card.id} card={card} compact />)}</View>
              </View>
            ))}
          </View>}
        </ResultPanel>
        <ResultDetails label="Comparisons, hands and ledger">
          {!wonByPacking && <View style={styles.roundWins}>
            {resolution.roundWinners.map((id, index) => <View key={index} style={styles.roundWin}>
              <Text style={styles.roundNumber}>Round {index + 1}</Text>
              <Text style={styles.roundWinner}>{id === undefined ? 'Draw' : round.players[id].name}</Text>
            </View>)}
          </View>}
          <View style={styles.results}>
            {round.players.map(player => <View key={player.id} style={styles.playerResult}>
              <View style={styles.playerResultHead}>
                <Text style={styles.playerResultName}>{player.name}{player.id === winner?.id ? ' · Winner' : ''}</Text>
                <Text style={[styles.ledgerValue, resultLedgers[player.id] >= 0 ? styles.positive : styles.negative]}>{formatSigned(resultLedgers[player.id])}</Text>
              </View>
              {player.status === 'packed' ? <Text style={styles.packed}>Packed</Text> : <View style={styles.groupResultRow}>
                {player.groups.map((group, index) => <View key={index} style={styles.resultGroup}>
                  <Text style={styles.groupIndex}>{index + 1}</Text>
                  <View style={styles.tinyCards}>{group.map(card => <PlayingCard key={card.id} card={card} compact />)}</View>
                  <Text style={styles.groupKind}>{flashHandLabels[rankFlashHand(group, sequenceRule).category]}</Text>
                </View>)}
              </View>}
            </View>)}
          </View>
        </ResultDetails>
        <Pressable style={styles.goldButton} onPress={nextDeal}><Text style={styles.goldText}>{resolution.isKitti ? 'Add fresh boots & deal again' : 'Rotate dealer & deal again'}</Text></Pressable>
        <Pressable style={styles.quitButton} onPress={endTable}><Text style={styles.quitText}>Quit table & divide accumulated pot</Text></Pressable>
      </ScrollView>
    </SafeAreaView>;
  }

  if(botTurn)return <SafeAreaView style={styles.darkSafe} edges={['bottom']}><Stack.Screen options={{title:'Kitti · computer split'}}/><View style={styles.handoff}><Text accessibilityLiveRegion="polite" style={styles.handoffName}>{activePlayer?.name} · {botError?'Paused':'Arranging…'}</Text><Text style={styles.handoffCopy}>{difficulty} · Pot {formatChips(round.pot)}. Computer groups stay hidden until everyone is ready.</Text><View style={styles.tinyCards}><PlayingCard faceDown/><PlayingCard faceDown/><PlayingCard faceDown/></View>{!!botError&&<><Text style={styles.error}>{botError}</Text><Pressable style={styles.goldButton} onPress={()=>{setBotError('');setRetry(n=>n+1);}}><Text style={styles.goldText}>Retry computer split</Text></Pressable></>}</View></SafeAreaView>;

  if (!round.turnReady) {
    return <SafeAreaView style={styles.darkSafe} edges={['bottom']}><Stack.Screen options={{ title: solo?'Your split':`${activePlayer?.name}'s split` }} /><View style={styles.handoff}><Text style={styles.nepali}>किट्टी</Text><Text style={styles.eyebrow}>{solo?'YOUR TURN':'PASS THE PHONE'}</Text><Text style={styles.handoffName}>{activePlayer?.name}</Text><Text style={styles.handoffCopy}>Arrange your nine cards privately. Your strongest group must go first.</Text><Pressable style={styles.goldButton} onPress={beginTurn}><Text style={styles.goldText}>See my nine cards</Text></Pressable></View></SafeAreaView>;
  }

  return <SafeAreaView style={styles.safeArea} edges={['bottom']}><Stack.Screen options={{ title: solo?'Your split':`${activePlayer?.name}'s split` }} /><TableScenery /><ScrollView contentContainerStyle={styles.arrangePage}><CardTable viewer={activePlayer!.id} current={round.currentPlayer}
      seats={round.players.map(player => ({ id: player.id, name: player.name, status: player.status, cards: player.status === 'packed' ? 0 : 9 }))}>
      <View style={styles.potBar}><View><Text style={styles.potLabel}>POT</Text><Text style={styles.potValue}>{formatChips(round.pot)}</Text></View><View><Text style={styles.potLabel}>CARRIED IN</Text><Text style={styles.potValue}>{formatChips(round.carriedIn)}</Text></View><View><Text style={styles.potLabel}>LEDGER</Text><Text style={styles.potValue}>{formatSigned(ledgers[activePlayer!.id])}</Text></View></View>
    </CardTable>
    <TurnPanel player={solo ? 'Your split' : `${activePlayer?.name}’s split`}
    instruction={activePlayer?.groups.length === 3 ? 'Commit your strongest-to-weakest split.' : 'Select three cards for the next group, strongest first.'}>
    {!!activePlayer?.groups.length && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groupStrip}>{activePlayer.groups.map((group, index) => <View key={index} style={styles.stagedGroup}><Text style={styles.groupIndex}>GROUP {index + 1}</Text><View style={styles.tinyCards}>{group.map((card) => <PlayingCard key={card.id} card={card} compact />)}</View><Text style={styles.groupKind}>{flashHandLabels[rankFlashHand(group, sequenceRule).category]}</Text></View>)}</ScrollView>}<View style={styles.selfSeat}><TableSeatAvatar seat={activePlayer!.id} active /><Text style={styles.handTitle}>Your cards · {selectedIds.length} selected</Text></View>
    <HandOrderControls {...handOrder} arrange={() => { setSelectedIds([]); handOrder.arrange(); }} />
    <View style={styles.handGrid}>{handOrder.ordered.map(card => <PlayingCard key={card.id} card={card} compact
      selected={handOrder.arranging ? handOrder.picked === card.id : selectedIds.includes(card.id)}
      onPress={() => handOrder.arranging ? handOrder.choose(card.id) : toggleCard(card.id)} />)}</View>{activePlayer!.groups.length < 3 && <Pressable disabled={selectedIds.length !== 3} style={[styles.addButton, selectedIds.length !== 3 && styles.disabled]} onPress={addGroup}><Text style={styles.addText}>Add as group {activePlayer!.groups.length + 1}</Text></Pressable>}{activePlayer!.groups.length > 0 && <Pressable style={styles.undoButton} onPress={undoLastGroup}><Text style={styles.undoText}>Undo last group</Text></Pressable>}{activePlayer!.groups.length === 3 && <Pressable style={styles.goldButton} onPress={commitSplit}><Text style={styles.goldText}>Commit strongest-to-weakest split</Text></Pressable>}{activePlayer!.groups.length === 0 && <Pressable style={styles.packButton} onPress={pack}><Text style={styles.packText}>Pack this deal</Text></Pressable>}{!!message && <Text style={styles.error}>{message}</Text>}</TurnPanel></ScrollView></SafeAreaView>;
}

function Choice({ selected, label, onPress }: { selected: boolean; label: string; onPress: () => void }) { return <Pressable accessibilityRole="button" onPress={onPress} style={[styles.choice, selected && styles.choiceSelected]}><Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text></Pressable>; }
function normalizeSeat(id: number, count: number) { return ((id % count) + count) % count; }
function nextSeatFrom(ids: number[], from: number) { return [...ids].sort((a, b) => a - b).find((id) => id > from) ?? [...ids].sort((a, b) => a - b)[0]; }
function formatChips(value: number) { return `${value.toLocaleString(undefined, { maximumFractionDigits: 2 })} chips`; }
function formatSigned(value: number) { return `${value >= 0 ? '+' : ''}${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`; }

const styles = StyleSheet.create({
  selfSeat: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  winningTypes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  winningType: { backgroundColor: '#F3E7CC', borderRadius: 8, padding: 6, gap: 4 },
  winningTypeLabel: { textAlign: 'center', color: '#263B32', fontSize: 12, fontWeight: '800' },
  safeArea: { flex: 1, backgroundColor: '#F4ECDD' }, darkSafe: { flex: 1, backgroundColor: '#17261F' },
  setupPage: { padding: 20, paddingBottom: 45 }, eyebrow: { color: '#D5A94E', fontSize: 10, fontWeight: '900', letterSpacing: 1.4, textAlign: 'center' }, setupTitle: { color: '#17261F', fontSize: 34, fontWeight: '900', textAlign: 'center', marginTop: 7 }, setupCopy: { color: '#425047', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8, marginBottom: 15 },
  label: { color: '#17261F', fontSize: 11, fontWeight: '900', marginTop: 14, marginBottom: 7, letterSpacing: 0.7 }, hint: { color: '#786C5E', fontSize: 11, lineHeight: 16, marginTop: 7 }, hintCenter: { color: '#786C5E', fontSize: 10, textAlign: 'center', marginTop: 9 },
  stepper: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#FFF8EA', borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: '#DCCFB9' }, stepButton: { width: 54, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E7DDC9' }, stepText: { fontSize: 25, fontWeight: '800', color: '#17261F' }, stepValue: { width: 58, textAlign: 'center', fontSize: 19, fontWeight: '900', color: '#17261F' },
  input: { minHeight: 48, backgroundColor: '#FFF8EA', borderWidth: 1, borderColor: '#DCCFB9', borderRadius: 12, paddingHorizontal: 13, color: '#17261F', fontSize: 15, marginBottom: 8 }, choiceRow: { flexDirection: 'row', gap: 9 }, choice: { flex: 1, minHeight: 48, backgroundColor: '#E7DDC9', borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' }, choiceSelected: { backgroundColor: '#F4DCA6', borderColor: '#D5A94E' }, choiceText: { color: '#603B16', fontWeight: '800' }, choiceTextSelected: { color: '#17261F' },
  goldButton: { minHeight: 52, backgroundColor: '#D5A94E', borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 14, paddingHorizontal: 18 }, goldText: { color: '#17261F', fontSize: 14, fontWeight: '900' },
  handoff: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }, nepali: { color: '#D5A94E', fontSize: 30, fontWeight: '900', textAlign: 'center', marginBottom: 18 }, handoffName: { color: '#FFF8EA', fontSize: 37, fontWeight: '900', textAlign: 'center', marginTop: 7 }, handoffCopy: { color: '#C8D3CC', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 9, maxWidth: 360 },
  arrangePage: { padding: 12, paddingBottom: 45 }, potBar: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#17261F', borderRadius: 14, padding: 13 }, potLabel: { color: '#C8D3CC', fontSize: 8, fontWeight: '800' }, potValue: { color: '#FFF8EA', fontSize: 12, fontWeight: '900', marginTop: 3 }, groupStrip: { gap: 8, paddingVertical: 13 }, stagedGroup: { backgroundColor: '#FFF8EA', borderRadius: 13, borderWidth: 1, borderColor: '#DCCFB9', padding: 8 }, groupIndex: { color: '#A93831', fontSize: 8, fontWeight: '900' }, tinyCards: { flexDirection: 'row', gap: 3, marginTop: 5 }, groupKind: { color: '#246B57', fontSize: 9, fontWeight: '900', textTransform: 'capitalize', marginTop: 5 }, handTitle: { color: '#17261F', fontSize: 15, fontWeight: '900', marginTop: 14, marginBottom: 10 }, handGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, paddingTop: 7 },
  addButton: { minHeight: 50, backgroundColor: '#246B57', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 15 }, addText: { color: '#FFF8EA', fontWeight: '900' }, undoButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 6 }, undoText: { color: '#A93831', fontWeight: '800' }, packButton: { minHeight: 48, backgroundColor: '#A93831', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 9 }, packText: { color: '#FFF8EA', fontWeight: '900' }, disabled: { opacity: 0.4 }, error: { color: '#A93831', fontSize: 12, fontWeight: '700', textAlign: 'center', marginTop: 10 },
  resultPage: { padding: 14, paddingBottom: 45 }, finalPage: { padding: 20, paddingBottom: 45 }, finalTitle: { color: '#FFF8EA', fontSize: 31, fontWeight: '900', textAlign: 'center', marginTop: 6 }, finalCopy: { color: '#C8D3CC', fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 7 }, roundWins: { flexDirection: 'row', gap: 7, marginTop: 18 }, roundWin: { flex: 1, backgroundColor: '#246B57', borderRadius: 12, padding: 10 }, roundNumber: { color: '#C8D3CC', fontSize: 7, fontWeight: '900' }, roundWinner: { color: '#FFF8EA', fontSize: 11, fontWeight: '900', marginTop: 4 }, results: { backgroundColor: '#FFF8EA', borderRadius: 15, overflow: 'hidden', marginTop: 10 }, playerResult: { borderTopWidth: 1, borderTopColor: '#E3D7C2', padding: 10 }, playerResultHead: { flexDirection: 'row', justifyContent: 'space-between' }, playerResultName: { color: '#17261F', fontSize: 12, fontWeight: '900' }, groupResultRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 8 }, resultGroup: { backgroundColor: '#F4ECDD', borderRadius: 9, padding: 6 }, packed: { color: '#A93831', fontSize: 10, marginTop: 5 }, quitButton: { minHeight: 49, borderWidth: 1, borderColor: '#D5A94E', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 9 }, quitText: { color: '#D5A94E', fontWeight: '900' },
  finalLedger: { backgroundColor: '#FFF8EA', borderRadius: 15, overflow: 'hidden', marginTop: 22 }, ledgerRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 14, borderTopWidth: 1, borderTopColor: '#E3D7C2' }, ledgerName: { color: '#17261F', fontWeight: '900' }, ledgerValue: { fontWeight: '900' }, positive: { color: '#246B57' }, negative: { color: '#A93831' },
});
