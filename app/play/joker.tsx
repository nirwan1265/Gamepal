import { PlayColumns } from '@/src/components/PlayColumns';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CardDealMotion } from '@/src/components/CardDealMotion';
import { CardDragGesture, type CardDragPoint } from '@/src/components/CardDragGesture';
import { CardTable } from '@/src/components/CardTable';
import { CardTransfer, measureAnchor, type CardAnchor } from '@/src/components/CardTransfer';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { FinalJokerReveal, JokerDiscardPile, JokerFace } from '@/src/components/JokerMotion';
import { DENSE_CARD, PlayingCard } from '@/src/components/PlayingCard';
import { ScoreTable } from '@/src/components/ScoreTable';
import { TableScenery } from '@/src/components/TableScenery';
import { TableHand } from '@/src/components/TableHand';
import type { CardMotion } from '@/src/games/cardMotion';
import { sortCardsBySuit } from '@/src/games/cardOrder';
import { contains, type Bounds } from '@/src/games/handLayout';
import { chooseJokerIndex, playJokerComputer } from '@/src/games/joker/computer';
import { nextJokerPlayer, shuffleJokerCards, type JokerCard } from '@/src/games/joker/engine';
import { createJokerGame, drawJokerCard, prepareJokerTurn, type Game, type JokerDraw } from '@/src/games/joker/table';
import { useHandOrder } from '@/src/hooks/useHandOrder';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';

type DrawPlayback = {
  phase: 'draw' | 'hold' | 'pair';
  after: Game;
  draw: JokerDraw;
  privateFaces: boolean;
  pull: CardMotion;
  discard?: CardMotion;
};
type Playback = DrawPlayback
  | { phase: 'deal' | 'opening'; after: Game; sweep: CardMotion }
  | { phase: 'reveal'; after: Game };
type DrawDrag = { index: number; game: Game; point: CardDragPoint; root?: Bounds; ending?: boolean };

const drawSlot = (index: number) => `target:${index}`;
const receiptSlot = (index: number) => `receipt:${index}`;
const seatSlot = (id: number) => `seat:${id}`;
const DEAL_SIZE = 53;
const cardCount = (count: number) => count === 1 ? '1 card' : `${count} cards`;

export default function JokerScreen() {
  const [names, setNames] = useState(['Player 1', 'Player 2', 'Player 3', 'Player 4']);
  const [game, setGame] = useState<Game>();
  const [solo, setSolo] = useState(useInitialSolo());
  const [selectedOwn, setSelectedOwn] = useState<string[]>([]);
  const [message, setMessage] = useState<string>();
  const [botError, setBotError] = useState('');
  const [playback, setPlayback] = useState<Playback>();
  const [draggedIndex, setDraggedIndex] = useState<number>();
  const [dragPosition] = useState(() => new Animated.ValueXY());
  const drag = useRef<DrawDrag | undefined>(undefined);
  const handTarget = useRef<CardAnchor>(null);
  const liveGame = useRef(game);
  liveGame.current = game;
  const pending = useRef<Playback | undefined>(undefined);
  const anchors = useRef(new Map<string, CardAnchor>());
  const { cue } = useGameFeedback();
  const botTurn = !!game && game.loserId === undefined && solo && game.current !== 0;
  const active = game?.players[game.current];
  const handOrder = useHandOrder(active?.id, active?.hand);
  const targetId = game && nextJokerPlayer(game.players, game.current);
  const target = targetId === undefined || targetId === game?.current ? undefined : game?.players[targetId];

  function anchor(key: string) {
    return (node: CardAnchor | null) => {
      if (node) anchors.current.set(key, node);
      else anchors.current.delete(key);
    };
  }

  const play = useCallback((next: Playback | undefined) => {
    pending.current = next;
    setPlayback(next);
  }, []);

  const finishPlayback = useCallback(() => {
    const accepted = pending.current;
    if (!accepted) return;
    play(undefined);
    setGame(accepted.after);
    setMessage(accepted.after.message);
  }, [play]);

  const finishTurn = useCallback((after: Game) => {
    if (after.loserId === undefined) finishPlayback();
    else play({ phase: 'reveal', after });
  }, [finishPlayback, play]);

  const finishDeal = useCallback(() => {
    const accepted = pending.current;
    if (accepted?.phase !== 'deal') return;
    if (accepted.sweep.flights.length) {
      cue('card');
      play({ ...accepted, phase: 'opening' });
    } else finishTurn(accepted.after);
  }, [cue, finishTurn, play]);

  const finishTransfer = useCallback((motion: CardMotion) => {
    const accepted = pending.current;
    if (!accepted) return;
    if (accepted.phase === 'draw' && motion === accepted.pull) play({ ...accepted, phase: 'hold' });
    if ((accepted.phase === 'pair' && motion === accepted.discard) ||
        (accepted.phase === 'opening' && motion === accepted.sweep)) finishTurn(accepted.after);
  }, [finishTurn, play]);

  useEffect(() => {
    if (playback?.phase !== 'hold') return;
    const timer = setTimeout(() => {
      if (pending.current !== playback) return;
      if (playback.discard) {
        cue('card');
        play({ ...playback, phase: 'pair' });
      } else finishTurn(playback.after);
    }, playback.discard ? 430 : 540);
    return () => clearTimeout(timer);
  }, [cue, finishTurn, play, playback]);

  const cancelDrawDrag = useCallback(() => {
    if (!drag.current) return;
    drag.current = undefined;
    setDraggedIndex(undefined);
  }, []);

  useFocusEffect(useCallback(() => () => {
    cancelDrawDrag();
    finishPlayback();
  }, [cancelDrawDrag, finishPlayback]));

  const acceptDraw = useCallback((before: Game, after: Game, privateFaces: boolean, fromPoint?: CardDragPoint) => {
    const draw = after.lastDraw;
    if (pending.current || !draw) return;
    const player = before.players[before.current];
    const pull = {
      label: privateFaces ? 'Drawing a card…' : `${player.name} draws a card…`,
      flights: [{ from: drawSlot(draw.index), to: receiptSlot(0), fromPoint }],
    };
    const discard = draw.pair && {
      label: privateFaces ? 'Discarding a matched pair…' : `${player.name} discards a pair…`,
      flights: draw.pair.map((card, index) => ({
        from: receiptSlot(index), to: 'discard', card: privateFaces ? card : undefined,
        spreadX: index ? 4 : -4, endScale: 0.9,
      })),
    };
    cancelDrawDrag();
    play({ phase: 'draw', after, draw, privateFaces, pull, discard });
    cue('card');
    setSelectedOwn([]);
    setMessage(undefined);
    setBotError('');
  }, [cancelDrawDrag, cue, play]);

  useFocusEffect(useCallback(() => {
    if (!game || !botTurn || playback || botError) return;
    const timer = setTimeout(() => {
      try { acceptDraw(game, playJokerComputer(game), false); }
      catch (error) { setBotError((error as Error).message); }
    }, 650);
    return () => clearTimeout(timer);
  }, [acceptDraw, botError, botTurn, game, playback]));

  function start() {
    if (pending.current) return;
    const after = createJokerGame(names.map((name, id) => solo ? id === 0 ? 'You' : `Computer ${id}` : name.trim() || `Player ${id + 1}`));
    const sweep = {
      label: 'Discarding opening pairs…',
      flights: after.players.filter(player => player.pairs > 0).flatMap(player => [-4, 4].map(spreadX => ({
        from: seatSlot(player.id), to: 'discard', spreadX, endScale: 0.9,
      }))),
    };
    play({ phase: 'deal', after, sweep });
    handOrder.resetDeal();
    cue('card');
    setSelectedOwn([]);
    setMessage(undefined);
    setBotError('');
  }

  function beginTurn() {
    if (game && !pending.current) setGame(prepareJokerTurn(game));
  }

  function drawAt(index?: number, fromPoint?: CardDragPoint) {
    if (!game?.privateReady || !target || botTurn || pending.current) return;
    try {
      const ready = index !== undefined ? game : {
        ...game,
        players: game.players.map(player => player.id === target.id ? { ...player, hand: shuffleJokerCards(player.hand) } : player),
      };
      acceptDraw(game, drawJokerCard(ready, index ?? chooseJokerIndex(target.hand.length)), true, fromPoint);
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  function moveDrawGhost(current: DrawDrag) {
    if (!current.root) return;
    dragPosition.setValue({
      x: current.point.x - current.root.x - DENSE_CARD.width / 2,
      y: current.point.y - current.root.y - DENSE_CARD.height / 2,
    });
  }

  function moveDraw(index: number, point: CardDragPoint) {
    if (!game?.privateReady || botTurn || pending.current) return;
    const current = drag.current;
    if (current && !current.ending) {
      if (current.index !== index) return;
      current.point = point;
      moveDrawGhost(current);
      return;
    }
    const started: DrawDrag = { game, index, point };
    drag.current = started;
    void measureAnchor(anchors.current.get('table')).then(root => {
      if (drag.current !== started || started.ending || !root) return;
      started.root = root;
      moveDrawGhost(started);
      setDraggedIndex(index);
    });
  }

  async function dropDraw(index: number, point?: CardDragPoint) {
    const current = drag.current;
    if (!current || current.index !== index || current.ending) return;
    if (!point) { cancelDrawDrag(); return; }
    current.ending = true;
    const bounds = await measureAnchor(handTarget.current ?? undefined);
    if (drag.current !== current) return;
    cancelDrawDrag();
    if (liveGame.current === current.game && contains(bounds, point)) drawAt(index, point);
  }

  function arrangeOwn(hand: JokerCard[]) {
    if (!game || !active || pending.current) return;
    cancelDrawDrag();
    setGame({ ...game, players: game.players.map(player => player.id === active.id ? { ...player, hand } : player) });
    handOrder.setOrder(hand.map(card => card.id));
    setSelectedOwn([]);
  }

  function reorderOwn(ids: string[]) {
    const cards = new Map(handOrder.ordered.map(card => [card.id, card]));
    arrangeOwn(ids.map(id => cards.get(id)!));
  }

  function toggleOwn(id: string) {
    setSelectedOwn(current => current.includes(id) ? current.filter(item => item !== id) : current.length < 2 ? [...current, id] : current);
  }

  function switchOwn() {
    if (selectedOwn.length !== 2 || pending.current) return;
    const hand = [...handOrder.ordered];
    const [first, second] = selectedOwn.map(id => hand.findIndex(card => card.id === id));
    if (first < 0 || second < 0) return;
    [hand[first], hand[second]] = [hand[second], hand[first]];
    arrangeOwn(hand);
    setMessage('Selected cards switched.');
  }

  const opening = playback?.phase === 'opening' ? playback : undefined;

  if (playback?.phase === 'deal') {
    return <SafeAreaView style={s.dark} edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: 'Joker · deal' }} />
      <ScrollView contentContainerStyle={s.deal}>
        <CardDealMotion names={playback.after.players.map(player => player.name)} totalCards={DEAL_SIZE} onComplete={finishDeal} />
      </ScrollView>
    </SafeAreaView>;
  }

  if (playback?.phase === 'reveal') {
    const loser = playback.after.players[playback.after.loserId!];
    return <SafeAreaView style={s.dark} edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: 'Joker · final reveal' }} />
      <FinalJokerReveal holder={solo && loser.id === 0 ? 'You have the final Joker.' : `${loser.name} has the final Joker.`}
        onComplete={finishPlayback} />
    </SafeAreaView>;
  }

  if (!game && !opening) {
    return <SafeAreaView style={s.safe} edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: 'Joker' }} />
      <ScrollView contentContainerStyle={s.setup}>
        <Text style={s.eyebrow}>JOKER · गुलाम चोर</Text>
        <Text style={s.title}>Do not hold the Joker</Text>
        <Pressable accessibilityRole="button" style={s.gold} onPress={() => setSolo(value => !value)}>
          <Text style={s.goldText}>{solo ? 'Solo · switch to local friends' : 'Local friends · switch to solo'}</Text>
        </Pressable>
        {solo && <Text style={s.copy}>You against three random computer opponents. No computer can peek at hidden cards.</Text>}
        <Text style={s.copy}>Four players discard matching ranks, then draw hidden cards from the next player. The final Joker holder loses.</Text>
        {!solo && <Text style={s.label}>Player names</Text>}
        {!solo && names.map((name, id) => (
          <TextInput key={id} accessibilityLabel={`Player ${id + 1} name`} style={s.input} value={name}
            onChangeText={value => setNames(current => current.map((item, index) => index === id ? value : item))} />
        ))}
        <Pressable accessibilityRole="button" style={s.gold} onPress={start}><Text style={s.goldText}>Random shuffle & deal</Text></Pressable>
      </ScrollView>
    </SafeAreaView>;
  }

  if (game?.loserId !== undefined && !opening) {
    const loser = game.players[game.loserId];
    const safe = game.players.filter(player => player.id !== loser.id).map(player => player.name);
    return <SafeAreaView style={s.dark} edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: 'Joker result' }} />
      <ScrollView contentContainerStyle={s.result}>
        <ResultPanel title={solo && game.loserId !== 0 ? 'You’re safe!' : `${safe.join(' · ')} are safe`}
          detail={solo && game.loserId === 0 ? 'You have the final Joker.' : `${loser.name} has the final Joker.`}>
          <JokerFace />
        </ResultPanel>
        <ScoreTable title="Round results" columns={['Pairs discarded']} rows={game.players.map(player => ({
          id: player.id,
          name: player.name,
          status: player.id === game.loserId ? 'Lost · final Joker' : 'Safe',
          highlighted: player.id !== game.loserId,
          cells: [{ value: player.pairs }],
        }))} />
        <Pressable accessibilityRole="button" style={s.gold} onPress={start}><Text style={s.goldText}>Shuffle & play again</Text></Pressable>
        <Pressable style={s.gold} onPress={() => setGame(undefined)}><Text style={s.goldText}>Back to setup</Text></Pressable>
      </ScrollView>
    </SafeAreaView>;
  }

  if (!playback && !botTurn && !game?.privateReady) {
    return <SafeAreaView style={s.dark} edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: solo ? 'Your turn' : `${active?.name}'s turn` }} />
      <View style={s.handoff}>
        <Text style={s.joker}>🃏</Text>
        <Text style={s.eyebrow}>{solo ? 'YOUR TURN' : 'PASS THE PHONE'}</Text>
        <Text style={s.handoffName}>{active?.name}</Text>
        <Text style={s.copyLight}>{message ?? `You have ${cardCount(active?.hand.length ?? 0)}. Keep your hand private.`}</Text>
        <Pressable accessibilityRole="button" style={s.gold} onPress={beginTurn}><Text style={s.goldText}>Begin my turn</Text></Pressable>
      </View>
    </SafeAreaView>;
  }

  const table = opening?.after ?? game!;
  const viewer = table.players[opening || solo ? 0 : table.current];
  const drawMotion = playback && 'draw' in playback ? playback : undefined;
  const showHand = !opening && game?.privateReady && !botTurn;
  const canDraw = !!showHand && !playback;
  const transfer = opening?.sweep ?? (drawMotion?.phase === 'draw' ? drawMotion.pull : drawMotion?.phase === 'pair' ? drawMotion.discard : undefined);
  const pileCount = opening ? 0 : table.players.reduce((total, player) => total + player.pairs, 0);

  return <SafeAreaView style={s.safe} edges={['left', 'right', 'bottom']}>
    <Stack.Screen options={{ title: 'Joker table' }} />
    <TableScenery />
    <View ref={anchor('table')} collapsable={false} style={s.live}>
      <PlayColumns contentStyle={s.play} locked={!!playback} hand={
        <TableHand seat={viewer.id} name={viewer.name} active={!!showHand}
          handRef={handTarget} dropActive={canDraw && draggedIndex !== undefined}
          reorder={canDraw ? { ids: handOrder.ordered.map(card => card.id), onOrder: reorderOwn, onTap: toggleOwn } : undefined}
          empty={viewer.hand.length ? 'Hand hidden' : 'Safe'}>
          {showHand && handOrder.ordered.map(card => {
            const partner = drawMotion?.draw.pair?.[1].id === card.id && drawMotion.phase !== 'draw';
            const selected = selectedOwn.includes(card.id);
            return <View key={card.id} style={partner && s.lifted}
              accessibilityElementsHidden={partner} importantForAccessibility={partner ? 'no-hide-descendants' : 'auto'}>
              {card.rank === 'JOKER'
                ? <JokerFace selected={selected} onPress={canDraw ? () => toggleOwn(card.id) : undefined} />
                : <PlayingCard card={card} dense selected={selected} onPress={canDraw ? () => toggleOwn(card.id) : undefined} />}
            </View>;
          })}
        </TableHand>
      } board={
        <CardTable fill viewer={viewer.id} current={opening ? -1 : table.current}
          seats={table.players.map(player => {
            const count = player.hand.length + (opening ? player.pairs * 2 : 0);
            return { id: player.id, name: player.name, cards: count, status: count ? cardCount(count) : 'Safe' };
          })}
          renderSeatExtra={seat => opening
            ? <View ref={anchor(seatSlot(seat.id))} collapsable={false} style={s.seatAnchor} />
            : <Text style={s.seatPairs}>{table.players[seat.id].pairs} pairs</Text>}>
          <View style={s.felt}>
            {!opening && <>
              <Text style={s.centerLabel}>{botTurn ? `${active?.name} draws from ${target?.name}` : `Draw from ${target?.name}`}</Text>
              <ScrollView horizontal scrollEnabled={!playback && draggedIndex === undefined} style={s.targetRail} contentContainerStyle={s.targetCards}>
                {target?.hand.map((_, index) => {
                  const lifted = index === drawMotion?.draw.index || index === draggedIndex;
                  return <View key={index} ref={anchor(drawSlot(index))} collapsable={false} style={lifted && s.lifted} testID={`joker-draw-card-${index}`}
                    accessibilityElementsHidden={lifted} importantForAccessibility={lifted ? 'no-hide-descendants' : 'auto'}>
                    <CardDragGesture enabled={canDraw} vertical onTap={() => drawAt(index)}
                      onDrag={point => moveDraw(index, point)} onEnd={point => void dropDraw(index, point)}>
                      <PlayingCard faceDown dense onPress={canDraw ? () => drawAt(index) : undefined} />
                    </CardDragGesture>
                  </View>;
                })}
              </ScrollView>
            </>}
            <View style={s.receivingArea}>
              <View style={s.receipt}>
                {([0, 1] as const).map(index => (
                  <View key={index} ref={anchor(opening && index === 0 ? seatSlot(0) : receiptSlot(index))} collapsable={false}
                    style={s.receiptSlot}>
                    {drawMotion?.phase === 'hold' && (index === 0 || drawMotion.draw.pair) &&
                      <DrawnCard card={index === 0 ? drawMotion.draw.card : drawMotion.draw.pair?.[1]} visible={drawMotion.privateFaces} />}
                    {opening && index === 0 && <PlayingCard compact faceDown />}
                  </View>
                ))}
              </View>
              <Text style={s.centerCaption}>{opening ? table.players[0].name : drawMotion?.draw.pair && drawMotion.phase !== 'draw' ? 'Matched pair' : 'Drawn card'}</Text>
              <View style={s.pilePosition}><JokerDiscardPile pairs={pileCount} anchor={anchor('discard')} /></View>
            </View>
          </View>
        </CardTable>
      }>
        {showHand && <TurnPanel player={solo ? 'Your turn' : `${active?.name}’s turn`}
          instruction={canDraw ? 'Drag a face-down card to your hand, tap it, or draw at random.' : undefined}>
          <Text style={s.panelTitle}>Your hand · {active?.pairs} pairs discarded</Text>
          <Text style={s.panelMessage}>Drag cards to reorder.</Text>
          <Pressable accessibilityRole="button" style={[s.random, !canDraw && s.disabled]} disabled={!canDraw} onPress={() => drawAt()}>
            <Text style={s.goldText}>Random shuffle & draw</Text>
          </Pressable>
          <View style={s.actions}>
            <Pressable disabled={!canDraw} style={s.small} onPress={() => active && arrangeOwn(shuffleJokerCards(active.hand))}><Text style={s.smallText}>Shuffle my hand</Text></Pressable>
            <Pressable disabled={!canDraw || selectedOwn.length !== 2} style={[s.small, selectedOwn.length !== 2 && s.disabled]} onPress={switchOwn}>
              <Text style={s.smallText}>Switch 2 cards</Text>
            </Pressable>
            <Pressable disabled={!canDraw} style={s.small} onPress={() => active && arrangeOwn(sortCardsBySuit(active.hand))}><Text style={s.smallText}>Sort by suit</Text></Pressable>
          </View>
          {!!message && <Text style={s.panelMessage}>{message}</Text>}
        </TurnPanel>}
        {botTurn && !opening && <TurnPanel player={`${active?.name} · ${botError ? 'Paused' : 'Drawing…'}`}>
          <Text style={s.panelMessage}>{table.players[0].hand.length
            ? `You · ${cardCount(table.players[0].hand.length)} · ${table.players[0].pairs} pairs discarded`
            : 'You are safe! Watching the remaining players.'}</Text>
          {!!message && <Text style={s.panelMessage}>{message}</Text>}
          {!!botError && <>
            <Text style={s.panelMessage}>{botError}</Text>
            <Pressable style={s.gold} onPress={() => setBotError('')}><Text style={s.goldText}>Retry computer turn</Text></Pressable>
          </>}
          {!playback && <Pressable style={s.gold} onPress={() => { if (!pending.current) setGame(undefined); }}>
            <Text style={s.goldText}>End practice · back to setup</Text>
          </Pressable>}
        </TurnPanel>}
      </PlayColumns>
      {canDraw && draggedIndex !== undefined && <Animated.View pointerEvents="none" accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants" testID="joker-drag-preview"
        style={[s.dragPreview, { transform: dragPosition.getTranslateTransform() }]}>
        <PlayingCard faceDown dense />
      </Animated.View>}
      {transfer && <CardTransfer key={playback?.phase} transfer={transfer} anchors={anchors.current} onComplete={finishTransfer} />}
    </View>
  </SafeAreaView>;
}

function DrawnCard({ card, visible }: { card?: JokerCard; visible: boolean }) {
  if (!visible || !card) return <PlayingCard faceDown compact />;
  if (card.rank === 'JOKER') return <JokerFace />;
  return <PlayingCard card={card} compact />;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4ECDD' },
  dark: { flex: 1, backgroundColor: '#17261F' },
  live: { flex: 1 },
  setup: { padding: 20, paddingBottom: 45 },
  play: { padding: 4, paddingBottom: 16, width: '100%', maxWidth: 650, alignSelf: 'center' },
  deal: { flexGrow: 1, padding: 12, alignItems: 'center', justifyContent: 'center' },
  result: { padding: 20, paddingBottom: 45 },
  eyebrow: { color: '#D5A94E', fontSize: 10, fontWeight: '900', letterSpacing: 1.4, textAlign: 'center' },
  title: { color: '#17261F', fontSize: 34, fontWeight: '900', textAlign: 'center', marginTop: 7 },
  copy: { color: '#425047', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8, marginBottom: 16 },
  label: { color: '#17261F', fontSize: 11, fontWeight: '900', marginTop: 14, marginBottom: 7 },
  input: { minHeight: 48, backgroundColor: '#FFF8EA', borderWidth: 1, borderColor: '#DCCFB9', borderRadius: 12, paddingHorizontal: 13, color: '#17261F', fontSize: 15, marginBottom: 8 },
  gold: { minHeight: 52, backgroundColor: '#D5A94E', borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 15, paddingHorizontal: 18 },
  goldText: { color: '#17261F', fontSize: 14, fontWeight: '900' },
  joker: { fontSize: 52, textAlign: 'center', marginBottom: 15 },
  handoff: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  handoffName: { color: '#FFF8EA', fontSize: 37, fontWeight: '900', textAlign: 'center', marginTop: 7 },
  copyLight: { color: '#C8D3CC', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 9 },
  felt: { width: '100%', alignItems: 'center', paddingHorizontal: 5, paddingBottom: 10 },
  centerLabel: { color: '#FFF7E5', fontWeight: '800', textAlign: 'center' },
  centerCaption: { color: '#C1DBCE', fontWeight: '700', fontSize: 11, textAlign: 'center', marginTop: 4 },
  targetRail: { width: '100%', flexGrow: 0 },
  targetCards: { flexGrow: 1, flexDirection: 'row', justifyContent: 'center', gap: 5, paddingVertical: 5 },
  random: { minHeight: 44, backgroundColor: '#D5A94E', borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 13, marginTop: 8 },
  receivingArea: { width: '100%', maxWidth: 278, position: 'relative', alignItems: 'center', paddingRight: 66, paddingTop: 10, minHeight: 115 },
  receipt: { flexDirection: 'row', gap: 5 },
  receiptSlot: { width: 50, height: 70, borderRadius: 9, borderColor: '#51927C', borderWidth: 1, borderStyle: 'dashed' },
  pilePosition: { position: 'absolute', right: 4, top: 9 },
  seatAnchor: { width: 12, height: 1 },
  seatPairs: { color: '#C1DBCE', fontWeight: '600', fontSize: 10 },
  panelTitle: { color: '#17261F', fontSize: 16, fontWeight: '900', flexShrink: 1 },
  panelMessage: { color: '#3F5548', fontSize: 14, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14 },
  small: { flex: 1, minHeight: 45, backgroundColor: '#FFF8EA', borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  smallText: { color: '#603B16', fontSize: 11, fontWeight: '900', textAlign: 'center' },
  disabled: { opacity: 0.45 },
  lifted: { opacity: 0 },
  dragPreview: { position: 'absolute', top: 0, left: 0, zIndex: 21 },
});
