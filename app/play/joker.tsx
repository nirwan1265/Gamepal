import { useComputerTimer } from '@/src/hooks/matchClock';
import { useAvatars } from '@/src/components/AvatarProfile';
import { DeckStage } from '@/src/components/DeckStage';
import { useDealer } from '@/src/components/DeckPrep';
import { jokerPickup } from '@/src/games/deckPickup';
import { createJokerDeck } from '@/src/games/joker/engine';
import { GameSetup, SetupPlayers, setupStyles } from '@/src/components/GameSetup';
import { useGameMenu } from '@/src/components/useGameMenu';
import { useCompletedGame } from '@/src/arcade/ProgressProvider';
import { TableResult, TableShowdown } from '@/src/components/TableResult';
import { PlayColumns, useWidePlay } from '@/src/components/PlayColumns';
import { TableAction } from '@/src/components/TableAction';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CardDragGesture, type CardDragPoint } from '@/src/components/CardDragGesture';
import { CardTable } from '@/src/components/CardTable';
import { contains } from '@/src/games/handLayout';
import { CardTransfer, measureAnchor, type CardAnchor } from '@/src/components/CardTransfer';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { FinalJokerReveal, JokerDiscards, JokerFace } from '@/src/components/JokerMotion';
import { PlayingCard } from '@/src/components/PlayingCard';
import { ScoreTable } from '@/src/components/ScoreTable';
import { TableScenery, useCardSizes } from '@/src/components/TableScenery';
import { TableHand } from '@/src/components/TableHand';
import { TableSeatAvatar } from '@/src/components/TableSeatAvatar';
import { useTableDrag } from '@/src/components/useTableDrag';
import { handCardAnchor, type CardMotion } from '@/src/games/cardMotion';
import { sortCardsBySuit } from '@/src/games/cardOrder';
import { chooseJokerIndex, playJokerComputer } from '@/src/games/joker/computer';
import { nextJokerPlayer, shuffleJokerCards, type JokerCard } from '@/src/games/joker/engine';
import { discardJokerPair, selectedJokerPair, createJokerGame, drawJokerCard, prepareJokerTurn, type Game, type JokerDraw } from '@/src/games/joker/table';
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
  | { phase: 'manual'; after: Game; sweep: CardMotion }
  | { phase: 'reveal'; after: Game };

const drawSlot = (index: number) => `target:${index}`;
const receiptSlot = (index: number) => `receipt:${index}`;
const discardSlot = (index: number) => `discard:${index}`;
const seatSlot = (id: number) => `seat:${id}`;
const DEAL_SIZE = 53;
const cardCount = (count: number) => count === 1 ? '1 card' : `${count} cards`;

export default function JokerScreen() {
  const { avatarForSeat } = useAvatars();
  const sizes = useCardSizes();
  const { wide, short } = useWidePlay();
  const [names, setNames] = useState(['Player 1', 'Player 2', 'Player 3', 'Player 4']);
  const [game, setGame] = useState<Game>();
  const [solo, setSolo] = useState(useInitialSolo());
  const [selectedOwn, setSelectedOwn] = useState<string[]>([]);
  const [message, setMessage] = useState<string>();
  const [botError, setBotError] = useState('');
  const [playback, setPlayback] = useState<Playback>();
  const menu = useGameMenu(!!game || !!playback);
  const dealerPrep = useDealer(createJokerDeck, menu.requestHome);
  const felt = useRef<CardAnchor>(null);
  const handTarget = useRef<CardAnchor>(null);
  const pending = useRef<Playback | undefined>(undefined);
  const anchors = useRef(new Map<string, CardAnchor>());
  const { source: draggedIndex, position: dragPosition, move: moveDraw, drop, cancel: cancelDrawDrag } =
    useTableDrag<number>(game, () => anchors.current.get('table'), handTarget, short ? sizes.short : sizes.dense);
  const { cue } = useGameFeedback();
  useCompletedGame('joker', solo, game?.loserId === undefined ? undefined : { won: game.loserId !== 0 });
  const botTurn = !!game && game.loserId === undefined && solo && game.current !== 0;
  const active = game?.players[game.current];
  const privateSeat = solo ? game?.players[0] : active;
  const handOrder = useHandOrder(privateSeat?.id, privateSeat?.hand);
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
    const { after } = accepted;
    const ready = (!solo || after.current === 0) && after.loserId === undefined ? prepareJokerTurn(after) : after;
    play(undefined);
    setGame(ready);
    setSelectedOwn([]);
    setMessage(after.message);
  }, [play, solo]);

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
        ((accepted.phase === 'opening' || accepted.phase === 'manual') && motion === accepted.sweep)) finishTurn(accepted.after);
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

  useFocusEffect(useCallback(() => () => {
    cancelDrawDrag();
    finishPlayback();
  }, [cancelDrawDrag, finishPlayback]));

  const acceptDraw = useCallback((before: Game, after: Game, privateFaces: boolean, fromPoint?: CardDragPoint) => {
    const draw = after.lastDraw;
    if (pending.current || !draw) return;
    const player = before.players[before.current];
    const cardDestination = (card: JokerCard, index: number) => privateFaces ? handCardAnchor(card.id) : receiptSlot(index);
    const pull = {
      label: privateFaces ? 'Drawing a card…' : `${player.name} draws a card…`,
      flights: [{ from: drawSlot(draw.index), to: cardDestination(draw.card, 0), fromPoint }],
    };
    const discard = draw.pair && {
      label: privateFaces ? 'Discarding a matched pair…' : `${player.name} discards a pair…`,
      flightGroupSize: 2,
      flights: draw.pair.map((card, index) => ({
        from: cardDestination(card, index), to: discardSlot(before.discardPile.length*2+index), card, endScale: short ? 0.8 : 1,
      })),
    };
    cancelDrawDrag();
    play({ phase: 'draw', after, draw, privateFaces, pull, discard });
    cue('card');
    setSelectedOwn([]);
    setMessage(undefined);
    setBotError('');
  }, [cancelDrawDrag, cue, play, short]);

  const computerTimer = useComputerTimer(Boolean(botTurn) && !menu.paused);
  useFocusEffect(useCallback(() => {
    if (menu.paused || !game || !botTurn || playback || botError) return;
    const timer = computerTimer(() => {
      try { acceptDraw(game, playJokerComputer(game), false); }
      catch (error) { setBotError((error as Error).message); }
    }, 650);
    return () => clearTimeout(timer);
  }, [menu.paused, acceptDraw, botError, botTurn, game, playback]));

  function start() {
    if (pending.current) return;
    dealerPrep.prepare(pickup(), deck => {
      const after = createJokerGame(names.map((name, id) => solo ? id === 0 ? 'You' : avatarForSeat(id).label : name.trim() || `Player ${id + 1}`), deck, solo ? [0] : [0,1,2,3]);
      const sweep = {
        label: 'Discarding opening pairs…',
        flightGroupSize: 2,
        flights: after.discardPile.flatMap(({ seat, cards }, pairIndex) => cards.map((card, index) => ({
          from: seatSlot(seat), to: discardSlot(pairIndex*2+index), card, endScale: short ? 0.8 : 1,
        }))),
      };
      play({ phase: 'deal', after, sweep });
      handOrder.resetDeal();
      cue('card');
      setSelectedOwn([]);
      setMessage(undefined);
      setBotError('');
    });
  }


  function drawAt(index?: number, fromPoint?: CardDragPoint) {
    if (!game?.privateReady || !target || botTurn || pending.current) return;
    try {
      const ready = index !== undefined ? game : {
        ...game,
        players: game.players.map(player => player.id === target.id ? { ...player, hand: shuffleJokerCards(player.hand) } : player),
      };
      const after = drawJokerCard(ready, index ?? chooseJokerIndex(target.hand.length), true);
      if (after.lastDraw && !after.lastDraw.pair) {
        handOrder.setOrder([...handOrder.ordered.map(card => card.id), after.lastDraw.card.id]);
      }
      acceptDraw(game, after, true, fromPoint);
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  async function dropDraw(index: number, point?: CardDragPoint) {
    const release = await drop(index, point);
    if (release) drawAt(index, release.point);
  }

  function arrangeOwn(hand: JokerCard[]) {
    if (!game || !active || pending.current) return;
    cancelDrawDrag();
    setGame({ ...game, players: game.players.map(player => player.id === active.id ? { ...player, hand } : player) });
    handOrder.setOrder(hand.map(card => card.id));
    setSelectedOwn([]);
  }

  function reorderOwn(ids: string[]) {
    if (botTurn) {
      // The pending computer move owns the table snapshot. Keep this edit in the private hand order.
      handOrder.setOrder(ids);
      return;
    }
    const cards = new Map(handOrder.ordered.map(card => [card.id, card]));
    arrangeOwn(ids.map(id => cards.get(id)!));
  }

  function toggleOwn(id: string) {
    setSelectedOwn(current => current.includes(id) ? current.filter(item => item !== id) : current.length < 2 ? [...current, id] : current);
  }

  function discardOwn(point?: CardDragPoint) {
    if (!game?.pendingPair || pending.current || !active || menu.paused) return;
    const cards = selectedJokerPair(active.hand, selectedOwn);
    if (!cards) return;
    const after = discardJokerPair(game, selectedOwn);
    const sweep: CardMotion = {
      label: 'Discarding your pair', flightGroupSize: 2,
      flights: cards.map((card,i) => ({
        card, from: handCardAnchor(card.id), fromPoint: point,
        to: discardSlot(game.discardPile.length*2+i), endScale: short ? .8 : 1,
      })),
    };
    cue('card');
    play({phase:'manual', after, sweep});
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

  const dealing = playback?.phase === 'deal' ? playback : undefined;
  const opening = playback?.phase === 'opening' ? playback : undefined;

  let showdownOverlay;
  if (playback?.phase === 'reveal') {
    const loser = playback.after.players[playback.after.loserId!];
    showdownOverlay = <TableShowdown>
      <FinalJokerReveal holder={solo && loser.id === 0 ? 'You have the final Joker.' : `${loser.name} has the final Joker.`}
        onComplete={finishPlayback} />
    </TableShowdown>;
  }

  function pickup() {
    return game?.loserId !== undefined ? jokerPickup(game) : undefined;
  }

  function resetTable() {
    dealerPrep.keep(pickup());
    setGame(undefined);
  }

  if (!game && dealerPrep.screen) return dealerPrep.opening;
  if (!game && !opening && !dealing) return <GameSetup title="Joker" solo={solo} setSolo={setSolo}
    start="Random shuffle &amp; deal" onStart={start}>
    <SetupPlayers solo={solo} count={4} names={names} setNames={setNames} />
    <Text style={setupStyles.hint}>Discard matching pairs and draw from the next player. Whoever holds the last Joker loses.</Text>
  </GameSetup>;


  let resultOverlay;
  if (game?.loserId !== undefined && !opening && !dealing) {
    const loser = game.players[game.loserId];
    const safe = game.players.filter(player => player.id !== loser.id).map(player => player.name);
    resultOverlay = <TableResult leave={menu.leave} castWinner={solo} summary={solo && game.loserId !== 0 ? 'You’re safe!' : `${safe.join(' · ')} are safe`} pickup={start} celebrate={!solo || loser.id !== 0}>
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
        <Pressable style={s.gold} onPress={() => resetTable()}><Text style={s.goldText}>Back to setup</Text></Pressable>
    </TableResult>;
  }

  const table = dealing?.after ?? opening?.after ?? game!;
  const viewer = table.players[dealing || opening || solo ? 0 : table.current];
  const drawMotion = playback && 'draw' in playback ? playback : undefined;
  const showHand = !dealing && !showdownOverlay && !resultOverlay && !opening && (solo || game?.privateReady || !!game?.pendingPair);
  const canDraw = !!showHand && !!game?.privateReady && !botTurn && !playback;
  const choosing = !!showHand && !!game?.pendingPair && !playback && !botTurn;
  const canSelect = canDraw || choosing;
  const canReorder = showHand && (canSelect || botTurn);
  const valid = choosing && !!selectedJokerPair(viewer.hand, selectedOwn);
  const prompt = choosing ? valid ? 'Drag the pair onto the table or tap Discard'
    : selectedOwn.length === 2 ? 'Choose two cards of the same rank'
    : 'Select a matching pair' : undefined;
  const sourceLabel = target && !table.pendingPair
    ? botTurn ? `${active?.name} draws from ${target.name}` : `Draw from ${target.name}` : undefined;
  const manual = playback?.phase === 'manual' ? playback : undefined;
  const drawnCard = drawMotion?.privateFaces ? drawMotion.draw.card : undefined;
  const displayedHand = drawnCard ? [...handOrder.ordered, drawnCard] : handOrder.ordered;
  const transfer = manual?.sweep ?? opening?.sweep ?? (drawMotion?.phase === 'draw' ? drawMotion.pull : drawMotion?.phase === 'pair' ? drawMotion.discard : undefined);
  const discards = playback?.after.discardPile ?? table.discardPile;

  return <DeckStage.Provider value={dealerPrep.stage}>
    <SafeAreaView style={s.safe} edges={['left', 'right', 'bottom']}>
    <Stack.Screen options={{ title: 'Joker table' }} />
    {menu.dialog()}
    <TableScenery />
    <View ref={anchor('table')} collapsable={false} style={s.live}>
      <PlayColumns navigationTools={menu.tools} dealing={!!dealing} contentStyle={s.play} locked={!!playback} railWidth={68}
        controlsKey={`${table.current}:${table.privateReady}:${Boolean(playback)}`}
        railStatus={resultOverlay || opening ? undefined : botError || prompt || sourceLabel || message}
        railStart={choosing ? <TableAction rail label="Discard" hint="Discard pair" emphasized disabled={!valid} onPress={() => discardOwn()} />
          : showHand && !manual && <TableAction rail label="Random" hint="Random shuffle & draw" emphasized disabled={!canDraw} onPress={() => drawAt()} />}
        hand={
        <TableHand seat={viewer.id} name={viewer.name} active={canSelect}
          handRef={opening ? anchor(seatSlot(viewer.id)) : handTarget} dropActive={canDraw && draggedIndex !== undefined}
          reorder={canReorder ? { ids: handOrder.ordered.map(card => card.id), onOrder: reorderOwn, onTap: canSelect ? toggleOwn : undefined,
            dropTarget: valid ? {
              accepts: id => selectedOwn.includes(id), dragTogether: selectedOwn,
              contains: async point => contains(await measureAnchor(felt.current ?? undefined), point),
              onDrop: (_, point) => discardOwn(point), onDragActive: () => {},
            } : undefined,
          } : undefined}
          empty={viewer.hand.length ? 'Hand hidden' : 'Safe'}>
          {showHand && displayedHand.map(card => {
            const fresh = card.id === drawnCard?.id;
            const selected = selectedOwn.includes(card.id);
            const lifted = (fresh && drawMotion?.phase === 'draw') || (!!manual && selected);
            return <View key={card.id} ref={anchor(handCardAnchor(card.id))} collapsable={false} style={lifted && s.lifted}
              accessibilityElementsHidden={lifted} importantForAccessibility={lifted ? 'no-hide-descendants' : 'auto'}>
              {card.rank === 'JOKER'
                ? <JokerFace selected={selected} onPress={canSelect ? () => toggleOwn(card.id) : undefined} />
                : <PlayingCard card={card} dense selected={selected} onPress={canSelect ? () => toggleOwn(card.id) : undefined} />}
            </View>;
          })}
        </TableHand>
      } board={
        <CardTable feltRef={node => { felt.current = node; }} deal={dealing && { totalCards: DEAL_SIZE, onComplete: finishDeal }}
          fill viewer={viewer.id} current={opening || resultOverlay ? -1 : table.current}
          seats={table.players.map(player => {
            const count = player.hand.length + (opening ? player.pairs * 2 : 0);
            return { id: player.id, name: player.name, cards: count, status: player.id === table.loserId ? 'Final Joker' : count ? cardCount(count) : 'Safe' };
          })}
          renderSeatExtra={seat => opening
            ? <View ref={anchor(seatSlot(seat.id))} collapsable={false} style={s.seatAnchor} />
            : <Text style={s.seatPairs}>{table.players[seat.id].pairs} pairs</Text>}>
          <View style={[s.felt, short && s.shortFelt]}>
            {!opening && !table.pendingPair && !resultOverlay && !showdownOverlay && target && <>
              {!wide && <Text style={s.centerLabel}>{sourceLabel}</Text>}
              <View style={s.drawRow} testID="joker-draw-source">
                <View accessibilityLabel={`Draw source, ${target.name}`} accessible><TableSeatAvatar seat={target.id} active={canDraw} compact /></View>
                <ScrollView horizontal scrollEnabled={!playback && draggedIndex === undefined}
                  style={[s.targetRail, { width: target.hand.length * ((short ? sizes.short : sizes.dense).width + 5) }]}
                  contentContainerStyle={s.targetCards}>
                  {target.hand.map((_, index) => {
                    const lifted = index === drawMotion?.draw.index || index === draggedIndex;
                    return <View key={index} ref={anchor(drawSlot(index))} collapsable={false} style={lifted && s.lifted} testID={`joker-draw-card-${index}`}
                      accessibilityElementsHidden={lifted} importantForAccessibility={lifted ? 'no-hide-descendants' : 'auto'}>
                      <CardDragGesture enabled={canDraw} vertical onTap={() => drawAt(index)}
                        onDrag={point => { if (!pending.current) moveDraw(index, point); }} onEnd={point => void dropDraw(index, point)}>
                        <PlayingCard faceDown dense short={short} onPress={canDraw ? () => drawAt(index) : undefined} />
                      </CardDragGesture>
                    </View>;
                  })}
                </ScrollView>
              </View>
            </>}
            {table.pendingPair && <View style={{height:(short ? sizes.short : sizes.dense).height+(wide ? 8 : 26),justifyContent:'center'}}>
              <Text style={s.centerLabel}>{solo ? 'Your pairs' : viewer.name} · {viewer.pairs} discarded</Text>
            </View>}
            <View style={s.discardArea}>
              {botTurn && !opening && !showdownOverlay && <View style={s.receipt}>
                {[0, 1].map(index => (
                  <View key={index} ref={anchor(receiptSlot(index))} collapsable={false} style={short ? sizes.mini : sizes.compact}>
                    {drawMotion?.phase === 'hold' && (index === 0 || drawMotion.draw.pair) &&
                      <PlayingCard faceDown compact mini={short} />}
                  </View>
                ))}
              </View>}
              <JokerDiscards pairs={discards.map(d=>d.cards)} visible={opening ? 0 : table.discardPile.length} anchor={slot => anchor(discardSlot(slot))} mini={short} />
            </View>
          </View>
        </CardTable>
      }>
        {showHand && !botTurn && <TurnPanel player={solo ? 'Your turn' : `${active?.name}’s turn`}
          instruction={prompt ?? (canDraw ? 'Drag a face-down card to your hand, tap it, or draw at random.' : undefined)}>
          <Text style={s.panelTitle}>Your hand · {active?.pairs} pairs discarded</Text>
          <Text style={s.panelMessage}>Drag cards to reorder.</Text>
          {!wide && choosing && <TableAction label="Discard pair" emphasized disabled={!valid} onPress={() => discardOwn()} />}
          {!wide && !choosing && <Pressable accessibilityRole="button" style={[s.random, !canDraw && s.disabled]} disabled={!canDraw} onPress={() => drawAt()}>
            <Text style={s.goldText}>Random shuffle & draw</Text>
          </Pressable>}
          <View style={s.actions}>
            <Pressable disabled={!canSelect} style={s.small} onPress={() => active && arrangeOwn(shuffleJokerCards(active.hand))}><Text style={s.smallText}>Shuffle my hand</Text></Pressable>
            <Pressable disabled={!canSelect || selectedOwn.length !== 2} style={[s.small, selectedOwn.length !== 2 && s.disabled]} onPress={switchOwn}>
              <Text style={s.smallText}>Switch 2 cards</Text>
            </Pressable>
            <Pressable disabled={!canSelect} style={s.small} onPress={() => active && arrangeOwn(sortCardsBySuit(active.hand))}><Text style={s.smallText}>Sort by suit</Text></Pressable>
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
        </TurnPanel>}
      </PlayColumns>
      {canDraw && draggedIndex !== undefined && <Animated.View pointerEvents="none" accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants" testID="joker-drag-preview"
        style={[s.dragPreview, { transform: dragPosition.getTranslateTransform() }]}>
        <PlayingCard faceDown dense short={short} />
      </Animated.View>}
      {transfer && <CardTransfer key={playback?.phase} transfer={transfer} anchors={anchors.current} onComplete={finishTransfer} />}
    </View>
    {dealerPrep.screen ?? resultOverlay}
    {showdownOverlay}
  </SafeAreaView></DeckStage.Provider>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#EEF2FF' },
  live: { flex: 1 },
  play: { padding: 4, paddingBottom: 16, width: '100%', maxWidth: 650, alignSelf: 'center' },
  gold: { minHeight: 52, backgroundColor: '#FFBA36', borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 15, paddingHorizontal: 18 },
  goldText: { color: '#211A54', fontSize: 14, fontWeight: '900' },
  felt: { width: '100%', maxWidth: 660, alignItems: 'center', paddingHorizontal: 5, gap: 7 },
  shortFelt: { maxWidth: 286, gap: 4 },
  centerLabel: { color: '#FFF7E5', fontWeight: '800', textAlign: 'center' },
  drawRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', maxWidth: '100%', gap: 8 },
  targetRail: { flexGrow: 0, flexShrink: 1 },
  targetCards: { flexDirection: 'row', gap: 5, paddingVertical: 4, paddingRight: 4 },
  random: { minHeight: 44, backgroundColor: '#FFBA36', borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 13, marginTop: 8 },
  discardArea: { width: '100%' },
  receipt: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', gap: 5, zIndex: 2 },
  seatAnchor: { width: 12, height: 1 },
  seatPairs: { color: '#D9E9DF', fontWeight: '600', fontSize: 13, backgroundColor: '#15142AEF',
    paddingHorizontal: 4, borderRadius: 6, overflow: 'hidden' },
  panelTitle: { color: '#211A54', fontSize: 16, fontWeight: '900', flexShrink: 1 },
  panelMessage: { color: '#40466D', fontSize: 14, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14 },
  small: { flex: 1, minHeight: 45, backgroundColor: '#FFF8EA', borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  smallText: { color: '#392764', fontSize: 11, fontWeight: '900', textAlign: 'center' },
  disabled: { opacity: 0.45 },
  lifted: { opacity: 0 },
  dragPreview: { position: 'absolute', top: 0, left: 0, zIndex: 21 },
});
