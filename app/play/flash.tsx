import { ResultDetails, ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlayingCard } from '@/src/components/PlayingCard';
import { CardDealMotion } from '@/src/components/CardDealMotion';
import { FlashPot, FlashShowdown, type Wager } from '@/src/components/flash/FlashMotion';
import { flashHandLabels, legalBetRange, rankFlashHand, type FlashSequenceRule } from '@/src/games/flash/engine';

import {createFlashRound, playFlash, findSeat, type FlashRound, type FlashAction} from '@/src/games/flash/table';
import {chooseFlashAction, observeFlash, type Difficulty} from '@/src/games/flash/computer';

type Playback = { before: FlashRound; after: FlashRound; wager: Wager };

export default function FlashPlayScreen() {
  const [playerCount, setPlayerCount] = useState(4);
  const [names, setNames] = useState(Array.from({ length: 17 }, (_, index) => `Player ${index + 1}`));
  const [bootInput, setBootInput] = useState('10');
  const [sequenceRule, setSequenceRule] = useState<FlashSequenceRule>('a23-high');
  const [wallets, setWallets] = useState<number[]>([]);
  const [round, setRound] = useState<FlashRound>();
  const [betInput, setBetInput] = useState('');
  const [message, setMessage] = useState<string>();

  const initialSolo = useInitialSolo();
  const { cue } = useGameFeedback();
  const [solo,setSolo]=useState(initialSolo),[difficulty,setDifficulty]=useState<Difficulty>('easy');
  const [botError,setBotError]=useState(''),[retry,setRetry]=useState(0);
  const [dealing, setDealing] = useState<FlashRound>();
  const dealRef = useRef<FlashRound | null>(null);
  const [playback, setPlayback] = useState<Playback>();
  const [showing, setShowing] = useState(false);
  const activePlayback = useRef<Playback | null>(null);
  const lastAccepted = useRef<FlashRound | null>(null);
  const moving = !!playback;
  const botTurn=!!round&&!round.result&&solo&&round.currentPlayer!==0;

  const finishDeal = useCallback(() => {
    if (!dealRef.current) return;
    setRound(dealRef.current);
    dealRef.current = null;
    setDealing(undefined);
  }, []);
  const commit = useCallback((before: FlashRound, after: FlashRound) => {
    if (after.result) setWallets(after.players.map(player => player.balance));
    setRound(current => current === before ? after : current);
    setBotError('');
    setMessage(undefined);
  }, []);
  const finishPlayback = useCallback(() => {
    const pending = activePlayback.current;
    if (!pending) return;
    activePlayback.current = null;
    commit(pending.before, pending.after);
    setPlayback(undefined);
    setShowing(false);
  }, [commit]);
  const onPaid = useCallback((wager: Wager) => {
    if (activePlayback.current?.wager !== wager) return;
    if (wager.showFee) setShowing(true);
    else finishPlayback();
  }, [finishPlayback]);

  // Preserve an accepted action if the screen stays mounted when it loses focus.
  useFocusEffect(useCallback(() => () => {
    finishDeal();
    finishPlayback();
  }, [finishDeal, finishPlayback]));

  const accept = useCallback((before: FlashRound, action: FlashAction) => {
    if (dealRef.current || activePlayback.current || lastAccepted.current === before) return;
    const after = playFlash(before, action, sequenceRule);
    lastAccepted.current = before;
    setMessage(undefined);
    if (action.type === 'bet' || action.type === 'show') {
      Keyboard.dismiss();
      cue('chip');
      const wager = { name: before.players[before.currentPlayer].name, amount: after.pot - before.pot, showFee: action.type === 'show' };
      const pending = { before, after, wager };
      activePlayback.current = pending;
      setPlayback(pending);
    } else {
      cue('card');
      commit(before, after);
      setBetInput(action.type === 'see' ? (after.currentStake * 2).toString() : '');
    }
  }, [commit, sequenceRule, cue]);

  useFocusEffect(useCallback(()=>{
    if(!round||!botTurn||dealing||moving||botError)return;
    const timer=setTimeout(()=>{try{
      accept(round, chooseFlashAction(observeFlash(round,sequenceRule),difficulty));
    }catch(e){setBotError((e as Error).message);}},650);
    return ()=>clearTimeout(timer);
  },[round,botTurn,difficulty,sequenceRule,retry,accept,dealing,moving,botError]));

  const activePlayer = round?.players[round.currentPlayer];
  const activePlayers = useMemo(() => round?.players.filter((player) => player.status === 'blind' || player.status === 'seen') ?? [], [round]);
  const betRange = round && activePlayer ? legalBetRange(round.currentStake, activePlayer.status === 'seen', Number.POSITIVE_INFINITY) : undefined;

  function changePlayerCount(next: number) {
    setPlayerCount(Math.min(17, Math.max(2, next)));
  }

  function beginRound(preserveWallets = false, requestedDealer = playerCount - 1) {
    if (dealRef.current || activePlayback.current) return;
    const boot = Math.max(1, Math.floor(Number(bootInput) || 10));
    if(!Number.isSafeInteger(boot)){setMessage('Choose a finite whole-number boot.');return;}
    const balances = preserveWallets ? wallets.slice(0, playerCount) : Array.from({ length: playerCount }, () => 0);
    if (!preserveWallets) setWallets(balances);
    const seats = Array.from({ length: playerCount }, (_, i) => solo
      ? i === 0 ? 'You' : `Computer ${i}`
      : names[i].trim() || `Player ${i + 1}`);
    const next = createFlashRound(seats, boot, balances, requestedDealer);
    cue('card');
    dealRef.current = next;
    setDealing(next);
    setBotError('');
    setBetInput(boot.toString());
    setMessage(undefined);
  }

  function beginTurn() {
    if (!round || !activePlayer) return;
    const range = legalBetRange(round.currentStake, activePlayer.status === 'seen', Number.POSITIVE_INFINITY);
    setBetInput((range?.min ?? 0).toString());
    setRound({ ...round, turnReady: true });
    setMessage(undefined);
  }

  function act(action:FlashAction){
    if (!round?.turnReady || botTurn || moving) return;
    try { accept(round, action); }
    catch(e) { setMessage((e as Error).message); }
  }
  function seeCards(){act({type:'see'});}
  function placeBet(){act({type:'bet',amount:Math.floor(Number(betInput))});}
  function fold(){act({type:'fold'});}
  function requestShow(){act({type:'show'});}

  function startNextDeal() {
    if (!round) return;
    const eligibleIds = round.players.map((player) => player.id);
    const nextDealer = findSeat(eligibleIds, round.dealer);
    beginRound(true, nextDealer);
  }

  if (dealing) {
    return <SafeAreaView style={styles.resultSafeArea} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Flash table' }}/>
      <ScrollView contentContainerStyle={styles.motionPage}>
        <CardDealMotion names={dealing.players.map(player => player.name)} cardsPerSeat={3}
          firstSeat={dealing.currentPlayer} onComplete={finishDeal}/>
      </ScrollView>
    </SafeAreaView>;
  }

  if (showing && playback?.after.result) {
    const hands = playback.after.result.filter(row => row.status === 'blind' || row.status === 'seen');
    return <SafeAreaView style={styles.resultSafeArea} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Flash showdown' }}/>
      <ScrollView contentContainerStyle={styles.motionPage}>
        <FlashShowdown hands={hands} onComplete={finishPlayback}/>
        <Text style={styles.handoffText}>{formatChips(playback.after.pot)} in the pot</Text>
      </ScrollView>
    </SafeAreaView>;
  }

  if (!round) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Flash table' }} />
        <ScrollView contentContainerStyle={styles.setupPage}>
          <Text style={styles.eyebrow}>FLASH · THREE PATTI</Text>
          <Text style={styles.setupTitle}>{solo?'Solo Flash':'Deal a local table'}</Text>
          <View style={styles.choiceRow}><Choice selected={solo} label="Solo" onPress={()=>setSolo(true)}/><Choice selected={!solo} label="Local friends" onPress={()=>setSolo(false)}/></View>
          {solo&&<><Text style={styles.label}>Computer difficulty</Text><View style={styles.choiceRow}>{(['easy','medium','hard'] as Difficulty[]).map(level=><Choice key={level} selected={difficulty===level} label={level} onPress={()=>setDifficulty(level)}/>)}</View><Text style={styles.hint}>You and 1–16 computers. Easy is casual; Medium uses hand strength; Hard estimates winning chances. Blind computers cannot see even their own cards.</Text></>}
          <Text style={styles.setupText}>Three cards each. Stay blind for cheaper bets, look and pay double, or pack.</Text>

          <Text style={styles.label}>Players</Text>
          <View style={styles.stepper}><Pressable accessibilityLabel="Remove player" style={styles.stepButton} onPress={() => changePlayerCount(playerCount - 1)}><Text style={styles.stepText}>−</Text></Pressable><Text style={styles.stepValue}>{playerCount}</Text><Pressable accessibilityLabel="Add player" style={styles.stepButton} onPress={() => changePlayerCount(playerCount + 1)}><Text style={styles.stepText}>+</Text></Pressable></View>
          <Text style={styles.hint}>2–17 players fit in one 52-card deck. Three to six is the comfortable table size.</Text>

          <Text style={styles.label}>Boot / ante</Text><TextInput value={bootInput} onChangeText={setBootInput} keyboardType="number-pad" style={styles.input} />

          <Text style={styles.label}>Best sequence</Text>
          <View style={styles.choiceRow}><Choice selected={sequenceRule === 'a23-high'} label="A-2-3" onPress={() => setSequenceRule('a23-high')} /><Choice selected={sequenceRule === 'akq-high'} label="A-K-Q" onPress={() => setSequenceRule('akq-high')} /></View>

          {!solo&&<Text style={styles.label}>Player names</Text>}
          {!solo&&names.slice(0, playerCount).map((name, index) => <TextInput key={index} value={name} onChangeText={(value) => setNames((current) => current.map((item, itemIndex) => itemIndex === index ? value : item))} style={styles.input} />)}
          {!!message && <Text style={styles.error}>{message}</Text>}
          <Pressable accessibilityRole="button" style={styles.goldButton} onPress={() => beginRound(false)}><Text style={styles.goldButtonText}>Pay boot & deal</Text></Pressable>
          <Text style={styles.playMoney}>The boot sets the chip value. The table keeps a zero-sum win/loss ledger—no deposits, wallets, or real-money value.</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (round.result) {
    const winner = round.result.find(row => row.id === round.winnerId)!;
    const showdown = round.result.filter(row => row.status === 'blind' || row.status === 'seen').length === 2;
    return (
      <SafeAreaView style={styles.resultSafeArea} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Flash result' }} />
        <ScrollView contentContainerStyle={styles.resultPage}>
          <ResultPanel title={`${winner.name} wins!`}
            detail={showdown ? `${winner.handLabel} · ${formatChips(round.pot)} pot. ${round.endReason ?? ''}` : `${round.endReason ?? ''} Pot ${formatChips(round.pot)}.`}
            score={`${formatSigned(winner.change)} chips this deal`}>
            {showdown && <View style={styles.cards}>{winner.hand.map(card => <PlayingCard key={card.id} card={card} compact />)}</View>}
          </ResultPanel>
          <ResultDetails label="Deal ledger and hands">
          <View style={styles.resultTable}>
            {round.result.map((row) => <View key={row.id} style={[styles.resultRow, row.id === round.winnerId && styles.winnerRow]}><View style={styles.resultName}><Text style={styles.resultNameText}>{row.name}{row.id === round.winnerId ? ' · Winner' : ''}</Text><Text style={styles.resultMeta}>{row.handLabel} · wagered {formatChips(row.contribution)}</Text></View><View style={styles.miniCards}>{row.hand.map((card) => <PlayingCard key={card.id} card={card} compact />)}</View><View><Text style={[styles.change, row.change >= 0 ? styles.positive : styles.negative]}>{row.change >= 0 ? '+' : ''}{formatChips(row.change)}</Text><Text style={styles.balance}>{formatSigned(row.balance)} ledger</Text></View></View>)}
          </View>
          </ResultDetails>
          <Pressable accessibilityRole="button" style={styles.goldButton} onPress={startNextDeal}><Text style={styles.goldButtonText}>Rotate dealer & deal again</Text></Pressable>
          <Pressable style={styles.linkButton} onPress={() => setRound(undefined)}><Text style={styles.linkText}>New table</Text></Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const potTray = <FlashPot amount={round.pot} stake={round.currentStake} wager={playback?.wager} onPaid={onPaid}/>;

  if(botTurn)return <SafeAreaView style={styles.safeArea} edges={['bottom']}><Stack.Screen options={{title:'Flash · computer turn'}}/><View style={styles.handoffPage}>
    <Text accessibilityLiveRegion="polite" style={styles.handoffTitle}>{activePlayer?.name} · {botError ? 'Paused' : moving ? 'Playing…' : 'Thinking…'}</Text>
    <Text style={styles.handoffText}>{difficulty} · {activePlayer?.status}</Text>
    <View style={styles.cards}><PlayingCard faceDown/><PlayingCard faceDown/><PlayingCard faceDown/></View>
    <View style={styles.computerPot}>{potTray}</View>
    {!!botError&&<><Text style={styles.error}>{botError}</Text><Pressable style={styles.goldButton} onPress={()=>{setBotError('');setRetry(n=>n+1);}}><Text style={styles.goldButtonText}>Retry computer turn</Text></Pressable></>}
    <Pressable disabled={moving} style={[styles.goldButton, moving && styles.disabled]} onPress={()=>setRound(undefined)}><Text style={styles.goldButtonText}>End practice · reset table</Text></Pressable>
  </View></SafeAreaView>;

  if (!round.turnReady) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <Stack.Screen options={{ title: solo?'Your turn':`${activePlayer?.name}'s turn` }} />
        <View style={styles.handoffPage}><Text style={styles.winnerMark}>फ्लास</Text><Text style={styles.eyebrow}>{solo?'YOUR TURN':'PASS THE PHONE'}</Text><Text style={styles.handoffTitle}>{activePlayer?.name}</Text><Text style={styles.handoffText}>{solo?'Stay blind or look at your cards. Computers follow the same betting rules.':'Your cards and choices are private. Make sure nobody else can see the screen.'}</Text><Pressable accessibilityRole="button" style={styles.goldButton} onPress={beginTurn}><Text style={styles.goldButtonText}>Begin my turn</Text></Pressable></View>
      </SafeAreaView>
    );
  }

  const opponent = activePlayers.length === 2 ? activePlayers.find((player) => player.id !== activePlayer?.id) : undefined;
  const showCost = activePlayer ? round.currentStake * (activePlayer.status === 'seen' ? 2 : 1) : 0;
  const canRequestShow = !!activePlayer && activePlayers.length === 2 && !(activePlayer.status === 'seen' && opponent?.status === 'blind');

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Flash table' }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.tablePage}>
        <TurnPanel player={solo ? 'Your turn' : `${activePlayer?.name}’s turn`}>
          {potTray}
          <Text style={styles.betTitle}>{activePlayer?.status === 'blind' ? 'Blind bet · 1× to 2× stake' : 'Seen bet · 2× to 4× stake'}</Text>
          {betRange ? <>
            <Text style={styles.betRange}>Bet {betRange.min.toLocaleString()}–{formatChips(betRange.max)}.</Text>
            <View style={styles.betInputRow}>
              <TextInput accessibilityLabel="Bet amount" editable={!moving} value={betInput} onChangeText={setBetInput} keyboardType="number-pad" style={[styles.input, styles.betInput]}/>
              <Pressable disabled={moving} style={styles.quickButton} onPress={() => setBetInput(betRange.min.toString())}><Text style={styles.quickText}>Min</Text></Pressable>
              <Pressable disabled={moving} style={styles.quickButton} onPress={() => setBetInput(betRange.max.toString())}><Text style={styles.quickText}>Max</Text></Pressable>
            </View>
            <Pressable accessibilityRole="button" disabled={moving} style={[styles.goldButton, styles.betButton, moving && styles.disabled]} onPress={placeBet}><Text style={styles.goldButtonText}>Put chips in</Text></Pressable>
          </> : <Text style={styles.error}>The bet range is unavailable. You can pack this hand.</Text>}
          {!!message && <Text style={styles.message}>{message}</Text>}
        <View style={styles.handArea}>
          <Text style={styles.handLabel}>{activePlayer?.status === 'blind' ? 'YOUR CARDS ARE BLIND' : flashHandLabels[rankFlashHand(activePlayer!.hand, sequenceRule).category].toUpperCase()}</Text>
          <View style={styles.cards}>{activePlayer?.hand.map((card) => <PlayingCard key={card.id} compact card={activePlayer.status === 'seen' ? card : undefined} faceDown={activePlayer.status === 'blind'} />)}</View>
          {activePlayer?.status === 'blind' && <Pressable accessibilityRole="button" disabled={moving} style={[styles.seeButton, moving && styles.disabled]} onPress={seeCards}><Text style={styles.seeButtonText}>Look at my cards</Text></Pressable>}
        </View>

          {activePlayers.length === 2 && <Pressable accessibilityRole="button" disabled={moving || !canRequestShow} style={[styles.showButton, (moving || !canRequestShow) && styles.disabled]} onPress={requestShow}><Text style={styles.showButtonText}>{activePlayer?.status === 'seen' && opponent?.status === 'blind' ? 'Cannot show a blind player' : `Pay ${formatChips(showCost)} for show`}</Text></Pressable>}
          <Pressable accessibilityRole="button" disabled={moving} style={[styles.foldButton, moving && styles.disabled]} onPress={fold}><Text style={styles.foldButtonText}>Pack / fold</Text></Pressable>
        </TurnPanel>
        <View style={styles.tableHeader}><Stat label="Your ledger" value={formatSigned(activePlayer?.balance ?? 0)} /><Stat label="Deal wager" value={formatChips(activePlayer?.contribution ?? 0)} /></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.playerStrip}>{round.players.map((player) => <View key={player.id} style={[styles.playerPill, player.id === activePlayer?.id && styles.currentPill, (player.status === 'folded' || player.status === 'out') && styles.inactivePill]}><Text style={styles.playerName}>{player.name}</Text><Text style={styles.playerStatus}>{player.status === 'folded' ? 'Packed' : player.status === 'out' ? 'Sitting out' : player.status}</Text></View>)}</ScrollView>

      </ScrollView>
    </SafeAreaView>
  );
}

function Choice({ selected, label, onPress }: { selected: boolean; label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={[styles.choice, selected && styles.choiceSelected]}><Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text></Pressable>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return <View style={styles.stat}><Text style={styles.statLabel}>{label}</Text><Text style={styles.statValue}>{value}</Text></View>;
}

function formatChips(amount: number): string {
  return `${amount.toLocaleString()} chips`;
}

function formatSigned(amount: number): string {
  return `${amount >= 0 ? '+' : ''}${amount.toLocaleString()}`;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4ECDD' },
  motionPage: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  computerPot: { width: '100%', maxWidth: 420, marginTop: 18 },
  setupPage: { padding: 20, paddingBottom: 48 },
  eyebrow: { color: '#D5A94E', fontSize: 11, fontWeight: '900', letterSpacing: 1.4, textAlign: 'center' },
  setupTitle: { color: '#17261F', fontSize: 34, fontWeight: '900', textAlign: 'center', marginTop: 7 },
  setupText: { color: '#425047', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8, marginBottom: 18 },
  label: { color: '#17261F', fontSize: 12, fontWeight: '900', marginTop: 14, marginBottom: 7, textTransform: 'uppercase', letterSpacing: 0.6 },
  hint: { color: '#786C5E', fontSize: 11, lineHeight: 16, marginTop: 7 },
  stepper: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#FFF8EA', borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: '#DCCFB9' },
  stepButton: { width: 54, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E7DDC9' },
  stepText: { color: '#17261F', fontSize: 25, fontWeight: '800' },
  stepValue: { color: '#17261F', width: 58, textAlign: 'center', fontSize: 19, fontWeight: '900' },
  inputRow: { flexDirection: 'row', gap: 10 }, inputHalf: { flex: 1 },
  input: { minHeight: 48, backgroundColor: '#FFF8EA', borderWidth: 1, borderColor: '#DCCFB9', borderRadius: 12, paddingHorizontal: 13, color: '#17261F', fontSize: 15, marginBottom: 8 },
  choiceRow: { flexDirection: 'row', gap: 9 },
  choice: { flex: 1, minHeight: 48, backgroundColor: '#E7DDC9', borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  choiceSelected: { backgroundColor: '#F4DCA6', borderColor: '#D5A94E' }, choiceText: { color: '#603B16', fontWeight: '800' }, choiceTextSelected: { color: '#17261F' },
  goldButton: { minHeight: 52, backgroundColor: '#D5A94E', borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 16, paddingHorizontal: 15 },
  goldButtonText: { color: '#17261F', fontSize: 15, fontWeight: '900' },
  playMoney: { color: '#786C5E', fontSize: 10, textAlign: 'center', marginTop: 10 },
  error: { color: '#A93831', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 10, fontWeight: '700' },
  handoffPage: { flex: 1, backgroundColor: '#17261F', alignItems: 'center', justifyContent: 'center', padding: 25 },
  winnerMark: { color: '#D5A94E', fontSize: 30, fontWeight: '900', textAlign: 'center', marginBottom: 20 },
  handoffTitle: { color: '#FFF8EA', fontSize: 37, fontWeight: '900', marginTop: 8, textAlign: 'center' },
  handoffText: { color: '#C8D3CC', fontSize: 15, lineHeight: 23, maxWidth: 360, textAlign: 'center', marginTop: 10 },
  tablePage: { padding: 12, paddingBottom: 45, gap: 10, width: '100%', maxWidth: 720, alignSelf: 'center' },
  tableHeader: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  stat: { flexGrow: 1, minWidth: '23%', backgroundColor: '#17261F', borderRadius: 12, padding: 10 }, statLabel: { color: '#C8D3CC', fontSize: 8, fontWeight: '800', textTransform: 'uppercase' }, statValue: { color: '#FFF8EA', fontSize: 13, fontWeight: '900', marginTop: 3 },
  playerStrip: { gap: 7, paddingVertical: 10 }, playerPill: { backgroundColor: '#FFF8EA', borderRadius: 10, borderWidth: 1, borderColor: '#DCCFB9', paddingHorizontal: 12, paddingVertical: 8, minWidth: 92 }, currentPill: { backgroundColor: '#F4DCA6', borderColor: '#D5A94E' }, inactivePill: { opacity: 0.45 }, playerName: { color: '#17261F', fontSize: 11, fontWeight: '900' }, playerStatus: { color: '#786C5E', fontSize: 8, textTransform: 'uppercase', marginTop: 2 },
  handArea: { backgroundColor: '#246B57', borderRadius: 14, padding: 10, alignItems: 'center' }, handLabel: { color: '#FFF8EA', fontSize: 11, fontWeight: '900', letterSpacing: 1, marginBottom: 6 }, cards: { flexDirection: 'row', gap: 9 },
  seeButton: { minHeight: 45, backgroundColor: '#FFF8EA', borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, marginTop: 8 }, seeButtonText: { color: '#17261F', fontWeight: '900' },
  betTitle: { color: '#17261F', fontSize: 17, fontWeight: '900' }, betRange: { color: '#603B16', fontSize: 12, marginTop: 5 },
  betButton: { marginTop: 0 },
  betInputRow: { flexDirection: 'row', gap: 7, alignItems: 'center', marginTop: 2 }, betInput: { flex: 1, marginBottom: 0 }, quickButton: { minHeight: 48, minWidth: 54, backgroundColor: '#E7DDC9', borderRadius: 11, alignItems: 'center', justifyContent: 'center' }, quickText: { color: '#603B16', fontWeight: '900', fontSize: 12 },
  message: { color: '#603B16', fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 9 },
  showButton: { minHeight: 48, backgroundColor: '#246B57', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 10 }, showButtonText: { color: '#FFF8EA', fontWeight: '900' },
  foldButton: { minHeight: 48, backgroundColor: '#A93831', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 9 }, foldButtonText: { color: '#FFF8EA', fontWeight: '900' }, disabled: { opacity: 0.4 },
  resultSafeArea: { flex: 1, backgroundColor: '#17261F' }, resultPage: { padding: 16, paddingBottom: 45 },
  resultTable: { backgroundColor: '#FFF8EA', borderRadius: 16, overflow: 'hidden' }, resultRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: '#E3D7C2', padding: 10 }, winnerRow: { backgroundColor: '#F4DCA6' }, resultName: { flex: 1 }, resultNameText: { color: '#17261F', fontSize: 11, fontWeight: '900' }, resultMeta: { color: '#786C5E', fontSize: 8, marginTop: 2 }, miniCards: { flexDirection: 'row', gap: 2, transform: [{ scale: 0.72 }], marginHorizontal: -18 }, change: { textAlign: 'right', fontSize: 11, fontWeight: '900' }, balance: { color: '#786C5E', textAlign: 'right', fontSize: 8, marginTop: 2 }, positive: { color: '#246B57' }, negative: { color: '#A93831' },
  linkButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 }, linkText: { color: '#D5A94E', fontWeight: '900' },
});
