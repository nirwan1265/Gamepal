import { useCompletedGame } from '@/src/arcade/ProgressProvider';
import { TableResult, TableShowdown } from '@/src/components/TableResult';
import { PlayColumns, useWidePlay } from '@/src/components/PlayColumns';
import { FeltChoices } from '@/src/components/FeltChoices';
import { WagerDock } from '@/src/components/WagerDock';
import { TableAction } from '@/src/components/TableAction';
import { ScoreTable } from '@/src/components/ScoreTable';
import { sortCardsBySuit } from '@/src/games/cardOrder';
import { HandOrderControls } from '@/src/components/HandOrderControls';
import { useHandOrder } from '@/src/hooks/useHandOrder';
import { TableScenery } from '@/src/components/TableScenery';
import { TableHand } from '@/src/components/TableHand';
import { useTableDrag } from '@/src/components/useTableDrag';
import { CardTable } from '@/src/components/CardTable';
import { ResultDetails, ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FlashPeekCard } from '@/src/components/flash/FlashPeekCard';
import { PlayingCard } from '@/src/components/PlayingCard';
import { CardDragGesture, type CardDragPoint } from '@/src/components/CardDragGesture';
import type { CardAnchor } from '@/src/components/CardTransfer';
import { FLASH_CHIP_SIZE, FlashChip, FlashPot, FlashShowdown, type Wager } from '@/src/components/flash/FlashMotion';
import { flashHandLabels, legalBetRange, rankFlashHand, type FlashSequenceRule } from '@/src/games/flash/engine';

import {createFlashRound, playFlash, findSeat, sideShowOpponent, type FlashRound, type FlashAction} from '@/src/games/flash/table';
import {chooseFlashAction, observeFlash, type Difficulty} from '@/src/games/flash/computer';

type PrivateReview = { seats: number[]; opened: boolean };
type Playback = { before: FlashRound; after: FlashRound; wager: Wager };

export default function FlashPlayScreen() {
  const { wide, short } = useWidePlay();
  const [playerCount, setPlayerCount] = useState(4);
  const [names, setNames] = useState(Array.from({ length: 17 }, (_, index) => `Player ${index + 1}`));
  const [bootInput, setBootInput] = useState('10');
  const [sequenceRule, setSequenceRule] = useState<FlashSequenceRule>('a23-high');
  const [wallets, setWallets] = useState<number[]>([]);
  const [playedRound, setRound] = useState<FlashRound>();
  const [betInput, setBetInput] = useState('');
  const [message, setMessage] = useState<string>();
  const [sideReview, setSideReview] = useState<PrivateReview>();

  const initialSolo = useInitialSolo();
  const { cue } = useGameFeedback();
  const [solo,setSolo]=useState(initialSolo),[difficulty,setDifficulty]=useState<Difficulty>('easy');
  const [botError,setBotError]=useState(''),[retry,setRetry]=useState(0);
  const [dealing, setDealing] = useState<FlashRound>();
  const round = dealing ?? playedRound;
  const dealRef = useRef<FlashRound | null>(null);
  const [playback, setPlayback] = useState<Playback>();
  const [showing, setShowing] = useState(false);
  const activePlayback = useRef<Playback | null>(null);
  const lastAccepted = useRef<FlashRound | null>(null);
  const tableRef = useRef<CardAnchor>(null);
  const potRef = useRef<CardAnchor>(null);
  const { source: draggedAmount, position: dragPosition, move: moveChip, drop: dropChip, cancel: cancelChipDrag } =
    useTableDrag<number>(round, () => tableRef.current ?? undefined, potRef, FLASH_CHIP_SIZE);
  const moving = !!playback;
  useCompletedGame('flash', solo, round?.result && { won: round.winnerId === 0,
    change: round.result[0].change, wagered: round.result[0].contribution });
  const botTurn=!!round&&!round.result&&solo&&round.currentPlayer!==0;

  const finishDeal = useCallback(() => {
    if (!dealRef.current) return;
    setRound(dealRef.current);
    dealRef.current = null;
    setDealing(undefined);
  }, []);
  const commit = useCallback((before: FlashRound, after: FlashRound) => {
    if (after.result) setWallets(after.players.map(player => player.balance));
    const returningToSoloPlayer = solo && before.currentPlayer !== 0 && after.currentPlayer === 0 && !after.result;
    if (returningToSoloPlayer) {
      const range = legalBetRange(after.currentStake, after.players[0].status === 'seen', Number.POSITIVE_INFINITY);
      setBetInput(String(Math.ceil(range?.min ?? 0)));
    }
    setRound(current => current === before ? returningToSoloPlayer ? { ...after, turnReady: true } : after : current);
    setBotError('');
    setMessage(undefined);
  }, [solo]);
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
    cancelChipDrag();
    finishDeal();
    finishPlayback();
    setSideReview(previous => previous && { ...previous, opened: false });
  }, [cancelChipDrag, finishDeal, finishPlayback]));

  const accept = useCallback((before: FlashRound, action: FlashAction, release?: Wager['release']) => {
    if (dealRef.current || activePlayback.current || lastAccepted.current === before) return;
    const after = playFlash(before, action, sequenceRule);
    lastAccepted.current = before;
    cancelChipDrag();
    setMessage(undefined);
    if (action.type === 'bet' || action.type === 'show' || action.type === 'side-show') {
      Keyboard.dismiss();
      cue('chip');
      const wager = { name: before.players[before.currentPlayer].name, amount: after.pot - before.pot, showFee: action.type === 'show', sideShow: action.type === 'side-show', release };
      const pending = { before, after, wager };
      activePlayback.current = pending;
      setPlayback(pending);
    } else {
      cue('card');
      commit(before, after);
      if (action.type === 'see' && before.players[before.currentPlayer].status === 'blind' && (!solo || before.currentPlayer === 0)) {
        setBetInput(String(after.currentStake * 2));
      }
      if (action.type === 'answer-side-show' && action.accept && before.sideShow) {
        const seats = [before.sideShow.target, before.sideShow.requester].filter(id => !solo || id === 0);
        if (seats.length) setSideReview({ seats, opened: solo });
      }
    }
  }, [cancelChipDrag, commit, sequenceRule, cue, solo]);

  useFocusEffect(useCallback(()=>{
    if(!round||!botTurn||dealing||moving||botError||sideReview)return;
    const timer=setTimeout(()=>{try{
      accept(round, chooseFlashAction(observeFlash(round,sequenceRule),difficulty));
    }catch(e){setBotError((e as Error).message);}},650);
    return ()=>clearTimeout(timer);
  },[round,botTurn,difficulty,sequenceRule,retry,accept,dealing,moving,botError,sideReview]));

  const activePlayer = round?.players[round.currentPlayer];
  const viewer = solo ? round?.players[0] : activePlayer;
  const handOrder = useHandOrder(viewer?.id, viewer?.hand, true);
  const activePlayers = useMemo(() => round?.players.filter((player) => player.status === 'blind' || player.status === 'seen') ?? [], [round]);
  const betRange = round && activePlayer ? legalBetRange(round.currentStake, activePlayer.status === 'seen', Number.POSITIVE_INFINITY) : undefined;
  const betAmount = Number(betInput);
  const validBetAmount = !!betRange && Number.isInteger(betAmount) && betAmount >= betRange.min && betAmount <= betRange.max;

  function changeBetInput(value: string) {
    cancelChipDrag();
    setBetInput(value);
  }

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
    handOrder.resetDeal();
    setSideReview(undefined);
    setBotError('');
    setBetInput(boot.toString());
    setMessage(undefined);
  }

  function beginTurn() {
    if (!round || !activePlayer) return;
    const range = legalBetRange(round.currentStake, activePlayer.status === 'seen', Number.POSITIVE_INFINITY);
    setBetInput(String(Math.ceil(range?.min ?? 0)));
    setRound({ ...round, turnReady: true });
    setMessage(undefined);
  }

  function act(action:FlashAction, release?: Wager['release']){
    if (!round?.turnReady || botTurn || moving) return;
    try {
      accept(round, action, release);
    }
    catch(e) { setMessage((e as Error).message); }
  }
  function seeCard(id: string){act({type:'see', id});}
  function placeBet(){act({type:'bet',amount:betAmount});}
  async function releaseChip(point?: CardDragPoint) {
    const dropped = await dropChip(betAmount, point);
    if (!dropped) return;
    const { point: release, bounds } = dropped;
    act({ type: 'bet', amount: betAmount }, { xFraction: (release.x - bounds.x) / bounds.w, y: release.y - bounds.y });
  }
  function fold(){act({type:'fold'});}
  function requestShow(){act({type:'show'});}
  function answerSideShow(accepted: boolean) {
    if (!round?.sideShow || botTurn || moving || (!solo && !round.turnReady)) return;
    try { accept(round, { type: 'answer-side-show', accept: accepted }); }
    catch (error) { setMessage((error as Error).message); }
  }

  function startNextDeal() {
    if (!round) return;
    const eligibleIds = round.players.map((player) => player.id);
    const nextDealer = findSeat(eligibleIds, round.dealer);
    beginRound(true, nextDealer);
  }

  let showdownOverlay;
  if (showing && playback?.after.result) {
    const hands = playback.after.result.filter(row => row.status === 'blind' || row.status === 'seen');
    showdownOverlay = <TableShowdown>
        <FlashShowdown hands={hands} onComplete={finishPlayback}/>
        <Text style={styles.handoffText}>{formatChips(playback.after.pot)} in the pot</Text>
    </TableShowdown>;
  }

  if (!round) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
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

  let resultOverlay;
  if (round.result) {
    const winner = round.result.find(row => row.id === round.winnerId)!;
    const showdown = round.result.filter(row => row.status === 'blind' || row.status === 'seen').length === 2;
    resultOverlay = <TableResult winnerSeat={winner.id}>
        <ResultPanel title={solo && winner.id === 0 ? 'You win!' : `${winner.name} wins!`}
          detail={showdown ? `${winner.handLabel} · ${formatChips(round.pot)} pot. ${round.endReason ?? ''}` : `${round.endReason ?? ''} Pot ${formatChips(round.pot)}.`}
          score={`${formatSigned(winner.change)} chips this deal`}>
          {showdown && <View style={styles.cards}>{winner.hand.map(card => <PlayingCard key={card.id} card={card} compact />)}</View>}
        </ResultPanel>
        <ScoreTable title="Deal ledger" columns={['Wagered', 'Change', 'Total']} rows={round.result.map(row => ({
          id: row.id,
          name: row.name,
          status: row.id === round.winnerId ? 'Winner' : row.status === 'folded' ? 'Packed' : row.handLabel,
          highlighted: row.id === round.winnerId,
          cells: [
            { value: row.contribution.toLocaleString() },
            { value: formatSigned(row.change), change: row.change },
            { value: formatSigned(row.balance), change: row.balance },
          ],
        }))} />
        <ResultDetails label="All hands">
          {round.result.map(row => <View key={row.id} style={styles.resultHand}>
            <Text style={styles.resultHandTitle}>{row.name} · {row.handLabel}</Text>
            <View style={styles.resultCards}>{row.hand.map(card => <PlayingCard key={card.id} card={card} compact />)}</View>
          </View>)}
        </ResultDetails>
        <Pressable accessibilityRole="button" style={styles.goldButton} onPress={startNextDeal}><Text style={styles.goldButtonText}>Rotate dealer & deal again</Text></Pressable>
        <Pressable style={styles.linkButton} onPress={() => setRound(undefined)}><Text style={styles.linkText}>New table</Text></Pressable>
    </TableResult>;
  }

  const seat = viewer!;
  const request = round.sideShow;
  const lastSideShow = round.sideShowResult;
  const sideOpponent = sideShowOpponent(round);
  const sideNote = lastSideShow && (lastSideShow.loser === undefined
    ? `${round.players[lastSideShow.target].name} declined the side show`
    : `${round.players[lastSideShow.loser].name} packed after the side show`);
  const turnReady = !showdownOverlay && !round.result && !request && !sideReview && round.turnReady && !botTurn;
  const handVisible = (turnReady || botTurn) && !request && !sideReview && !round.result;
  const revealedIds = seat.revealed ?? (seat.status === 'seen' ? seat.hand.map(card => card.id) : []);
  const allRevealed = handVisible && revealedIds.length === seat.hand.length;
  const seated = seat.status !== 'folded' && seat.status !== 'out';
  const showChip = turnReady && seated && !!betRange;
  const canDragChip = showChip && validBetAmount && !moving;
  const turnName = request ? `${round.players[request.target].name} · Side show`
    : botTurn ? `${activePlayer?.name} · ${botError ? 'Paused' : moving ? 'Playing…' : 'Thinking…'}`
    : !turnReady && !solo ? `Pass the phone to ${seat.name}` : solo ? 'Your turn' : `${seat.name}’s turn`;

  const opponent = activePlayers.length === 2 ? activePlayers.find((player) => player.id !== activePlayer?.id) : undefined;
  const showCost = activePlayer ? round.currentStake * (activePlayer.status === 'seen' ? 2 : 1) : 0;
  const canRequestShow = !!activePlayer && activePlayers.length === 2 && !(activePlayer.status === 'seen' && opponent?.status === 'blind');
  const needsReveal = !turnReady && !botTurn && !request && !sideReview && !round.result && !showdownOverlay;
  const betMode = seat.status === 'blind' ? 'Blind bet' : 'Seen bet';
  const callAmount = Math.ceil(betRange?.min ?? 0);
  const betControls = turnReady && betRange && <WagerDock label="Bet amount" min={callAmount}
    max={Math.floor(betRange.max)} value={betInput} onChange={changeBetInput} disabled={moving}>
    <TableAction rail stretch danger label="Fold" hint="Pack / fold" disabled={moving} onPress={fold} />
    <TableAction rail stretch label="Call" amount={callAmount} hint={`Call ${formatChips(callAmount)}`}
      disabled={moving} onPress={() => act({ type: 'bet', amount: callAmount })} />
    <TableAction rail stretch emphasized label="Raise" amount={validBetAmount && betAmount > callAmount ? betAmount : undefined}
      hint="Put chips in" disabled={moving || !validBetAmount || betAmount <= callAmount} onPress={placeBet} />
  </WagerDock>;
  const showControl = activePlayers.length === 2 && <TableAction rail label={`Show · ${showCost}`}
    hint={canRequestShow ? `Pay ${formatChips(showCost)} for show` : 'Cannot show a blind player'}
    disabled={moving || !canRequestShow} onPress={requestShow} />;
  let sideOverlay;
  if (request && !botTurn) {
    const target = round.players[request.target];
    const requester = round.players[request.requester];
    sideOverlay = <TableShowdown label="Side show request">
      <ResultPanel title="Side show" detail={round.turnReady || solo
        ? `${requester.name} wants to compare hands with ${solo ? 'you' : target.name}.`
        : `Pass the phone to ${target.name} to answer.`}>
        {round.turnReady || solo ? <View style={styles.sideActions}>
          <TableAction rail label="Decline" onPress={() => answerSideShow(false)} />
          <TableAction rail label="Accept" emphasized onPress={() => answerSideShow(true)} />
        </View> : <TableAction rail label={`Continue as ${target.name}`} emphasized onPress={beginTurn} />}
      </ResultPanel>
    </TableShowdown>;
  } else if (sideReview && lastSideShow) {
    sideOverlay = <TableShowdown label="Private side show">
      <ResultPanel title="Private side show" detail={sideReview.opened ? sideNote ?? 'Comparison complete'
        : `Pass the phone to ${round.players[sideReview.seats[0]].name} to see the comparison.`}>
        {sideReview.opened ? <>
          <View style={styles.sideActions}>
            {[lastSideShow.requester, lastSideShow.target].map(id => <View key={id} style={styles.sideHand}>
              <Text style={styles.handLabel}>{round.players[id].name}</Text>
              <View style={styles.cards}>{round.players[id].hand.map(card => <PlayingCard key={card.id} card={card} mini />)}</View>
            </View>)}
          </View>
          <TableAction rail label="Hide cards & continue" emphasized onPress={() => {
            const seats = sideReview.seats.slice(1);
            setSideReview(seats.length ? { seats, opened: false } : undefined);
          }} />
        </> : <TableAction rail label="View comparison" emphasized onPress={() => setSideReview({ ...sideReview, opened: true })} />}
      </ResultPanel>
    </TableShowdown>;
  }
  const wagerChip = showChip && <CardDragGesture enabled={canDragChip} onTap={placeBet}
    onDrag={point => { if (!activePlayback.current) moveChip(betAmount, point); }} onEnd={point => void releaseChip(point)}>
    <Pressable accessibilityRole="button" accessibilityLabel={validBetAmount ? `Bet ${formatChips(betAmount)}` : 'Set a valid bet'}
      disabled={!canDragChip} onPress={placeBet} testID="flash-bet-chip"
      style={[styles.betChip, wide && styles.railBetChip, !canDragChip && styles.disabled]}>
      <View pointerEvents="none" style={draggedAmount !== undefined && styles.chipLifted}><FlashChip /></View>
      <Text style={styles.betChipText}>{validBetAmount ? wide ? String(betAmount) : formatChips(betAmount) : 'Set bet'}</Text>
      {!wide && validBetAmount && <Text style={styles.betChipHint}>Drag to pot</Text>}
    </Pressable>
  </CardDragGesture>;

  return <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
    <Stack.Screen options={{ title: 'Flash table' }} />
    <TableScenery />
    <View ref={tableRef} collapsable={false} style={styles.live}>
      <PlayColumns cardTable dealing={!!dealing} contentStyle={styles.tablePage} locked={moving} railWidth={128}
        controlsKey={`${round.currentPlayer}:${round.turnReady}:${moving}`}
        railStatus={!round.result ? message || botError || (botTurn && !request ? turnName : undefined) : undefined}
        railStart={wagerChip} wagerPanel={betControls} hand={
        <TableHand seat={seat.id} name={seat.name} active={turnReady} empty="Packed"
          trailing={!wide && wagerChip}
          reorder={turnReady && !moving ? { ids: handOrder.ordered.map(card => card.id), onOrder: handOrder.setOrder,
            onTap: id => { if (!revealedIds.includes(id)) seeCard(id); },
          } : undefined}>
          {seated && handOrder.ordered.map((card, index) => {
            const visible = handVisible && revealedIds.includes(card.id);
            return <FlashPeekCard key={card.id} card={visible ? card : undefined} position={index + 1}
              onPeek={turnReady && !moving && !visible ? () => seeCard(card.id) : undefined} />;
          })}
        </TableHand>
      } board={
        <CardTable deal={dealing && { cardsPerSeat: 3, firstSeat: dealing.currentPlayer, onComplete: finishDeal }}
          fill viewer={seat.id} current={round.winnerId ?? round.currentPlayer}
          seats={round.players.map(player => ({
            id: player.id,
            name: player.name,
            status: player.status === 'folded' ? 'Packed' : player.status === 'out' ? 'Sitting out' : player.status,
            cards: player.status === 'folded' || player.status === 'out' ? 0 : player.hand.length,
          }))}>
          <FlashPot amount={round.pot} stake={round.currentStake} wager={showing ? undefined : playback?.wager} onPaid={onPaid}
            potRef={potRef} compact={short} dropActive={draggedAmount !== undefined && canDragChip} />
          {needsReveal && <FeltChoices title={turnName}><TableAction rail label="Begin my turn" emphasized onPress={beginTurn} /></FeltChoices>}
          {turnReady && <View style={styles.betInfo}>
            <Text style={styles.betCaption}>{betRange ? betMode : 'No legal bet'}</Text>
            {showControl}
            {sideOpponent && <TableAction rail label={`Side show · ${round.currentStake * 2}`} hint="Request side show"
              disabled={moving} onPress={() => act({ type: 'side-show' })} />}
            {!betRange && <TableAction rail danger label="Fold" hint="Pack / fold" disabled={moving} onPress={fold} />}
          </View>}
          {!wide && betControls}
          {!!sideNote && !round.result && !moving && <Text accessibilityLiveRegion="polite" style={styles.sideNote}>{sideNote}</Text>}
        </CardTable>
      }>
        {!showdownOverlay && !round.result && !sideOverlay && <TurnPanel player={turnName}>
          <View style={styles.handArea}>
            <Text style={styles.handLabel}>
              {!seated ? 'You packed' : allRevealed ? flashHandLabels[rankFlashHand(seat.hand, sequenceRule).category]
                : turnReady ? 'Tap a card to reveal it' : 'Your hand · face down'}
            </Text>
          </View>
          {turnReady && allRevealed && <HandOrderControls disabled={moving}
            resetSuit={() => handOrder.setOrder(sortCardsBySuit(seat.hand).map(card => card.id))} />}
          {turnReady ? <>
            <Text style={styles.betTitle}>{seat.status === 'blind' ? 'Blind bet · 1× to 2× stake' : 'Seen bet · 2× to 4× stake'}</Text>
            {!!message && <Text style={styles.message}>{message}</Text>}
            {sideOpponent && <Pressable accessibilityRole="button" disabled={moving}
              style={[styles.showButton, moving && styles.disabled]} onPress={() => act({ type: 'side-show' })}>
              <Text style={styles.showButtonText}>Side show with {sideOpponent.name} · {formatChips(round.currentStake * 2)}</Text>
            </Pressable>}
          </> : botTurn ? <>
            {!!botError && <><Text style={styles.error}>{botError}</Text>
              <Pressable style={styles.goldButton} onPress={() => { setBotError(''); setRetry(n => n + 1); }}><Text style={styles.goldButtonText}>Retry computer turn</Text></Pressable></>}
            <Pressable disabled={moving} style={[styles.foldButton, moving && styles.disabled]} onPress={() => setRound(undefined)}>
              <Text style={styles.foldButtonText}>End practice · reset table</Text>
            </Pressable>
          </> : null}
        </TurnPanel>}
        <View style={styles.tableHeader}>
          <Stat label="Your ledger" value={formatSigned(seat.balance)} />
          <Stat label="Deal wager" value={formatChips(seat.contribution)} />
        </View>
      </PlayColumns>
      {canDragChip && draggedAmount !== undefined && <Animated.View pointerEvents="none" accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants" testID="flash-chip-preview"
        style={[styles.chipPreview, { transform: dragPosition.getTranslateTransform() }]}>
        <FlashChip />
      </Animated.View>}
    </View>
    {resultOverlay}
    {showdownOverlay}
    {sideOverlay}
  </SafeAreaView>;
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
  safeArea: { flex: 1, backgroundColor: '#EEF2FF' },
  live: { flex: 1 },
  setupPage: { padding: 20, paddingBottom: 48 },
  eyebrow: { color: '#FFBA36', fontSize: 11, fontWeight: '900', letterSpacing: 1.4, textAlign: 'center' },
  setupTitle: { color: '#211A54', fontSize: 34, fontWeight: '900', textAlign: 'center', marginTop: 7 },
  setupText: { color: '#44476B', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8, marginBottom: 18 },
  label: { color: '#211A54', fontSize: 12, fontWeight: '900', marginTop: 14, marginBottom: 7, textTransform: 'uppercase', letterSpacing: 0.6 },
  hint: { color: '#55577A', fontSize: 11, lineHeight: 16, marginTop: 7 },
  stepper: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#FFF8EA', borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: '#C7CCEE' },
  stepButton: { width: 54, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: '#DADFFC' },
  stepText: { color: '#211A54', fontSize: 25, fontWeight: '800' },
  stepValue: { color: '#211A54', width: 58, textAlign: 'center', fontSize: 19, fontWeight: '900' },
  inputRow: { flexDirection: 'row', gap: 10 }, inputHalf: { flex: 1 },
  input: { minHeight: 48, backgroundColor: '#FFF8EA', borderWidth: 1, borderColor: '#C7CCEE', borderRadius: 12, paddingHorizontal: 13, color: '#211A54', fontSize: 15, marginBottom: 8 },
  choiceRow: { flexDirection: 'row', gap: 9 },
  choice: { flex: 1, minHeight: 48, backgroundColor: '#DADFFC', borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  choiceSelected: { backgroundColor: '#FFDC7A', borderColor: '#FFBA36' }, choiceText: { color: '#392764', fontWeight: '800' }, choiceTextSelected: { color: '#211A54' },
  goldButton: { minHeight: 52, backgroundColor: '#FFBA36', borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 16, paddingHorizontal: 15 },
  goldButtonText: { color: '#211A54', fontSize: 15, fontWeight: '900' },
  playMoney: { color: '#55577A', fontSize: 10, textAlign: 'center', marginTop: 10 },
  error: { color: '#B51C50', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 10, fontWeight: '700' },
  handoffText: { color: '#D7DAFF', fontSize: 15, lineHeight: 23, maxWidth: 360, textAlign: 'center', marginTop: 10 },
  tablePage: { padding: 4, paddingBottom: 16, gap: 10, width: '100%', maxWidth: 720, alignSelf: 'center' },
  tableHeader: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  stat: { flexGrow: 1, minWidth: '23%', backgroundColor: '#211A54', borderRadius: 12, padding: 10 }, statLabel: { color: '#D7DAFF', fontSize: 12, fontWeight: '800', textTransform: 'uppercase' }, statValue: { color: '#FFF8EA', fontSize: 16, fontWeight: '900', marginTop: 3 },
  handArea: { backgroundColor: '#1C5546', borderRadius: 14, padding: 10, alignItems: 'center' }, handLabel: { color: '#FFF8EA', fontSize: 12, fontWeight: '900', marginBottom: 9 }, cards: { flexDirection: 'row', gap: 9 },
  betTitle: { color: '#211A54', fontSize: 17, fontWeight: '900' },
  betChip: { minHeight: 52, minWidth: 74, paddingHorizontal: 6, paddingVertical: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1C5546', borderRadius: 9 },
  railBetChip: { minHeight: 44, minWidth: 58, flexDirection: 'row', gap: 4, borderWidth: 1, borderColor: '#B29164' },
  betChipText: { color: '#FFF4D4', fontSize: 14, fontWeight: '900' },
  betChipHint: { color: '#E3F2EB', fontSize: 12, fontWeight: '700' },
  chipLifted: { opacity: 0 },
  chipPreview: { position: 'absolute', top: 0, left: 0, zIndex: 21 },
  betInfo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 4 },
  betCaption: { fontWeight: '800', color: '#FFF2B9', backgroundColor: '#15142AF2', borderRadius: 10, overflow: 'hidden', padding: 6 },
  message: { color: '#392764', fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 9 },
  sideActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  sideHand: { alignItems: 'center', gap: 2 },
  sideNote: { marginTop: 4, color: '#FFF4D4', fontSize: 13, fontWeight: '800', textAlign: 'center' },
  showButton: { minHeight: 48, backgroundColor: '#4148B4', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 10 }, showButtonText: { color: '#FFF8EA', fontWeight: '900' },
  foldButton: { minHeight: 48, backgroundColor: '#B51C50', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 9 }, foldButtonText: { color: '#FFF8EA', fontWeight: '900' }, disabled: { opacity: 0.4 },
  resultHand: { gap: 6, padding: 9, borderRadius: 9, backgroundColor: '#FFF8EA' },
  resultHandTitle: { color: '#211A54', fontWeight: '800' },
  resultCards: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },

  linkButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 }, linkText: { color: '#FFBA36', fontWeight: '900' },
});
