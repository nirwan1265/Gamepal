import { useComputerTimer } from '@/src/hooks/matchClock';
import { useAvatars } from '@/src/components/AvatarProfile';
import { DeckStage } from '@/src/components/DeckStage';
import { useDealer } from '@/src/components/DeckPrep';
import { callBreakPickup } from '@/src/games/deckPickup';
import { createFlashDeck } from '@/src/games/flash/engine';
import { GameSetup, SetupPlayers, SetupDifficulty, SetupField, setupStyles } from '@/src/components/GameSetup';
import { useGameMenu } from '@/src/components/useGameMenu';
import { soleLeader } from '@/src/arcade/progress';
import { useCompletedGame } from '@/src/arcade/ProgressProvider';
import { TableResult } from '@/src/components/TableResult';
import { PlayColumns, useWidePlay } from '@/src/components/PlayColumns';
import { TableAction } from '@/src/components/TableAction';
import { FeltChoices } from '@/src/components/FeltChoices';
import { ScoreTable } from '@/src/components/ScoreTable';
import { CardTransfer, measureAnchor, type CardAnchor } from '@/src/components/CardTransfer';
import type { CardDragPoint } from '@/src/components/CardDragGesture';
import { TrickFelt, TrickPile } from '@/src/components/CallBreakTricks';
import { handCardAnchor, type CardMotion } from '@/src/games/cardMotion';
import { describeTrickMotion, trickPileAnchor, type TrickMotion } from '@/src/games/callbreak/presentation';
import { contains } from '@/src/games/handLayout';
import { TableHand } from '@/src/components/TableHand';
import { CardTable } from '@/src/components/CardTable';
import { TableScenery } from '@/src/components/TableScenery';
import { HandOrderControls } from '@/src/components/HandOrderControls';
import { useHandOrder } from '@/src/hooks/useHandOrder';
import { ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlayingCard } from '@/src/components/PlayingCard';
import { callBreakTrickWinner, legalCallBreakCards, settleCallBreakMatch } from '@/src/games/callbreak/engine';

import {createCallBreakRound,playCallBreak,type Round,type Action} from '@/src/games/callbreak/table';
import {chooseCallBreakAction,observeCallBreak,type Difficulty} from '@/src/games/callbreak/computer';

type Playback = { before: Round; after: Round; motion: TrickMotion };
type Stage = 'play' | 'hold' | 'collect';
const DEALS_PER_MATCH = 5;
const amount = new Intl.NumberFormat(undefined, { maximumFractionDigits: 5 });
const signedAmount = new Intl.NumberFormat(undefined, { maximumFractionDigits: 5, signDisplay: 'exceptZero' });

function dealPointsCell(points: number) {
  return { value: `${points > 0 ? '+' : ''}${points.toFixed(1)}`, change: points };
}

export default function CallBreakScreen() {
  const { avatarForSeat } = useAvatars();
  const { wide } = useWidePlay();
  const [names, setNames] = useState(['Player 1', 'Player 2', 'Player 3', 'Player 4']);
  const [rateInput, setRateInput] = useState('0');
  const [chipsPerPoint, setChipsPerPoint] = useState(0);
  const [previousDeals, setPreviousDeals] = useState<NonNullable<Round['result']>[]>([]);
  const dealNumber = previousDeals.length + 1;
  const totals = previousDeals.at(-1)?.totals;
  const [dealing, setDealing] = useState(false);
  const finishDeal = useCallback(() => setDealing(false), []);
  const [round, setRound] = useState<Round>();
  const menu = useGameMenu(!!round);
  const dealerPrep = useDealer(createFlashDeck, menu.requestHome);
  const [message, setMessage] = useState<string>();
  const [draggingLegal, setDraggingLegal] = useState(false);
  const controls = useRef<ComponentRef<typeof ScrollView>>(null);

  const initialSolo = useInitialSolo();
  const { cue, hints } = useGameFeedback();
  const [solo,setSolo]=useState(initialSolo),[difficulty,setDifficulty]=useState<Difficulty>('easy');
  const [botError,setBotError]=useState(''),[retry,setRetry]=useState(0);
  const [playback, setPlayback] = useState<Playback>();
  const [stage, setStage] = useState<Stage>('play');
  const pending = useRef<Playback | null>(null);
  const lastAccepted = useRef<Round | null>(null);
  const anchors = useRef(new Map<string, CardAnchor>());
  useCompletedGame('call-break', solo, dealNumber === DEALS_PER_MATCH && round?.result ? {
    won: soleLeader(round.result.totals),
    change: chipsPerPoint > 0 ? settleCallBreakMatch(round.result.totals, chipsPerPoint).rows[0].chips : 0,
  } : undefined);
  const botTurn = !!round && !round.result && solo && round.current !== 0;
  const active = round?.players[round.current];
  const viewer = solo ? round?.players[0] : active;
  const handOrder = useHandOrder(viewer?.id, viewer?.hand);
  const legalIds = useMemo(() => new Set(round && active && round.phase === 'playing'
    ? legalCallBreakCards(active.hand, round.trick).map(card => card.id) : []), [round, active]);

  function anchor(key: string) {
    return (node: CardAnchor | null) => {
      if (node) anchors.current.set(key, node);
      else anchors.current.delete(key);
    };
  }

  const commit = useCallback((before: Round, after: Round) => {
    setRound(current => current === before ? after : current);
    setBotError('');
    setMessage(undefined);
  }, []);

  const finishPlayback = useCallback(() => {
    const accepted = pending.current;
    if (!accepted) return;
    pending.current = null;
    commit(accepted.before, accepted.after);
    setPlayback(undefined);
  }, [commit]);

  const onTransferComplete = useCallback((transfer: CardMotion) => {
    const accepted = pending.current;
    if (!accepted) return;
    if (transfer === accepted.motion.collect) finishPlayback();
    if (transfer === accepted.motion.play) {
      if (accepted.motion.collect) setStage('hold');
      else finishPlayback();
    }
  }, [finishPlayback]);

  useEffect(() => {
    if (!playback || stage !== 'hold') return;
    const timer = setTimeout(() => setStage('collect'), 390);
    return () => clearTimeout(timer);
  }, [playback, stage]);

  useFocusEffect(useCallback(() => () => finishPlayback(), [finishPlayback]));

  const accept = useCallback((before: Round, action: Action, fromHand: boolean, fromPoint?: CardDragPoint) => {
    if (pending.current || lastAccepted.current === before) return;
    const after = playCallBreak(before, action, totals);
    lastAccepted.current = before;
    cue('card');
    setMessage(undefined);
    if (action.type === 'bid') {
      commit(before, after);
      return;
    }
    const next = { before, after, motion: describeTrickMotion(before, after, fromHand, fromPoint) };
    pending.current = next;
    setStage('play');
    setPlayback(next);
  }, [commit, totals, cue]);

  const computerTimer = useComputerTimer(Boolean(botTurn) && !menu.paused);
  useFocusEffect(useCallback(() => {
    if (menu.paused || dealing || !round || !botTurn || playback || botError) return;
    const timer = computerTimer(() => {
      try { accept(round, chooseCallBreakAction(observeCallBreak(round), difficulty), false); }
      catch (error) { setBotError((error as Error).message); }
    }, 650);
    return () => clearTimeout(timer);
  }, [menu.paused, dealing, round, botTurn, playback, botError, difficulty, retry, accept]));

  function startDeal(dealer = Math.floor(Math.random() * 4), reset = true) {
    const rate = rateInput.trim().replace(',', '.') || '0';
    if (reset) {
      if (!/^(?:\d{1,6}(?:\.\d{0,2})?|\.\d{1,2})$/.test(rate)) {
        setMessage('Enter 0 to 999,999.99 chips per point, with up to two decimal places.');
        return;
      }
    }
    dealerPrep.prepare(pickup(), deck => {
      if (reset) {
        setChipsPerPoint(Number(rate));
        setPreviousDeals([]);
      } else if (round?.result) setPreviousDeals([...previousDeals, round.result]);
      setBotError('');
      cue('card');
      setDealing(true);
      setRound(createCallBreakRound(names.map((name,id)=>solo?(id===0?'You':avatarForSeat(id).label):(name.trim()||`Player ${id+1}`)),dealer,deck));
      handOrder.resetDeal();
      setMessage(undefined);
    });
  }


  function act(action: Action, fromPoint?: CardDragPoint) {
    if (!round || botTurn || playback) return;
    try { accept(round, action, true, fromPoint); }
    catch (error) { setMessage((error as Error).message); }
  }

  function nextDeal() {
    if (!round?.result) return;
    if (dealNumber === DEALS_PER_MATCH) { startDeal(); return; }
    startDeal((round.dealer + 1) % 4, false);
  }

  function pickup() {
    return round?.result && callBreakPickup(round);
  }

  function resetTable() {
    dealerPrep.keep(pickup());
    setRound(undefined);
  }

  if (!round && dealerPrep.screen) return dealerPrep.opening;
  if (!round) return <GameSetup title="Call Break" solo={solo} setSolo={setSolo}
    start="Random dealer, shuffle &amp; deal" onStart={() => startDeal()} error={message}>
    <SetupPlayers solo={solo} count={4} names={names} setNames={setNames} />
    {solo && <SetupDifficulty value={difficulty} onChange={setDifficulty} />}
    <SetupField decimal label="Play chips per point" value={rateInput} onChange={value => { setRateInput(value); setMessage(undefined); }} />
    <Text style={setupStyles.hint}>Five deals with spades as trump. Set the rate to 0 for points only.</Text>
  </GameSetup>;


  let resultOverlay;
  if (round.result) {
    const matchDone = dealNumber === DEALS_PER_MATCH;
    const { totals: resultTotals, points } = round.result;
    const matchDeals = matchDone ? [...previousDeals, round.result] : undefined;
    const settlement = matchDone && chipsPerPoint > 0 ? settleCallBreakMatch(resultTotals, chipsPerPoint) : undefined;
    const rate = amount.format(chipsPerPoint);
    const ranking = matchDone ? resultTotals : points;
    const highest = Math.max(...ranking);
    const leaders = round.players.filter(player => ranking[player.id] === highest);
    const leaderNames = leaders.map(player => player.name).join(' & ');
    const contest = matchDone ? 'match' : `deal ${dealNumber}`;
    const winnerTitle = leaders.length > 1 ? `${leaderNames} tie ${contest}`
      : solo && leaders[0].id === 0 ? `You win ${contest}!` : `${leaderNames} wins ${contest}!`;
    const lastTrick = round.history.at(-1);
    const lastWinner = lastTrick && callBreakTrickWinner(lastTrick);
    resultOverlay = <TableResult leave={matchDone ? menu.leave : menu.requestHome} castWinner={solo} summary={winnerTitle} pickup={nextDeal} winnerSeat={leaders.length === 1 ? leaders[0].id : undefined}>
      <ResultPanel title={winnerTitle}
        detail={lastWinner === undefined ? '' : `${round.players[lastWinner].name} took the final trick.`}
        score={`${highest.toFixed(1)} ${matchDone ? 'total points' : 'points this deal'}`}>
        {lastTrick && <View style={s.trickCards}>{lastTrick.map(entry => <PlayingCard key={entry.playerId}
          card={entry.card} compact highlighted={entry.playerId === lastWinner} />)}</View>}
      </ResultPanel>
      <ScoreTable title="Calls, tricks and scores"
        caption={settlement ? `Table average ${amount.format(settlement.average)} points · ${rate} play chips per point` : undefined}
        columns={['Call', 'Tricks', 'Change', 'Total', ...(settlement ? ['Play chips'] : [])]}
        rows={round.players.map(player => {
          const payout = settlement?.rows[player.id];
          return {
            id: player.id,
            name: player.name,
            status: ranking[player.id] === highest ? leaders.length === 1 ? 'Winner' : 'Tied first' : undefined,
            highlighted: ranking[player.id] === highest,
            cells: [
              { value: player.bid ?? '–' },
              { value: player.tricks },
              dealPointsCell(points[player.id]),
              { value: resultTotals[player.id].toFixed(1) },
              ...(payout ? [{ value: signedAmount.format(payout.chips), change: payout.chips }] : []),
            ],
            detail: payout ? `${signedAmount.format(payout.pointDifference)} pts vs average × ${rate} chips per point` : undefined,
          };
        })} />
      {matchDeals && <ScoreTable title="Points by deal"
        columns={[...matchDeals.map((_, index) => `Deal ${index + 1}`), 'Total']}
        rows={round.players.map(player => ({
          id: player.id,
          name: player.name,
          highlighted: resultTotals[player.id] === highest,
          cells: [
            ...matchDeals.map(deal => dealPointsCell(deal.points[player.id])),
            { value: resultTotals[player.id].toFixed(1) },
          ],
        }))} />}
      <Pressable accessibilityRole="button" style={s.gold} onPress={nextDeal}><Text style={s.goldText}>{matchDone ? 'New match' : 'Rotate dealer & deal again'}</Text></Pressable>
      {matchDone && <Pressable accessibilityRole="button" style={s.gold} onPress={resetTable}><Text style={s.goldText}>Back to setup</Text></Pressable>}
    </TableResult>;
  }

  const bidding = round.phase === 'bidding';
  const showHand = !round.result && !dealing;
  const turnReady = showHand && !botTurn && !playback;
  const lastTrick = round.history.at(-1);
  const lastWinner = lastTrick ? round.players[callBreakTrickWinner(lastTrick)].name : undefined;
  const trickCards = playback && stage !== 'play' ? playback.motion.cards : round.result && lastTrick ? lastTrick : round.trick;
  const receiver = playback?.motion.collect && stage !== 'play' ? playback.after.current : undefined;
  const transfer = stage === 'play' ? playback?.motion.play : stage === 'collect' ? playback?.motion.collect : undefined;
  const turnName = botTurn ? `${active!.name} · ${botError ? 'Paused' : bidding ? 'Calling…' : playback ? 'Playing…' : 'Thinking…'}`
    : solo ? 'Your turn' : `${active!.name}’s turn`;
  const instruction = receiver !== undefined ? `${round.players[receiver].name === 'You' ? 'You win' : `${round.players[receiver].name} wins`} the trick.`
    : turnReady ? bidding ? 'Call 1 to 8 tricks.' : 'Tap a legal card or drag it onto the felt.'
    : undefined;
  const ownTricks = <TrickPile seat={viewer!.id} compact={wide} count={viewer!.tricks} anchor={anchor(trickPileAnchor(viewer!.id))} receiving={receiver === viewer!.id} />;

  function canPlayCard(id: string) {
    return turnReady && !bidding && legalIds.has(id);
  }

  function playCard(id: string, fromPoint?: CardDragPoint) {
    if (canPlayCard(id)) act({ type: 'play', id }, fromPoint);
  }

  async function onFelt(point: CardDragPoint) {
    const [felt, scene] = await Promise.all([
      measureAnchor(anchors.current.get('play-felt')),
      measureAnchor(anchors.current.get('table')),
    ]);
    return contains(felt, point) && contains(scene, point);
  }

  return <DeckStage.Provider value={dealerPrep.stage}>
    <SafeAreaView style={s.safe} edges={['left', 'right', 'bottom']}>
    <Stack.Screen options={{ title: 'Call Break table' }} />
    {menu.dialog()}
    <TableScenery />
    <View ref={anchor('table')} collapsable={false} style={s.live}>
      <PlayColumns navigationTools={menu.tools} dealing={dealing} contentStyle={s.play} controlsRef={controls} locked={!!playback}
        menuLabel="Calls" menuHint="Review calls" controlsKey={`${dealNumber}:${round.phase}:${round.current}`}
        railStatus={!round.result ? message || botError || (!bidding ? turnName : undefined) : undefined}
        railStart={<>
          {ownTricks}
        </>} hand={
        <TableHand seat={viewer!.id} name={viewer!.name} active={turnReady} fullTargets
          reorder={showHand && turnReady ? {
            ids: handOrder.ordered.map(card => card.id), onOrder: handOrder.setOrder, onTap: playCard,
            dropTarget: bidding ? undefined : {
              accepts: canPlayCard, contains: onFelt, onDrop: playCard, onDragActive: setDraggingLegal,
            },
          } : undefined}
          empty="Hand hidden"
          trailing={!wide && ownTricks}>
          {showHand && handOrder.ordered.map(card => (
            <View key={card.id} ref={anchor(handCardAnchor(card.id))} collapsable={false}
              style={[hints && canPlayCard(card.id) && { transform: [{ translateY: -3 }], borderBottomWidth: 2, borderColor: '#eac475' }, playback?.motion.played.card.id === card.id && s.lifted]}>
              <PlayingCard card={card} dense short disabled={turnReady && !bidding && !legalIds.has(card.id)}
                onPress={canPlayCard(card.id) ? () => playCard(card.id) : undefined} />
            </View>
          ))}
        </TableHand>
      } board={
        <CardTable deal={dealing ? { cardsPerSeat: 13, firstSeat: (round.dealer + 1) % 4, onComplete: finishDeal } : undefined}
          fill viewer={viewer!.id} current={round.current}
          seats={round.players.map(player => ({
            id: player.id,
            name: player.name,
            cards: player.hand.length,
            status: player.bid === undefined ? 'No call yet' : `Call ${player.bid}`,
          }))}
          currentCardsRef={botTurn ? anchor('hand') : undefined}
          renderSeatExtra={seat => <TrickPile seat={seat.id} compact count={round.players[seat.id].tricks} anchor={anchor(trickPileAnchor(seat.id))}
            receiving={receiver === seat.id} />}>
          {bidding ? <FeltChoices title={`Deal ${dealNumber}/${DEALS_PER_MATCH} · ${turnReady ? 'Call 1 to 8 tricks' : turnName} · ♠ Trump`}>
            {turnReady ? Array.from({ length: 8 }, (_, index) => index + 1).map(value => (
              <TableAction key={value} rail numeric emphasized label={String(value)} onPress={() => act({ type: 'bid', value })} />
            )) : null}
          </FeltChoices>
            : <TrickFelt viewer={viewer!.id} incoming={stage === 'play' ? playback?.motion.played.playerId : undefined} trickNumber={round.trickNumber} cards={trickCards} names={round.players.map(player => player.name)}
              collecting={stage === 'collect' && Boolean(playback)} anchor={anchor} lastWinner={lastWinner}
              playArea={anchor('play-felt')} dropActive={turnReady && draggingLegal} />}
        </CardTable>
      }>
        {!round.result && <TurnPanel player={turnName} instruction={instruction}>
          <View style={s.calls}>{round.players.map(player => <View key={player.id} style={s.callSeat}>
            <Text style={s.callName}>{player.name}</Text>
            <Text style={s.callDetail}>{player.bid === undefined ? 'No call yet' : `Call ${player.bid}`}</Text>
            <Text style={s.callDetail}>{player.tricks} {player.tricks === 1 ? 'trick' : 'tricks'}</Text>
          </View>)}</View>
          {showHand && turnReady && <HandOrderControls {...handOrder} />}
          {!!message && <Text style={s.message}>{message}</Text>}
          {!!botError && botTurn && <>
            <Text style={s.message}>{botError}</Text>
            <Pressable style={s.gold} onPress={() => { setBotError(''); setRetry(n => n + 1); }}><Text style={s.goldText}>Retry computer turn</Text></Pressable>
          </>}
        </TurnPanel>}
      </PlayColumns>
      {transfer && <CardTransfer key={stage} transfer={transfer} anchors={anchors.current} onComplete={onTransferComplete} />}
    </View>
    {dealerPrep.screen ?? resultOverlay}
  </SafeAreaView></DeckStage.Provider>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#EEF2FF' },
  live: { flex: 1 },
  play: { paddingHorizontal: 9, paddingTop: 8, paddingBottom: 30 },
  gold: { minHeight: 50, backgroundColor: '#FFBA36', borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 12, paddingHorizontal: 18 },
  goldText: { color: '#211A54', fontSize: 14, fontWeight: '900' },
  trickCards: { flexDirection: 'row', justifyContent: 'center', gap: 7, marginTop: 9, flexWrap: 'wrap' },
  lifted: { opacity: 0 },
  calls: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  callSeat: { flex: 1, minWidth: 76, padding: 5, borderRadius: 7, backgroundColor: '#E7E6FF' },
  callName: { color: '#211A54', fontSize: 13, fontWeight: '800' },
  callDetail: { color: '#40466D', fontSize: 12, fontWeight: '600' },
  message: { color: '#8B3027', fontSize: 13, textAlign: 'center', marginTop: 8 },
});
