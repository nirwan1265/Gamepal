import { useCompletedGame } from '@/src/arcade/ProgressProvider';
import { TableResult } from '@/src/components/TableResult';
import { TableAction, useTableButtonHeight } from '@/src/components/TableAction';
import { TableScenery, useCardSizes } from '@/src/components/TableScenery';
import { TableSeatAvatar } from '@/src/components/TableSeatAvatar';
import { useHandOrder } from '@/src/hooks/useHandOrder';
import { useCardDoubleTap } from '@/src/hooks/useCardDoubleTap';
import { CardDragGesture, type CardDragPoint } from '@/src/components/CardDragGesture';
import { useMarriageDrag } from '@/src/components/marriage/useMarriageDrag';
import { DiscardFelt, handOverlap } from '@/src/components/marriage/DiscardFelt';
import { FeltChoices } from '@/src/components/FeltChoices';
import { ShownGroups } from '@/src/components/marriage/ShownGroups';
import { discardSpotAt, marriageSeatCorner, tossToward, type DiscardLanding, type DiscardSpot } from '@/src/games/marriage/discardLayout';
import { handPlacementAt } from '@/src/games/marriage/dragLayout';
import { DUBLI_WIN_BONUS, scorePlayerMaal } from '@/src/games/marriage/scoring';
import { CardTable } from '@/src/components/CardTable';
import { useWidePlay } from '@/src/components/PlayColumns';
import { ResultPanel } from '@/src/components/GamePanels';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import * as Crypto from 'expo-crypto';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { Animated, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CardFanContext, PlayingCard } from '@/src/components/PlayingCard';
import { cardAdvance, contains, placeInHand } from '@/src/games/handLayout';
import { CardTransfer, measureAnchor, type CardAnchor } from '@/src/components/CardTransfer';
import type { MarriageCard } from '@/src/games/marriage/deck';
import { describeGroupTransfer, describeTransfer, finalCardAnchor, groupCardAdvance, GROUP_CARD_GAP, GROUP_GAP, GROUP_INSET, GROUP_WIDTH, handCardAnchor, type MarriageTransfer } from '@/src/games/marriage/presentation';
import { DUBLI_TO_SEE, DUBLI_TO_WIN, finalGroupLabel, getMaalRole, maalRoleLabel, replaceFinalGroupCard, validateFinalGroup } from '@/src/games/marriage/rules';
import {availableStockCount, canDeclareMarriage, createRound, drawableStockCount, editMarriageGroups, isMarriageGroupAction, marriageMaalReady, nextMarriageSeat, playMarriage, restoreFinalGroupEdit, usesFinalGroups, type Round, type MarriageAction, type Player} from '@/src/games/marriage/engine';
import {chooseMarriageAction, observeMarriage, type Difficulty} from '@/src/games/marriage/computer';

type Playback = { before: Round; after: Round; transfer: MarriageTransfer; landing?: DiscardLanding };
type GroupEdit = { source: Round; target: Round; order?: string[]; action: 'undo' | 'redo' };
const handFaceAnchor = (id: string) => `hand-face:${id}`;

export default function MarriagePlayScreen() {
  const router = useRouter();
  const [playerCount, setPlayerCount] = useState(2);
  const [names, setNames] = useState(['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5']);
  const [startingBalanceInput, setStartingBalanceInput] = useState('1000');
  const [stakeInput, setStakeInput] = useState('1');
  const [wallets, setWallets] = useState<number[]>([]);
  const [playedRound, setRound] = useState<Round>();
  const [groupEdit, setGroupEdit] = useState<GroupEdit>();
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [groupMessage, setGroupMessage] = useState<string>();
  const [discardPositions, setDiscardPositions] = useState<Record<string, DiscardLanding>>({});
  const [maalPeekSeat, setMaalPeekSeat] = useState<number>();
  const [choosingDiscard, setChoosingDiscard] = useState(false);
  const [showOpeningGroups, setShowOpeningGroups] = useState(false);
  const [groupsOpen, setGroupsOpen] = useState(false);
  const [handSpread, setHandSpread] = useState(false);
  const [handWidth, setHandWidth] = useState(0);
  const [lastDiscard, setLastDiscard] = useState<{ card: MarriageCard; name: string }>();

  const initialSolo = useInitialSolo();
  const { cue } = useGameFeedback();
  const [solo,setSolo]=useState(initialSolo);
  const [difficulty,setDifficulty]=useState<Difficulty>('easy');
  const [botError,setBotError]=useState('');
  const [retry,setRetry]=useState(0);
  const [dealing, setDealing] = useState<Round>();
  const round = dealing ?? playedRound;
  const dealRef = useRef<Round | null>(null);
  const [playback, setPlayback] = useState<Playback>();
  // A private group may land while a computer is playing its own transfer.
  const [privateGroup, setPrivateGroup] = useState<{ transfer: MarriageTransfer; hand: MarriageCard[]; player: Player }>();
  const finishPrivateGroup = useCallback(() => setPrivateGroup(undefined), []);
  const currentRound = useRef(round);
  currentRound.current = round;
  const lastCustomCard = useRef<string | undefined>(undefined);
  const moveRef = useRef<Playback | null>(null);
  const lastAccepted = useRef<Round | null>(null);
  const anchors = useRef(new Map<string, CardAnchor>());
  const { wide, short, availableWidth } = useWidePlay();
  const buttonHeight = useTableButtonHeight();
  const toolsHeight = buttonHeight + 4;
  const compactTools = availableWidth < 960;
  const compactActions = availableWidth < 730;
  const sizes = useCardSizes();
  const tableCard = wide ? sizes.dense : sizes.compact;
  const overlap = wide ? handOverlap(tableCard.height) : 0;
  const drag = useMarriageDrag(anchors.current, tableCard);
  const discardTap = useCardDoubleTap();
  const stopDrag = drag.stop;
  const openingStrip = useRef<ComponentRef<typeof ScrollView>>(null);
  useCompletedGame('marriage', solo, round?.result && { won: round.winnerId === 0, change: round.result.find(row => row.id === 0)?.change });
  const botTurn=!dealing&&!!round&&round.winnerId===undefined&&solo&&round.currentPlayer!==0;
  const moving = !!playback;
  const privateHandMoving = !!privateGroup || (moving && !botTurn);
  const activePlayer = round?.players[round.currentPlayer];
  const botPlayer = botTurn ? activePlayer : undefined;

  function anchor(key: string) {
    return (view: CardAnchor | null) => {
      if (view) anchors.current.set(key, view);
      else anchors.current.delete(key);
    };
  }
  const finishDeal = useCallback(() => {
    if (!dealRef.current) return;
    setRound(dealRef.current);
    dealRef.current = null;
    setDealing(undefined);
  }, []);
  const commit = useCallback((before: Round, after: Round) => {
    if (currentRound.current !== before) return;
    if (after.result) setWallets(after.result.map(row => row.closingBalance));
    const computerAction = solo && before.currentPlayer !== 0;
    const returningToSoloPlayer = computerAction && after.currentPlayer === 0 && after.winnerId === undefined;
    const next = returningToSoloPlayer ? { ...after, handVisible: true } : after;
    currentRound.current = next;
    setRound(next);
    const discarded = after.discardPile.at(-1);
    if (discarded && discarded.id !== before.discardPile.at(-1)?.id &&
      (after.currentPlayer !== before.currentPlayer || after.winnerId !== undefined)) {
      setLastDiscard({ card: discarded, name: before.players[before.currentPlayer].name });
    }
    if (!solo && after.currentPlayer !== before.currentPlayer && !before.players[before.currentPlayer].hasSeenMaal &&
      after.players[before.currentPlayer].hasSeenMaal) setMaalPeekSeat(before.currentPlayer);
    setBotError('');
    if (!computerAction) {
      setSelectedCardIds([]);
      setGroupMessage(undefined);
    }
    if ((!computerAction && after.currentPlayer !== before.currentPlayer) || after.winnerId !== undefined) setGroupEdit(undefined);
    if (!computerAction && after.currentPlayer !== before.currentPlayer) {
      setGroupsOpen(false);
      setShowOpeningGroups(false);
      setHandSpread(false);
    }
  }, [solo]);
  const finishMove = useCallback((finished?: MarriageTransfer) => {
    const accepted = moveRef.current;
    if (!accepted || (finished && accepted.transfer !== finished)) return;
    moveRef.current = null;
    const discarded = accepted.after.discardPile.at(-1);
    const landing = accepted.landing;
    if (discarded && landing) setDiscardPositions(previous => ({ ...previous, [discarded.id]: landing }));
    commit(accepted.before, accepted.after);
    setPlayback(undefined);
  }, [commit]);
  useFocusEffect(useCallback(() => () => {
    stopDrag();
    setPrivateGroup(undefined);
    finishDeal();
    finishMove();
  }, [finishDeal, finishMove, stopDrag]));

  const accept = useCallback((before: Round, action: MarriageAction, showHand: boolean, target?: DiscardSpot,
    direct = false, fromPoint?: CardDragPoint) => {
    if (currentRound.current !== before || dealRef.current || moveRef.current || lastAccepted.current === before) return;
    const after = playMarriage(before, action, {
      randomIndex: secureRandomIndex, balances: wallets, stake: Math.max(0.01, Number(stakeInput) || 1),
    });
    cue('card');
    const throwsCard = action.type === 'discard' || action.type === 'win';
    const winningPairs = action.type === 'group' && after.winnerId !== undefined;
    if ((throwsCard || winningPairs) && showHand) setHandSpread(false);
    if (winningPairs) setGroupsOpen(false);
    const transfer = direct && !winningPairs ? undefined : describeTransfer(before, after, action, showHand, lastCustomCard.current, fromPoint);
    lastAccepted.current = before;
    setChoosingDiscard(false);
    if (transfer) {
      const landing = throwsCard ? target ? { point: target, angle: (Math.random() - 0.5) * 16 }
        : tossToward(nextMarriageSeat(before.currentPlayer, before.players.length)) : undefined;
      const pending = { before, after, transfer, landing };
      moveRef.current = pending;
      if (showHand) setGroupMessage(undefined);
      setPlayback(pending);
    } else {
      commit(before, after);
    }
    return after;
  }, [commit, wallets, stakeInput, cue]);

  useFocusEffect(useCallback(()=>{
    if(!botPlayer||moving||dealing||botError)return;
    const timer=setTimeout(()=>{try{
      const before = currentRound.current;
      if (!before || before.players[before.currentPlayer] !== botPlayer) return;
      const action=chooseMarriageAction(observeMarriage(before),difficulty);
      accept(before, action, false);
    }catch(e){setBotError((e as Error).message);}},550);
    return ()=>clearTimeout(timer);
  },[botPlayer,difficulty,accept,retry,moving,dealing,botError]));

  const viewer = solo ? round?.players[0] : activePlayer;
  const handOrder = useHandOrder(viewer?.id, viewer?.hand);
  const activeHand = privateGroup?.hand ?? handOrder.ordered;
  lastCustomCard.current = handOrder.isCustom ? activeHand.at(-1)?.id : undefined;
  const selectedCards = activeHand.filter((card) => selectedCardIds.includes(card.id));
  const heldCard = drag.source?.pile === undefined ? drag.source : undefined;
  const pileDrag = drag.source?.pile;
  const bundle = heldCard?.cards;
  const grouping = !!bundle && heldCard?.groupIndex === undefined;

  function updateName(index: number, value: string) {
    setNames((current) => current.map((name, nameIndex) => nameIndex === index ? value : name));
  }

  function startRound(preserveWallets = false) {
    if (dealRef.current || moveRef.current) return;
    const startingBalance = Math.max(0, Number(startingBalanceInput) || 0);
    if (!preserveWallets) setWallets(Array.from({ length: playerCount }, () => startingBalance));
    const seats = Array.from({ length: playerCount }, (_, i) => solo
      ? i === 0 ? 'You' : `Computer ${i}`
      : names[i].trim() || `Player ${i + 1}`);
    const firstSeat = preserveWallets && round ? nextMarriageSeat(round.firstPlayer ?? 0, seats.length) : 0;
    const next = createRound(seats, Math.random, firstSeat);
    cue('card');
    dealRef.current = next;
    setDealing(next);
    setGroupEdit(undefined);
    setLastDiscard(undefined);
    setMaalPeekSeat(undefined);
    setDiscardPositions({});
    setChoosingDiscard(false);
    drag.scroll.current = { x: 0, y: 0, contentWidth: 0, contentHeight: 0 };
    handOrder.resetDeal();
    setBotError('');
    setSelectedCardIds([]);
    setGroupMessage(undefined);
    setGroupsOpen(false);
    setHandSpread(false);
    setShowOpeningGroups(false);
  }

  function commitPrivateEdit(before: Round, after: Round) {
    const pending = moveRef.current;
    if (pending?.before === before) {
      // The computer action owns its own seat and the piles. Our edit only rearranges the human's cards.
      moveRef.current = { ...pending, before: after, after: { ...pending.after,
        players: [after.players[0], ...pending.after.players.slice(1)] } };
    }
    currentRound.current = after;
    setRound(after);
    setSelectedCardIds([]);
    setGroupMessage(undefined);
  }

  function act(action: MarriageAction, spot?: DiscardSpot, direct = false, fromPoint?: CardDragPoint) {
    const before = currentRound.current;
    if (!before) return false;
    const seat = solo ? 0 : before.currentPlayer;
    const privateEdit = seat !== before.currentPlayer;
    if (privateEdit && !isMarriageGroupAction(action)) return false;
    if (!privateEdit && (!before.handVisible || moveRef.current)) return false;
    try {
      const after = privateEdit && isMarriageGroupAction(action)
        ? editMarriageGroups(before, seat, action) : accept(before, action, true, spot, direct, fromPoint);
      if (!after) return false;
      if (privateEdit) {
        if (action.type === 'group') {
          const player = before.players[seat];
          setPrivateGroup({ player, hand: activeHand, transfer: describeGroupTransfer(player, after.players[seat], true, fromPoint) });
        }
        cue('card');
        commitPrivateEdit(before, after);
      }
      if (action.type === 'toggle-dubli') setGroupEdit(undefined);
      else if (after.players[seat].finalGroups !== before.players[seat].finalGroups) {
        setGroupEdit({ source: after, target: before, order: handOrder.isCustom ? activeHand.map(card => card.id) : undefined, action: 'undo' });
      }
      return true;
    }
    catch (error) { setGroupMessage((error as Error).message); return false; }
  }

  function applyGroupEdit(action: 'undo' | 'redo') {
    const before = currentRound.current;
    if (!before || !canRestoreGroupEdit || groupEdit?.action !== action) return;
    const privateEdit = solo && before.currentPlayer !== 0;
    if (!privateEdit && moveRef.current) return;
    const restored = restoreFinalGroupEdit(before, groupEdit.target, groupEdit.source, solo ? 0 : undefined);
    if (!restored) return;
    stopDrag();
    discardTap.reset();
    setGroupEdit({
      source: restored, target: before, order: handOrder.isCustom ? activeHand.map(card => card.id) : undefined,
      action: action === 'undo' ? 'redo' : 'undo',
    });
    setChoosingDiscard(false);
    if (groupEdit.order) handOrder.setOrder(groupEdit.order);
    else handOrder.resetSuit();
    cue('card');
    if (privateEdit) commitPrivateEdit(before, restored);
    else commit(before, restored);
  }

  function throwCard(id?: string, spot?: DiscardSpot) {
    if (readyToWin) act({ type: 'win', id }, spot);
    else if (id) act({ type: 'discard', id }, spot);
  }

  function swapWithHand(groupIndex: number, handId: string, groupCardId: string) {
    if (act({ type: 'swap-hand-final', groupIndex, cardId: handId, targetCardId: groupCardId }, undefined, true)) {
      handOrder.setOrder(activeHand.map(card => card.id === handId ? groupCardId : card.id));
    }
  }

  function toggleCard(cardId: string) {
    setChoosingDiscard(false);
    setSelectedCardIds(current => current.includes(cardId) ? current.filter(id => id !== cardId) : [...current, cardId]);
    setGroupMessage(undefined);
  }

  function nudgeCard(id: string, direction: -1 | 1) {
    if (!canEditHand || drag.source) return;
    const ids = activeHand.map(card => card.id);
    const index = ids.indexOf(id);
    const target = ids[index + direction];
    if (index >= 0 && target) handOrder.setOrder(placeInHand(ids, id, { target, after: direction === 1 }));
  }

  async function dropDraw(point?: CardDragPoint) {
    const dragged = stopDrag();
    if (!dragged?.pile || !point || !canDraw) return;
    const version = drag.version.current;
    const [hand, viewport, tray] = await Promise.all(['hand', 'scroll-area', 'groups-tray'].map(key => measureAnchor(anchors.current.get(key))));
    if (currentRound.current !== round || drag.version.current !== version || !contains(hand, point) ||
      !contains(viewport, point) || contains(tray, point)) return;
    act({ type: 'draw', source: dragged.pile }, undefined, false, point);
  }

  async function dropCard(point?: DiscardSpot) {
    const dragged = stopDrag();
    if (!dragged || dragged.pile || !point || !viewer || !canEditHand) return;
    const version = drag.version.current;
    const id = dragged.card.id;
    const fromHand = dragged.groupIndex === undefined;
    const ids = activeHand.map(card => card.id);
    const groups = viewer.finalGroups;
    const targetCards = groupsOpen && !showOpeningGroups && !dragged.cards ? groups.flatMap(group => group.cards) : [];
    const handFaces = !fromHand && !dragged.cards ? ids.map(handFaceAnchor) : [];
    const keys = ['scroll-area', 'hand', 'final-strip', 'groups-tray', 'groups-tray-body', 'groups-tab', 'table-tools', 'table-viewport', 'table-felt',
      ...groups.map((_, index) => `final-group:${index}`), ...ids.map(handCardAnchor),
      ...targetCards.map(card => finalCardAnchor(card.id)), ...handFaces];
    const bounds = new Map(await Promise.all(keys.map(async key => [key, await measureAnchor(anchors.current.get(key))] as const)));
    const current = currentRound.current;
    if (current?.players[viewer.id] !== viewer || (!solo && current !== round) ||
      (moveRef.current && (!solo || current.currentPlayer === 0)) || drag.version.current !== version) return;

    const viewport = bounds.get('scroll-area');
    const inTray = contains(bounds.get('groups-tray'), point);
    const inTrayBody = contains(bounds.get('groups-tray-body'), point);
    const inHand = contains(viewport, point) && contains(bounds.get('hand'), point);
    const onFelt = !inHand && !contains(bounds.get('table-tools'), point) &&
      contains(bounds.get('table-viewport'), point) && contains(bounds.get('table-felt'), point);
    if (dragged.cards && fromHand && !inHand) {
      const action = { type: 'group', ids: dragged.cards.map(card => card.id) } as const;
      if ((contains(bounds.get('groups-tab'), point) || (inTrayBody && !showOpeningGroups)) &&
        act(action, undefined, false, point)) {
        setGroupsOpen(false);
        setShowOpeningGroups(false);
      } else if (!inTray && onFelt) {
        if (act(action, undefined, false, point) && showsDubliPairs(dragged.cards.length)) setGroupsOpen(false);
      }
      return;
    }
    if (inTray) {
      if (inTrayBody && !dragged.cards && contains(bounds.get('final-strip'), point)) {
        const groupIndex = groups.findIndex((_, index) => contains(bounds.get(`final-group:${index}`), point));
        if (groupIndex >= 0 && groupIndex !== dragged.groupIndex) {
          // The last rendered card is on top when card faces overlap.
          const targetCard = [...groups[groupIndex].cards].reverse().find(card => contains(bounds.get(finalCardAnchor(card.id)), point));
          if (dragged.groupIndex === undefined) {
            if (targetCard) swapWithHand(groupIndex, id, targetCard.id);
            else act({ type: 'extend-final', groupIndex, cardId: id }, undefined, true);
          } else {
            const move = { fromGroupIndex: dragged.groupIndex, toGroupIndex: groupIndex, cardId: id };
            act(targetCard ? { ...move, type: 'swap-final', targetCardId: targetCard.id }
              : { ...move, type: 'move-final' }, undefined, true);
          }
        }
      }
      return;
    }
    const felt = bounds.get('table-felt');
    if (felt && fromHand && (canDiscard || readyToWin) && onFelt) {
      const spot = discardSpotAt({ x: felt.x, y: felt.y, width: felt.w, height: felt.h }, point);
      if (spot) {
        if (dubli && selectedCards.length > 1) setGroupMessage('Drag one of the selected cards to lay down the Dubli pairs.');
        else throwCard(id, spot);
        return;
      }
    }
    if (!viewport || !inHand) return;
    if (dragged.groupIndex !== undefined && !dragged.cards) {
      const handId = [...ids].reverse().find(cardId => contains(bounds.get(handFaceAnchor(cardId)), point));
      if (handId) {
        swapWithHand(dragged.groupIndex, handId, id);
        return;
      }
    }
    const slots = ids.flatMap(id => {
      const box = bounds.get(handCardAnchor(id));
      return box ? [{ id, bounds: box }] : [];
    });
    const placement = handPlacementAt(slots, viewport, point);
    if (dragged.groupIndex !== undefined && !act({
      type: 'return-final', groupIndex: dragged.groupIndex, cardId: dragged.cards ? undefined : id,
    }, undefined, true)) return;

    if (dragged.cards && !fromHand) {
      const index = placement ? ids.indexOf(placement.target) + Number(placement.after) : ids.length;
      ids.splice(index, 0, ...dragged.cards.map(card => card.id));
      handOrder.setOrder(ids);
    } else {
      handOrder.setOrder(placeInHand(ids, id, placement));
    }
    setChoosingDiscard(false);
    setGroupMessage(undefined);
  }

  function shownGroups(seat: number, besideHand = false) {
    if (!round) return null;
    const current = round.players[seat];
    const editing = privateGroup?.player.id === seat;
    const player = editing ? privateGroup.player : current;
    const pending = editing ? current : playback?.before.currentPlayer === seat ? playback.after.players[seat] : undefined;
    return <ShownGroups player={player} pending={pending} anchor={anchor} besideHand={besideHand} />;
  }

  const transferLayer = playback && <CardTransfer transfer={playback.transfer} anchors={anchors.current} onComplete={finishMove} dense={wide} />;
  const discardLifted = playback?.transfer.liftDiscard;

  if (!round) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
        <Stack.Screen options={{ title: 'Marriage table', headerShown: true }} />
        <ScrollView contentContainerStyle={styles.setup}>
          <Text style={styles.eyebrow}>{solo?'SOLO PRACTICE':'LOCAL PASS & PLAY'}</Text>
          <Pressable accessibilityRole="button" style={styles.secondaryButton} onPress={()=>setSolo(v=>!v)}><Text style={styles.secondaryButtonText}>{solo?'Solo · switch to local multiplayer':'Local multiplayer · switch to solo'}</Text></Pressable>
          {solo&&<><Pressable accessibilityRole="button" style={styles.secondaryButton} onPress={()=>setDifficulty(v=>v==='easy'?'medium':v==='medium'?'hard':'easy')}><Text style={styles.secondaryButtonText}>Difficulty: {difficulty} · tap to change</Text></Pressable><Text style={styles.lead}>You and 1–4 computers. Easy practices basic groups; Medium preserves useful cards; Hard searches competing group combinations. Computers cannot see your hand or hidden maal.</Text></>}
          <Text style={styles.title}>Set the table</Text>
          <Text style={styles.lead}>Choose 2–5 players. Everyone receives 21 cards from three complete decks.</Text>

          <View style={styles.counterCard}>
            <Pressable accessibilityLabel="Remove player" style={styles.counterButton} onPress={() => setPlayerCount((count) => Math.max(2, count - 1))}><Text style={styles.counterButtonText}>−</Text></Pressable>
            <View><Text style={styles.counterNumber}>{playerCount}</Text><Text style={styles.counterLabel}>PLAYERS</Text></View>
            <Pressable accessibilityLabel="Add player" style={styles.counterButton} onPress={() => setPlayerCount((count) => Math.min(5, count + 1))}><Text style={styles.counterButtonText}>+</Text></Pressable>
          </View>

          <View style={styles.nameList}>
            {!solo&&Array.from({ length: playerCount }, (_, index) => (
              <TextInput key={index} value={names[index]} onChangeText={(value) => updateName(index, value)} maxLength={18} selectTextOnFocus style={styles.nameInput} accessibilityLabel={`Player ${index + 1} name`} />
            ))}
          </View>

          <View style={styles.moneySetup}>
            <View style={styles.moneyField}><Text style={styles.moneyLabel}>STARTING PLAY MONEY</Text><View style={styles.moneyInputRow}><Text style={styles.moneyPrefix}>$</Text><TextInput value={startingBalanceInput} onChangeText={setStartingBalanceInput} keyboardType="decimal-pad" style={styles.moneyInput} accessibilityLabel="Starting play money" /></View></View>
            <View style={styles.moneyField}><Text style={styles.moneyLabel}>DOLLARS PER POINT</Text><View style={styles.moneyInputRow}><Text style={styles.moneyPrefix}>$</Text><TextInput value={stakeInput} onChangeText={setStakeInput} keyboardType="decimal-pad" style={styles.moneyInput} accessibilityLabel="Dollars per point" /></View></View>
          </View>
          <Text style={styles.playMoneyNote}>Play money only—no deposits, withdrawals, or real-money value.</Text>

          <View style={styles.deckPreview}>
            <PlayingCard faceDown compact />
            <View style={styles.deckCopy}><Text style={styles.deckTitle}>Three decks. 156 cards.</Text><Text style={styles.deckText}>A fresh Fisher–Yates shuffle is created for every round.</Text></View>
          </View>

          <Pressable accessibilityRole="button" style={styles.primaryButton} onPress={() => startRound(false)}><Text style={styles.primaryButtonText}>Shuffle & deal</Text></Pressable>
          <Text style={styles.prototypeNote}>Bhoos/Pagat preset. Winning and maal settle against each player’s local play-money wallet.</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  let resultOverlay;
  if (round.winnerId !== undefined) {
    const winner = round.players.find(player => player.id === round.winnerId)!;
    const score = round.result?.find(row => row.id === winner.id);
    const winningGroups = winner.dubli ? (winner.dublis ?? []).map(cards => ({ cards })) : [...winner.openingGroups, ...winner.finalGroups];
    const stake = Math.max(0.01, Number(stakeInput) || 1);
    resultOverlay = <TableResult winnerSeat={winner.id}>
        <ResultPanel title={solo && winner.id === 0 ? 'You win!' : `${winner.name} wins!`} detail={winner.dubli ? `Dubli · ${winningGroups.length} pairs` : `Valid declaration · ${winningGroups.length} groups`}
          score={score && `${formatMoney(score.change, true)} this round · ${score.maalPoints} maal`}>
          {!!score?.dubliPoints && <Text style={styles.dubliResultBonus}>
            Dubli bonus {formatPoints(score.dubliPoints)} ({formatMoney(score.dubliPoints * stake, true)})
          </Text>}
          <View style={styles.winningGroups}>
            {winningGroups.map((group, index) => <View key={index} style={styles.winningGroup}>
              {group.cards.map(card => <Text key={card.id} style={[styles.winningCard, (card.suit === 'hearts' || card.suit === 'diamonds') && styles.negative]}>{card.rank}{resultSuits[card.suit]}</Text>)}
            </View>)}
          </View>
        </ResultPanel>
        <View style={styles.ledger}>
          <Text accessibilityRole="header" style={styles.ledgerTitle}>Round ledger and maal breakdown</Text>
          <Text style={styles.ledgerRate}>Pagat settlement · {formatMoney(stake)} per point</Text>
          <View style={styles.scoreTable}>
            <View style={styles.scoreHeader}>
              <Text style={[styles.scoreCell, styles.scoreName]}>Player</Text>
              <Text style={[styles.scoreCell, styles.maalColumn]}>Maal</Text>
              <Text style={styles.scoreCell}>Change</Text>
              <Text style={styles.scoreCell}>Balance</Text>
            </View>
            {round.result?.map(row => (
              <View key={row.id} style={styles.scoreEntry}>
                <View style={[styles.scoreRow, row.id === winner.id && styles.winnerRow]}>
                  <View style={styles.scoreName}>
                    <Text style={styles.scorePlayer}>{row.name}{row.id === winner.id ? ' · Winner' : ''}</Text>
                    <Text style={styles.scoreSeen}>{row.hasSeenMaal ? 'Seen maal' : 'Unseen maal'}</Text>
                  </View>
                  <Text style={[styles.scoreCell, styles.maalColumn]}>{row.maalPoints}</Text>
                  <Text style={[styles.scoreCell, row.change > 0 && styles.positive, row.change < 0 && styles.negative]}>
                    {formatMoney(row.change, row.change > 0)}
                  </Text>
                  <Text style={styles.scoreCell}>{formatMoney(row.closingBalance)}</Text>
                </View>
                <View style={styles.breakdown}>
                  <Text style={styles.breakdownText}>
                    {row.breakdown.length ? row.breakdown.map(item => `${item.label} ×${item.count} = ${item.points}`).join('  +  ')
                      : row.hasSeenMaal ? '0 maal scored' : 'Unseen maal scores 0'}
                  </Text>
                  <Text style={styles.breakdownPoints}>
                    Maal exchange {formatPoints(row.maalExchangePoints)} · Win payment {formatPoints(row.winPoints)}
                    {!!row.dubliPoints && ` · Dubli bonus ${formatPoints(row.dubliPoints)}`}
                  </Text>
                </View>
              </View>
            ))}
          </View>
          <Text style={styles.settlementNote}>
            {winner.dubli ? `Each opponent pays the winner ${DUBLI_WIN_BONUS} extra points for finishing with eight pairs.`
              : 'Each opponent pays the winner 3 points if they saw maal and 10 points if they did not.'}
          </Text>
        </View>
        <Pressable accessibilityRole="button" style={styles.goldButton} onPress={() => startRound(true)}><Text style={styles.goldButtonText}>Next round · keep balances</Text></Pressable>
        <Pressable accessibilityRole="button" style={styles.newTableButton} onPress={() => setRound(undefined)}><Text style={styles.newTableText}>New table · reset balances</Text></Pressable>
    </TableResult>;
  }

  const topDiscard = round.discardPile.at(-1);
  const discardCaption = topDiscard && `${topDiscard.rank}${resultSuits[topDiscard.suit]} · ${lastDiscard?.card.id !== topDiscard.id ? 'Top discard'
    : lastDiscard.name === 'You' && solo ? 'You discarded' : `Discarded by ${lastDiscard.name}`}`;
  const settled = round.winnerId !== undefined;
  const handReady = !dealing && !settled && !botTurn && round.handVisible;
  const handShown = handReady || botTurn;
  const spread = wide && handShown && handSpread;
  const canDraw = handReady && !privateHandMoving && !heldCard && !round.hasDrawn;
  const stockCount = drawableStockCount(round);
  const availableStock = availableStockCount(round);
  const canDrawStock = canDraw && availableStock > 0;
  const tapStock = () => act({ type: 'draw', source: 'stock' });
  const dubli = !!viewer?.dubli;
  const dublis = viewer?.dublis ?? [];
  const showsDubliPairs = (count: number) => dubli && (dublis.length + count / 2 === DUBLI_TO_WIN ||
    (dublis.length < DUBLI_TO_SEE && dublis.length + count / 2 >= DUBLI_TO_SEE));
  const finalGroupsReady = !!viewer && usesFinalGroups(viewer);
  const readyToWin = handReady && round.hasDrawn && !!activePlayer && canDeclareMarriage(activePlayer);
  const canDiscard = handReady && round.hasDrawn && !readyToWin && !moving;
  const draggingWinningCard = readyToWin && !!heldCard && heldCard.groupIndex === undefined && !bundle;
  const maalReady = handReady && !!viewer && marriageMaalReady(viewer);
  const readyToSee = maalReady && !viewer?.hasDiscarded;
  const waitingForMaal = maalReady && !!viewer?.hasDiscarded;
  const minGroupSize = dubli ? 2 : 3;
  const showMaalControl = readyToSee && (!dubli || selectedCards.length < 2 || dublis.length >= DUBLI_TO_WIN);
  const canEditHand = handShown && !privateHandMoving && !pileDrag;
  const canRestoreGroupEdit = canEditHand && !drag.source;
  const canArrangeGroups = canEditHand && !!viewer;
  const canBuildGroup = canArrangeGroups && (dubli ? dublis.length < (botTurn ? DUBLI_TO_SEE : DUBLI_TO_WIN) : !marriageMaalReady(viewer));
  const canGroup = canBuildGroup && !drag.source && selectedCards.length >= minGroupSize;
  const showGroupDrop = finalGroupsReady && (selectedCards.length > 1 || grouping);
  const heldGroupIndex = heldCard?.groupIndex;
  const heldGroup = heldGroupIndex === undefined ? undefined : viewer?.finalGroups[heldGroupIndex];
  const canMoveHeldCard = heldCard && !bundle && round.maalCard && (heldGroup
    ? validateFinalGroup(heldGroup.cards.filter(card => card.id !== heldCard.card.id), round.maalCard).valid
    : !handReady || !round.hasDrawn || activeHand.length > 1);
  const cardWidth = spread ? sizes.short.width : tableCard.width;
  const handAdvance = cardAdvance(handWidth, cardWidth, activeHand.length, 2);
  const handSpacing = handAdvance - cardWidth;
  const previewCards = heldCard
    ? [...(bundle?.filter(card => card.id !== heldCard.card.id).slice(0, 2) ?? []), heldCard.card]
    : drag.source?.pile === 'stock' ? [undefined] : drag.source?.pile === 'discard' ? [drag.source.card] : undefined;
  const visibleTiplu = viewer?.hasSeenMaal ? round.maalCard : undefined;
  const totalMaal = viewer && visibleTiplu ? scorePlayerMaal(viewer, visibleTiplu).total : undefined;
  const tipluBadge = visibleTiplu && <View accessible
    accessibilityLabel={`Maal card (Tiplu) is ${visibleTiplu.rank} of ${visibleTiplu.suit}`}
    style={styles.handTiplu}>
    <Text style={styles.handTipluLabel}>Tiplu</Text>
    <Text style={[styles.handTipluFace, (visibleTiplu.suit === 'hearts' || visibleTiplu.suit === 'diamonds') && styles.handTipluRed]}>
      {visibleTiplu.rank}{resultSuits[visibleTiplu.suit]}
    </Text>
  </View>;
  const ownBalance = formatMoney(wallets[viewer!.id] ?? 0);
  const ownSeat = <><View style={styles.handSeat} testID="marriage-own-seat">
    <View style={styles.handSeatSummary}>
      <TableSeatAvatar seat={viewer!.id} active={handReady} seen={handShown && !!visibleTiplu} compact />
      {handShown && tipluBadge}
    </View>
    <View style={styles.handSeatValues} accessible
      accessibilityLabel={`Your seat, ${viewer!.name}, ${ownBalance} play money${handShown && totalMaal !== undefined ? `, ${totalMaal} maal` : ''}`}>
      <Text numberOfLines={1} style={styles.handBalance}>{ownBalance}</Text>
      {handShown && totalMaal !== undefined && <Text numberOfLines={1} style={styles.seatMaal}>{totalMaal} maal</Text>}
    </View>
  </View>{shownGroups(viewer!.id, true)}</>;
  const botStatus = botError ? 'Paused' : moving ? 'Playing…' : 'Thinking…';
  const peekPlayer = maalPeekSeat === undefined ? undefined : round.players[maalPeekSeat];
  const turnName = settled ? 'Round complete' : peekPlayer ? `${peekPlayer.name} · see maal` : botTurn ? `${activePlayer?.name} · ${botStatus}`
    : handReady ? solo ? 'Your turn' : `${activePlayer?.name}’s turn`
    : solo ? 'Your turn' : `Pass the phone to ${activePlayer?.name}`;
  const instruction = settled ? undefined : peekPlayer ? 'Look at the Tiplu, then pass the phone.' : !handShown ? 'Reveal the hand when you’re ready.'
    : pileDrag ? 'Drop the card into your hand to draw it.'
    : grouping ? dubli ? 'Drop on the table to lay down your selected pairs.' : 'Drop on the felt to add a group.'
    : bundle ? 'Drop the group into your hand.'
    : heldGroup ? 'Drop on a card to swap or on open hand space to return it.'
    : heldCard && groupsOpen && !showOpeningGroups ? 'Drop on a group card to swap or on open group space to move.'
    : choosingDiscard ? 'Tap where you want the card to land.'
    : draggingWinningCard ? 'Drop anywhere on the table to declare.'
    : readyToWin ? 'Drag or double-tap your last card, or tap Declare.'
    : showMaalControl ? 'Tap See maal to reveal the Tiplu.'
    : dubli && canBuildGroup && selectedCards.length >= 2 ? 'Drag the selected pairs onto the table or tap Show pairs.'
    : waitingForMaal ? round.hasDrawn ? 'Discard a card to see maal.' : 'Draw and discard a card to see maal.'
    : spread ? 'Tap to select cards or drag to arrange them.'
    : botTurn ? viewer?.hasSeenMaal ? 'Reorder your hand or edit final groups.' : 'Arrange your hand and group cards while the computer plays.'
    : canBuildGroup && selectedCards.length >= minGroupSize ? 'Drag the selected cards onto the felt to group them.'
    : dubli ? 'Lay down seven matching pairs to see maal and eight to win.'
    : round.hasDrawn ? finalGroupsReady
      ? 'Build final groups or double-tap a card to discard it.'
      : 'Build opening groups or double-tap a card to discard it.'
    : finalGroupsReady ? 'Tap or drag from a pile to draw. You can build final groups now.'
      : 'Tap or drag from a pile to draw. Show three groups to see maal.';

  const tableCue = groupMessage ?? playback?.transfer.label ?? (settled ? undefined
    : !handShown || botTurn ? turnName
    : choosingDiscard ? 'Tap a landing spot'
    : readyToWin ? 'Ready to declare'
    : showMaalControl ? 'Maal available'
    : grouping ? 'Drop on the felt'
    : round.hasDrawn ? 'Group or discard'
    : 'Your turn · Draw');
  const stockControl = <CardDragGesture enabled={canDrawStock} onTap={tapStock}
    onDrag={point => drag.move({ pile: 'stock' }, point)} onEnd={dropDraw}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Draw from stock, ${availableStock} cards`}
      disabled={!canDrawStock} onPress={tapStock} style={[styles.pileButton, wide && styles.miniPileButton]}>
      <View ref={anchor('stock')} collapsable={false} style={tableCard}>
        {(stockCount > 0 || canDrawStock) && (pileDrag !== 'stock' || availableStock > 1) && <PlayingCard faceDown compact dense={wide} />}
      </View>
      <Text style={[styles.pileLabel, wide && styles.miniPileLabel]}>{!stockCount && canDrawStock ? 'Recycle stock' : `Stock · ${stockCount}`}</Text>
    </Pressable>
  </CardDragGesture>;
  const dubliControl = (handReady || (botTurn && !viewer?.hasSeenMaal)) && <TableAction rail
    icon={dubli ? '♦' : '♢'} iconOnly={wide && compactTools} label="Dubli" hint="Play Dubli" checked={dubli}
    emphasized={dubli} disabled={!canRestoreGroupEdit}
    onPress={() => { if (act({ type: 'toggle-dubli' })) { setGroupsOpen(false); setShowOpeningGroups(false); } }} />;

  return (
    <SafeAreaView style={styles.table} edges={wide ? ['top', 'left', 'right', 'bottom'] : ['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: 'Marriage table', headerShown: !wide }} />
      <TableScenery />
      <View ref={anchor('table')} collapsable={false} style={[styles.motionRoot, wide && styles.wideMotionRoot]}>
        <View ref={anchor('table-viewport')} collapsable={false} style={[styles.tabletop, wide && styles.wideTabletop, spread && styles.hidden]}>
          <ScrollView scrollEnabled={wide && !moving && !drag.source} style={wide && styles.feltScroll}
            contentContainerStyle={wide && styles.feltContent}>
            <CardTable deal={dealing && { cardsPerSeat: 21, packetSize: 3, firstSeat: dealing.firstPlayer, onComplete: finishDeal }}
              fill={wide} feltRef={anchor('table-felt')}
              seats={round.players.map(player => ({ id: player.id, name: player.name, cards: player.hand.length, status: `${player.hand.length} cards`, seenMaal: player.hasSeenMaal,
                balance: formatMoney(wallets[player.id] ?? 0), corner: marriageSeatCorner(player.id, viewer!.id, round.players.length) }))}
              viewer={viewer!.id} current={settled ? -1 : round.currentPlayer} currentCardsRef={botTurn ? anchor('computer-hand') : undefined}
              marriage
              renderSeatExtra={seat => shownGroups(seat.id)}
              feltOverlay={<>
                <View pointerEvents={choosingDiscard ? 'none' : 'box-none'}
                  style={[styles.stockStation, { marginTop: -(tableCard.height + overlap) / 2 }]} testID="marriage-stock-station">
                  {stockControl}
                  {!wide && <View style={styles.dubliControl}>{dubliControl}</View>}
                </View>
                <DiscardFelt viewer={viewer!.id} seats={round.players.length} wide={wide}
                  cards={round.discardPile} positions={discardPositions} pending={playback?.landing} lifted={discardLifted || pileDrag === 'discard'}
                  drawEnabled={canDraw} choosing={choosingDiscard} highlighting={choosingDiscard || grouping || draggingWinningCard || (!!heldCard && canDiscard)}
                  onDraw={() => act({ type: 'draw', source: 'discard' })}
                  onDrag={(card, point) => drag.move({ pile: 'discard', card }, point)} onDrop={dropDraw}
                  onPlace={spot => throwCard(selectedCardIds.length === 1 ? selectedCardIds[0] : undefined, spot)}
                  cardRef={anchor('discard')} />
                {!wide && <View pointerEvents="none" style={styles.ownShownGroups}>{shownGroups(viewer!.id)}</View>}
                {wide && !settled && !handShown && <View pointerEvents="box-none" style={styles.feltPrompt}>
                  {peekPlayer && round.maalCard ? <FeltChoices title={`Tiplu ${round.maalCard.rank}${resultSuits[round.maalCard.suit]}`}>
                    <TableAction rail label="Hide maal & pass phone" emphasized onPress={() => setMaalPeekSeat(undefined)} />
                  </FeltChoices> : <FeltChoices title={turnName}>
                    <TableAction rail label="Reveal my hand" emphasized onPress={() => setRound({ ...round, handVisible: true })} />
                  </FeltChoices>}
                </View>}
              </>}>
              {!wide && <View style={styles.portraitFeltSpace} />}
            </CardTable>
            {!dealing && !wide && <View style={styles.discardNote} accessibilityLiveRegion="polite">
              <Text numberOfLines={1} style={styles.discardNoteText}>Discard · {round.discardPile.length}{discardCaption ? ` · ${discardCaption}` : ''}</Text>
            </View>}
          </ScrollView>
          {!dealing && !wide && <View style={styles.turn}>
            <Text accessibilityRole="header" style={styles.turnName}>{turnName}</Text>
            <Text accessibilityLiveRegion="polite" style={styles.turnHelp}>{instruction}</Text>
          </View>}
          {handShown && groupsOpen && <View ref={anchor('groups-tray')} collapsable={false} style={[styles.groupTray, wide && [styles.wideGroupTray, { bottom: tableCard.height + toolsHeight + 26 }]]} testID="marriage-groups-tray">
            <View style={styles.trayToolbar}>
              {viewer?.hasSeenMaal && round.maalCard && <>
                <Text accessibilityLabel={`Tiplu is ${round.maalCard.rank} of ${round.maalCard.suit}`} style={styles.tiplu}>
                  Tiplu {round.maalCard.rank}{resultSuits[round.maalCard.suit]}
                </Text>
                {finalGroupsReady && <Pressable accessibilityRole="button" accessibilityState={{ selected: showOpeningGroups }}
                  disabled={privateHandMoving || !!drag.source} style={styles.trayButton} onPress={() => setShowOpeningGroups(visible => !visible)}>
                  <Text style={styles.trayButtonText}>{showOpeningGroups ? 'Show final groups' : 'Show opening groups'}</Text>
                </Pressable>}
              </>}
              <Pressable accessibilityRole="button" accessibilityLabel="Close groups" disabled={privateHandMoving || !!drag.source}
                style={[styles.trayButton, styles.closeTray]} onPress={() => setGroupsOpen(false)}>
                <Text style={styles.trayButtonText}>Close</Text>
              </Pressable>
            </View>
            <View ref={anchor('groups-tray-body')} collapsable={false} style={styles.trayScroll}>
              <ScrollView nestedScrollEnabled scrollEnabled={!privateHandMoving && !drag.source} contentContainerStyle={styles.trayContent}>
                {dubli ? <View style={styles.groupPanel}>
                  <View style={styles.openingHeader}>
                    <Text style={styles.openingTitle}>Dubli pairs {dublis.length}/{viewer?.hasSeenMaal || dublis.length === DUBLI_TO_WIN ? DUBLI_TO_WIN : DUBLI_TO_SEE}</Text>
                    <Text style={styles.openingHelp}>Same rank and suit</Text>
                  </View>
                  <ScrollView horizontal scrollEnabled={!privateHandMoving && !drag.source} contentContainerStyle={styles.groupsStrip}>
                    {dublis.map((cards, index) => <View key={cards[0].id} style={styles.dubliGroup}>
                      <View style={styles.groupCards}>{cards.map(card => <PlayingCard key={card.id} card={card} compact dense={short} />)}</View>
                      <Pressable accessibilityRole="button" accessibilityLabel={`Return Dubli pair ${index + 1} to hand`}
                        style={styles.returnGroup} disabled={!canArrangeGroups || !!drag.source}
                        onPress={() => act({ type: 'return-dubli', groupIndex: index })}>
                        <Text style={styles.returnGroupText}>Return pair</Text>
                      </Pressable>
                    </View>)}
                  </ScrollView>
                </View> : !finalGroupsReady || showOpeningGroups ? (
                  <View style={styles.groupPanel}>
                    <View style={styles.openingHeader}>
                      <Text style={styles.openingTitle}>Opening groups {viewer?.openingGroups.length ?? 0}/3</Text>
                      <Text style={styles.openingHelp}>Pure sequence or tunnella</Text>
                    </View>
                    {!!viewer?.openingGroups.length && <ScrollView ref={openingStrip} horizontal scrollEnabled={!privateHandMoving} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groupsStrip} onContentSizeChange={() => openingStrip.current?.scrollToEnd({ animated: true })}>
                      {viewer.openingGroups.map((group, groupIndex) => (
                        <View key={`group-${groupIndex}`} style={styles.openingGroup}>
                          <View style={styles.groupCards}>{group.cards.map((card, index) =>
                            <View key={card.id} style={index > 0 && { marginLeft: groupCardAdvance(group.cards.length) - sizes.compact.width - GROUP_CARD_GAP }}>
                              <PlayingCard card={card} compact highlighted={card.id === round.drawnCardId} />
                            </View>)}</View>
                          <View style={styles.groupMeta}><Text style={styles.groupKind}>{group.kind === 'tunnella' ? `Tunnella${group.isInitialTunnella ? ' · bonus' : ''}` : 'Pure sequence'}</Text>{
                            finalGroupsReady ? <Text style={styles.committedText}>Committed</Text> :
                              <Pressable accessibilityRole="button" accessibilityLabel={`Return opening group ${groupIndex + 1}`}
                                style={styles.returnGroup} disabled={!canRestoreGroupEdit}
                                onPress={() => act({ type: 'return-opening', groupIndex })}>
                                <Text style={styles.committedText}>Return</Text>
                              </Pressable>}</View>
                        </View>
                      ))}
                    </ScrollView>}
                  </View>
                ) : round.maalCard ? (
                  <View style={styles.groupPanel}>
                    <View style={styles.openingHeader}><Text style={styles.openingTitle}>Final groups · {viewer.finalGroups.length}</Text><Text style={styles.openingHelp}>{viewer.hand.length} loose cards</Text></View>
                    {showGroupDrop ? <View style={[styles.groupDrop, grouping && styles.groupDropActive]}>
                      <Text style={styles.groupDropLabel}>Drop selected cards to make a new group</Text>
                    </View> : <Text style={styles.groupEditHint}>{viewer.finalGroups.length
                      ? 'Drop on another card to swap. Drop on open group space to move one card.'
                      : 'Select cards and drag them here to make a group.'}</Text>}
                    {!!viewer.finalGroups.length && <View ref={anchor('final-strip')} collapsable={false}>
                      <ScrollView ref={drag.horizontal} horizontal scrollEnabled={!privateHandMoving && !drag.source} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groupsStrip}
                        scrollEventThrottle={16} onScroll={event => { drag.scroll.current.x = event.nativeEvent.contentOffset.x; }}
                        onContentSizeChange={width => {
                          if (width > drag.scroll.current.contentWidth && !drag.source) drag.horizontal.current?.scrollToEnd({ animated: true });
                          drag.scroll.current.contentWidth = width;
                        }}>
                        {viewer.finalGroups.map((group, groupIndex) => (
                          <View key={group.cards[0].id} ref={anchor(`final-group:${groupIndex}`)} collapsable={false} style={styles.openingGroup}>
                            {canMoveHeldCard && groupIndex !== heldGroupIndex &&
                              validateFinalGroup([...group.cards, heldCard.card], round.maalCard!).valid &&
                              <View pointerEvents="none" style={styles.dropOutline} testID="marriage-final-group-drop-highlight" />}
                            <View style={styles.finalGroupMeta}>
                              <Text style={[styles.groupKind, styles.finalGroupKind]}>{finalGroupLabel(group.kind)}</Text>
                              <CardDragGesture enabled={Boolean(canEditHand)} vertical
                                onTap={() => act({ type: 'return-final', groupIndex })}
                                onDrag={point => drag.move({ card: group.cards[0], cards: group.cards, groupIndex }, point)} onEnd={dropCard}>
                                <Pressable accessibilityRole="button" accessibilityLabel={`Return group ${groupIndex + 1} to hand`}
                                  disabled={!canEditHand || !!drag.source} style={styles.returnGroup} onPress={() => act({ type: 'return-final', groupIndex })}>
                                  <Text style={styles.returnGroupText}>↓ Return group</Text>
                                </Pressable>
                              </CardDragGesture>
                            </View>
                            <View style={styles.groupCards}>{group.cards.map((card, index) => {
                              const returning = heldCard?.card.id === card.id || bundle?.some(item => item.id === card.id) ||
                                playback?.transfer.movingIds?.includes(card.id);
                              const canSwap = heldCard && !bundle && groupIndex !== heldGroupIndex && round.maalCard &&
                                (!heldGroup || validateFinalGroup(replaceFinalGroupCard(heldGroup.cards, heldCard.card.id, card), round.maalCard).valid) &&
                                validateFinalGroup(replaceFinalGroupCard(group.cards, card.id, heldCard.card), round.maalCard).valid;
                              return <View key={card.id} ref={anchor(finalCardAnchor(card.id))} collapsable={false}
                                style={[sizes.compact, index > 0 && { marginLeft: groupCardAdvance(group.cards.length) - sizes.compact.width - GROUP_CARD_GAP }, returning && styles.cardLifted]} accessibilityElementsHidden={returning}
                                importantForAccessibility={returning ? 'no-hide-descendants' : 'auto'}>
                                <CardDragGesture enabled={Boolean(canEditHand)} onTap={() => act({ type: 'return-final', groupIndex, cardId: card.id })}
                                  onDrag={point => drag.move({ card, groupIndex }, point)} onEnd={dropCard}>
                                  <PlayingCard card={card} compact disabled={!canEditHand} highlighted={card.id === round.drawnCardId}
                                    onPress={() => act({ type: 'return-final', groupIndex, cardId: card.id })} />
                                </CardDragGesture>
                                {canSwap && <View pointerEvents="none" style={styles.swapOutline} testID="marriage-final-swap-highlight" />}
                              </View>;
                            })}</View>
                          </View>
                        ))}
                      </ScrollView>
                    </View>}
                  </View>
                ) : null}
              </ScrollView>
            </View>
          </View>}
        </View>
        {!dealing && <View ref={anchor('scroll-area')} collapsable={false} pointerEvents={wide && !handShown ? 'none' : 'auto'}
          style={[styles.scrollArea, wide && !spread && [styles.wideHandArea, { bottom: toolsHeight, height: tableCard.height + 20 }], spread && [styles.spreadArea, { marginBottom: toolsHeight }]]}>
        <ScrollView ref={drag.vertical} testID={spread ? 'marriage-hand-spread' : undefined} scrollEnabled={(!wide || spread) && !privateHandMoving && !drag.source}
          contentContainerStyle={[styles.tableContent, wide && styles.wideHandContent, spread && styles.spreadContent]}
          scrollEventThrottle={16} onScroll={event => { drag.scroll.current.y = event.nativeEvent.contentOffset.y; }}
          onContentSizeChange={(_, height) => { drag.scroll.current.contentHeight = height; }}>
          {settled ? wide && <View style={styles.handHandoff}>{ownSeat}</View>
          : (!handShown ? wide ? <View style={styles.handHandoff}>{ownSeat}</View> : peekPlayer && round.maalCard ? <View style={styles.peekRow}>
            <Text style={styles.turnName} accessibilityLabel={`Maal card (Tiplu) is ${round.maalCard.rank} of ${round.maalCard.suit}`}>
              Tiplu {round.maalCard.rank}{resultSuits[round.maalCard.suit]}
            </Text>
            <Pressable accessibilityRole="button" style={[styles.goldButton, styles.peekButton]} onPress={() => setMaalPeekSeat(undefined)}>
              <Text style={styles.goldButtonText}>Hide maal & pass phone</Text>
            </Pressable>
          </View> : (
            <Pressable accessibilityRole="button" style={[styles.goldButton, styles.revealButton]}
              onPress={() => setRound({ ...round, handVisible: true })}><Text style={styles.goldButtonText}>Reveal my hand</Text></Pressable>
          ) : <>
            <View ref={anchor('hand')} collapsable={false}
              style={[styles.handArea, wide && !spread && styles.wideHand, spread && styles.spreadHand]} testID="marriage-hand">
              {(pileDrag || heldCard?.groupIndex !== undefined) && <View pointerEvents="none" style={styles.dropOutline} testID="marriage-hand-drop-highlight" />}
              {wide && !spread ? ownSeat : <View style={[styles.handHeader, spread && styles.spreadHeader]}>
                <TableSeatAvatar seat={viewer!.id} active={handReady} seen={totalMaal !== undefined} compact={spread} />
                <Text style={styles.handTitle}>Your hand <Text style={styles.handCount}>{activeHand.length}</Text></Text>
                <Text style={styles.portraitBalance} accessibilityLabel={`${ownBalance} play money`}>{ownBalance}</Text>
                <View style={styles.maalTotal}>
                  {tipluBadge}
                  <Image source={require('../../assets/icons/maal-chip.png')} style={styles.maalChip} />
                  <Text style={styles.selectedCount}>{totalMaal === undefined ? 'Maal hidden' : `${totalMaal} maal`}</Text>
                </View>
              </View>}
              {!wide && handShown && <Text style={styles.handDragHint}>Drag to reorder · Tap to select</Text>}
              <View style={[styles.handGrid, wide && !spread && styles.wideHandGrid, spread && styles.spreadGrid]}
                onLayout={wide ? event => setHandWidth(event.nativeEvent.layout.width) : undefined}>
                {activeHand.map((card, index) => {
                  const maalRole = visibleTiplu ? getMaalRole(card, visibleTiplu) : undefined;
                  const isNew = card.id === round.drawnCardId;
                  const lifted = privateGroup?.transfer.movingIds?.includes(card.id) || heldCard?.card.id === card.id || bundle?.some(item => item.id === card.id) ||
                    playback?.transfer.movingIds?.includes(card.id);
                  const canSwap = heldCard && heldGroup && !bundle && round.maalCard &&
                    validateFinalGroup(replaceFinalGroupCard(heldGroup.cards, heldCard.card.id, card), round.maalCard).valid;
                  return <View key={card.id} ref={anchor(handCardAnchor(card.id))} collapsable={false}
                    style={[styles.cardSlot, spread && { width: sizes.short.width, minHeight: sizes.short.height + 2, marginBottom: 0 }, wide && !spread && index > 0 && { marginLeft: handSpacing }, lifted && styles.cardLifted]}>
                    <CardDragGesture enabled={Boolean(canEditHand)} onTap={() => toggleCard(card.id)}
                      onPointerTap={(canDiscard || readyToWin) && !moving && !drag.source && !(dubli && selectedCards.length > 1) ? () => {
                        if (discardTap.isDoubleTap(card.id, round)) throwCard(card.id);
                        else toggleCard(card.id);
                      } : undefined}
                      onDrag={point => {
                        discardTap.reset();
                        drag.move({
                          card,
                          cards: (dubli ? selectedCards.length > 1 : canBuildGroup && selectedCards.length >= 3) && selectedCardIds.includes(card.id)
                            ? selectedCards : undefined,
                        }, point);
                      }} onEnd={dropCard} onNudge={direction => nudgeCard(card.id, direction)}>
                      <CardFanContext.Provider value={wide && !spread && index < activeHand.length - 1 && handSpacing < 0 ? { advance: handAdvance } : undefined}>
                        <PlayingCard card={card} cardRef={anchor(handFaceAnchor(card.id))} compact dense={wide} short={spread} disabled={privateHandMoving}
                          dropTarget={Boolean(canSwap)}
                          selected={selectedCardIds.includes(card.id)}
                          highlighted={isNew} onPress={handShown ? () => toggleCard(card.id) : undefined}
                          onReorder={canEditHand && !drag.source ? direction => nudgeCard(card.id, direction) : undefined} />
                      </CardFanContext.Provider>
                    </CardDragGesture>
                    {!!(isNew || maalRole) && <View style={wide && styles.wideTags}>
                      {isNew && <Text style={styles.newTag}>New</Text>}
                      {maalRole && <Text style={styles.maalTag}>{maalRoleLabel(maalRole)}</Text>}
                    </View>}
                  </View>;
                })}
              </View>
            </View>
        </>)}
        {!!botError && botTurn && !wide && <>
          <Text style={styles.groupMessage}>{botError}</Text>
          <Pressable accessibilityRole="button" style={styles.goldButton} onPress={() => { setBotError(''); setRetry(n => n + 1); }}>
            <Text style={styles.goldButtonText}>Retry computer turn</Text>
          </Pressable>
        </>}
        {!wide && !settled && <Pressable disabled={moving || !!drag.source} onPress={() => setRound(undefined)} style={styles.resetButton}>
          <Text style={styles.resetButtonText}>End prototype round</Text>
        </Pressable>}
      </ScrollView>
      </View>}
      {wide && <View pointerEvents="box-none" style={styles.navigationTools}>
        <TableAction iconOnly icon="‹" label="Back" hint="Back to games" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
        <TableAction iconOnly icon={'⚙\uFE0E'} label="Settings" hint="Game settings" onPress={() => router.push('/settings')} />
      </View>}
      {!dealing && (handShown || wide) && <View ref={wide ? anchor('table-tools') : undefined} collapsable={wide ? false : undefined} pointerEvents={wide ? 'box-none' : 'auto'}
        style={[wide ? styles.tableTools : styles.actionDock, !wide && viewer?.hasSeenMaal && styles.portraitEditDock]}>
        {wide && handShown && <TableAction rail iconOnly={compactTools} icon={spread ? '▥' : '▦'} label={spread ? 'Fold' : 'Spread'}
          hint={spread ? 'Fold hand' : 'Spread hand'} expanded={spread} active={spread}
          disabled={privateHandMoving || !!drag.source} onPress={() => {
            discardTap.reset();
            setChoosingDiscard(false);
            if (!spread) setGroupsOpen(false);
            setHandSpread(!spread);
          }} />}
        {!wide && <Text accessibilityLiveRegion="polite" style={styles.dockNote}>{groupMessage ?? `${selectedCards.length} selected`}</Text>}
        {wide && !settled && <TableAction rail danger iconOnly={compactTools} icon="×" label="End" hint="End prototype round" disabled={moving || !!drag.source}
          onPress={() => setRound(undefined)} />}
        {wide && dubliControl}
        {wide && botTurn && !!botError && <TableAction iconOnly icon="↻" label="Retry computer turn" onPress={() => { setBotError(''); setRetry(n => n + 1); }} />}
        {wide && handShown && tableCue && <View pointerEvents="none" style={styles.cuePosition}>
          <Text accessibilityLiveRegion="polite" accessibilityLabel={[tableCue, instruction, discardCaption].filter(Boolean).join('. ')}
            numberOfLines={2} style={[styles.tableCue, !!(groupMessage || botError) && styles.cueError]}>{botError || tableCue}</Text>
        </View>}
        {handShown && <View pointerEvents={wide ? 'box-none' : 'auto'} style={[styles.actions, wide && styles.wideActions,
          !wide && viewer?.hasSeenMaal && styles.portraitEditActions]}>
          <View ref={anchor('groups-tab')} collapsable={false} style={grouping && styles.tabDrop}>
            <TableAction rail={wide} iconOnly={wide && compactActions} icon="▤" label={dubli ? `Pairs ${dublis.length}` : `Groups ${finalGroupsReady ? viewer!.finalGroups.length : `${viewer?.openingGroups.length ?? 0}/3`}`}
              hint={groupsOpen ? 'Hide groups' : 'Open groups'} active={groupsOpen} expanded={groupsOpen}
              disabled={privateHandMoving || !!drag.source} onPress={() => {
                setChoosingDiscard(false);
                setHandSpread(false);
                setGroupsOpen(open => !open);
              }} />
          </View>
          {showMaalControl ? <TableAction rail={wide} iconOnly={wide && compactActions} icon="M" emphasized label="See maal" hint={dubli ? "Show Dubli pairs & see maal" : "Show 3 groups & see maal"}
            disabled={!canArrangeGroups || !!drag.source} onPress={() => {
              if (act({ type: 'see-maal' })) {
                setHandSpread(false);
                setGroupsOpen(false);
              }
            }} />
            : <TableAction rail={wide} iconOnly={wide && compactActions} icon="+" label={dubli ? 'Show pairs' : 'Group'} hint={dubli ? 'Show selected Dubli pairs' : finalGroupsReady ? 'Add selected final group' : 'Add selected opening group'}
              emphasized={wide && canGroup} disabled={!canGroup} onPress={() => {
                if (!canGroup) return;
                if (act({ type: 'group', ids: selectedCards.map(card => card.id) })) {
                  setHandSpread(false);
                  setGroupsOpen(false);
                  setShowOpeningGroups(false);
                }
              }} />}
          {finalGroupsReady && <>
            <TableAction rail={wide} iconOnly={wide && compactTools} icon="↶" label="Undo" hint="Undo last group edit"
              disabled={!canRestoreGroupEdit || groupEdit?.action !== 'undo'} onPress={() => applyGroupEdit('undo')} />
            <TableAction rail={wide} iconOnly={wide && compactTools} icon="↷" label="Redo" hint="Redo last group edit"
              disabled={!canRestoreGroupEdit || groupEdit?.action !== 'redo'} onPress={() => applyGroupEdit('redo')} />
          </>}
          <TableAction rail={wide} iconOnly={wide && compactActions} icon={wide && choosingDiscard ? '×' : wide && readyToWin ? '★' : '↗'} label={choosingDiscard ? 'Cancel' : readyToWin ? 'Declare' : 'Discard'}
            hint={choosingDiscard ? 'Cancel throw' : readyToWin ? 'Declare game and discard' : 'Discard selected card'}
            active={choosingDiscard} emphasized={readyToWin || (wide && canDiscard && selectedCards.length === 1)} disabled={moving || !!drag.source || (!readyToWin && (!canDiscard || selectedCards.length !== 1))}
            onPress={() => {
              discardTap.reset();
              setHandSpread(false);
              setGroupsOpen(false);
              setChoosingDiscard(current => !current);
            }} />
        </View>}
      </View>}
      {transferLayer}
      {privateGroup && <CardTransfer transfer={privateGroup.transfer} anchors={anchors.current} onComplete={finishPrivateGroup} dense={wide} />}
      {previewCards && <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        testID="marriage-drag-preview" style={[styles.dragCard, tableCard, { transform: drag.position.getTranslateTransform() }]}>
        {previewCards.map((card, index) => {
          const offset = previewCards.length - index - 1;
          return <View key={card?.id ?? 'stock'} style={[styles.dragFanCard, { left: offset * 8, top: -offset * 5 }]}>
            <PlayingCard card={card} faceDown={!card} compact dense={wide} />
          </View>;
        })}
        {bundle && <Text style={styles.dragCount}>{bundle.length}</Text>}
      </Animated.View>}
      </View>
    {resultOverlay}
    </SafeAreaView>
  );
}

function secureRandomIndex(length: number): number {
  if (length <= 0) throw new Error('Cannot choose maal from an empty stock.');
  const value = Crypto.getRandomValues(new Uint32Array(1))[0];
  return value % length;
}

function formatMoney(value: number, includePlus = false): string {
  const sign = value < 0 ? '−' : includePlus ? '+' : '';
  return `${sign}$${Math.abs(value).toFixed(2)}`;
}

function formatPoints(value: number): string {
  const sign = value < 0 ? '−' : value > 0 ? '+' : '';
  return `${sign}${Math.abs(value)} pts`;
}

const resultSuits = { clubs: '♣', diamonds: '♦', hearts: '♥', spades: '♠' };

const styles = StyleSheet.create({
  winningGroups: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  winningGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, padding: 5, borderRadius: 6, backgroundColor: '#FFF8EA' },
  winningCard: { color: '#211A54', fontWeight: '800' },
  safeArea: { flex: 1, backgroundColor: '#EEF2FF' },
  setup: { padding: 22, paddingBottom: 48 },
  eyebrow: { color: '#B51C50', fontSize: 11, fontWeight: '900', letterSpacing: 1.5 },
  title: { color: '#211A54', fontSize: 38, fontWeight: '900', marginTop: 5 },
  lead: { color: '#44476B', fontSize: 16, lineHeight: 23, marginTop: 7 },
  counterCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#211A54', borderRadius: 20, padding: 16, marginTop: 24 },
  counterButton: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#4939A0', alignItems: 'center', justifyContent: 'center' },
  counterButtonText: { color: '#FFF8EA', fontSize: 30, lineHeight: 32 },
  counterNumber: { color: '#FFF8EA', fontSize: 32, fontWeight: '900', textAlign: 'center' },
  counterLabel: { color: '#FFBA36', fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  nameList: { gap: 9, marginTop: 18 },
  nameInput: { minHeight: 48, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C7CCEE', borderRadius: 13, color: '#211A54', fontSize: 16, fontWeight: '700', paddingHorizontal: 15 },
  moneySetup: { flexDirection: 'row', gap: 10, marginTop: 18 },
  moneyField: { flex: 1 },
  moneyLabel: { color: '#55577A', fontSize: 9, fontWeight: '900', letterSpacing: 0.8, marginBottom: 6 },
  moneyInputRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C7CCEE', borderRadius: 13, paddingHorizontal: 13 },
  moneyPrefix: { color: '#4148B4', fontSize: 17, fontWeight: '900' },
  moneyInput: { flex: 1, color: '#211A54', fontSize: 17, fontWeight: '900', paddingLeft: 4 },
  playMoneyNote: { color: '#55577A', fontSize: 10, lineHeight: 15, marginTop: 7 },
  deckPreview: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#DADFFC', borderRadius: 16, padding: 14, marginTop: 18 },
  deckCopy: { flex: 1, marginLeft: 14 },
  deckTitle: { color: '#211A54', fontSize: 15, fontWeight: '800' },
  deckText: { color: '#5F6B63', fontSize: 12, lineHeight: 17, marginTop: 3 },
  primaryButton: { minHeight: 54, backgroundColor: '#B51C50', borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, marginTop: 20 },
  primaryButtonText: { color: '#FFF', fontSize: 16, fontWeight: '900' },
  prototypeNote: { color: '#55577A', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 12 },
  handoffName: { color: '#FFF8EA', fontSize: 36, fontWeight: '900', textAlign: 'center', marginTop: 8 },
  handoffText: { color: '#D7DAFF', fontSize: 15, lineHeight: 22, textAlign: 'center', maxWidth: 310, marginTop: 9 },
  goldButton: { minHeight: 54, alignSelf: 'stretch', backgroundColor: '#FFBA36', borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 30 },
  goldButtonText: { color: '#211A54', fontSize: 16, fontWeight: '900' },
  table: { flex: 1, backgroundColor: '#DCDFFF' },
  motionRoot: { flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' },
  wideMotionRoot: { maxWidth: '100%', paddingHorizontal: 3, paddingBottom: 3 },
  hidden: { display: 'none' },
  tabletop: { paddingHorizontal: 12, paddingTop: 8, position: 'relative' },
  wideTabletop: { flex: 1, minHeight: 0, paddingHorizontal: 0, paddingTop: 3 },
  feltScroll: { flex: 1 },
  feltContent: { flexGrow: 1 },
  tableContent: { paddingHorizontal: 12, paddingBottom: 26 },
  wideHandArea: { position: 'absolute', flex: 0, left: '3%', right: '3%', zIndex: 8 },
  wideHandContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 2, paddingBottom: 0 },
  spreadArea: { marginTop: 46, borderRadius: 14, backgroundColor: '#F8F0E1' },
  spreadContent: { flexGrow: 1, justifyContent: 'center' },
  spreadHand: { padding: 5, backgroundColor: 'transparent', borderWidth: 0 },
  spreadHeader: { justifyContent: 'flex-start', marginBottom: 5, paddingHorizontal: 5, gap: 6 },
  spreadGrid: { alignItems: 'flex-start', justifyContent: 'center', gap: 4, marginTop: 5 },
  portraitFeltSpace: { height: 225 },
  stockStation: { position: 'absolute', left: '50%', top: '50%', width: 88, marginLeft: -44 },
  feltPrompt: { ...StyleSheet.absoluteFill, bottom: 44, justifyContent: 'center', alignItems: 'center', zIndex: 4 },
  dubliControl: { position: 'absolute', right: '100%', top: 6 },
  dubliGroup: { backgroundColor: '#DCDFFF', borderRadius: 10, padding: 6, alignItems: 'center', gap: 3 },
  ownShownGroups: { position: 'absolute', bottom: 4, left: '24%', right: '24%', minHeight: 16 },
  peekRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 8, backgroundColor: '#FFF5E6', borderRadius: 10 },
  peekButton: { marginTop: 0, minHeight: 44, alignSelf: 'center', paddingHorizontal: 10 },
  pileButton: { alignItems: 'center', minWidth: 61 },
  miniPileButton: { minWidth: 44 },
  pileLabel: { color: '#FFF8EA', fontSize: 11, fontWeight: '800', marginTop: 3 },
  miniPileLabel: { fontSize: 13, marginTop: 2 },
  cardLifted: { opacity: 0 },
  scrollArea: { flex: 1, minHeight: 0 },
  dragCard: { position: 'absolute', top: 0, left: 0, zIndex: 30, elevation: 9, opacity: 0.94 },
  dragFanCard: { position: 'absolute' },
  dragCount: { position: 'absolute', bottom: -6, right: -10, borderRadius: 12, paddingHorizontal: 7, paddingVertical: 3, overflow: 'hidden', color: '#FFF8EA', backgroundColor: '#291E64', fontSize: 12, fontWeight: '900' },
  dropOutline: { ...StyleSheet.absoluteFill, borderColor: '#326C53', borderWidth: 2, borderRadius: 13 },
  handDragHint: { color: '#645640', fontSize: 11, fontWeight: '700', marginBottom: 6 },
  discardNote: { minHeight: 19, justifyContent: 'center', paddingHorizontal: 6 },
  discardNoteText: { color: '#F6E1AA', fontSize: 11, fontWeight: '700' },
  turn: { paddingVertical: 6, paddingHorizontal: 9, gap: 2, borderRadius: 10, backgroundColor: '#FFF5E6', marginTop: 5, marginBottom: 5 },
  turnName: { color: '#211A54', fontSize: 18, fontWeight: '900' },
  turnHelp: { color: '#43594D', fontSize: 13, fontWeight: '600' },
  revealButton: { marginTop: 8 },
  handHandoff: { flexDirection: 'row', alignItems: 'center', gap: 7, justifyContent: 'center' },
  maalTotal: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 4 },
  maalChip: { width: 21, height: 21 },
  actionDock: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 4,
    backgroundColor: '#F5E5C8', borderTopWidth: 1, borderColor: '#BB9566', gap: 8 },
  navigationTools: { position: 'absolute', top: 2, left: 7, right: 7, flexDirection: 'row', justifyContent: 'space-between', zIndex: 9 },
  tableTools: { position: 'absolute', bottom: 2, left: 7, right: 7, zIndex: 10, flexDirection: 'row', alignItems: 'center', gap: 4 },
  cuePosition: { flex: 1, minWidth: 0, alignItems: 'center' },
  tableCue: { backgroundColor: '#1A1746', color: '#FDE8B0', borderRadius: 7, overflow: 'hidden', textAlign: 'center',
    paddingVertical: 3, paddingHorizontal: 6, fontSize: 13, fontWeight: '700' },
  cueError: { backgroundColor: '#633027', color: '#FFF4D5' },
  actions: { flexDirection: 'row', gap: 9 },
  wideActions: { gap: 4, marginLeft: 'auto', flexShrink: 0 },
  portraitEditDock: { flexDirection: 'column', alignItems: 'stretch' },
  portraitEditActions: { justifyContent: 'space-between', gap: 4 },
  dockNote: { color: '#291E64', fontWeight: '800', fontSize: 13, flexShrink: 1 },
  tabDrop: { backgroundColor: '#EED08D', borderRadius: 8 },
  handArea: { backgroundColor: '#F8F0E1', borderWidth: 1, borderColor: '#D6CAB5', borderRadius: 14, padding: 8 },
  wideHand: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: 'transparent',
    borderWidth: 0, paddingHorizontal: 1, paddingTop: 4, paddingBottom: 0 },
  handSeat: { width: 103, maxWidth: '25%', flexShrink: 0, alignItems: 'center', justifyContent: 'center', gap: 2 },
  handSeatSummary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  handSeatValues: { maxWidth: '100%', alignItems: 'center', gap: 1, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 6, backgroundColor: '#291E64' },
  handBalance: { color: '#F7D99A', fontSize: 13, fontWeight: '900', fontVariant: ['tabular-nums'] },
  portraitBalance: { color: '#285240', fontSize: 11, fontWeight: '900', fontVariant: ['tabular-nums'] },
  seatMaal: { color: '#FFF4D5', fontSize: 12, fontWeight: '900' },
  handTiplu: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 5, paddingVertical: 1,
    borderRadius: 5, backgroundColor: '#F9DA96' },
  handTipluLabel: { color: '#513117', fontSize: 12, fontWeight: '800', lineHeight: 16 },
  handTipluFace: { color: '#211A54', fontSize: 15, fontWeight: '900', lineHeight: 18 },
  handTipluRed: { color: '#A3312B' },
  handHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 4 },
  groupTray: { position: 'absolute', top: 5, bottom: 4, left: 8, right: 8, zIndex: 6, elevation: 7,
    maxWidth: 760, backgroundColor: '#FFF8EA', borderWidth: 2, borderColor: '#BE9653',
    borderRadius: 16, overflow: 'hidden' },
  wideGroupTray: { top: 47, left: 48, right: 48, alignSelf: 'center', width: '82%', borderRadius: 12 },
  trayToolbar: { flexDirection: 'row', flexShrink: 0, gap: 6, paddingHorizontal: 8, alignItems: 'center', backgroundColor: '#F2E3C6' },
  trayScroll: { flex: 1, minHeight: 0 },
  trayContent: { paddingHorizontal: 9, paddingVertical: 4 },
  trayButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  trayButtonText: { fontSize: 12, fontWeight: '900', color: '#234C3F' },
  closeTray: { marginLeft: 'auto', minWidth: 44, alignItems: 'center' },
  tiplu: { color: '#392764', fontWeight: '900', fontSize: 12 },
  groupPanel: { minHeight: 60 },
  openingHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  openingTitle: { color: '#211A54', fontSize: 19, fontWeight: '900', marginTop: 2 },
  openingHelp: { color: '#55577A', fontSize: 10, fontWeight: '700', textAlign: 'right' },
  groupsStrip: { flexDirection: 'row', gap: GROUP_GAP, paddingTop: GROUP_INSET, paddingRight: 5 },
  openingGroup: { width: GROUP_WIDTH, backgroundColor: '#DCDFFF', borderRadius: 13, padding: GROUP_INSET },
  groupCards: { flexDirection: 'row', gap: GROUP_CARD_GAP },
  groupMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  swapOutline: { ...StyleSheet.absoluteFill, borderColor: '#276B54', borderWidth: 3, borderRadius: 9 },
  groupEditHint: { color: '#786140', fontSize: 12, lineHeight: 17, marginTop: 3 },
  groupDrop: { marginTop: 7, padding: 8, minHeight: 38, justifyContent: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: '#82947E', borderRadius: 8 },
  groupDropActive: { backgroundColor: '#DDECE0', borderColor: '#326C53' },
  groupDropLabel: { color: '#294E3C', fontSize: 12, fontWeight: '800', textAlign: 'center' },
  finalGroupMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  finalGroupKind: { flex: 1 },
  returnGroup: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, borderRadius: 8, backgroundColor: '#FAF2DF' },
  returnGroupText: { color: '#392764', fontSize: 11, fontWeight: '800' },
  groupKind: { flexShrink: 1, color: '#4148B4', fontSize: 12, fontWeight: '900' },
  committedText: { color: '#55577A', fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  secondaryButton: { minHeight: 46, backgroundColor: '#4148B4', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  secondaryButtonText: { color: '#FFF', fontSize: 14, fontWeight: '900' },
  maalButton: { minHeight: 50, backgroundColor: '#FFBA36', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  maalButtonText: { color: '#211A54', fontSize: 14, fontWeight: '900' },
  groupMessage: { color: '#392764', fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: 9 },
  handTitle: { color: '#211A54', fontSize: 18, fontWeight: '900' },
  handCount: { color: '#B51C50' },
  selectedCount: { color: '#55577A', fontSize: 12 },
  handGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 8 },
  wideHandGrid: { flex: 1, minWidth: 0, flexWrap: 'nowrap', justifyContent: 'center', gap: 0, marginTop: 1 },
  wideTags: { flexDirection: 'row', gap: 2 },
  cardSlot: { alignItems: 'center', marginBottom: 5 },
  maalTag: { color: '#FFF', backgroundColor: '#B51C50', borderRadius: 5, overflow: 'hidden', fontSize: 10, fontWeight: '900', paddingHorizontal: 4, paddingVertical: 2, marginTop: 2 },
  newTag: { color: '#FFF', backgroundColor: '#2B7BBB', borderRadius: 5, overflow: 'hidden', fontSize: 10, fontWeight: '900', paddingHorizontal: 5, paddingVertical: 2, marginTop: 2 },
  buttonDisabled: { opacity: 0.42 },
  resetButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  resetButtonText: { color: '#7A211D', fontSize: 13, fontWeight: '700' },
  ledger: { alignSelf: 'stretch', marginTop: 16, gap: 6 },
  ledgerTitle: { color: '#FFF8EA', fontSize: 18, fontWeight: '900' },
  ledgerRate: { color: '#D7DAFF', fontSize: 12 },
  scoreTable: { alignSelf: 'stretch', backgroundColor: '#FFF8EA', borderRadius: 16, overflow: 'hidden' },
  scoreHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFBA36', paddingVertical: 10, paddingHorizontal: 10 },
  scoreEntry: { borderTopWidth: 1, borderTopColor: '#E3D7C2' },
  scoreRow: { flexDirection: 'row', alignItems: 'center', minHeight: 58, paddingVertical: 9, paddingHorizontal: 10 },
  scoreCell: { flex: 1, color: '#211A54', fontSize: 11, fontWeight: '800', textAlign: 'right' },
  scoreName: { flex: 1.5, minWidth: 0, textAlign: 'left' },
  maalColumn: { flex: 0.62 },
  winnerRow: { backgroundColor: '#FAEDCE' },
  scorePlayer: { color: '#211A54', fontSize: 12, fontWeight: '900' },
  scoreSeen: { color: '#55577A', fontSize: 9, marginTop: 2 },
  dubliResultBonus: { color: '#FFDF9A', fontSize: 14, textAlign: 'center', fontWeight: '800' },
  breakdown: { gap: 3, backgroundColor: '#EEF2FF', paddingVertical: 8, paddingHorizontal: 10 },
  breakdownText: { color: '#392764', fontSize: 12, lineHeight: 17 },
  breakdownPoints: { color: '#394D41', fontSize: 12, lineHeight: 17, fontWeight: '700' },
  positive: { color: '#4148B4' },
  negative: { color: '#B51C50' },
  settlementNote: { color: '#D7DAFF', fontSize: 11, lineHeight: 17, alignSelf: 'center', textAlign: 'center', marginTop: 3, maxWidth: 460 },
  newTableButton: { minHeight: 48, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  newTableText: { color: '#FFF8EA', fontSize: 13, fontWeight: '800' },
});
