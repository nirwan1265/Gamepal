import { TableResult, TableShowdown } from './TableResult';
import { PlayColumns, useWidePlay } from '@/src/components/PlayColumns';
import { TableAction } from './TableAction';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CardDealMotion } from './CardDealMotion';
import { CardDragGesture, type CardDragPoint } from './CardDragGesture';
import { useCardDoubleTap } from '@/src/hooks/useCardDoubleTap';
import { CardTable } from './CardTable';
import { CardTransfer, measureAnchor, type CardAnchor } from './CardTransfer';
import { DrawPairsReveal } from './DrawPairsReveal';
import { useGameFeedback } from './GameFeedback';
import { ResultDetails, ResultPanel, TurnPanel } from './GamePanels';
import { HandOrderControls } from './HandOrderControls';
import { DENSE_CARD, PlayingCard } from './PlayingCard';
import { ScoreTable } from './ScoreTable';
import { TableScenery } from './TableScenery';
import { TableHand } from './TableHand';
import { useTableDrag } from './useTableDrag';
import { handCardAnchor, type CardMotion } from '../games/cardMotion';
import { chooseAction, observe, type Action, type Difficulty } from '../games/drawpairs/computer';
import { deal, declare, discard, draw, total, type Mode, type Table } from '../games/drawpairs/engine';
import { turnInstruction } from '../games/drawpairs/instructions';
import { describeDrawPairsTransfer, jutPairDetail } from '../games/drawpairs/presentation';
import { contains } from '../games/handLayout';
import { useHandOrder } from '@/src/hooks/useHandOrder';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';

type Playback = {
  before: Table;
  after: Table;
  action: Action;
  transfer?: CardMotion;
  phase: 'transfer' | 'reveal';
};
type DrawSource = Extract<Action, { type: 'draw' }>['source'];
const DRAW_CARD_SIZE = { width: 50, height: 70 };

export function DrawPairsTable({ mode }: { mode: Mode }) {
  const { wide } = useWidePlay();
  const dhumbal = mode === 'dhumbal';
  const title = dhumbal ? 'Dhumbal / Jhyap' : 'Joot Paati / Jutpatti';
  const [count, setCount] = useState(2);
  const [names, setNames] = useState(['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5', 'Player 6']);
  const [game, setGame] = useState<Table>();
  const [visible, setVisible] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [draggingDiscard, setDraggingDiscard] = useState(false);
  const [error, setError] = useState('');
  const [scores, setScores] = useState<number[]>([]);
  const [round, setRound] = useState(1);
  const [exit, setExit] = useState(false);
  const [solo, setSolo] = useState(useInitialSolo());
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [dealing, setDealing] = useState<Table>();
  const [playback, setPlayback] = useState<Playback>();
  const pendingDeal = useRef<Table | undefined>(undefined);
  const pendingMove = useRef<Playback | undefined>(undefined);
  const lastAccepted = useRef<Table | undefined>(undefined);
  const anchors = useRef(new Map<string, CardAnchor>());
  const handTarget = useRef<CardAnchor>(null);
  const { cue } = useGameFeedback();
  const discardTap = useCardDoubleTap();

  const moving = playback?.phase === 'transfer' ? playback : undefined;
  const drawn = moving?.action.type === 'draw' ? moving.after.hands[moving.before.current].at(-1) : undefined;
  const hand = game?.hands[game.current];
  const handOrder = useHandOrder(game?.current, drawn && moving ? moving.after.hands[moving.before.current] : hand);
  const botTurn = !!game && game.winner === undefined && solo && game.current !== 0;
  const canDraw = !!game && game.winner === undefined && !game.drawn && visible && !botTurn && !playback;
  const { source: drawingSource, position: drawPosition, move: liftDraw, drop: dropDraw, cancel: cancelDraw } =
    useTableDrag<DrawSource>(canDraw ? game : undefined, () => anchors.current.get('table'), handTarget, DRAW_CARD_SIZE);
  const playerName = useCallback((id: number) => solo ? id === 0 ? 'You' : `Computer ${id}` : names[id], [names, solo]);

  function anchor(key: string) {
    return (node: CardAnchor | null) => {
      if (node) anchors.current.set(key, node);
      else anchors.current.delete(key);
    };
  }

  const finishDeal = useCallback(() => {
    const accepted = pendingDeal.current;
    if (!accepted) return;
    pendingDeal.current = undefined;
    setGame(accepted);
    setDealing(undefined);
  }, []);

  const commit = useCallback((before: Table, after: Table) => {
    setGame(current => current === before ? after : current);
    if (after.changes) setScores(previous => previous.map((score, id) => score + after.changes![id]));
    if (before.current !== after.current) setVisible(false);
    setSelected([]);
    setError('');
  }, []);

  const finishMove = useCallback(() => {
    const accepted = pendingMove.current;
    if (!accepted) return;
    pendingMove.current = undefined;
    setPlayback(undefined);
    commit(accepted.before, accepted.after);
  }, [commit]);

  const finishTransfer = useCallback((transfer: CardMotion) => {
    const accepted = pendingMove.current;
    if (accepted?.phase !== 'transfer' || accepted.transfer !== transfer) return;
    if (accepted.after.winner === undefined) {
      finishMove();
      return;
    }
    const reveal = { ...accepted, phase: 'reveal' as const };
    pendingMove.current = reveal;
    setPlayback(reveal);
  }, [finishMove]);

  useFocusEffect(useCallback(() => () => {
    cancelDraw();
    finishDeal();
    finishMove();
  }, [cancelDraw, finishDeal, finishMove]));

  const accept = useCallback((before: Table, action: Action, privateHand: boolean, fromPoint?: CardDragPoint) => {
    if (pendingDeal.current || pendingMove.current || lastAccepted.current === before) return;
    const after = action.type === 'declare' ? declare(before)
      : action.type === 'draw' ? draw(before, action.source) : discard(before, action.ids);
    cancelDraw();
    lastAccepted.current = before;
    cue('card');
    setError('');
    const transfer = describeDrawPairsTransfer(before, after, action, playerName(before.current), privateHand, fromPoint);
    const accepted: Playback = { before, after, action, transfer, phase: transfer ? 'transfer' : 'reveal' };
    pendingMove.current = accepted;
    setPlayback(accepted);
  }, [cancelDraw, cue, playerName]);

  useFocusEffect(useCallback(() => {
    if (!game || !botTurn || dealing || playback || exit || error) return;
    const timer = setTimeout(() => {
      try { accept(game, chooseAction(observe(game), difficulty), false); }
      catch (failure) { setError((failure as Error).message); }
    }, 650);
    return () => clearTimeout(timer);
  }, [accept, botTurn, dealing, difficulty, error, exit, game, playback]));

  const button = (label: string, onPress: () => void, disabled = false) => (
    <Pressable accessibilityRole="button" disabled={disabled} style={[s.button, disabled && s.disabled]} onPress={onPress}>
      <Text style={s.bold}>{label}</Text>
    </Pressable>
  );

  function act(action: Action, fromPoint?: CardDragPoint) {
    if (!game || botTurn || !visible) return;
    try { accept(game, action, true, fromPoint); }
    catch (failure) { setError((failure as Error).message); }
  }

  async function releaseDraw(source: DrawSource, point?: CardDragPoint) {
    const release = await dropDraw(source, point);
    if (release) act({ type: 'draw', source }, release.point);
  }

  function drawPile(source: DrawSource, enabled: boolean, label: string, card?: Table['pile'][number]) {
    const isStock = source === 'stock';
    const tap = () => act({ type: 'draw', source });
    return <View ref={anchor(isStock ? 'stock' : 'discard')} collapsable={false} style={s.cardSlot}>
      <CardDragGesture enabled={enabled} onTap={tap}
        onDrag={point => liftDraw(source, point)} onEnd={point => void releaseDraw(source, point)}>
        <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={!enabled} onPress={tap}
          style={[s.cardSlot, !isStock && drawingSource === source && s.inFlight]}>
          {(isStock || card) && <PlayingCard card={card} faceDown={isStock} compact />}
        </Pressable>
      </CardDragGesture>
    </View>;
  }

  async function onDiscardPile(point: CardDragPoint) {
    const [pile, scene] = await Promise.all([
      measureAnchor(anchors.current.get('discard-target')),
      measureAnchor(anchors.current.get('table')),
    ]);
    return contains(pile, point) && contains(scene, point);
  }

  function toggleCard(id: string) {
    if (moving) return;
    setSelected(previous => previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id]);
  }

  function start(nextRound = false) {
    if (pendingDeal.current || pendingMove.current) return;
    const next = deal(mode, count, nextRound && game ? (game.dealer + 1) % count : count - 1);
    handOrder.resetDeal();
    cue('card');
    pendingDeal.current = next;
    setDealing(next);
    if (nextRound) setRound(value => value + 1);
    else {
      setScores(Array(count).fill(0));
      setRound(1);
    }
    setVisible(false);
    setSelected([]);
    setError('');
    setExit(false);
  }

  if (dealing) {
    return <SafeAreaView style={s.dark} edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title }} />
      <ScrollView contentContainerStyle={s.dealPage}>
        <CardDealMotion names={dealing.hands.map((_, id) => playerName(id))} cardsPerSeat={dealing.hands[0].length}
          firstSeat={dealing.current} onComplete={finishDeal} />
      </ScrollView>
    </SafeAreaView>;
  }

  let showdownOverlay;
  if (playback?.phase === 'reveal') {
    const caller = playback.before.current;
    const table = playback.after;
    const pairs = table.winningPairs;
    const name = playerName(caller);
    const verb = pairs ? 'declared Jut' : 'called Dhumbal';
    const announcement = playback.action.type === 'declare'
      ? `${name} ${verb}`
      : 'Round limit reached';
    const groups = pairs
      ? pairs.map((cards, index) => ({ cards, label: `Pair ${index + 1}`, detail: jutPairDetail(cards, table.wild) }))
      : table.hands.map((cards, id) => ({ cards, label: playerName(id), detail: `${total(cards)} points` }));
    showdownOverlay = <TableShowdown>
        <DrawPairsReveal groups={groups} wild={table.wild} announcement={announcement} onComplete={finishMove} />
    </TableShowdown>;
  }

  const winner = game?.winner;
  const showBoard = game && (winner !== undefined || visible || botTurn || !!showdownOverlay);
  const canDiscard = winner === undefined && game?.drawn === true && visible && !botTurn && !moving;
  const topDiscard = game?.pile.at(moving?.action.type === 'draw' && moving.action.source === 'pile' ? -2 : -1);
  const viewer = game && (solo ? 0 : game.current);
  const board = showBoard && <CardTable fill viewer={viewer!} current={game.current} currentCardsRef={botTurn ? anchor('hand') : undefined}
    seats={game.hands.map((cards, id) => ({ id, name: playerName(id), status: `${cards.length} cards`, cards: cards.length }))}>
    <View style={s.piles}>
      <View style={s.pileColumn}>
        {drawPile('stock', canDraw && (game.stock.length > 0 || game.pile.length > 1), 'Draw from stock')}
        <Text style={s.feltText}>Stock {game.stock.length}</Text>
      </View>
      <View ref={anchor('discard-target')} collapsable={false} style={[s.pileColumn, s.discardTarget]} testID="draw-pairs-discard-pile">
        {canDiscard && draggingDiscard && <View pointerEvents="none" style={s.dropOutline} testID="draw-pairs-drop-highlight" />}
        {drawPile('pile', canDraw && !!topDiscard, topDiscard ? `Draw top discard, ${topDiscard.rank} of ${topDiscard.suit}` : 'Discard pile empty', topDiscard)}
        <Text style={s.feltText}>Discard {game.pile.length}</Text>
      </View>
    </View>
    {game.indicator && <Text style={s.indicator}>Indicator {game.indicator.rank} of {game.indicator.suit} · {game.wild}s are wild.</Text>}
  </CardTable>;

  function results(settled: Table, winnerId: number) {
    const matchDone = dhumbal && round === 3;
    const topScore = Math.max(...scores);
    const leaders = scores.flatMap((score, id) => score === topScore ? [id] : []);
    return <TableResult winnerSeat={matchDone ? leaders.length === 1 ? leaders[0] : undefined : winnerId}>
      <ResultPanel title={matchDone
        ? leaders.length > 1 ? `${leaders.map(playerName).join(' & ')} tie the match` : solo && leaders[0] === 0 ? 'You win the match!' : `${playerName(leaders[0])} wins the match!`
        : solo && winnerId === 0 ? `You win round ${round}!` : `${playerName(winnerId)} wins round ${round}`}
        detail={dhumbal ? `Round ${round} · ${playerName(winnerId)} · Winning hand ${total(settled.hands[winnerId])} points` : 'Declared Jut with three pairs'}
        score={matchDone ? `${topScore} points total` : dhumbal ? `+${settled.changes![winnerId]} points this round` : '+1 round win'}>
        {settled.winningPairs ? <View style={s.winningPairs}>
          {settled.winningPairs.map((pair, index) => {
            const detail = jutPairDetail(pair, settled.wild);
            return <View key={index} style={s.winningPair}>
              <Text style={s.feltText}>Pair {index + 1}{detail ? ` · ${detail}` : ''}</Text>
              <View style={s.pairCards}>{pair.map(card => <PlayingCard compact key={card.id} card={card} highlighted={card.rank === settled.wild} />)}</View>
            </View>;
          })}
        </View> : <View style={s.cards}>{settled.hands[winnerId].map(card => <PlayingCard compact key={card.id} card={card} />)}</View>}
      </ResultPanel>
      <ScoreTable title="Round scores" columns={dhumbal ? ['Hand', 'Change', 'Total'] : ['Round wins', 'Total wins']}
        rows={settled.hands.map((cards, id) => {
          const change = settled.changes![id];
          return {
            id, name: playerName(id),
            status: id === winnerId ? 'Round winner' : id === settled.caught ? 'Caught call · 25-point penalty' : undefined,
            highlighted: matchDone ? leaders.includes(id) : id === winnerId,
            cells: [
              ...(dhumbal ? [{ value: total(cards) }] : []),
              { value: `${change > 0 ? '+' : ''}${change}`, change },
              { value: scores[id] },
            ],
          };
        })} />
      <ResultDetails label="All hands">
        {settled.hands.map((cards, id) => <View key={id} style={s.panel}>
          <Text style={s.bold}>{playerName(id)}</Text>
          <View style={s.cards}>{cards.map(card => <PlayingCard compact key={card.id} card={card} />)}</View>
        </View>)}
      </ResultDetails>
      {!matchDone && button('Next round', () => start(true))}
      {button('Back to setup', () => { if (!pendingDeal.current) setGame(undefined); })}
    </TableResult>;
  }

  const discarded = moving?.action.type === 'discard' ? new Set(moving.action.ids) : undefined;
  return <SafeAreaView style={s.shell} edges={['left', 'right', 'bottom']}>
    <Stack.Screen options={{ title }} />
    {showBoard && <TableScenery />}
    <View ref={anchor('table')} collapsable={false} style={s.live}>
      <PlayColumns cardTable board={board} contentStyle={s.page} locked={!!moving} railWidth={105}
        controlsKey={`${game?.current}:${game?.drawn}:${winner}`}
        railStatus={game && winner === undefined && !showdownOverlay ? error || (botTurn ? `${playerName(game.current)} · Thinking` : game.drawn ? 'Choose a discard or declare' : 'Draw a card') : undefined}
        railStart={game && visible && !botTurn && winner === undefined && !showdownOverlay &&
          <TableAction rail label={dhumbal ? 'Call' : 'Declare'} hint={dhumbal ? 'Call Dhumbal' : 'Declare Jut'} disabled={!!moving} onPress={() => act({ type: 'declare' })} />}
        railEnd={canDiscard && <TableAction rail label="Discard" hint="Discard selected" disabled={!selected.length} emphasized={!!selected.length}
          onPress={() => act({ type: 'discard', ids: selected })} />}
        hand={showBoard && (
        <TableHand seat={viewer!} name={playerName(viewer!)} active={!botTurn} empty="Hand hidden"
          handRef={handTarget} dropActive={canDraw && drawingSource !== undefined}
          reorder={winner === undefined && !showdownOverlay && !botTurn && visible && !moving && drawingSource === undefined
            ? {
              ids: handOrder.ordered.map(card => card.id), onOrder: handOrder.setOrder, onTap: toggleCard,
              onPointerTap: canDiscard && game ? id => {
                if (discardTap.isDoubleTap(id, game)) act({ type: 'discard', ids: [id] });
                else toggleCard(id);
              } : undefined,
              dropTarget: canDiscard ? {
                accepts: () => true, contains: onDiscardPile, onDragActive: active => {
                  if (active) discardTap.reset();
                  setDraggingDiscard(active);
                },
                onDrop: (id, point) => act({ type: 'discard', ids: [id] }, point),
              } : undefined,
            } : undefined}>
          {winner === undefined && !showdownOverlay && !botTurn && visible && handOrder.ordered.map(card => {
            const flying = drawn?.id === card.id || discarded?.has(card.id);
            return <View key={card.id} ref={anchor(handCardAnchor(card.id))} collapsable={false}
              style={[DENSE_CARD, flying && s.inFlight]} accessibilityElementsHidden={!!flying}
              importantForAccessibility={flying ? 'no-hide-descendants' : 'auto'}>
              {!flying && <PlayingCard dense card={card}
                selected={!moving && selected.includes(card.id)}
                onPress={moving || drawingSource !== undefined ? undefined : () => toggleCard(card.id)} />}
            </View>;
          })}
        </TableHand>
      )}>
        {!game ? <>
          <Text style={s.title}>{title}</Text>
          <Text>{dhumbal
            ? 'Draw one, discard one or a same-rank set. A=1, J/Q/K=10. Call before drawing at 5 or less; tied or beaten calls cost 25.'
            : 'Draw one, then discard one. Declare Jut instead of discarding when all six cards make three pairs. Same ranks pair; wild cards pair with anything.'}</Text>
          {button(solo ? 'Solo · play against computers' : 'Local · pass and play', () => setSolo(value => !value))}
          {solo && <>
            {button(`Difficulty: ${difficulty}`, () => setDifficulty(value => value === 'easy' ? 'medium' : value === 'medium' ? 'hard' : 'easy'))}
            <Text>Easy makes random choices. Medium builds pairs or reduces points. Hard compares possible future draws using only public information and its own hand.</Text>
          </>}
          {button(`${count} players · tap to change (2–6)`, () => setCount(value => value === 6 ? 2 : value + 1))}
          {!solo && names.slice(0, count).map((name, id) => <TextInput key={id} accessibilityLabel={`Player ${id + 1} name`}
            style={s.input} value={name} onChangeText={text => setNames(previous => previous.map((value, index) => id === index ? text : value))} />)}
          {button('Deal cards', () => start())}
        </> : winner !== undefined || showdownOverlay ? null
          : botTurn ? <View style={s.panel}>
            <Text accessibilityLiveRegion="polite" style={s.title}>{playerName(game.current)} · {error ? 'Paused' : game.drawn ? 'Choosing a discard…' : 'Thinking…'}</Text>
            <Text>Round {round} · {difficulty} · {hand?.length} cards</Text>
            <Text>Your hand stays private. Computer hands are revealed at the end of the round.</Text>
          </View> : !visible ? <>
            <Text style={s.title}>{solo ? 'Your turn' : `Pass to ${playerName(game.current)}`}</Text>
            <Text>Round {round}. {solo ? 'Ready to play?' : 'Other players should look away.'}</Text>
            {button('Reveal my hand', () => setVisible(true))}
          </> : <>
            <TurnPanel player={`${solo ? 'Your turn' : playerName(game.current)} · Round ${round}`}
              instruction={turnInstruction(mode, game.drawn)}>
              {!game.drawn && <>
                {button('Draw stock', () => act({ type: 'draw', source: 'stock' }), !!moving)}
                {button('Take top discard', () => act({ type: 'draw', source: 'pile' }), !!moving)}
              </>}
              {dhumbal && <Text style={s.bold}>Your hand · {total(game.hands[game.current])} points</Text>}
              <HandOrderControls {...handOrder} disabled={!!moving} />
              {!wide && game.drawn && button('Discard selected', () => act({ type: 'discard', ids: selected }), !!moving)}
              {!wide && button(dhumbal ? 'Call Dhumbal' : 'Declare Jut', () => act({ type: 'declare' }), !!moving)}
              {button('Hide hand', () => { cancelDraw(); discardTap.reset(); setVisible(false); }, !!moving)}
            </TurnPanel>
          </>}
        {!!error && <Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text>}
        {botTurn && !!error && button('Retry computer turn', () => setError(''))}
        {game && winner === undefined && !moving && (exit ? <>
          {button('Confirm end table', () => { if (!pendingMove.current) { setGame(undefined); setExit(false); } })}
          {button('Keep playing', () => setExit(false))}
        </> : button('End table', () => setExit(true)))}
      </PlayColumns>
      {moving?.transfer && <CardTransfer transfer={moving.transfer} anchors={anchors.current} onComplete={finishTransfer} />}
      {canDraw && drawingSource !== undefined && <Animated.View pointerEvents="none" accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants" testID="draw-pairs-draw-preview"
        style={[s.drawPreview, { transform: drawPosition.getTranslateTransform() }]}>
        <PlayingCard card={drawingSource === 'pile' ? topDiscard : undefined} faceDown={drawingSource === 'stock'} compact />
      </Animated.View>}
    </View>
    {showdownOverlay}
    {game && winner !== undefined && results(game, winner)}
  </SafeAreaView>;
}

const s = StyleSheet.create({
  shell: { flex: 1, backgroundColor: '#F4ECDD' },
  dark: { flex: 1, backgroundColor: '#17261F' },
  live: { flex: 1 },
  page: { padding: 20, gap: 14, flexGrow: 1 },
  dealPage: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 12 },
  piles: { flexDirection: 'row', gap: 16, alignItems: 'center', marginTop: 3, marginBottom: 7 },
  pileColumn: { alignItems: 'center', gap: 3 },
  discardTarget: { padding: 4, margin: -4 },
  dropOutline: { ...StyleSheet.absoluteFill, borderWidth: 2, borderRadius: 12, borderColor: '#FFD886' },
  cardSlot: DRAW_CARD_SIZE,
  drawPreview: { position: 'absolute', top: 0, left: 0, zIndex: 21 },
  inFlight: { opacity: 0 },
  feltText: { color: '#FFF8EA', fontWeight: '800', fontSize: 15 },
  indicator: { color: '#FFE6A8', fontWeight: '700', fontSize: 14, marginBottom: 7, textAlign: 'center' },
  winningPairs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  winningPair: { alignItems: 'center', gap: 4, backgroundColor: '#315649', borderRadius: 8, padding: 4 },
  pairCards: { flexDirection: 'row', gap: 4 },
  title: { fontSize: 24, fontWeight: '800', color: '#17261F' },
  bold: { fontWeight: '800', color: '#17261F' },
  button: { minHeight: 48, padding: 14, backgroundColor: '#D5A94E', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.45 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  panel: { padding: 12, gap: 10, backgroundColor: '#FFFBF3', borderRadius: 12 },
  input: { minHeight: 48, padding: 12, borderWidth: 1, borderRadius: 8 },
  error: { color: '#9C2020' },
});
