import { TableResult, TableShowdown } from '@/src/components/TableResult';
import { PlayColumns, useWidePlay } from '@/src/components/PlayColumns';
import { TableAction } from '@/src/components/TableAction';
import { ScoreTable } from '@/src/components/ScoreTable';
import { TableHand } from '@/src/components/TableHand';
import { CardTable } from '@/src/components/CardTable';
import { CardDealMotion } from '@/src/components/CardDealMotion';
import { CardDragGesture, type CardDragPoint } from '@/src/components/CardDragGesture';
import { measureAnchor, type CardAnchor } from '@/src/components/CardTransfer';
import { KittiPotStack, KittiShowdown } from '@/src/components/kitti/KittiShowdown';
import { TableScenery } from '@/src/components/TableScenery';
import { useTableDrag } from '@/src/components/useTableDrag';
import { HandOrderControls } from '@/src/components/HandOrderControls';
import { useHandOrder } from '@/src/hooks/useHandOrder';
import { ResultDetails, ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { cardReorderActions, PlayingCard, suitSymbols } from '@/src/components/PlayingCard';
import { compareFlashHands, flashHandLabels, rankFlashHand, type FlashCard, type FlashSequenceRule } from '@/src/games/flash/engine';
import { dealKitti, resolveKitti, splitCarriedPot, validateKittiGroups, type KittiGroups, type KittiResolution } from '@/src/games/kitti/engine';
import { contains } from '@/src/games/handLayout';

import {chooseKittiGroups,type Difficulty} from '@/src/games/kitti/computer';

type DraftGroup = { slot: number; cards: FlashCard[] };
type KittiPlayer = { id: number; name: string; hand: FlashCard[]; draft: DraftGroup[]; groups: FlashCard[][]; status: 'arranging' | 'ready' | 'packed' };
type SplitDraft = Pick<KittiPlayer, 'hand' | 'draft'>;
type SplitEdit = { target: SplitDraft; order?: string[]; action: 'undo' | 'redo' };
type KittiResult = { resolution: KittiResolution; ledgers: number[]; wonByPacking?: boolean };
type KittiRound = { players: KittiPlayer[]; dealer: number; currentPlayer: number; boot: number; pot: number; carriedIn: number; turnReady: boolean; result?: KittiResult };
type PendingSettlement = { round: KittiRound; result: KittiResult };
type FinalSummary = { names: string[]; ledgers: number[]; sharedPot: number };
const GROUP_PREVIEW = { width: 82, height: 76 };

export default function KittiPlayScreen() {
  const { wide } = useWidePlay();
  const [playerCount, setPlayerCount] = useState(4);
  const [names, setNames] = useState(Array.from({ length: 5 }, (_, index) => `Player ${index + 1}`));
  const [bootInput, setBootInput] = useState('10');
  const [sequenceRule, setSequenceRule] = useState<FlashSequenceRule>('akq-high');
  const [ledgers, setLedgers] = useState<number[]>([]);
  const [round, setRound] = useState<KittiRound>();
  const [splitEdit, setSplitEdit] = useState<SplitEdit>();
  const [dealing, setDealing] = useState<KittiRound>();
  const [settling, setSettling] = useState<PendingSettlement>();
  const dealRef = useRef<KittiRound | null>(null);
  const settlementRef = useRef<PendingSettlement | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [draggingGroup, setDraggingGroup] = useState(false);
  const groupDrop = useRef<CardAnchor>(null);
  const handTarget = useRef<CardAnchor>(null);
  const controls = useRef<ComponentRef<typeof ScrollView>>(null);
  const stagedTargets = useRef(new Map<number, CardAnchor>());
  const dragLayer = useRef<CardAnchor>(null);
  const [message, setMessage] = useState<string>();
  const [finalSummary, setFinalSummary] = useState<FinalSummary>();

  const initialSolo = useInitialSolo();
  const { cue } = useGameFeedback();
  const [solo,setSolo]=useState(initialSolo),[difficulty,setDifficulty]=useState<Difficulty>('easy');
  const [botError,setBotError]=useState(''),[retry,setRetry]=useState(0);
  const botTurn=!!round&&!round.result&&solo&&round.currentPlayer!==0;
  const activePlayer = round?.players[round.currentPlayer];
  const draft = activePlayer?.draft ?? [];
  const canArrange = !!round?.turnReady && !round.result && !botTurn && activePlayer?.status === 'arranging' && !settling;
  const { source: draggedSlot, position: dragPosition, move: liftGroup, drop: dropGroup, cancel: cancelGroupDrag } =
    useTableDrag<number>(canArrange ? round : undefined, () => dragLayer.current ?? undefined, handTarget, GROUP_PREVIEW);

  const finishDeal = useCallback(() => {
    const accepted = dealRef.current;
    if (!accepted) return;
    dealRef.current = null;
    setRound(accepted);
    setDealing(undefined);
  }, []);

  const finishSettlement = useCallback(() => {
    const accepted = settlementRef.current;
    if (!accepted) return;
    settlementRef.current = null;
    setLedgers(accepted.result.ledgers);
    setRound({ ...accepted.round, turnReady: false, result: accepted.result });
    setSettling(undefined);
  }, []);

  useFocusEffect(useCallback(() => () => {
    cancelGroupDrag();
    finishDeal();
    finishSettlement();
  }, [cancelGroupDrag, finishDeal, finishSettlement]));

  useFocusEffect(useCallback(()=>{
    if(!round||!botTurn||dealing||settling)return;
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
  },[round,botTurn,dealing,settling,difficulty,sequenceRule,ledgers,retry,cue]));

  const handOrder = useHandOrder(activePlayer?.id, activePlayer?.hand);
  const selectedCards = useMemo(() => activePlayer?.hand.filter((card) => selectedIds.includes(card.id)) ?? [], [activePlayer, selectedIds]);
  const nextSlot = [0, 1, 2].find(slot => !draft.some(group => group.slot === slot));
  const canAddGroup = canArrange && nextSlot !== undefined && selectedCards.length === 3 && draggedSlot === undefined;
  const canRestoreSplit = canArrange && draggedSlot === undefined && !draggingGroup;

  function startDeal(preserve = false, carriedPot = 0, requestedDealer = playerCount - 1) {
    if (dealRef.current || settlementRef.current) return;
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
    const nextRound: KittiRound = {
      players: hands.map((hand, id) => ({ id, name: solo?(id===0?'You':`Computer ${id}`):(names[id].trim() || `Player ${id + 1}`), hand, draft: [], groups: [], status: 'arranging' })),
      dealer,
      currentPlayer: normalizeSeat(dealer + 1, playerCount),
      boot,
      pot: carriedPot + boot * playerCount,
      carriedIn: carriedPot,
      turnReady: false,
    };
    dealRef.current = nextRound;
    setDealing(nextRound);
    setSplitEdit(undefined);
    setSelectedIds([]);
    setMessage(undefined);
  }

  function beginTurn() {
    if (!round || dealRef.current || settlementRef.current) return;
    setRound({ ...round, turnReady: true });
    setMessage(undefined);
  }

  function toggleCard(cardId: string) {
    setSelectedIds((current) => current.includes(cardId) ? current.filter((id) => id !== cardId) : current.length < 3 ? [...current, cardId] : current);
  }

  function applyDraft(next: SplitDraft, action: SplitEdit['action'] = 'undo') {
    if (!canArrange || !round || !activePlayer || settlementRef.current) return false;
    const players = round.players.map(player => player.id === activePlayer.id ? { ...player, ...next } : player);
    setSplitEdit({
      target: { hand: activePlayer.hand, draft },
      order: handOrder.isCustom ? handOrder.ordered.map(card => card.id) : undefined,
      action,
    });
    cancelGroupDrag();
    cue('card');
    setRound(current => current === round ? { ...round, players } : current);
    setMessage(undefined);
    return true;
  }

  function restoreSplit(action: SplitEdit['action']) {
    if (!canRestoreSplit || splitEdit?.action !== action) return;
    if (!applyDraft(splitEdit.target, action === 'undo' ? 'redo' : 'undo')) return;
    setSelectedIds([]);
    if (splitEdit.order) handOrder.setOrder(splitEdit.order);
    else handOrder.resetSuit();
  }

  function addGroup() {
    if (!activePlayer || !canAddGroup || nextSlot === undefined) return;
    const next = {
      hand: activePlayer.hand.filter(card => !selectedIds.includes(card.id)),
      draft: [...draft, { slot: nextSlot, cards: selectedCards }],
    };
    if (applyDraft(next)) setSelectedIds([]);
  }

  async function onGroupDrop(point: CardDragPoint) {
    return contains(await measureAnchor(groupDrop.current ?? undefined), point);
  }

  function restoreGroup(slot: number) {
    const group = draft.find(group => group.slot === slot);
    if (!activePlayer || !group) return;
    applyDraft({ hand: [...activePlayer.hand, ...group.cards], draft: draft.filter(item => item.slot !== slot) });
  }

  function swapGroups(from: number, to: number) {
    if (!activePlayer || from === to) return;
    if (!draft.some(group => group.slot === from) || !draft.some(group => group.slot === to)) return;
    const swapped = draft.map(group => group.slot === from ? { ...group, slot: to }
      : group.slot === to ? { ...group, slot: from } : group);
    applyDraft({ hand: activePlayer.hand, draft: swapped });
  }

  async function finishGroupDrag(slot: number, point?: CardDragPoint) {
    if (!point) {
      await dropGroup(slot);
      return;
    }
    let destination: number | undefined;
    const accepted = await dropGroup(slot, point, async () => {
      const [hand, viewport, ...groups] = await Promise.all([
        measureAnchor(handTarget.current ?? undefined),
        measureAnchor(controls.current?.getNativeScrollRef() ?? undefined),
        ...draft.map(group => measureAnchor(stagedTargets.current.get(group.slot))),
      ]);
      if (contains(hand, point)) return hand;
      if (!contains(viewport, point)) return;
      const index = groups.findIndex((bounds, index) => draft[index].slot !== slot && contains(bounds, point));
      if (index === -1) return;
      destination = draft[index].slot;
      return groups[index];
    });
    if (!accepted) return;
    if (destination === undefined) restoreGroup(slot);
    else swapGroups(slot, destination);
  }

  function commitSplit() {
    if (!canArrange || !round || !activePlayer || settlementRef.current) return;
    const groups = [...draft]
      .sort((a, b) => compareFlashHands(b.cards, a.cards, sequenceRule) || a.slot - b.slot)
      .map(group => group.cards);
    const validation = validateKittiGroups(groups, sequenceRule);
    if (!validation.valid) {
      setMessage(validation.reason);
      return;
    }
    cancelGroupDrag();
    const players = round.players.map(player => player.id === activePlayer.id ? { ...player, draft: [], groups, status: 'ready' as const } : player);
    continueArranging({ ...round, players });
  }

  function pack() {
    if (!canArrange || !round || !activePlayer || draft.length || settlementRef.current) return;
    const players = round.players.map((player) => player.id === activePlayer.id ? { ...player, status: 'packed' as const } : player);
    const remaining = players.filter((player) => player.status !== 'packed');
    const nextRound = { ...round, players };
    if (remaining.length === 1) {
      setSplitEdit(undefined);
      queueSettlement(nextRound, {
        roundWinners: [undefined, undefined, undefined], winnerId: remaining[0].id, isKitti: false, isSalami: false,
      }, true);
    } else {
      continueArranging(nextRound);
    }
  }

  function continueArranging(nextRound: KittiRound) {
    const pending = nextRound.players.filter((player) => player.status === 'arranging').map((player) => player.id);
    setSplitEdit(undefined);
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
    queueSettlement(nextRound, resolveKitti(contenders, sequenceRule));
  }

  function queueSettlement(nextRound: KittiRound, resolution: KittiResolution, wonByPacking = false) {
    if (settlementRef.current) return;
    const nextLedgers = ledgers.map((value, id) => id === resolution.winnerId ? value + nextRound.pot : value);
    const accepted = { round: nextRound, result: { resolution, ledgers: nextLedgers, wonByPacking } };
    settlementRef.current = accepted;
    setSettling(accepted);
  }

  function nextDeal() {
    if (!round?.result) return;
    const carry = round.result.resolution.isKitti ? round.pot : 0;
    startDeal(true, carry, normalizeSeat(round.dealer + 1, playerCount));
  }

  function endTable() {
    if (!round?.result || dealRef.current) return;
    const sharedPot = round.result.resolution.isKitti ? round.pot : 0;
    const finalLedgers = splitCarriedPot(ledgers, sharedPot);
    setLedgers(finalLedgers);
    setFinalSummary({ names: round.players.map((player) => player.name), ledgers: finalLedgers, sharedPot });
  }

  if (dealing) {
    return <SafeAreaView style={styles.darkSafe} edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: 'Kitti · deal' }} />
      <ScrollView contentContainerStyle={styles.dealPage}>
        {dealing.carriedIn > 0 && <KittiPotStack label={`Carry pot · ${formatChips(dealing.carriedIn)}`} />}
        <CardDealMotion names={dealing.players.map(player => player.name)} cardsPerSeat={9}
          firstSeat={dealing.currentPlayer} onComplete={finishDeal} />
      </ScrollView>
    </SafeAreaView>;
  }

  let showdownOverlay;
  if (settling) {
    showdownOverlay = <TableShowdown>
        <KittiShowdown players={settling.round.players} resolution={settling.result.resolution} sequenceRule={sequenceRule}
          amount={formatChips(settling.round.pot)} wonByPacking={!!settling.result.wonByPacking} onComplete={finishSettlement} />
    </TableShowdown>;
  }

  let resultOverlay;
  if (finalSummary) {
    const highest = Math.max(...finalSummary.ledgers);
    const leaders = finalSummary.names.filter((_, id) => finalSummary.ledgers[id] === highest);
    resultOverlay = <TableResult key="final" winnerSeat={leaders.length === 1 ? finalSummary.names.indexOf(leaders[0]) : undefined}>
        <ResultPanel title={leaders.length > 1 ? `${leaders.join(' & ')} tie for first` : solo && leaders[0] === 'You' ? 'You finish first' : `${leaders[0]} finishes first`}
          detail={finalSummary.sharedPot ? `${formatChips(finalSummary.sharedPot)} from the carry pot was divided equally.` : 'Table settled'}
          score={`${formatSigned(highest)} chips total`} />
        <ScoreTable title="Final ledger" columns={['Net chips']} rows={finalSummary.names.map((name, id) => ({
          id, name, highlighted: finalSummary.ledgers[id] === highest,
          cells: [{ value: formatSigned(finalSummary.ledgers[id]), change: finalSummary.ledgers[id] }],
        }))} />
        <Pressable style={styles.goldButton} accessibilityRole="button" onPress={() => { setFinalSummary(undefined); setRound(undefined); setLedgers([]); }}>
          <Text style={styles.goldText}>Start a new table</Text>
        </Pressable>
    </TableResult>;
  }

  if (!round) {
    return <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}><Stack.Screen options={{ title: 'Kitti table' }} /><ScrollView contentContainerStyle={styles.setupPage}><Text style={styles.eyebrow}>KITTI · NAU PATTI</Text><Text style={styles.setupTitle}>Nine cards, three hands</Text><View style={styles.choiceRow}><Choice selected={solo} label="Solo" onPress={()=>setSolo(true)}/><Choice selected={!solo} label="Local friends" onPress={()=>setSolo(false)}/></View>{solo&&<><Text style={styles.label}>Computer difficulty</Text><View style={styles.choiceRow}>{(['easy','medium','hard'] as Difficulty[]).map(level=><Choice key={level} selected={difficulty===level} label={level} onPress={()=>setDifficulty(level)}/>)}</View><Text style={styles.hint}>You and 1–4 computers. Easy splits randomly, Medium builds strong hands, Hard searches for two consecutive wins. Computers cannot see your cards.</Text></>}<Text style={styles.setupCopy}>Make three groups of three. Win rounds 1–2 or 2–3 to take the pot.</Text><Text style={styles.label}>Players</Text><View style={styles.stepper}><Pressable style={styles.stepButton} onPress={() => setPlayerCount(Math.max(2, playerCount - 1))}><Text style={styles.stepText}>−</Text></Pressable><Text style={styles.stepValue}>{playerCount}</Text><Pressable style={styles.stepButton} onPress={() => setPlayerCount(Math.min(5, playerCount + 1))}><Text style={styles.stepText}>+</Text></Pressable></View><Text style={styles.hint}>Two to five players. Five hands use 45 of the 52 cards.</Text><Text style={styles.label}>Boot / ante</Text><TextInput value={bootInput} onChangeText={setBootInput} keyboardType="number-pad" style={styles.input} /><Text style={styles.label}>Best run</Text><View style={styles.choiceRow}><Choice selected={sequenceRule === 'akq-high'} label="A-K-Q" onPress={() => setSequenceRule('akq-high')} /><Choice selected={sequenceRule === 'a23-high'} label="A-2-3" onPress={() => setSequenceRule('a23-high')} /></View>{!solo&&<Text style={styles.label}>Player names</Text>}{!solo&&names.slice(0, playerCount).map((name, index) => <TextInput key={index} value={name} onChangeText={(value) => setNames((current) => current.map((item, itemIndex) => itemIndex === index ? value : item))} style={styles.input} />)}<Pressable style={styles.goldButton} onPress={() => startDeal()}><Text style={styles.goldText}>Pay boot & deal nine cards</Text></Pressable><Text style={styles.hintCenter}>Play chips are only a score and have no real-money value.</Text></ScrollView></SafeAreaView>;
  }

  if (round.result && !finalSummary) {
    const { resolution, ledgers: resultLedgers, wonByPacking } = round.result;
    const winner = resolution.winnerId === undefined ? undefined : round.players[resolution.winnerId];
    const roundWinners = resolution.roundWinners.map((id, index) => winner && id === winner.id ? index + 1 : undefined)
      .filter((index): index is number => index !== undefined);
    const detail = winner
      ? wonByPacking ? 'Everyone else packed.' : resolution.isSalami ? 'Salami · won all three comparisons' : `Won comparisons ${roundWinners.join(' and ')}`
      : `No consecutive winner. ${formatChips(round.pot)} carry into the next deal.`;
    resultOverlay = <TableResult winnerSeat={winner?.id} celebrate={!!winner}>
        <ResultPanel title={winner ? solo && winner.id === 0 ? 'You win!' : `${winner.name} wins!` : 'The pot carries!'} detail={detail}
          score={winner ? `${formatSigned(round.pot - round.boot)} chips this deal` : undefined}>
          {resolution.isKitti && <KittiPotStack label={`Carry pot · ${formatChips(round.pot)}`} />}
          {winner && !wonByPacking && <View style={styles.winningTypes}>
            {roundWinners.map(index => (
              <View key={index} style={styles.winningType}>
                <Text style={styles.winningTypeLabel}>{flashHandLabels[rankFlashHand(winner.groups[index - 1], sequenceRule).category]}</Text>
                <View style={styles.tinyCards}>{winner.groups[index - 1].map(card => <PlayingCard key={card.id} card={card} compact />)}</View>
              </View>
            ))}
          </View>}
        </ResultPanel>
        <ScoreTable title="Deal ledger" columns={['Change', 'Total']} rows={round.players.map(player => {
          const won = player.id === winner?.id;
          const change = (won ? round.pot : 0) - round.boot;
          return {
            id: player.id,
            name: player.name,
            status: won ? 'Winner' : player.status === 'packed' ? 'Packed' : undefined,
            highlighted: won,
            cells: [
              { value: formatSigned(change), change },
              { value: formatSigned(resultLedgers[player.id]), change: resultLedgers[player.id] },
            ],
          };
        })} />
        {!wonByPacking && <ResultDetails label="Comparisons and hands">
          <View style={styles.roundWins}>
            {resolution.roundWinners.map((id, index) => <View key={index} style={styles.roundWin}>
              <Text style={styles.roundNumber}>Round {index + 1}</Text>
              <Text style={styles.roundWinner}>{id === undefined ? 'Draw' : round.players[id].name}</Text>
            </View>)}
          </View>
          {round.players.map(player => <View key={player.id} style={styles.playerResult}>
            <Text style={styles.playerResultName}>{player.name}</Text>
            {player.status === 'packed' ? <Text style={styles.packed}>Packed</Text> : <View style={styles.groupResultRow}>
              {player.groups.map((group, index) => <View key={index} style={styles.resultGroup}>
                <Text style={styles.groupIndex}>{index + 1}</Text>
                <View style={styles.tinyCards}>{group.map(card => <PlayingCard key={card.id} card={card} compact />)}</View>
                <Text style={styles.groupKind}>{flashHandLabels[rankFlashHand(group, sequenceRule).category]}</Text>
              </View>)}
            </View>}
          </View>)}
        </ResultDetails>}
        <Pressable style={styles.goldButton} accessibilityRole="button" onPress={nextDeal}><Text style={styles.goldText}>{resolution.isKitti ? 'Add fresh boots & deal again' : 'Rotate dealer & deal again'}</Text></Pressable>
        <Pressable style={styles.quitButton} accessibilityRole="button" onPress={endTable}><Text style={styles.quitText}>Quit table & divide accumulated pot</Text></Pressable>
    </TableResult>;
  }

  if (!settling && !round.result && !round.turnReady && !botTurn) {
    return <SafeAreaView style={styles.darkSafe} edges={['left', 'right', 'bottom']}><Stack.Screen options={{ title: solo?'Your split':`${activePlayer?.name}'s split` }} /><View style={styles.handoff}><Text style={styles.nepali}>किट्टी</Text><Text style={styles.eyebrow}>{solo?'YOUR TURN':'PASS THE PHONE'}</Text><Text style={styles.handoffName}>{activePlayer?.name}</Text><Text style={styles.handoffCopy}>Make three groups privately. Your groups are sorted strongest to weakest when you commit.</Text><Pressable accessibilityRole="button" style={styles.goldButton} onPress={beginTurn}><Text style={styles.goldText}>See my nine cards</Text></Pressable></View></SafeAreaView>;
  }

  const viewer = solo ? round.players[0] : activePlayer!;
  const splitTitle = solo ? 'Your split' : `${activePlayer?.name}’s split`;
  const draggedGroup = draft.find(group => group.slot === draggedSlot);
  const orderedDraft = [...draft].sort((a, b) => a.slot - b.slot);
  const stagedGroups = canArrange && draft.length > 0 && <View style={[styles.groupStrip, wide && styles.feltGroupStrip]}>
    {orderedDraft.map(({ slot, cards }, index) => {
      const rank = flashHandLabels[rankFlashHand(cards, sequenceRule).category];
      const actions = cardReorderActions.filter(({ name }) => name === 'earlier' ? index > 0 : index < draft.length - 1);
      function nudge(direction: -1 | 1) {
        const other = orderedDraft[index + direction];
        if (other && !draggedGroup) swapGroups(slot, other.slot);
      }
      return <CardDragGesture key={cards[0].id} style={styles.groupGesture} enabled={canArrange} onTap={() => {}}
        onDrag={point => liftGroup(slot, point)} onEnd={point => void finishGroupDrag(slot, point)} onNudge={nudge}>
        <View ref={anchor => {
          if (anchor) stagedTargets.current.set(slot, anchor);
          else stagedTargets.current.delete(slot);
        }} collapsable={false} testID={`kitti-staged-group-${slot + 1}`} accessible tabIndex={0}
          accessibilityLabel={`Group ${slot + 1}, ${rank}, ${cards.map(card => `${card.rank} of ${card.suit}`).join(', ')}`}
          accessibilityActions={actions} onAccessibilityAction={({ nativeEvent }) => {
            if (nativeEvent.actionName === 'earlier' || nativeEvent.actionName === 'later') nudge(nativeEvent.actionName === 'earlier' ? -1 : 1);
          }} style={[styles.stagedGroup, draggedGroup && (slot === draggedSlot ? styles.liftedGroup : styles.swapTarget)]}>
          <Text style={styles.groupIndex}>GROUP {slot + 1}</Text>
          <View style={styles.groupCards}>{cards.map(card => (
            <Text key={card.id} accessibilityLabel={`${card.rank} of ${card.suit}`}
              style={[styles.groupCard, (card.suit === 'diamonds' || card.suit === 'hearts') && styles.redInk]}>
              {card.rank}{suitSymbols[card.suit]}
            </Text>
          ))}</View>
          <Text style={styles.groupKind}>{rank}</Text>
        </View>
      </CardDragGesture>;
    })}
  </View>;
  return <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
    <Stack.Screen options={{ title: 'Kitti table' }} />
    <TableScenery />
    <PlayColumns cardTable contentStyle={styles.arrangePage} controlsRef={controls} locked={!!draggedGroup}
      controlsKey={`${round.currentPlayer}:${round.turnReady}:${Boolean(round.result)}`}
      railWidth={126} railStatus={round.result || settling ? undefined : message || botError || (botTurn ? `${activePlayer?.name} · Arranging` : nextSlot === undefined ? 'Ready to commit' : `${selectedIds.length} of 3 selected`)}
      railStart={canArrange && <>
        <TableAction rail label="Sort" hint="Sort by suit" disabled={!!draggedGroup} onPress={handOrder.resetSuit} />
        {draft.length === 0 && <TableAction rail label="Pack" hint="Pack this deal" onPress={pack} />}
        {draft.length > 0 && splitEdit?.action === 'undo' && <TableAction rail label="Undo" hint="Undo last split edit" disabled={!canRestoreSplit} onPress={() => restoreSplit('undo')} />}
      </>}
      railEnd={canArrange && (nextSlot === undefined
        ? <TableAction rail label="Commit" hint="Commit split" emphasized disabled={!!draggedGroup} onPress={commitSplit} />
        : <TableAction rail label="Group" hint={`Add as group ${nextSlot + 1}`} emphasized={canAddGroup} disabled={!canAddGroup} onPress={addGroup} />)}
      hand={
      <TableHand seat={viewer.id} name={viewer.name} active={!botTurn}
        handRef={handTarget} dropActive={!!draggedGroup}
        reorder={canArrange && !draggedGroup ? {
          ids: handOrder.ordered.map(card => card.id), onOrder: handOrder.setOrder, onTap: toggleCard,
          dropTarget: canAddGroup ? {
            accepts: id => selectedIds.includes(id), dragTogether: selectedIds,
            contains: onGroupDrop, onDrop: addGroup, onDragActive: setDraggingGroup,
          } : undefined,
        } : undefined}
        empty={viewer.status === 'packed' ? 'Packed' : canArrange ? 'Drop a group here to edit your split' : 'Split committed'}>
        {!settling && !round.result && !botTurn && handOrder.ordered.length > 0 && handOrder.ordered.map(card => (
          <PlayingCard key={card.id} card={card} dense
            selected={selectedIds.includes(card.id)}
            onPress={draggedGroup ? undefined : () => toggleCard(card.id)} />
        ))}
      </TableHand>
    } board={
      <CardTable fill viewer={viewer.id} current={round.currentPlayer}
        seats={round.players.map(player => ({ id: player.id, name: player.name, status: player.status, cards: player.status === 'packed' ? 0 : 9 }))}>
        <View style={[styles.potBar, wide && styles.railPotBar]}>
          <View><Text style={styles.potLabel}>POT</Text><Text style={styles.potValue}>{formatChips(round.pot)}</Text></View>
          <View><Text style={styles.potLabel}>CARRIED IN</Text><Text style={styles.potValue}>{formatChips(round.carriedIn)}</Text></View>
          <View><Text style={styles.potLabel}>LEDGER</Text><Text style={styles.potValue}>{formatSigned(ledgers[viewer.id])}</Text></View>
        </View>
        {wide && stagedGroups}
        {!round.result && !botTurn && nextSlot !== undefined && <View ref={groupDrop} collapsable={false} testID="kitti-group-drop"
          style={[styles.groupDrop, canAddGroup && styles.groupDropReady, canAddGroup && draggingGroup && styles.groupDropActive]}>
          <Text style={styles.groupDropLabel}>Drop group {nextSlot + 1} here</Text>
        </View>}
      </CardTable>
    }>
      {round.result || settling ? null : botTurn ? <TurnPanel player={`${activePlayer?.name} · ${botError ? 'Paused' : 'Arranging…'}`}
        instruction="Computer groups stay hidden until the showdown.">
        {!!botError && <>
          <Text style={styles.error}>{botError}</Text>
          <Pressable accessibilityRole="button" style={styles.goldButton} onPress={() => { setBotError(''); setRetry(n => n + 1); }}>
            <Text style={styles.goldText}>Retry computer split</Text>
          </Pressable>
        </>}
      </TurnPanel> : <TurnPanel player={splitTitle}
        instruction={nextSlot === undefined ? 'Commit to sort your groups strongest to weakest.' : draft.length > 1
          ? 'Drag groups to swap or return them to your hand.' : draft.length
          ? 'Drag the group back to your hand to edit it.'
          : 'Select three cards. Drag them to the drop area, or tap Add as group.'}>
        {!wide && stagedGroups}
        {!wide && <HandOrderControls {...handOrder} disabled={!!draggedGroup} />}
        {nextSlot !== undefined && <Text style={styles.hint}>{selectedIds.length} of 3 selected</Text>}
        {!wide && nextSlot !== undefined && <Pressable accessibilityRole="button" disabled={!canAddGroup}
          style={[styles.addButton, !canAddGroup && styles.disabled]} onPress={addGroup}>
          <Text style={styles.addText}>Add as group {nextSlot + 1}</Text>
        </Pressable>}
        <View style={styles.historyRow}>
          {(['undo', 'redo'] as const).filter(action => !wide || draft.length === 0 || action !== 'undo').map(action => {
            const disabled = !canRestoreSplit || splitEdit?.action !== action;
            const label = action === 'undo' ? 'Undo' : 'Redo';
            return <Pressable key={action} accessibilityRole="button" accessibilityLabel={`${label} last split edit`}
              disabled={disabled} style={[styles.historyButton, disabled && styles.disabled]} onPress={() => restoreSplit(action)}>
              <Text style={styles.historyText}>{label}</Text>
            </Pressable>;
          })}
        </View>
        {!wide && nextSlot === undefined && <Pressable accessibilityRole="button" disabled={!!draggedGroup}
          style={[styles.goldButton, draggedGroup && styles.disabled]} onPress={commitSplit}><Text style={styles.goldText}>Commit split</Text></Pressable>}
        {!wide && draft.length === 0 && <Pressable accessibilityRole="button" style={styles.packButton} onPress={pack}><Text style={styles.packText}>Pack this deal</Text></Pressable>}
        {!!message && <Text style={styles.error}>{message}</Text>}
      </TurnPanel>}
    </PlayColumns>
    <View ref={dragLayer} collapsable={false} pointerEvents="none" style={styles.dragLayer}>
      {draggedGroup && <Animated.View testID="kitti-return-preview" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        style={[styles.returnPreview, { transform: dragPosition.getTranslateTransform() }]}>
        {draggedGroup.cards.map((card, index) => <View key={card.id} style={[styles.previewCard, { left: index * 16, top: (2 - index) * 3 }]}>
          <PlayingCard card={card} compact />
        </View>)}
      </Animated.View>}
    </View>
    {resultOverlay}
    {showdownOverlay}
  </SafeAreaView>;
}

function Choice({ selected, label, onPress }: { selected: boolean; label: string; onPress: () => void }) { return <Pressable accessibilityRole="button" onPress={onPress} style={[styles.choice, selected && styles.choiceSelected]}><Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text></Pressable>; }
function normalizeSeat(id: number, count: number) { return ((id % count) + count) % count; }
function nextSeatFrom(ids: number[], from: number) { return [...ids].sort((a, b) => a - b).find((id) => id > from) ?? [...ids].sort((a, b) => a - b)[0]; }
function formatChips(value: number) { return `${value.toLocaleString(undefined, { maximumFractionDigits: 2 })} chips`; }
function formatSigned(value: number) { return `${value >= 0 ? '+' : ''}${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`; }

const styles = StyleSheet.create({
  winningTypes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  winningType: { backgroundColor: '#F3E7CC', borderRadius: 8, padding: 6, gap: 4 },
  winningTypeLabel: { textAlign: 'center', color: '#263B32', fontSize: 12, fontWeight: '800' },
  safeArea: { flex: 1, backgroundColor: '#F4ECDD' }, darkSafe: { flex: 1, backgroundColor: '#17261F' },
  dealPage: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 12, gap: 12 },
  setupPage: { padding: 20, paddingBottom: 45 }, eyebrow: { color: '#D5A94E', fontSize: 10, fontWeight: '900', letterSpacing: 1.4, textAlign: 'center' }, setupTitle: { color: '#17261F', fontSize: 34, fontWeight: '900', textAlign: 'center', marginTop: 7 }, setupCopy: { color: '#425047', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8, marginBottom: 15 },
  label: { color: '#17261F', fontSize: 11, fontWeight: '900', marginTop: 14, marginBottom: 7, letterSpacing: 0.7 }, hint: { color: '#786C5E', fontSize: 11, lineHeight: 16, marginTop: 7 }, hintCenter: { color: '#786C5E', fontSize: 10, textAlign: 'center', marginTop: 9 },
  stepper: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#FFF8EA', borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: '#DCCFB9' }, stepButton: { width: 54, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E7DDC9' }, stepText: { fontSize: 25, fontWeight: '800', color: '#17261F' }, stepValue: { width: 58, textAlign: 'center', fontSize: 19, fontWeight: '900', color: '#17261F' },
  input: { minHeight: 48, backgroundColor: '#FFF8EA', borderWidth: 1, borderColor: '#DCCFB9', borderRadius: 12, paddingHorizontal: 13, color: '#17261F', fontSize: 15, marginBottom: 8 }, choiceRow: { flexDirection: 'row', gap: 9 }, choice: { flex: 1, minHeight: 48, backgroundColor: '#E7DDC9', borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' }, choiceSelected: { backgroundColor: '#F4DCA6', borderColor: '#D5A94E' }, choiceText: { color: '#603B16', fontWeight: '800' }, choiceTextSelected: { color: '#17261F' },
  goldButton: { minHeight: 52, backgroundColor: '#D5A94E', borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 14, paddingHorizontal: 18 }, goldText: { color: '#17261F', fontSize: 14, fontWeight: '900' },
  handoff: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }, nepali: { color: '#D5A94E', fontSize: 30, fontWeight: '900', textAlign: 'center', marginBottom: 18 }, handoffName: { color: '#FFF8EA', fontSize: 37, fontWeight: '900', textAlign: 'center', marginTop: 7 }, handoffCopy: { color: '#C8D3CC', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 9, maxWidth: 360 },
  arrangePage: { padding: 4, paddingBottom: 16 }, potBar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 5, width: '100%', backgroundColor: '#17261F', borderRadius: 14, padding: 13 }, potLabel: { color: '#C8D3CC', fontSize: 12, fontWeight: '800' }, potValue: { color: '#FFF8EA', fontSize: 16, fontWeight: '900', marginTop: 3 },
  groupStrip: { flexDirection: 'row', gap: 3, marginHorizontal: -6, marginVertical: 4 },
  feltGroupStrip: { width: '100%', maxWidth: 370, marginHorizontal: 0, gap: 5 },
  railPotBar: { maxWidth: 370, paddingVertical: 6, paddingHorizontal: 9, borderRadius: 8 },
  groupGesture: { flex: 1, minWidth: 0 },
  stagedGroup: { flex: 1, minHeight: 60, backgroundColor: '#F3E7CC', borderRadius: 8, borderWidth: 1, borderColor: '#AE9B7C', padding: 2, gap: 2 },
  groupIndex: { color: '#89332C', fontSize: 12, fontWeight: '900', textAlign: 'center' },
  groupCards: { flexDirection: 'row', gap: 1 },
  groupCard: { flex: 1, minWidth: 0, backgroundColor: '#FFFDF8', borderRadius: 3, color: '#17261F', textAlign: 'center', fontSize: 15, fontWeight: '900' },
  tinyCards: { flexDirection: 'row', gap: 3, marginTop: 5 },
  redInk: { color: '#A3312B' },
  groupKind: { color: '#1C5746', fontSize: 12, fontWeight: '800', textAlign: 'center' },
  swapTarget: { borderColor: '#815C18', backgroundColor: '#F4DCA6' },
  addButton: { minHeight: 50, backgroundColor: '#246B57', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 15 }, addText: { color: '#FFF8EA', fontWeight: '900' }, packButton: { minHeight: 48, backgroundColor: '#A93831', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 9 }, packText: { color: '#FFF8EA', fontWeight: '900' }, disabled: { opacity: 0.4 }, error: { color: '#A93831', fontSize: 12, fontWeight: '700', textAlign: 'center', marginTop: 10 },
  historyRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
  historyButton: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: '#E9DFC9' },
  historyText: { color: '#17382E', fontWeight: '800' },
  groupDrop: { width: '100%', minHeight: 44, marginTop: 6, paddingHorizontal: 6, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderRadius: 12, borderStyle: 'dashed', borderColor: '#9EBEAA', backgroundColor: '#154C3B' },
  groupDropReady: { borderColor: '#FFD886' },
  groupDropActive: { backgroundColor: '#765924', borderStyle: 'solid' },
  groupDropLabel: { color: '#FFF8EA', textAlign: 'center', fontSize: 13, fontWeight: '800' },
  liftedGroup: { opacity: 0 },
  dragLayer: { ...StyleSheet.absoluteFill, zIndex: 20 },
  returnPreview: { position: 'absolute', top: 0, left: 0, ...GROUP_PREVIEW },
  previewCard: { position: 'absolute' },
  roundWins: { flexDirection: 'row', gap: 7, marginTop: 18 }, roundWin: { flex: 1, backgroundColor: '#246B57', borderRadius: 12, padding: 10 }, roundNumber: { color: '#C8D3CC', fontSize: 7, fontWeight: '900' }, roundWinner: { color: '#FFF8EA', fontSize: 11, fontWeight: '900', marginTop: 4 }, playerResult: { borderTopWidth: 1, borderTopColor: '#E3D7C2', padding: 10 }, playerResultName: { color: '#17261F', fontSize: 12, fontWeight: '900' }, groupResultRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 8 }, resultGroup: { backgroundColor: '#F4ECDD', borderRadius: 9, padding: 6 }, packed: { color: '#A93831', fontSize: 10, marginTop: 5 }, quitButton: { minHeight: 49, borderWidth: 1, borderColor: '#D5A94E', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 9 }, quitText: { color: '#D5A94E', fontWeight: '900' },

});
