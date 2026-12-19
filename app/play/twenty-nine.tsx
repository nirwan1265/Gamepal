import { useCompletedGame } from '@/src/arcade/ProgressProvider';
import { TableResult } from '@/src/components/TableResult';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PlayColumns, useWidePlay } from '@/src/components/PlayColumns';
import { FeltChoices } from '@/src/components/FeltChoices';
import { TableAction } from '@/src/components/TableAction';
import { ScoreTable } from '@/src/components/ScoreTable';
import { CardTransfer, measureAnchor, type CardAnchor } from '@/src/components/CardTransfer';
import type { CardDragPoint } from '@/src/components/CardDragGesture';
import { TrickFelt, TrickPile } from '@/src/components/CallBreakTricks';
import { PlayingCard, suitSymbols } from '@/src/components/PlayingCard';
import { TableHand } from '@/src/components/TableHand';
import { CardTable } from '@/src/components/CardTable';
import { TableScenery } from '@/src/components/TableScenery';
import { useHandOrder } from '@/src/hooks/useHandOrder';
import { ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { describeCardTrick, trickPileAnchor, type TrickMotion } from '@/src/games/callbreak/presentation';
import { handCardAnchor, type CardMotion } from '@/src/games/cardMotion';
import { contains } from '@/src/games/handLayout';
import { choose29, LEVELS_29, observe29, type Difficulty29 } from '@/src/games/twenty-nine/computer';
import {
  RULES_29, SUITS_29, canAsk29, canShowPair29, createRound29, legalCards29, play29, teamName, teamOf, visibleTrump,
  type Action29, type Round29, type Team,
} from '@/src/games/twenty-nine/engine';

type Playback = { before: Round29; after: Round29; motion: TrickMotion };
type Stage = 'play' | 'hold' | 'collect';

function Button({ label, press, selected, primary }: {
  label: string; press: () => void; selected?: boolean; primary?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={press}
    style={[styles.button, primary && styles.primary, selected && styles.selected]}>
    <Text style={[styles.buttonText, selected && styles.selectedText]}>{label}</Text>
  </Pressable>;
}

export default function TwentyNineScreen() {
  const { wide } = useWidePlay();
  const initialSolo = useInitialSolo();
  const [solo, setSolo] = useState(initialSolo);
  const [difficulty, setDifficulty] = useState<Difficulty29>('Medium');
  const [dealing, setDealing] = useState(false);
  const finishDeal = useCallback(() => setDealing(false), []);
  const [round, setRound] = useState<Round29>();
  const [deal, setDeal] = useState(1);
  const [ready, setReady] = useState(false);
  const [selectedBid, setSelectedBid] = useState<number>();
  const [dragging, setDragging] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [stage, setStage] = useState<Stage>('play');
  const [playback, setPlayback] = useState<Playback>();
  const [ending, setEnding] = useState(false);
  const pending = useRef<Playback | null>(null);
  const acceptedRound = useRef<Round29 | null>(null);
  const anchors = useRef(new Map<string, CardAnchor>());
  const controls = useRef<ComponentRef<typeof ScrollView>>(null);
  const { cue } = useGameFeedback();
  useCompletedGame('twenty-nine', solo, round?.result?.matchWinner === undefined ? undefined : { won: round.result.matchWinner === teamOf(0) });
  const bot = !!round && round.phase !== 'result' && solo && round.current !== 0;
  const viewer = round?.players[solo ? 0 : round.current];
  const handOrder = useHandOrder(viewer?.id, viewer?.hand);

  function anchor(key: string) {
    return (node: CardAnchor | null) => {
      if (node) anchors.current.set(key, node);
      else anchors.current.delete(key);
    };
  }

  const commit = useCallback((before: Round29, after: Round29) => {
    setRound(current => current === before ? after : current);
    setSelectedBid(undefined);
    if (before.current !== after.current) setReady(false);
  }, []);

  const finish = useCallback(() => {
    const accepted = pending.current;
    if (!accepted) return;
    pending.current = null;
    commit(accepted.before, accepted.after);
    setPlayback(undefined);
  }, [commit]);

  const transferred = useCallback((motion: CardMotion) => {
    const accepted = pending.current;
    if (motion === accepted?.motion.collect) finish();
    else if (motion === accepted?.motion.play) {
      if (accepted.motion.collect) setStage('hold');
      else finish();
    }
  }, [finish]);

  useEffect(() => {
    if (!playback || stage !== 'hold') return;
    const timer = setTimeout(() => setStage('collect'), 360);
    return () => clearTimeout(timer);
  }, [playback, stage]);
  useFocusEffect(useCallback(() => () => finish(), [finish]));

  const accept = useCallback((before: Round29, action: Action29, fromHand: boolean, point?: CardDragPoint) => {
    if (pending.current || acceptedRound.current === before) return;
    const after = play29(before, action);
    acceptedRound.current = before;
    cue('card');
    setProblem(undefined);
    if (action.type !== 'play') {
      if (action.type === 'trump') setDealing(true);
      commit(before, after);
      return;
    }
    const completed = after.history.length > before.history.length ? after.history.at(-1) : undefined;
    const motion = describeCardTrick(before.players.map(player => player.name), completed?.cards ?? after.trick,
      completed?.winner, fromHand, point);
    const next = { before, after, motion };
    pending.current = next;
    setStage('play');
    setPlayback(next);
  }, [commit, cue]);

  useFocusEffect(useCallback(() => {
    if (dealing || !round || !bot || playback || problem || ending) return;
    const timer = setTimeout(() => {
      try { accept(round, choose29(observe29(round), difficulty), false); }
      catch (error) { setProblem((error as Error).message); }
    }, 460);
    return () => clearTimeout(timer);
  }, [accept, bot, dealing, difficulty, ending, playback, problem, round]));

  function start(next?: Round29) {
    const names = solo ? ['You', 'Computer 1', 'Your partner', 'Computer 2'] : ['Player 1', 'Player 2', 'Player 3', 'Player 4'];
    setDealing(true);
    setRound(createRound29(names, next ? (next.dealer + 1) % 4 : Math.floor(Math.random() * 4), next?.scores));
    setDeal(current => next ? current + 1 : 1);
    setReady(false);
    setSelectedBid(undefined);
    setEnding(false);
    setProblem(undefined);
    handOrder.resetDeal();
    cue('card');
  }

  if (!round || !viewer) return <SafeAreaView style={styles.page} edges={['left', 'right', 'bottom']}>
    <Stack.Screen options={{ title: '29' }} />
    <ScrollView contentContainerStyle={styles.setup}>
      <Text accessibilityRole="header" style={styles.title}>29 · २९</Text>
      <Text style={styles.copy}>Four seats, two teams. Your partner sits across the table.</Text>
      <View style={styles.row}>
        <Button label="Solo" press={() => setSolo(true)} selected={solo} />
        <Button label="Local four players" press={() => setSolo(false)} selected={!solo} />
      </View>
      {solo && <>
        <Text style={styles.copy}>Computer difficulty</Text>
        <View style={styles.row}>
          {LEVELS_29.map(level => <Button key={level} label={level} press={() => setDifficulty(level)} selected={difficulty === level} />)}
        </View>
      </>}
      <Button label="Shuffle and deal" press={() => start()} primary />
    </ScrollView>
  </SafeAreaView>;

  const { contract, result } = round;
  const biddingTeam = contract && teamOf(contract.bidder);
  const signed = (number: number) => number > 0 ? `+${number}` : String(number);
  const matchTeam = result?.matchWinner;
  const winningTeam = matchTeam ?? (result && round.revealed && biddingTeam !== undefined
    ? result.change > 0 ? biddingTeam : 1 - biddingTeam : undefined);
  const resultOverlay = result && contract && biddingTeam !== undefined && <TableResult
    winnerSeat={round.players.find(player => teamOf(player.id) === winningTeam)?.id} celebrate={winningTeam !== undefined}>
      <ResultPanel title={matchTeam !== undefined ? `${teamName(matchTeam)} wins the match!`
        : !round.revealed ? 'Deal void' : result.change > 0 ? `${teamName(biddingTeam)} made the bid` : `${teamName(biddingTeam)} missed the bid`}
        detail={`${round.players[contract.bidder].name} bid ${contract.bid} · Target ${contract.target} · ${round.revealed && round.trump ? `Trump ${suitSymbols[round.trump]}` : 'Trump stayed hidden'}`} />
      <ScoreTable title="Team scores" nameColumn="Team" columns={['Card points', 'Change', 'Match score']}
        rows={([0, 1] as Team[]).map(team => ({
          id: team, name: teamName(team), status: round.players.filter(player => teamOf(player.id) === team).map(player => player.name).join(' & '),
          highlighted: team === matchTeam, cells: [{ value: round.points[team] },
            { value: signed(team === biddingTeam ? result.change : 0), change: team === biddingTeam ? result.change : 0 },
            { value: signed(round.scores[team]) }],
        }))} />
      <Button primary label={matchTeam === undefined ? 'Rotate dealer and deal' : 'New match'}
        press={() => matchTeam === undefined ? start(round) : setRound(undefined)} />
  </TableResult>;

  const active = round.players[round.current];
  const showHand = !result && (solo || ready);
  const turnReady = !bot && !playback && !ending && showHand;
  const inPlay = round.phase === 'play';
  const currentBid = (contract?.bid ?? RULES_29.minBid - 1) + 1;
  const bid = selectedBid ?? currentBid;
  const legal = new Set(turnReady ? legalCards29(round).map(card => card.id) : []);
  const knownSuit = showHand ? visibleTrump(round, viewer.id) : round.revealed ? round.trump : undefined;
  const trumpLabel = knownSuit ? `${round.revealed ? 'Trump' : 'Your hidden trump'} ${suitSymbols[knownSuit]} ${knownSuit}` : 'Trump hidden';
  const trickNo = round.history.length + 1;
  const lastTrick = round.history.at(-1);
  const winner = playback?.motion.collect && stage !== 'play' ? playback.after.current : undefined;
  const transfer = stage === 'play' ? playback?.motion.play : stage === 'collect' ? playback?.motion.collect : undefined;
  const call = round.lastCall;
  const description = !showHand ? 'Reveal only when the next player has the device.'
    : bot ? 'Thinking…' : round.phase === 'bid' ? 'Raise the bid or pass.' : round.phase === 'trump' ? 'Choose your hidden trump.'
    : round.askedBy === round.current ? 'Play a trump if you have one.' : 'Tap a legal card or drag it onto the felt.';
  const revealHand = () => { setReady(true); controls.current?.scrollTo({ y: 0, animated: false }); };
  const ownTricks = <TrickPile compact={wide} count={viewer.tricks} anchor={anchor(trickPileAnchor(viewer.id))} receiving={winner === viewer.id} />;

  function act(action: Action29, point?: CardDragPoint) {
    if (!turnReady || !round) return;
    try { accept(round, action, true, point); }
    catch (error) { setProblem((error as Error).message); }
  }

  function playCard(id: string, point?: CardDragPoint) {
    if (legal.has(id)) act({ type: 'play', id }, point);
  }

  async function onFelt(point: CardDragPoint) {
    const [felt, scene] = await Promise.all([
      measureAnchor(anchors.current.get('felt')), measureAnchor(anchors.current.get('table')),
    ]);
    return contains(felt, point) && contains(scene, point);
  }

  return <SafeAreaView style={styles.page} edges={['left', 'right', 'bottom']}>
    <Stack.Screen options={{ title: `29 · Deal ${deal}` }} />
    <TableScenery />
    <View ref={anchor('table')} collapsable={false} style={styles.live}>
      <PlayColumns cardTable dealing={dealing} contentStyle={styles.controls} controlsRef={controls} locked={!!playback || dragging}
        controlsKey={`${round.current}:${round.phase}:${ready}:${round.revealed}`}
        railStatus={result ? undefined : problem ?? (inPlay ? bot ? `${active.name} · Thinking` : !showHand ? `Pass to ${active.name}` : `${active.name} · ${trumpLabel}` : undefined)}
        railStart={<>
          {ownTricks}
          {!result && inPlay && !showHand && !playback && <TableAction rail label="Reveal" hint="Reveal my hand" emphasized onPress={revealHand} />}
          {turnReady && inPlay && canAsk29(round) && <TableAction rail label="Trump" hint="Ask for trump" onPress={() => act({ type: 'ask' })} />}
        </>} hand={
        <TableHand seat={viewer.id} name={viewer.name} active={turnReady} fullTargets
          reorder={turnReady ? {
            ids: handOrder.ordered.map(card => card.id), onOrder: handOrder.setOrder, onTap: playCard,
            dropTarget: inPlay ? { accepts: id => legal.has(id), contains: onFelt, onDrop: playCard, onDragActive: setDragging } : undefined,
          } : undefined}
          empty={showHand ? 'Waiting for the trick' : 'Hand hidden'}
          trailing={!wide && ownTricks}>
          {showHand && handOrder.ordered.map(card => <View key={card.id} ref={anchor(handCardAnchor(card.id))} collapsable={false}
            style={playback?.motion.played.card.id === card.id && styles.lifted}>
            <PlayingCard card={card} dense short
              disabled={turnReady && inPlay && !legal.has(card.id)} onPress={legal.has(card.id) ? () => playCard(card.id) : undefined} />
          </View>)}
        </TableHand>
      } board={
        <CardTable deal={dealing ? { cardsPerSeat: 4, firstSeat: (round.dealer + 1) % 4, onComplete: finishDeal } : undefined}
          fill viewer={viewer.id} current={round.current}
          seats={round.players.map(player => ({ id: player.id, name: player.name, cards: player.hand.length,
            status: player.id === contract?.bidder ? `Bidder · ${teamName(teamOf(player.id))}` : teamName(teamOf(player.id)) }))}
          currentCardsRef={bot ? anchor('hand') : undefined}
          renderSeatExtra={seat => <TrickPile compact count={round.players[seat.id].tricks}
            anchor={anchor(trickPileAnchor(seat.id))} receiving={winner === seat.id} />}>
          {inPlay || result ? <TrickFelt viewer={viewer.id} incoming={stage === 'play' ? playback?.motion.played.playerId : undefined} trickNumber={Math.min(trickNo, 8)} heading={result ? 'Deal complete' : `Trick ${trickNo}/8 · ${trumpLabel}`}
            testID="twenty-nine-trick-felt" cards={result ? [] : playback && stage !== 'play' ? playback.motion.cards : round.trick}
            names={round.players.map(player => player.name)} collecting={stage === 'collect' && !!playback}
            anchor={anchor} lastWinner={lastTrick && round.players[lastTrick.winner].name}
            playArea={anchor('felt')} dropActive={turnReady && dragging} />
            : <FeltChoices title={round.phase === 'bid'
              ? bot ? `${active.name} · Bidding` : showHand ? 'Raise the bid or pass' : `Pass to ${active.name}`
              : bot ? `${active.name} · Choosing trump` : showHand ? 'Choose your hidden trump' : `Pass to ${active.name}`}>
              {!showHand && !playback && !ending && <TableAction rail emphasized label="Reveal my hand" onPress={revealHand} />}
              {turnReady && round.phase === 'bid' && <>
                {currentBid <= RULES_29.maxBid && <>
                  {bid > currentBid && <TableAction rail label="Lower bid" onPress={() => setSelectedBid(bid - 1)} />}
                  <TableAction rail emphasized label={`Bid ${bid}`} onPress={() => act({ type: 'bid', value: bid })} />
                  {bid < RULES_29.maxBid && <TableAction rail label="Raise bid" onPress={() => setSelectedBid(bid + 1)} />}
                </>}
                <TableAction rail danger label="Pass" onPress={() => act({ type: 'pass' })} />
              </>}
              {turnReady && round.phase === 'trump' && SUITS_29.map(suit =>
                <TableAction rail key={suit} label={`${suitSymbols[suit]} ${suit}`} onPress={() => act({ type: 'trump', suit })} />)}
            </FeltChoices>}
        </CardTable>
      }>
        {result ? null : ending ? <TurnPanel player="End this match?">
          <View style={styles.row}>
            <Button primary label="Keep playing" press={() => setEnding(false)} />
            <Button label="End match" press={() => { setRound(undefined); setEnding(false); }} />
          </View>
        </TurnPanel> : <TurnPanel player={winner !== undefined ? `${round.players[winner].name} takes the trick`
          : bot ? `${active.name} · Computer` : turnReady ? `${active.name} · ${teamName(teamOf(active.id))}` : `Pass to ${active.name}`}
          instruction={playback ? undefined : description}>
          <Text style={styles.copy}>Team 1 {round.points[0]} · Team 2 {round.points[1]} card points</Text>
          <Text style={styles.copy}>Match score {signed(round.scores[0])} / {signed(round.scores[1])} · Play to ±6</Text>
          {contract && <Text style={styles.copy}>Bid {contract.bid} · {teamName(teamOf(contract.bidder))} needs {contract.target}</Text>}
          {round.phase === 'bid' && call && <Text style={styles.copy}>{round.players[call.seat].name} · {call.bid ?? 'Pass'}</Text>}
          {inPlay && round.pairBy !== undefined && <Text style={styles.copy}>{round.players[round.pairBy].name} showed the trump pair.</Text>}
          {!wide && inPlay && !showHand && !playback && <Button primary label="Reveal my hand" press={revealHand} />}
          {turnReady && inPlay && <View style={styles.row}>
            {!wide && canAsk29(round) && <Button primary label="Ask for trump" press={() => act({ type: 'ask' })} />}
            {canShowPair29(round) && <Button label="Show trump pair" press={() => act({ type: 'pair' })} />}
          </View>}
          {!!problem && <Text style={styles.copy}>{problem}</Text>}
          {bot && problem && <Button label="Retry computer turn" press={() => setProblem(undefined)} />}
        </TurnPanel>}
        {!result && !ending && !playback && <Button label="Game setup" press={() => setEnding(true)} />}
      </PlayColumns>
      {transfer && <CardTransfer key={stage} transfer={transfer} anchors={anchors.current} onComplete={transferred} />}
    </View>
    {resultOverlay}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#EEF2FF' },
  live: { flex: 1 },
  setup: { width: '100%', maxWidth: 660, alignSelf: 'center', padding: 18, gap: 10 },
  title: { color: '#211A54', fontSize: 36, fontWeight: '900' },
  controls: { gap: 8, padding: 3 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  copy: { color: '#415648', fontSize: 13, fontWeight: '700' },
  button: { minHeight: 44, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 9,
    justifyContent: 'center', alignItems: 'center', backgroundColor: '#EBDEC4' },
  primary: { backgroundColor: '#FFBA36' },
  selected: { backgroundColor: '#205A48' },
  buttonText: { color: '#211A54', fontWeight: '900', fontSize: 13 },
  selectedText: { color: '#FFF8EA' },
  lifted: { opacity: 0 },
});
