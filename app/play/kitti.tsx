import { useLoungeCount } from '@/src/lounge/useLoungeMatch';
import { useComputerTimer } from '@/src/hooks/matchClock';
import { useAvatars } from '@/src/components/AvatarProfile';
import { DeckStage, usePickupRefs } from '@/src/components/DeckStage';
import { useDealer } from '@/src/components/DeckPrep';
import { kittiPickup } from '@/src/games/deckPickup';
import { createFlashDeck } from '@/src/games/flash/engine';
import { GameSetup, SetupPlayers, SetupDifficulty, SetupOptions, SetupField, setupStyles } from '@/src/components/GameSetup';
import { useGameMenu } from '@/src/components/useGameMenu';
import { useCompletedGame } from '@/src/arcade/ProgressProvider';
import { TableResult, TableShowdown } from '@/src/components/TableResult';
import { PlayColumns, useWidePlay } from '@/src/components/PlayColumns';
import { TrickPile } from '@/src/components/CallBreakTricks';
import { TableAction } from '@/src/components/TableAction';
import { ScoreTable } from '@/src/components/ScoreTable';
import { TableHand } from '@/src/components/TableHand';
import { CardTable } from '@/src/components/CardTable';
import { CardDragGesture, type CardDragPoint } from '@/src/components/CardDragGesture';
import { CardTransfer, measureAnchor, type CardAnchor } from '@/src/components/CardTransfer';
import { KittiPotStack, KittiPayout } from '@/src/components/kitti/KittiShowdown';
import { TableScenery } from '@/src/components/TableScenery';
import { useTableDrag } from '@/src/components/useTableDrag';
import { HandOrderControls } from '@/src/components/HandOrderControls';
import { useHandOrder } from '@/src/hooks/useHandOrder';
import { ResultDetails, ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlayingCard, suitSymbols } from '@/src/components/PlayingCard';
import { compareFlashHands, flashHandLabels, rankFlashHand, type FlashCard, type FlashSequenceRule } from '@/src/games/flash/engine';
import type { CardMotion } from '@/src/games/cardMotion';
import { dealKitti, kittiGroupNames, kittiShowingOrder, resolveKitti, splitCarriedPot, validateKittiGroups, type KittiGroups, type KittiResolution } from '@/src/games/kitti/engine';
import { contains } from '@/src/games/handLayout';

import {chooseKittiGroups,type Difficulty} from '@/src/games/kitti/computer';

type DraftGroup = { slot: number; cards: FlashCard[] };
type KittiPlayer = { id: number; name: string; hand: FlashCard[]; draft: DraftGroup[]; groups: FlashCard[][]; status: 'arranging' | 'ready' | 'packed' };
type SplitDraft = Pick<KittiPlayer, 'hand' | 'draft'>;
type SplitEdit = { target: SplitDraft; order?: string[]; action: 'undo' | 'redo' };
type KittiResult = { resolution: KittiResolution; ledgers: number[]; wonByPacking?: boolean };
type Showing = { group: number; played: number; collected?: boolean };
type KittiRound = { players: KittiPlayer[]; dealer: number; currentPlayer: number; boot: number; pot: number; carriedIn: number; showing?: Showing; result?: KittiResult };
type PendingSettlement = { round: KittiRound; result: KittiResult };
type PendingPlay = { after: KittiRound; motion: CardMotion };
type FinalSummary = { names: string[]; ledgers: number[]; sharedPot: number };
const GROUP_PREVIEW = { width: 82, height: 76 };

export default function KittiPlayScreen() {
  const { avatarForSeat } = useAvatars();
  const { wide, short } = useWidePlay();
  const [playerCount, setPlayerCount] = useState(useLoungeCount(4, 5));
  const [names, setNames] = useState(Array.from({ length: 5 }, (_, index) => `Player ${index + 1}`));
  const [bootInput, setBootInput] = useState('10');
  const [sequenceRule, setSequenceRule] = useState<FlashSequenceRule>('akq-high');
  const [ledgers, setLedgers] = useState<number[]>([]);
  const [playedRound, setRound] = useState<KittiRound>();
  const [splitEdit, setSplitEdit] = useState<SplitEdit>();
  const [dealing, setDealing] = useState<KittiRound>();
  const round = dealing ?? playedRound;
  const menu = useGameMenu(!!round);
  const dealerPrep = useDealer(createFlashDeck, menu.requestHome);
  const [settling, setSettling] = useState<PendingSettlement>();
  const dealRef = useRef<KittiRound | null>(null);
  const settlementRef = useRef<PendingSettlement | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const groupDrop = useRef<CardAnchor>(null);
  const handTarget = useRef<CardAnchor>(null);
  const anchors = useRef(new Map<string, CardAnchor>()).current;
  const playRef = useRef<PendingPlay | null>(null);
  const [playing, setPlaying] = useState<PendingPlay>();
  const liveRound = useRef(round);
  liveRound.current = round;
  const [message, setMessage] = useState<string>();
  const [finalSummary, setFinalSummary] = useState<FinalSummary>();

  const initialSolo = useInitialSolo();
  const { cue } = useGameFeedback();
  const [solo,setSolo]=useState(initialSolo),[difficulty,setDifficulty]=useState<Difficulty>('easy');
  const [botError,setBotError]=useState(''),[retry,setRetry]=useState(0);
  useCompletedGame('kitti', solo, round?.result && { won: round.result.resolution.winnerId === 0,
    change: (round.result.resolution.winnerId === 0 ? round.pot : 0) - round.boot, wagered: round.boot });
  const botTurn=!!round&&!round.result&&solo&&round.currentPlayer!==0;
  const activePlayer = round?.players[round.currentPlayer];
  const draft = activePlayer?.draft ?? [];
  const showing = round?.showing;
  const readyPlayers = round?.players.filter(player => player.status === 'ready') ?? [];
  const showOrder = showing && round ? kittiShowingOrder(readyPlayers.map(player => player.id), normalizeSeat(round.dealer + 1, round.players.length)) : [];
  const showingComplete = !!showing && showing.played === showOrder.length;
  const canPlayGroup = !!showing && !showingComplete && !round?.result && !botTurn && !playing;
  const resolution = useMemo(() => {
    if (!round?.showing) return undefined;
    return resolveKitti(round.players.filter(player => player.status === 'ready')
      .map(player => ({ id: player.id, groups: player.groups as KittiGroups })), sequenceRule);
  }, [round, sequenceRule]);
  const canArrange = !!round && !dealing && !round.result && !botTurn && activePlayer?.status === 'arranging' && !settling;
  const { source: draggedSlot, position: dragPosition, move: liftGroup, drop: dropGroup, cancel: cancelGroupDrag } =
    useTableDrag<number>(canArrange || canPlayGroup ? round : undefined, () => anchors.get('table'), groupDrop, GROUP_PREVIEW);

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
    setRound({ ...accepted.round, result: accepted.result });
    setSettling(undefined);
  }, []);

  const finishGroupPlay = useCallback((motion?: CardMotion) => {
    const accepted = playRef.current;
    if (!accepted || (motion && motion !== accepted.motion)) return;
    playRef.current = null;
    liveRound.current = accepted.after;
    setRound(accepted.after);
    setPlaying(undefined);
  }, []);

  useFocusEffect(useCallback(() => () => {
    cancelGroupDrag();
    finishDeal();
    finishGroupPlay();
    finishSettlement();
  }, [cancelGroupDrag, finishDeal, finishGroupPlay, finishSettlement]));

  const computerTimer = useComputerTimer(Boolean(botTurn) && !menu.paused);
  useFocusEffect(useCallback(()=>{
    if (menu.paused || !round||!botTurn||dealing||settling||playing||showingComplete||botError)return;
    const timer = computerTimer(()=>{try{
      if (round.showing) { playGroup(round); return; }
      const p=round.players[round.currentPlayer];
      const groups=chooseKittiGroups(p.hand,difficulty,sequenceRule,round.players.filter(v=>v.id!==p.id&&v.status!=='packed').length);
      const validation=validateKittiGroups(groups,sequenceRule);
      if(!validation.valid)throw Error(validation.reason);
      const players=round.players.map(v=>v.id===p.id?{...v,hand:[],groups,status:'ready' as const}:v);
      cue('card');
      continueArranging({...round,players});setBotError('');
    }catch(e){setBotError((e as Error).message);}},650);
    return ()=>clearTimeout(timer);
  },[menu.paused, round,botTurn,dealing,settling,playing,showingComplete,botError,difficulty,sequenceRule,ledgers,retry,cue]));

  const handOrder = useHandOrder(activePlayer?.id, activePlayer?.hand);
  const selectedCards = useMemo(() => activePlayer?.hand.filter((card) => selectedIds.includes(card.id)) ?? [], [activePlayer, selectedIds]);
  const nextSlot = [0, 1, 2].find(slot => !draft.some(group => group.slot === slot));
  const canAddGroup = canArrange && nextSlot !== undefined && selectedCards.length === 3 && draggedSlot === undefined;
  const canRestoreSplit = canArrange && draggedSlot === undefined;
  const rankedDraft = [...draft].sort((a, b) => compareFlashHands(b.cards, a.cards, sequenceRule) || a.slot - b.slot);

  useFocusEffect(useCallback(() => {
    if (menu.paused || playing || !round?.showing || !showingComplete || !resolution || settling || round.result) return;
    const { group, collected } = round.showing;
    const winner = resolution.roundWinners[group];
    const timer = setTimeout(() => {
      if (liveRound.current !== round) return;
      if (!collected && winner !== undefined) {
        const motion: CardMotion = {
          label: `${round.players[winner].name} collects Group ${kittiGroupNames[group]}`,
          flightGroupSize: 3,
          flights: showOrder.flatMap(id => round.players[id].groups[group].map((card, i) => ({
            card, from: `show:${id}:${i}`, to: `pile:${winner}`, endScale: .38,
          }))),
        };
        const after = { ...round, showing: { group, played: showOrder.length, collected: true } };
        playRef.current = { motion, after };
        setPlaying(playRef.current);
        cue('card');
        return;
      }
      if (group === kittiGroupNames.length - 1) queueSettlement(round, resolution);
      else setRound({ ...round, currentPlayer: showOrder[0], showing: { group: group + 1, played: 0 } });
    }, collected ? 350 : 1000);
    return () => clearTimeout(timer);
  }, [round, showingComplete, resolution, settling, ledgers, playing, menu.paused, cue]));

  function startDeal(preserve = false, carriedPot = 0, requestedDealer = playerCount - 1) {
    if (dealRef.current || settlementRef.current) return;
    const boot = Math.max(1, Math.floor(Number(bootInput) || 10));
    const baseLedgers = preserve ? ledgers.slice(0, playerCount) : Array.from({ length: playerCount }, () => 0);
    const dealer = normalizeSeat(requestedDealer, playerCount);
    const firstSeat = normalizeSeat(dealer + 1, playerCount);
    dealerPrep.prepare(pickup(), deck => {
      const hands = dealKitti(playerCount, deck, firstSeat);
      cue('card');
      const nextLedgers = baseLedgers.map((value) => value - boot);
      handOrder.resetDeal();
      setLedgers(nextLedgers);
      setFinalSummary(undefined);
      setBotError('');
      const nextRound: KittiRound = {
        players: hands.map((hand, id) => ({ id, name: solo?(id===0?'You':avatarForSeat(id).label):(names[id].trim() || `Player ${id + 1}`), hand, draft: [], groups: [], status: 'arranging' })),
        dealer,
        currentPlayer: firstSeat,
        boot,
        pot: carriedPot + boot * playerCount,
        carriedIn: carriedPot,
      };
      dealRef.current = nextRound;
      setDealing(nextRound);
      setSplitEdit(undefined);
      setSelectedIds([]);
      setMessage(undefined);
    });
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

  function restoreGroup(slot: number) {
    const group = draft.find(group => group.slot === slot);
    if (!activePlayer || !group) return;
    if (applyDraft({ hand: [...activePlayer.hand, ...group.cards], draft: draft.filter(item => item.slot !== slot) })) {
      setSelectedIds([]);
    }
  }

  async function finishGroupDrag(slot: number, point?: CardDragPoint) {
    if (!round) return;
    if (canArrange) {
      const accepted = await dropGroup(slot, point, async () => {
        const [hand, group] = await Promise.all([measureAnchor(handTarget.current ?? undefined), measureAnchor(anchors.get(`draft:${slot}`))]);
        return point && !contains(group, point) ? hand : undefined;
      });
      if (accepted) restoreGroup(slot);
    } else if (canPlayGroup && await dropGroup(slot, point)) {
      playGroup(round, point);
    }
  }

  function playGroup(before: KittiRound, fromPoint?: CardDragPoint) {
    if (liveRound.current !== before || !before.showing || before.result || playing || playRef.current || settlementRef.current) return;
    const { group, played } = before.showing;
    const seat = showOrder[played];
    if (seat !== before.currentPlayer || (!botTurn && !canPlayGroup)) return;
    const player = before.players[seat];
    const from = botTurn ? 'computer-group' : `ready:${group}`;
    const motion: CardMotion = {
      label: `${player.name} plays Group ${kittiGroupNames[group]}`,
      flights: player.groups[group].map((card, index) => ({
        from, to: `show:${seat}:${index}`, card, fromPoint, endScale: 0.72,
      })),
    };
    const nextPlayer = showOrder[played + 1] ?? seat;
    const after = { ...before, currentPlayer: nextPlayer, showing: { group, played: played + 1 } };
    const accepted = { after, motion };
    playRef.current = accepted;
    cue('card');
    setPlaying(accepted);
  }

  function commitSplit() {
    if (!canArrange || !round || !activePlayer || settlementRef.current) return;
    const groups = rankedDraft.map(group => group.cards);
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
      const seats = kittiShowingOrder(nextRound.players.filter(player => player.status === 'ready').map(player => player.id),
        normalizeSeat(nextRound.dealer + 1, nextRound.players.length));
      setRound({ ...nextRound, currentPlayer: seats[0], showing: { group: 0, played: 0 } });
      return;
    }
    const nextPlayer = nextSeatFrom(pending, nextRound.currentPlayer);
    setRound({ ...nextRound, currentPlayer: nextPlayer });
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

  let showdownOverlay;
  if (settling) {
    showdownOverlay = <TableShowdown>
        <KittiPayout players={settling.round.players} winnerId={settling.result.resolution.winnerId}
          amount={formatChips(settling.round.pot)} onComplete={finishSettlement} />
    </TableShowdown>;
  }

  let resultOverlay;
  if (finalSummary) {
    const highest = Math.max(...finalSummary.ledgers);
    const leaders = finalSummary.names.filter((_, id) => finalSummary.ledgers[id] === highest);
    resultOverlay = <TableResult leave={menu.leave} castWinner={solo} summary={leaders.length > 1 ? `${leaders.join(' & ')} tie for first` : solo && leaders[0] === 'You' ? 'You finish first' : `${leaders[0]} finishes first`} pickup={() => startDeal()} key="final" winnerSeat={leaders.length === 1 ? finalSummary.names.indexOf(leaders[0]) : undefined}>
        <ResultPanel title={leaders.length > 1 ? `${leaders.join(' & ')} tie for first` : solo && leaders[0] === 'You' ? 'You finish first' : `${leaders[0]} finishes first`}
          detail={finalSummary.sharedPot ? `${formatChips(finalSummary.sharedPot)} from the carry pot was divided equally.` : 'Table settled'}
          score={`${formatSigned(highest)} chips total`} />
        <ScoreTable title="Final ledger" columns={['Net chips']} rows={finalSummary.names.map((name, id) => ({
          id, name, highlighted: finalSummary.ledgers[id] === highest,
          cells: [{ value: formatSigned(finalSummary.ledgers[id]), change: finalSummary.ledgers[id] }],
        }))} />
        <Pressable style={styles.goldButton} accessibilityRole="button" onPress={() => { setFinalSummary(undefined); resetTable(); setLedgers([]); }}>
          <Text style={styles.goldText}>Start a new table</Text>
        </Pressable>
    </TableResult>;
  }

  function pickup() {
    return round?.result && kittiPickup(round.players, round.result.resolution.winnerId ?? (round.dealer + 1) % round.players.length, dealerPrep.stock(round.players.length * 9));
  }

  function resetTable() {
    dealerPrep.keep(pickup());
    setRound(undefined);
  }

  if (!round && dealerPrep.screen) return dealerPrep.opening;
  if (!round) return <GameSetup title="Kitti table" solo={solo} setSolo={setSolo}
    start="Pay boot &amp; deal nine cards" onStart={() => startDeal()} error={message}>
    <SetupPlayers solo={solo} count={playerCount} max={5} onChange={setPlayerCount} names={names} setNames={setNames} />
    {solo && <SetupDifficulty value={difficulty} onChange={setDifficulty} />}
    <SetupField label="Boot / ante" value={bootInput} onChange={setBootInput} />
    <SetupOptions title="Best sequence" options={['a23-high','akq-high'] as const} value={sequenceRule}
      label={v => v === 'a23-high' ? 'A-2-3' : 'A-K-Q'} onChange={setSequenceRule} />
    <Text style={setupStyles.hint}>Win two consecutive groups to take the pot. Play chips only.</Text>
  </GameSetup>;


  if (round.result && !finalSummary) {
    const { resolution, ledgers: resultLedgers, wonByPacking } = round.result;
    const winner = resolution.winnerId === undefined ? undefined : round.players[resolution.winnerId];
    const roundWinners = resolution.roundWinners.map((id, index) => winner && id === winner.id ? index + 1 : undefined)
      .filter((index): index is number => index !== undefined);
    const detail = winner
      ? wonByPacking ? 'Everyone else packed.' : resolution.isSalami ? 'Salami · won all three comparisons' : `Won Groups ${roundWinners.map(index => kittiGroupNames[index - 1]).join(' and ')}`
      : `No consecutive winner. ${formatChips(round.pot)} carry into the next deal.`;
    resultOverlay = <TableResult leave={menu.requestHome} castWinner={solo} summary={winner ? solo && winner.id === 0 ? 'You win!' : `${winner.name} wins!` : 'The pot carries!'} pickup={nextDeal} winnerSeat={winner?.id} celebrate={!!winner}>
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
              <Text style={styles.roundNumber}>Group {kittiGroupNames[index]}</Text>
              <Text style={styles.roundWinner}>{id === undefined ? 'Draw' : round.players[id].name}</Text>
            </View>)}
          </View>
          {round.players.map(player => <View key={player.id} style={styles.playerResult}>
            <Text style={styles.playerResultName}>{player.name}</Text>
            {player.status === 'packed' ? <Text style={styles.packed}>Packed</Text> : <View style={styles.groupResultRow}>
              {player.groups.map((group, index) => <View key={index} style={styles.resultGroup}>
                <Text style={styles.groupIndex}>Group {kittiGroupNames[index]}</Text>
                <View style={styles.tinyCards}>{group.map(card => <PlayingCard key={card.id} card={card} compact />)}</View>
                <Text style={styles.groupKind}>{flashHandLabels[rankFlashHand(group, sequenceRule).category]}</Text>
              </View>)}
            </View>}
          </View>)}
        </ResultDetails>}
        <Pressable style={styles.goldButton} accessibilityRole="button" onPress={nextDeal}><Text style={styles.goldText}>{resolution.isKitti ? 'Add fresh boots & deal again' : 'Deal again · start to the left'}</Text></Pressable>
    </TableResult>;
  }

  const viewer = solo ? round.players[0] : activePlayer!;
  const splitTitle = solo ? 'Your split' : `${activePlayer?.name}’s split`;
  function anchor(key: string) {
    return (node: CardAnchor | null) => {
      if (node) anchors.set(key, node);
      else anchors.delete(key);
    };
  }

  const shown = showing ? showOrder.slice(0, showing.played) : [];
  const groupName = showing ? kittiGroupNames[showing.group] : undefined;
  const comparisonWinner = showing ? resolution?.roundWinners[showing.group] : undefined;
  const playPrompt = showingComplete ? comparisonWinner === undefined ? `Group ${groupName} tied`
    : `${round.players[comparisonWinner].name} won Group ${groupName}`
    : `${activePlayer?.name} · Group ${groupName}`;
  const collecting = showingComplete && !!playing;
  function pile(id: number) {
    if (!showing || !resolution) return null;
    const won = resolution.roundWinners.slice(0, showing.group + Number(!!showing.collected))
      .flatMap((winner, index) => winner === id ? [kittiGroupNames[index]] : []);
    const receiving = collecting && id === comparisonWinner;
    if (!won.length && !receiving) return null;
    return <TrickPile seat={id} compact count={won.length} caption={won.join(' · ')}
      receiving={receiving} anchor={anchor(`pile:${id}`)} />;
  }
  const tight = short || !wide;
  const dx = tight ? 74 : 105;
  const dy = tight ? 25 : 41;
  const offsets = [
    [], [],
    [[0,dy],[0,-dy]],
    [[0,dy],[-dx,-dy],[dx,-dy]],
    [[0,dy],[-dx,0],[0,-dy],[dx,0]],
    [[0,dy],[-dx,dy],[-dx*.6,-dy],[dx*.6,-dy],[dx,dy]],
  ][round.players.length];
  const privateGroups = canArrange ? rankedDraft.map(({ slot, cards }, index) => ({ slot, cards, index }))
    : canPlayGroup || (showing && playing && !collecting && !botTurn) ? activePlayer!.groups
      .map((cards, index) => ({ slot: index, cards, index })).slice(showing!.group) : [];
  const privateHand = privateGroups.length > 0 && <View style={styles.groupStrip} testID="kitti-private-groups">
    {privateGroups.map(({ slot, cards, index }) => {
      const name = kittiGroupNames[index];
      const rank = flashHandLabels[rankFlashHand(cards, sequenceRule).category];
      const enabled = canArrange || (canPlayGroup && index === showing?.group);
      const selected = canPlayGroup && index === showing?.group;
      const activate = () => canArrange ? restoreGroup(slot) : playGroup(round);
      return <CardDragGesture key={cards[0].id} enabled={enabled} onTap={activate}
        onDrag={point => liftGroup(slot, point)} onEnd={point => void finishGroupDrag(slot, point)}>
        <View ref={anchor(canArrange ? `draft:${slot}` : `ready:${index}`)} collapsable={false}>
          <Pressable testID={`kitti-private-group-${name}`} accessibilityRole="button"
            accessibilityLabel={`Group ${name}, ${rank}, ${cards.map(card => `${card.rank} of ${card.suit}`).join(', ')}`}
            accessibilityHint={canArrange ? 'Return these cards to the loose hand.' : selected ? 'Play this group onto the felt.' : 'Wait for this group’s showing.'}
            accessibilityState={{ disabled: !enabled, selected }} disabled={!enabled} onPress={activate}
            style={[styles.stagedGroup, selected && styles.groupDropReady,
              (slot === draggedSlot || (!canArrange && playing && index === showing?.group)) && styles.liftedGroup]}>
            <Text style={styles.groupIndex}>Group {name}</Text>
            <KittiCardFaces cards={cards} />
          </Pressable>
        </View>
      </CardDragGesture>;
    })}
  </View>;
  const draggedGroup = canArrange ? draft.find(group => group.slot === draggedSlot)?.cards
    : draggedSlot === undefined ? undefined : activePlayer?.groups[draggedSlot];

  return <DeckStage.Provider value={dealerPrep.stage}>
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
    <Stack.Screen options={{ title: 'Kitti table' }} />
    {menu.dialog(round.result && !finalSummary && <Pressable style={styles.quitButton} accessibilityRole="button" onPress={() => { menu.close(); endTable(); }}><Text style={styles.quitText}>Divide pot & view final ledger</Text></Pressable>)}
    <TableScenery />
    <View ref={anchor('table')} collapsable={false} style={styles.liveTable}>
      <PlayColumns navigationTools={menu.tools} dealing={!!dealing} contentStyle={styles.arrangePage} locked={!!draggedGroup || !!playing}
        controlsKey={`${round.currentPlayer}:${showing?.group}:${Boolean(round.result)}`}
        railWidth={94} railStatus={round.result || settling ? undefined : message || botError || (showing ? playPrompt : botTurn ? `${activePlayer?.name} · Arranging` : nextSlot === undefined ? 'Ready to commit' : `${selectedIds.length} of 3 selected`)}
        railStart={showing && wide ? pile(viewer.id) : canArrange && <>
          <TableAction rail label="Sort" hint="Sort by suit" disabled={!!draggedGroup} onPress={handOrder.resetSuit} />
          {draft.length === 0 && <TableAction rail label="Pack" hint="Pack this deal" onPress={pack} />}
          {draft.length > 0 && splitEdit?.action === 'undo' && <TableAction rail label="Undo" hint="Undo last split edit" disabled={!canRestoreSplit} onPress={() => restoreSplit('undo')} />}
        </>}
        railEnd={canArrange && (nextSlot === undefined
          ? <TableAction rail label="Commit" hint="Commit split" emphasized disabled={!!draggedGroup} onPress={commitSplit} />
          : <TableAction rail label="Group" hint="Group selected cards" emphasized={canAddGroup} disabled={!canAddGroup} onPress={addGroup} />)}
        hand={
        <TableHand seat={viewer.id} name={viewer.name} active={!botTurn}
          handRef={handTarget} trailing={!wide && pile(viewer.id)} leading={privateHand} dropActive={canArrange && !!draggedGroup}
          reorder={canArrange && !draggedGroup ? {
            ids: handOrder.ordered.map(card => card.id), onOrder: handOrder.setOrder, onTap: toggleCard,
          } : undefined}
          empty={privateHand ? undefined : viewer.status === 'packed' ? 'Packed' : showing ? undefined : 'Split committed'}>
          {canArrange && handOrder.ordered.map(card => (
            <PlayingCard key={card.id} card={card} dense
              selected={selectedIds.includes(card.id)}
              onPress={draggedGroup ? undefined : () => toggleCard(card.id)} />
          ))}
        </TableHand>
      } board={
        <CardTable deal={dealing && { cardsPerSeat: 9, firstSeat: dealing.currentPlayer, onComplete: finishDeal }}
          dealContent={dealing && dealing.carriedIn > 0 && <KittiPotStack label={`Carry pot · ${formatChips(dealing.carriedIn)}`} />}
          fill viewer={viewer.id} current={round.result ? round.result.resolution.winnerId ?? -1 : round.currentPlayer}
          renderSeatExtra={seat => pile(seat.id)}
          currentCardsRef={anchor('computer-group')} feltRef={showing ? node => { groupDrop.current = node; } : undefined}
          seats={round.players.map(player => ({ id: player.id, name: player.name, status: player.status, cards: player.status === 'packed' ? 0 : showing ? (3 - showing.group - Number(shown.includes(player.id))) * 3 : 9 }))}>
          {!showing && <View style={[styles.potBar, wide && styles.railPotBar, short && styles.shortFeltPanel]}>
            <View><Text style={styles.potLabel}>POT</Text><Text style={styles.potValue}>{formatChips(round.pot)}</Text></View>
            <View><Text style={styles.potLabel}>CARRIED IN</Text><Text style={styles.potValue}>{formatChips(round.carriedIn)}</Text></View>
            <View><Text style={styles.potLabel}>LEDGER</Text><Text style={styles.potValue}>{formatSigned(ledgers[viewer.id])}</Text></View>
          </View>}
          {showing && <View style={{width: dx*3, height: dy*2 + 44}} testID="kitti-showing">
            {!wide && <Text style={styles.prompt}>{playPrompt}</Text>}
            {showOrder.map(id => {
              const side = normalizeSeat(id-viewer.id, round.players.length);
              const [x,y] = offsets[side];
              const visible = shown.includes(id) && !collecting && !showing.collected;
              const won = visible && showingComplete && id === comparisonWinner;
              return <View key={id} style={[styles.played, {width:dx-5, marginLeft:x-(dx-5)/2,
                marginTop:y-22, transform:[{rotate: x<0 ? '-7deg' : x>0 ? '7deg' : '3deg'}]},
                won && styles.groupDropReady]} accessible={visible}
                accessibilityLabel={visible ? `${round.players[id].name}, Group ${groupName}` : undefined}>
                <KittiCardFaces angle={x < 0 ? -7 : x > 0 ? 7 : 3} cards={visible ? round.players[id].groups[showing.group] : undefined}
                  cardRef={i => anchor(`show:${id}:${i}`)} />
              </View>;
            })}
          </View>}
        </CardTable>
      }>
        {round.result || settling ? null : botTurn ? <TurnPanel player={`${activePlayer?.name} · ${botError ? 'Paused' : showing ? 'Playing…' : 'Arranging…'}`}>
          {!!botError && <>
            <Text style={styles.error}>{botError}</Text>
            <Pressable accessibilityRole="button" style={styles.goldButton} onPress={() => { setBotError(''); setRetry(n => n + 1); }}>
              <Text style={styles.goldText}>Retry computer split</Text>
            </Pressable>
          </>}
        </TurnPanel> : showing ? <TurnPanel player={playPrompt}
          instruction={canPlayGroup ? 'Drag the highlighted group onto the felt, or tap it to play.' : undefined} /> : <TurnPanel player={splitTitle}
          instruction={nextSlot === undefined ? 'Commit your groups to start playing them.' : 'Select three cards and tap Group. Tap a group to return its cards.'}>
          {!wide && <HandOrderControls {...handOrder} disabled={!!draggedGroup} />}
          {nextSlot !== undefined && <Text style={styles.hint}>{selectedIds.length} of 3 selected</Text>}
          {!wide && nextSlot !== undefined && <Pressable accessibilityRole="button" disabled={!canAddGroup}
            style={[styles.addButton, !canAddGroup && styles.disabled]} onPress={addGroup}>
            <Text style={styles.addText}>Group selected cards</Text>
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
      {playing && <CardTransfer dense transfer={playing.motion} anchors={anchors} onComplete={finishGroupPlay} />}
    </View>
    <View pointerEvents="none" style={styles.dragLayer}>
      {draggedGroup && <Animated.View testID="kitti-return-preview" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        style={[styles.returnPreview, { transform: dragPosition.getTranslateTransform() }]}>
        {draggedGroup.map((card, index) => <View key={card.id} style={[styles.previewCard, { left: index * 16, top: (2 - index) * 3 }]}>
          <PlayingCard card={card} compact />
        </View>)}
      </Animated.View>}
    </View>
    {dealerPrep.screen ?? resultOverlay}
    {showdownOverlay}
  </SafeAreaView></DeckStage.Provider>;
}

function KittiCardFaces({ cards, compact, cardRef, angle }: {
  angle?: number;
  cards?: FlashCard[];
  compact?: boolean;
  cardRef?: (index: number) => (node: CardAnchor | null) => void;
}) {
  const pickup = usePickupRefs();
  return <View style={styles.groupCards}>{kittiGroupNames.map((_, index) => {
    const card = cards?.[index];
    const red = card?.suit === 'diamonds' || card?.suit === 'hearts';
    return <View key={index} ref={card && pickup ? pickup({ card, angle }) : cardRef?.(index)} collapsable={false} style={[styles.groupCard, !card && styles.emptyCard]}>
      {card && <Text style={[styles.cardFace, compact && styles.smallCardFace, red && styles.redInk]}>{card.rank}{'\n'}{suitSymbols[card.suit]}</Text>}
    </View>;
  })}</View>;
}

function normalizeSeat(id: number, count: number) { return ((id % count) + count) % count; }
function nextSeatFrom(ids: number[], from: number) { return [...ids].sort((a, b) => a - b).find((id) => id > from) ?? [...ids].sort((a, b) => a - b)[0]; }
function formatChips(value: number) { return `${value.toLocaleString(undefined, { maximumFractionDigits: 2 })} chips`; }
function formatSigned(value: number) { return `${value >= 0 ? '+' : ''}${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`; }

const styles = StyleSheet.create({
  winningTypes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  winningType: { backgroundColor: '#E7E6FF', borderRadius: 8, padding: 6, gap: 4 },
  winningTypeLabel: { textAlign: 'center', color: '#312270', fontSize: 12, fontWeight: '800' },
  safeArea: { flex: 1, backgroundColor: '#EEF2FF' }, hint: { color: '#55577A', fontSize: 11, lineHeight: 16, marginTop: 7 },
  goldButton: { minHeight: 52, backgroundColor: '#FFBA36', borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 14, paddingHorizontal: 18 }, goldText: { color: '#211A54', fontSize: 14, fontWeight: '900' },
  liveTable: { flex: 1, minHeight: 0 },
  arrangePage: { padding: 4, paddingBottom: 16 }, potBar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 5, width: '100%', backgroundColor: '#211A54', borderRadius: 14, padding: 13 }, potLabel: { color: '#D7DAFF', fontSize: 12, fontWeight: '800' }, potValue: { color: '#FFF8EA', fontSize: 16, fontWeight: '900', marginTop: 3 },
  groupStrip: { flexDirection: 'row', flexShrink: 0, gap: 3 },
  railPotBar: { maxWidth: 370, paddingVertical: 5, paddingHorizontal: 9, borderRadius: 8 },
  shortFeltPanel: { maxWidth: 264 },
  stagedGroup: { width: 65, minHeight: 68, justifyContent: 'center', backgroundColor: '#E7E6FF', borderRadius: 8,
    borderWidth: 2, borderColor: '#AE9B7C', padding: 2, gap: 2 },
  groupIndex: { color: '#712E27', fontSize: 12, fontWeight: '900', textAlign: 'center' },
  groupCards: { flexDirection: 'row', justifyContent: 'center', gap: 1 },
  groupCard: { flex: 1, minWidth: 0, minHeight: 38, justifyContent: 'center', backgroundColor: '#FFFDF8', borderRadius: 3 },
  emptyCard: { backgroundColor: 'transparent' },
  cardFace: { color: '#211A54', textAlign: 'center', fontSize: 13, lineHeight: 15, fontWeight: '900' },
  smallCardFace: { fontSize: 11 },
  tinyCards: { flexDirection: 'row', gap: 3, marginTop: 5 },
  redInk: { color: '#A3312B' },
  groupKind: { color: '#1C5746', fontSize: 12, fontWeight: '800', textAlign: 'center' },
  addButton: { minHeight: 50, backgroundColor: '#4148B4', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 15 }, addText: { color: '#FFF8EA', fontWeight: '900' }, packButton: { minHeight: 48, backgroundColor: '#B51C50', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 9 }, packText: { color: '#FFF8EA', fontWeight: '900' }, disabled: { opacity: 0.4 }, error: { color: '#B51C50', fontSize: 12, fontWeight: '700', textAlign: 'center', marginTop: 10 },
  historyRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
  historyButton: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: '#E9DFC9' },
  historyText: { color: '#291E64', fontWeight: '800' },
  played: { position: 'absolute', top: '50%', left: '50%', borderWidth: 2, borderColor: 'transparent', borderRadius: 6, padding: 1 },
  prompt: { color: '#fff', backgroundColor: '#211A54', fontWeight: '800', alignSelf: 'center', position: 'absolute', top: -24 },
  groupDropReady: { borderColor: '#FFD886' },
  liftedGroup: { opacity: 0 },
  dragLayer: { ...StyleSheet.absoluteFill, zIndex: 20 },
  returnPreview: { position: 'absolute', top: 0, left: 0, ...GROUP_PREVIEW },
  previewCard: { position: 'absolute' },
  roundWins: { flexDirection: 'row', gap: 7, marginTop: 18 }, roundWin: { flex: 1, backgroundColor: '#4148B4', borderRadius: 12, padding: 10 }, roundNumber: { color: '#D7DAFF', fontSize: 7, fontWeight: '900' }, roundWinner: { color: '#FFF8EA', fontSize: 11, fontWeight: '900', marginTop: 4 }, playerResult: { borderTopWidth: 1, borderTopColor: '#E3D7C2', padding: 10 }, playerResultName: { color: '#211A54', fontSize: 12, fontWeight: '900' }, groupResultRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 8 }, resultGroup: { backgroundColor: '#EEF2FF', borderRadius: 9, padding: 6 }, packed: { color: '#B51C50', fontSize: 10, marginTop: 5 }, quitButton: { minHeight: 49, borderWidth: 1, borderColor: '#FFBA36', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 9 }, quitText: { color: '#FFBA36', fontWeight: '900' },

});
