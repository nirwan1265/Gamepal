import { Stack } from 'expo-router';
import * as Crypto from 'expo-crypto';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlayingCard } from '@/src/components/PlayingCard';
import { dealMarriage, sortMarriageHand, type MarriageCard } from '@/src/games/marriage/deck';
import { finalGroupLabel, getMaalRole, maalRoleLabel, validateFinalGroup, validateOpeningGroup, type FinalGroupKind, type OpeningGroupKind } from '@/src/games/marriage/rules';
import { scoreMaalBreakdown, settleRound, type SettlementRow } from '@/src/games/marriage/scoring';

type OpeningGroup = { cards: MarriageCard[]; kind: OpeningGroupKind; isInitialTunnella: boolean };
type FinalGroup = { cards: MarriageCard[]; kind: FinalGroupKind };
type Player = { id: number; name: string; hand: MarriageCard[]; dealtCardIds: string[]; openingGroups: OpeningGroup[]; finalGroups: FinalGroup[]; hasSeenMaal: boolean; hasDrawnOnce: boolean };
type Round = {
  players: Player[];
  stock: MarriageCard[];
  discardPile: MarriageCard[];
  currentPlayer: number;
  handVisible: boolean;
  hasDrawn: boolean;
  drawnCardId?: string;
  maalCard?: MarriageCard;
  winnerId?: number;
  result?: SettlementRow[];
};

export default function MarriagePlayScreen() {
  const [playerCount, setPlayerCount] = useState(5);
  const [names, setNames] = useState(['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5']);
  const [startingBalanceInput, setStartingBalanceInput] = useState('1000');
  const [stakeInput, setStakeInput] = useState('1');
  const [wallets, setWallets] = useState<number[]>([]);
  const [round, setRound] = useState<Round>();
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [groupMessage, setGroupMessage] = useState<string>();
  const [showOpeningGroups, setShowOpeningGroups] = useState(false);

  const activePlayer = round?.players[round.currentPlayer];
  const activeHand = useMemo(() => sortMarriageHand(activePlayer?.hand ?? []), [activePlayer?.hand]);
  const selectedCards = activeHand.filter((card) => selectedCardIds.includes(card.id));

  function updateName(index: number, value: string) {
    setNames((current) => current.map((name, nameIndex) => nameIndex === index ? value : name));
  }

  function startRound(preserveWallets = false) {
    const deal = dealMarriage(playerCount);
    const startingBalance = Math.max(0, Number(startingBalanceInput) || 0);
    if (!preserveWallets) setWallets(Array.from({ length: playerCount }, () => startingBalance));
    setRound({
      players: deal.hands.map((hand, index) => ({ id: index, name: names[index].trim() || `Player ${index + 1}`, hand, dealtCardIds: hand.map((card) => card.id), openingGroups: [], finalGroups: [], hasSeenMaal: false, hasDrawnOnce: false })),
      stock: deal.stock,
      discardPile: [deal.firstDiscard],
      currentPlayer: 0,
      handVisible: false,
      hasDrawn: false,
    });
    setSelectedCardIds([]);
    setGroupMessage(undefined);
    setShowOpeningGroups(false);
  }

  function drawFromStock() {
    setRound((current) => {
      if (!current || current.hasDrawn || current.stock.length === 0) return current;
      const [drawn, ...stock] = current.stock;
      const players = current.players.map((player, index) => index === current.currentPlayer ? { ...player, hand: [...player.hand, drawn], hasDrawnOnce: true } : player);
      return { ...current, stock, players, hasDrawn: true, drawnCardId: drawn.id };
    });
    setSelectedCardIds([]);
    setGroupMessage(undefined);
  }

  function drawFromDiscard() {
    setRound((current) => {
      if (!current || current.hasDrawn || current.discardPile.length === 0) return current;
      const drawn = current.discardPile[current.discardPile.length - 1];
      const players = current.players.map((player, index) => index === current.currentPlayer ? { ...player, hand: [...player.hand, drawn], hasDrawnOnce: true } : player);
      return { ...current, discardPile: current.discardPile.slice(0, -1), players, hasDrawn: true, drawnCardId: drawn.id };
    });
    setSelectedCardIds([]);
    setGroupMessage(undefined);
  }

  function discardSelected() {
    const selectedCardId = selectedCardIds.length === 1 ? selectedCardIds[0] : undefined;
    if (!round || !selectedCardId || !round.hasDrawn) return;
    const discarded = round.players[round.currentPlayer].hand.find((card) => card.id === selectedCardId);
    if (!discarded) return;

    const nextPlayer = (round.currentPlayer + 1) % round.players.length;
    const players = round.players.map((player, index) => index === round.currentPlayer ? { ...player, hand: player.hand.filter((card) => card.id !== selectedCardId) } : player);
    setRound({ ...round, players, discardPile: [...round.discardPile, discarded], currentPlayer: nextPlayer, handVisible: false, hasDrawn: false, drawnCardId: undefined });
    setSelectedCardIds([]);
    setGroupMessage(undefined);
    setShowOpeningGroups(false);
  }

  function toggleCard(cardId: string) {
    setSelectedCardIds((current) => current.includes(cardId) ? current.filter((id) => id !== cardId) : [...current, cardId]);
    setGroupMessage(undefined);
  }

  function stageOpeningGroup() {
    if (!round || !activePlayer || round.hasDrawn || activePlayer.hasSeenMaal || activePlayer.openingGroups.length >= 3) {
      if (round?.hasDrawn) setGroupMessage('Groups must be committed before drawing. Discard, then show them at the start of your next turn.');
      return;
    }
    const validation = validateOpeningGroup(selectedCards);
    if (!validation.valid) {
      setGroupMessage(validation.reason);
      return;
    }

    const selected = new Set(selectedCardIds);
    const players = round.players.map((player, index) => index === round.currentPlayer ? {
      ...player,
      hand: player.hand.filter((card) => !selected.has(card.id)),
      openingGroups: [...player.openingGroups, { cards: selectedCards, kind: validation.kind, isInitialTunnella: validation.kind === 'tunnella' && !player.hasDrawnOnce && selectedCards.every((card) => player.dealtCardIds.includes(card.id)) }],
    } : player);
    setRound({ ...round, players });
    setSelectedCardIds([]);
    setGroupMessage(validation.kind === 'tunnella' ? 'Tunnella added.' : 'Pure sequence added.');
  }

  function declareOpening() {
    if (!round || !activePlayer || round.hasDrawn || activePlayer.hasSeenMaal || activePlayer.openingGroups.length !== 3) return;
    let stock = round.stock;
    let maalCard = round.maalCard;

    if (!maalCard) {
      const maalIndex = secureRandomIndex(stock.length);
      maalCard = stock[maalIndex];
      stock = [...stock.slice(0, maalIndex), ...stock.slice(maalIndex + 1), maalCard];
    }

    const players = round.players.map((player, index) => index === round.currentPlayer ? { ...player, hasSeenMaal: true } : player);
    setRound({ ...round, stock, maalCard, players });
    setSelectedCardIds([]);
    setGroupMessage('Opening declared. You can now see and use the maal cards.');
  }

  function stageFinalGroup() {
    if (!round || !activePlayer?.hasSeenMaal || !round.maalCard || round.hasDrawn) {
      if (round?.hasDrawn) setGroupMessage('Final groups must be committed before drawing. Discard, then continue grouping next turn.');
      return;
    }
    const validation = validateFinalGroup(selectedCards, round.maalCard);
    if (!validation.valid) {
      setGroupMessage(validation.reason);
      return;
    }

    const selected = new Set(selectedCardIds);
    const players = round.players.map((player, index) => index === round.currentPlayer ? {
      ...player,
      hand: player.hand.filter((card) => !selected.has(card.id)),
      finalGroups: [...player.finalGroups, { cards: selectedCards, kind: validation.kind }],
    } : player);
    setRound({ ...round, players });
    setSelectedCardIds([]);
    setGroupMessage(`${finalGroupLabel(validation.kind)} added.`);
  }

  function declareWin() {
    if (!round || !activePlayer || !round.maalCard || !round.hasDrawn || activePlayer.hand.length !== 1) return;
    const finalDiscard = activePlayer.hand[0];
    const dollarsPerPoint = Math.max(0.01, Number(stakeInput) || 1);
    const settlementPlayers = round.players.map((player) => {
      const looseCards = player.id === activePlayer.id ? player.hand.filter((card) => card.id !== finalDiscard.id) : player.hand;
      const cards = [...looseCards, ...player.openingGroups.flatMap((group) => group.cards), ...player.finalGroups.flatMap((group) => group.cards)];
      const tunnellaCount = player.openingGroups.filter((group) => group.isInitialTunnella).length;
      const maal = scoreMaalBreakdown(cards, round.maalCard!, tunnellaCount);
      return {
        id: player.id,
        name: player.name,
        balance: wallets[player.id] ?? Math.max(0, Number(startingBalanceInput) || 0),
        hasSeenMaal: player.hasSeenMaal,
        maalPoints: player.hasSeenMaal ? maal.total : 0,
        breakdown: player.hasSeenMaal ? maal.items : [],
      };
    });
    const result = settleRound(settlementPlayers, activePlayer.id, dollarsPerPoint);
    const players = round.players.map((player, index) => index === round.currentPlayer ? { ...player, hand: [] } : player);
    setWallets(result.map((row) => row.closingBalance));
    setRound({ ...round, players, discardPile: [...round.discardPile, finalDiscard], winnerId: activePlayer.id, drawnCardId: undefined, result });
    setSelectedCardIds([]);
  }

  if (!round) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Marriage table' }} />
        <ScrollView contentContainerStyle={styles.setup}>
          <Text style={styles.eyebrow}>LOCAL PASS & PLAY</Text>
          <Text style={styles.title}>Set the table</Text>
          <Text style={styles.lead}>Choose 2–5 players. Everyone receives 21 cards from three complete decks.</Text>

          <View style={styles.counterCard}>
            <Pressable accessibilityLabel="Remove player" style={styles.counterButton} onPress={() => setPlayerCount((count) => Math.max(2, count - 1))}><Text style={styles.counterButtonText}>−</Text></Pressable>
            <View><Text style={styles.counterNumber}>{playerCount}</Text><Text style={styles.counterLabel}>PLAYERS</Text></View>
            <Pressable accessibilityLabel="Add player" style={styles.counterButton} onPress={() => setPlayerCount((count) => Math.min(5, count + 1))}><Text style={styles.counterButtonText}>+</Text></Pressable>
          </View>

          <View style={styles.nameList}>
            {Array.from({ length: playerCount }, (_, index) => (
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

          <Pressable style={styles.primaryButton} onPress={() => startRound(false)}><Text style={styles.primaryButtonText}>Shuffle & deal</Text></Pressable>
          <Text style={styles.prototypeNote}>Bhoos/Pagat preset. Winning and maal settle against each player’s local play-money wallet.</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (round.winnerId !== undefined) {
    const winner = round.players.find((player) => player.id === round.winnerId);
    return (
      <SafeAreaView style={styles.resultPage} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Round complete' }} />
        <ScrollView contentContainerStyle={styles.resultContent}>
          <Text style={styles.winnerMark}>म्यारिज</Text>
          <Text style={styles.handoffEyebrow}>VALID DECLARATION</Text>
          <Text style={styles.handoffName}>{winner?.name} wins!</Text>
          <Text style={styles.handoffText}>Pagat settlement · ${Math.max(0.01, Number(stakeInput) || 1).toFixed(2)} per point</Text>
          <View style={styles.scoreTable}>
            <View style={styles.scoreHeader}><Text style={[styles.scoreCell, styles.scoreName]}>Player</Text><Text style={styles.scoreCell}>Maal</Text><Text style={styles.scoreCell}>Round</Text><Text style={styles.scoreCell}>Balance</Text></View>
            {round.result?.map((row) => (
              <View key={row.id} style={styles.scoreEntry}>
                <View style={styles.scoreRow}>
                  <View style={styles.scoreName}><Text style={styles.scorePlayer}>{row.name}{row.id === round.winnerId ? ' · Winner' : ''}</Text><Text style={styles.scoreSeen}>{row.hasSeenMaal ? 'Seen maal' : 'Unseen maal'}</Text></View>
                  <Text style={styles.scoreCell}>{row.maalPoints}</Text>
                  <Text style={[styles.scoreCell, row.change >= 0 ? styles.positive : styles.negative]}>{formatMoney(row.change, true)}</Text>
                  <Text style={styles.scoreCell}>{formatMoney(row.closingBalance)}</Text>
                </View>
                <Text style={styles.breakdownText}>{row.breakdown.length ? row.breakdown.map((item) => `${item.label} ×${item.count} = ${item.points}`).join('  +  ') : 'No counted maal (unseen maal is murdered in this preset).'}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.settlementNote}>Settlement uses total maal plus the 3-point seen / 10-point unseen winner payment. Tunnella bonuses and Murder/Kidnap remain future rule options.</Text>
          <Pressable style={styles.goldButton} onPress={() => startRound(true)}><Text style={styles.goldButtonText}>Next round · keep balances</Text></Pressable>
          <Pressable style={styles.newTableButton} onPress={() => setRound(undefined)}><Text style={styles.newTableText}>New table · reset balances</Text></Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!round.handVisible) {
    return (
      <SafeAreaView style={styles.handoff} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Marriage table' }} />
        <View style={styles.handoffDeck}><PlayingCard faceDown /><PlayingCard faceDown /><PlayingCard faceDown /></View>
        <Text style={styles.handoffEyebrow}>PASS THE PHONE TO</Text>
        <Text style={styles.handoffName}>{activePlayer?.name}</Text>
        <Text style={styles.handoffText}>Other players, look away before the hand is revealed.</Text>
        <Pressable style={styles.goldButton} onPress={() => setRound({ ...round, handVisible: true })}><Text style={styles.goldButtonText}>Reveal my hand</Text></Pressable>
      </SafeAreaView>
    );
  }

  const topDiscard = round.discardPile[round.discardPile.length - 1];
  return (
    <SafeAreaView style={styles.table} edges={['bottom']}>
      <Stack.Screen options={{ title: `${activePlayer?.name}'s turn` }} />
      <ScrollView contentContainerStyle={styles.tableContent}>
        <View style={styles.playerStrip}>
          {round.players.map((player, index) => (
            <View key={player.id} style={[styles.playerPill, index === round.currentPlayer && styles.activePlayerPill]}>
              <Text numberOfLines={1} style={[styles.playerPillName, index === round.currentPlayer && styles.activePlayerText]}>{player.name}</Text>
              <Text style={[styles.playerPillCount, index === round.currentPlayer && styles.activePlayerText]}>{player.hand.length + [...player.openingGroups, ...player.finalGroups].reduce((total, group) => total + group.cards.length, 0)} cards · {formatMoney((wallets[player.id] ?? Number(startingBalanceInput)) || 0)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.drawArea}>
          <Pressable disabled={round.hasDrawn || round.stock.length === 0} onPress={drawFromStock} style={styles.pileButton}>
            <PlayingCard faceDown compact disabled={round.hasDrawn} />
            <Text style={styles.pileLabel}>Stock · {round.stock.length}</Text>
          </Pressable>
          <Pressable disabled={round.hasDrawn || !topDiscard} onPress={drawFromDiscard} style={styles.pileButton}>
            <PlayingCard card={topDiscard} compact disabled={round.hasDrawn} />
            <Text style={styles.pileLabel}>Discard · {round.discardPile.length}</Text>
          </Pressable>
        </View>

        <View style={styles.turnBanner}><Text style={styles.turnBannerText}>{round.hasDrawn ? 'Choose any one card to discard' : activePlayer?.hasSeenMaal ? 'Commit final groups before drawing' : 'Commit opening groups before drawing'}</Text></View>

        {!activePlayer?.hasSeenMaal ? (
          <View style={styles.openingPanel}>
            <View style={styles.openingHeader}>
              <View><Text style={styles.openingEyebrow}>BEFORE MAAL</Text><Text style={styles.openingTitle}>Opening groups {activePlayer?.openingGroups.length ?? 0}/3</Text></View>
              <Text style={styles.openingHelp}>Pure sequence or tunnella</Text>
            </View>
            {!!activePlayer?.openingGroups.length && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groupsStrip}>
              {activePlayer.openingGroups.map((group, groupIndex) => (
                <View key={`group-${groupIndex}`} style={styles.openingGroup}>
                  <View style={styles.groupCards}>{group.cards.map((card) => <PlayingCard key={card.id} card={card} compact highlighted={card.id === round.drawnCardId} />)}</View>
                  <View style={styles.groupMeta}><Text style={styles.groupKind}>{group.kind === 'tunnella' ? `Tunnella${group.isInitialTunnella ? ' · bonus' : ''}` : 'Pure sequence'}</Text><Text style={styles.committedText}>Committed</Text></View>
                </View>
              ))}
            </ScrollView>}
            {(activePlayer?.openingGroups.length ?? 0) < 3 && (
              <Pressable disabled={round.hasDrawn || selectedCards.length < 3} onPress={stageOpeningGroup} style={[styles.secondaryButton, (round.hasDrawn || selectedCards.length < 3) && styles.buttonDisabled]}>
                <Text style={styles.secondaryButtonText}>Add selected opening group</Text>
              </Pressable>
            )}
            {activePlayer?.openingGroups.length === 3 && (
              <Pressable disabled={round.hasDrawn} onPress={declareOpening} style={[styles.maalButton, round.hasDrawn && styles.buttonDisabled]}><Text style={styles.maalButtonText}>Show 3 groups & see maal</Text></Pressable>
            )}
            {!!groupMessage && <Text style={styles.groupMessage}>{groupMessage}</Text>}
          </View>
        ) : round.maalCard ? (
          <>
            <View style={styles.maalPanel}>
              <PlayingCard card={round.maalCard} />
              <View style={styles.maalCopy}><Text style={styles.openingEyebrow}>MAAL SEEN</Text><Text style={styles.maalTitle}>{round.maalCard.rank} of {round.maalCard.suit} is Tiplu</Text><Text style={styles.maalText}>Jhiplu, Poplu, Alter, and ordinary jokers can complete your final sequences and trials.</Text></View>
            </View>
            <Pressable style={styles.openingToggle} onPress={() => setShowOpeningGroups((visible) => !visible)}><Text style={styles.openingToggleText}>{showOpeningGroups ? 'Hide opening groups' : 'Show opening groups'}</Text></Pressable>
            {showOpeningGroups && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groupsStrip}>
              {activePlayer.openingGroups.map((group, groupIndex) => (
                <View key={`shown-opening-${groupIndex}`} style={styles.openingGroup}>
                  <View style={styles.groupCards}>{group.cards.map((card) => <PlayingCard key={card.id} card={card} compact />)}</View>
                  <Text style={styles.groupKind}>{group.kind === 'tunnella' ? `Tunnella${group.isInitialTunnella ? ' · scoring bonus' : ''}` : 'Pure sequence'}</Text>
                </View>
              ))}
            </ScrollView>}
            <View style={styles.finalPanel}>
              <View style={styles.openingHeader}><View><Text style={styles.openingEyebrow}>FINISH THE HAND</Text><Text style={styles.openingTitle}>Final groups · {activePlayer.finalGroups.length}</Text></View><Text style={styles.openingHelp}>{activePlayer.hand.length} loose cards</Text></View>
              {!!activePlayer.finalGroups.length && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groupsStrip}>
                {activePlayer.finalGroups.map((group, groupIndex) => (
                  <View key={`final-${groupIndex}`} style={styles.openingGroup}>
                    <View style={styles.groupCards}>{group.cards.map((card) => <PlayingCard key={card.id} card={card} compact highlighted={card.id === round.drawnCardId} />)}</View>
                    <View style={styles.groupMeta}><Text style={styles.groupKind}>{finalGroupLabel(group.kind)}</Text><Text style={styles.committedText}>Committed</Text></View>
                  </View>
                ))}
              </ScrollView>}
              <Pressable disabled={round.hasDrawn || selectedCards.length < 3} onPress={stageFinalGroup} style={[styles.secondaryButton, (round.hasDrawn || selectedCards.length < 3) && styles.buttonDisabled]}><Text style={styles.secondaryButtonText}>Add selected final group</Text></Pressable>
              {!!groupMessage && <Text style={styles.groupMessage}>{groupMessage}</Text>}
              {activePlayer.hand.length === 1 && round.hasDrawn && (
                <Pressable onPress={declareWin} style={styles.maalButton}><Text style={styles.maalButtonText}>Declare game & discard {activePlayer.hand[0].rank}</Text></Pressable>
              )}
            </View>
          </>
        ) : null}

        <Text style={styles.handTitle}>Your hand <Text style={styles.handCount}>{activeHand.length}</Text> <Text style={styles.selectedCount}>· {selectedCards.length} selected</Text></Text>
        <View style={styles.handGrid}>
          {activeHand.map((card) => {
            const maalRole = activePlayer?.hasSeenMaal && round.maalCard ? getMaalRole(card, round.maalCard) : undefined;
            const isNew = card.id === round.drawnCardId;
            return <View key={card.id} style={styles.cardSlot}><PlayingCard card={card} compact selected={selectedCardIds.includes(card.id)} highlighted={isNew} onPress={() => toggleCard(card.id)} />{isNew && <Text style={styles.newTag}>New</Text>}{maalRole && <Text style={styles.maalTag}>{maalRoleLabel(maalRole)}</Text>}</View>;
          })}
        </View>

        <Pressable disabled={!round.hasDrawn || selectedCardIds.length !== 1} onPress={discardSelected} style={[styles.primaryButton, (!round.hasDrawn || selectedCardIds.length !== 1) && styles.buttonDisabled]}>
          <Text style={styles.primaryButtonText}>Discard selected card</Text>
        </Pressable>
        <Pressable onPress={() => setRound(undefined)} style={styles.resetButton}><Text style={styles.resetButtonText}>End prototype round</Text></Pressable>
      </ScrollView>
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

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4ECDD' },
  setup: { padding: 22, paddingBottom: 48 },
  eyebrow: { color: '#A93831', fontSize: 11, fontWeight: '900', letterSpacing: 1.5 },
  title: { color: '#17261F', fontSize: 38, fontWeight: '900', marginTop: 5 },
  lead: { color: '#425047', fontSize: 16, lineHeight: 23, marginTop: 7 },
  counterCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#17261F', borderRadius: 20, padding: 16, marginTop: 24 },
  counterButton: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#2C4438', alignItems: 'center', justifyContent: 'center' },
  counterButtonText: { color: '#FFF8EA', fontSize: 30, lineHeight: 32 },
  counterNumber: { color: '#FFF8EA', fontSize: 32, fontWeight: '900', textAlign: 'center' },
  counterLabel: { color: '#D5A94E', fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  nameList: { gap: 9, marginTop: 18 },
  nameInput: { minHeight: 48, backgroundColor: '#FFFBF3', borderWidth: 1, borderColor: '#DCCFB9', borderRadius: 13, color: '#17261F', fontSize: 16, fontWeight: '700', paddingHorizontal: 15 },
  moneySetup: { flexDirection: 'row', gap: 10, marginTop: 18 },
  moneyField: { flex: 1 },
  moneyLabel: { color: '#786C5E', fontSize: 9, fontWeight: '900', letterSpacing: 0.8, marginBottom: 6 },
  moneyInputRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48, backgroundColor: '#FFFBF3', borderWidth: 1, borderColor: '#DCCFB9', borderRadius: 13, paddingHorizontal: 13 },
  moneyPrefix: { color: '#246B57', fontSize: 17, fontWeight: '900' },
  moneyInput: { flex: 1, color: '#17261F', fontSize: 17, fontWeight: '900', paddingLeft: 4 },
  playMoneyNote: { color: '#786C5E', fontSize: 10, lineHeight: 15, marginTop: 7 },
  deckPreview: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E7DDC9', borderRadius: 16, padding: 14, marginTop: 18 },
  deckCopy: { flex: 1, marginLeft: 14 },
  deckTitle: { color: '#17261F', fontSize: 15, fontWeight: '800' },
  deckText: { color: '#5F6B63', fontSize: 12, lineHeight: 17, marginTop: 3 },
  primaryButton: { minHeight: 54, backgroundColor: '#A93831', borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, marginTop: 20 },
  primaryButtonText: { color: '#FFF', fontSize: 16, fontWeight: '900' },
  prototypeNote: { color: '#786C5E', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 12 },
  handoff: { flex: 1, backgroundColor: '#17261F', alignItems: 'center', justifyContent: 'center', padding: 28 },
  handoffDeck: { flexDirection: 'row', gap: 0, marginBottom: 36 },
  handoffEyebrow: { color: '#D5A94E', fontSize: 11, fontWeight: '900', letterSpacing: 1.6 },
  handoffName: { color: '#FFF8EA', fontSize: 36, fontWeight: '900', textAlign: 'center', marginTop: 8 },
  handoffText: { color: '#C8D3CC', fontSize: 15, lineHeight: 22, textAlign: 'center', maxWidth: 310, marginTop: 9 },
  goldButton: { minHeight: 54, alignSelf: 'stretch', backgroundColor: '#D5A94E', borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 30 },
  goldButtonText: { color: '#17261F', fontSize: 16, fontWeight: '900' },
  table: { flex: 1, backgroundColor: '#E9E0CD' },
  tableContent: { padding: 16, paddingBottom: 44 },
  playerStrip: { flexDirection: 'row', gap: 7 },
  playerPill: { flex: 1, minWidth: 0, backgroundColor: '#F7F0E2', borderRadius: 11, paddingVertical: 8, paddingHorizontal: 5, alignItems: 'center' },
  activePlayerPill: { backgroundColor: '#A93831' },
  playerPillName: { color: '#425047', fontSize: 10, fontWeight: '800', maxWidth: '100%' },
  playerPillCount: { color: '#786C5E', fontSize: 8, marginTop: 2 },
  activePlayerText: { color: '#FFF' },
  drawArea: { flexDirection: 'row', justifyContent: 'center', gap: 32, backgroundColor: '#246B57', borderRadius: 22, paddingVertical: 20, marginTop: 15 },
  pileButton: { alignItems: 'center', minWidth: 80 },
  pileLabel: { color: '#FFF8EA', fontSize: 11, fontWeight: '800', marginTop: 7 },
  turnBanner: { backgroundColor: '#F4DCA6', borderRadius: 12, padding: 11, marginTop: 13 },
  turnBannerText: { color: '#603B16', fontSize: 13, fontWeight: '800', textAlign: 'center' },
  openingPanel: { backgroundColor: '#FFF8EA', borderRadius: 18, borderWidth: 1, borderColor: '#DCCFB9', padding: 15, marginTop: 14 },
  openingHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  openingEyebrow: { color: '#A93831', fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  openingTitle: { color: '#17261F', fontSize: 19, fontWeight: '900', marginTop: 2 },
  openingHelp: { color: '#786C5E', fontSize: 10, fontWeight: '700', textAlign: 'right' },
  groupsStrip: { flexDirection: 'row', gap: 9, paddingTop: 10, paddingRight: 5 },
  openingGroup: { width: 190, backgroundColor: '#E9E0CD', borderRadius: 13, padding: 10 },
  groupCards: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  groupMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  groupKind: { color: '#246B57', fontSize: 12, fontWeight: '900' },
  committedText: { color: '#786C5E', fontSize: 9, fontWeight: '800', textTransform: 'uppercase' },
  secondaryButton: { minHeight: 46, backgroundColor: '#246B57', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  secondaryButtonText: { color: '#FFF', fontSize: 14, fontWeight: '900' },
  maalButton: { minHeight: 50, backgroundColor: '#D5A94E', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  maalButtonText: { color: '#17261F', fontSize: 14, fontWeight: '900' },
  groupMessage: { color: '#603B16', fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: 9 },
  maalPanel: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F4DCA6', borderRadius: 18, borderWidth: 1, borderColor: '#D5A94E', padding: 14, marginTop: 14 },
  finalPanel: { backgroundColor: '#FFF8EA', borderRadius: 18, borderWidth: 1, borderColor: '#DCCFB9', padding: 15, marginTop: 10 },
  openingToggle: { minHeight: 42, backgroundColor: '#E7DDC9', borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 9 },
  openingToggleText: { color: '#603B16', fontSize: 12, fontWeight: '900' },
  maalCopy: { flex: 1, marginLeft: 15 },
  maalTitle: { color: '#17261F', fontSize: 17, fontWeight: '900', marginTop: 3, textTransform: 'capitalize' },
  maalText: { color: '#603B16', fontSize: 12, lineHeight: 17, marginTop: 4 },
  handTitle: { color: '#17261F', fontSize: 21, fontWeight: '900', marginTop: 20, marginBottom: 15 },
  handCount: { color: '#A93831' },
  selectedCount: { color: '#786C5E', fontSize: 12 },
  handGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  cardSlot: { alignItems: 'center', marginBottom: 5 },
  maalTag: { color: '#FFF', backgroundColor: '#A93831', borderRadius: 5, overflow: 'hidden', fontSize: 7, fontWeight: '900', paddingHorizontal: 4, paddingVertical: 2, marginTop: 2 },
  newTag: { color: '#FFF', backgroundColor: '#2B7BBB', borderRadius: 5, overflow: 'hidden', fontSize: 7, fontWeight: '900', paddingHorizontal: 5, paddingVertical: 2, marginTop: 2 },
  buttonDisabled: { opacity: 0.42 },
  resetButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  resetButtonText: { color: '#7A211D', fontSize: 13, fontWeight: '700' },
  winnerMark: { color: '#D5A94E', fontSize: 28, fontWeight: '900', marginBottom: 25 },
  resultPage: { flex: 1, backgroundColor: '#17261F' },
  resultContent: { alignItems: 'center', padding: 22, paddingBottom: 45 },
  scoreTable: { alignSelf: 'stretch', backgroundColor: '#FFF8EA', borderRadius: 16, overflow: 'hidden', marginTop: 24 },
  scoreHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#D5A94E', paddingVertical: 10, paddingHorizontal: 10 },
  scoreEntry: { borderTopWidth: 1, borderTopColor: '#E3D7C2' },
  scoreRow: { flexDirection: 'row', alignItems: 'center', minHeight: 58, paddingVertical: 9, paddingHorizontal: 10 },
  scoreCell: { flex: 1, color: '#17261F', fontSize: 11, fontWeight: '800', textAlign: 'right' },
  scoreName: { flex: 1.5, textAlign: 'left' },
  scorePlayer: { color: '#17261F', fontSize: 12, fontWeight: '900' },
  scoreSeen: { color: '#786C5E', fontSize: 9, marginTop: 2 },
  breakdownText: { color: '#603B16', backgroundColor: '#F4ECDD', fontSize: 10, lineHeight: 15, paddingVertical: 8, paddingHorizontal: 10 },
  positive: { color: '#246B57' },
  negative: { color: '#A93831' },
  settlementNote: { color: '#C8D3CC', fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 15, maxWidth: 460 },
  newTableButton: { minHeight: 48, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  newTableText: { color: '#FFF8EA', fontSize: 13, fontWeight: '800' },
});
