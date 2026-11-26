import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlayingCard } from '@/src/components/PlayingCard';
import { dealMarriage, sortMarriageHand, type MarriageCard } from '@/src/games/marriage/deck';

type Player = { id: number; name: string; hand: MarriageCard[] };
type Round = {
  players: Player[];
  stock: MarriageCard[];
  discardPile: MarriageCard[];
  currentPlayer: number;
  handVisible: boolean;
  hasDrawn: boolean;
  protectedCardId?: string;
};

export default function MarriagePlayScreen() {
  const [playerCount, setPlayerCount] = useState(5);
  const [names, setNames] = useState(['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5']);
  const [round, setRound] = useState<Round>();
  const [selectedCardId, setSelectedCardId] = useState<string>();

  const activePlayer = round?.players[round.currentPlayer];
  const activeHand = useMemo(() => sortMarriageHand(activePlayer?.hand ?? []), [activePlayer?.hand]);

  function updateName(index: number, value: string) {
    setNames((current) => current.map((name, nameIndex) => nameIndex === index ? value : name));
  }

  function startRound() {
    const deal = dealMarriage(playerCount);
    setRound({
      players: deal.hands.map((hand, index) => ({ id: index, name: names[index].trim() || `Player ${index + 1}`, hand })),
      stock: deal.stock,
      discardPile: [deal.firstDiscard],
      currentPlayer: 0,
      handVisible: false,
      hasDrawn: false,
    });
    setSelectedCardId(undefined);
  }

  function drawFromStock() {
    setRound((current) => {
      if (!current || current.hasDrawn || current.stock.length === 0) return current;
      const [drawn, ...stock] = current.stock;
      const players = current.players.map((player, index) => index === current.currentPlayer ? { ...player, hand: [...player.hand, drawn] } : player);
      return { ...current, stock, players, hasDrawn: true, protectedCardId: undefined };
    });
  }

  function drawFromDiscard() {
    setRound((current) => {
      if (!current || current.hasDrawn || current.discardPile.length === 0) return current;
      const drawn = current.discardPile[current.discardPile.length - 1];
      const players = current.players.map((player, index) => index === current.currentPlayer ? { ...player, hand: [...player.hand, drawn] } : player);
      return { ...current, discardPile: current.discardPile.slice(0, -1), players, hasDrawn: true, protectedCardId: drawn.id };
    });
  }

  function discardSelected() {
    if (!round || !selectedCardId || !round.hasDrawn || selectedCardId === round.protectedCardId) return;
    const discarded = round.players[round.currentPlayer].hand.find((card) => card.id === selectedCardId);
    if (!discarded) return;

    const nextPlayer = (round.currentPlayer + 1) % round.players.length;
    const players = round.players.map((player, index) => index === round.currentPlayer ? { ...player, hand: player.hand.filter((card) => card.id !== selectedCardId) } : player);
    setRound({ ...round, players, discardPile: [...round.discardPile, discarded], currentPlayer: nextPlayer, handVisible: false, hasDrawn: false, protectedCardId: undefined });
    setSelectedCardId(undefined);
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

          <View style={styles.deckPreview}>
            <PlayingCard faceDown compact />
            <View style={styles.deckCopy}><Text style={styles.deckTitle}>Three decks. 156 cards.</Text><Text style={styles.deckText}>A fresh Fisher–Yates shuffle is created for every round.</Text></View>
          </View>

          <Pressable style={styles.primaryButton} onPress={startRound}><Text style={styles.primaryButtonText}>Shuffle & deal</Text></Pressable>
          <Text style={styles.prototypeNote}>Prototype: draw and discard are active. Melds, maal reveal, winning and scoring come next.</Text>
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
              <Text style={[styles.playerPillCount, index === round.currentPlayer && styles.activePlayerText]}>{player.hand.length} cards</Text>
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

        <View style={styles.turnBanner}><Text style={styles.turnBannerText}>{round.hasDrawn ? 'Choose one card to discard' : 'Draw from the stock or discard pile'}</Text></View>

        <Text style={styles.handTitle}>Your hand <Text style={styles.handCount}>{activeHand.length}</Text></Text>
        <View style={styles.handGrid}>
          {activeHand.map((card) => {
            const protectedCard = card.id === round.protectedCardId;
            return <PlayingCard key={card.id} card={card} compact selected={card.id === selectedCardId} disabled={!round.hasDrawn || protectedCard} onPress={() => setSelectedCardId(card.id)} />;
          })}
        </View>

        <Pressable disabled={!selectedCardId || selectedCardId === round.protectedCardId} onPress={discardSelected} style={[styles.primaryButton, (!selectedCardId || selectedCardId === round.protectedCardId) && styles.buttonDisabled]}>
          <Text style={styles.primaryButtonText}>Discard selected card</Text>
        </Pressable>
        {round.protectedCardId && <Text style={styles.ruleHint}>A card picked from the discard pile cannot be discarded immediately.</Text>}
        <Pressable onPress={() => setRound(undefined)} style={styles.resetButton}><Text style={styles.resetButtonText}>End prototype round</Text></Pressable>
      </ScrollView>
    </SafeAreaView>
  );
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
  handTitle: { color: '#17261F', fontSize: 21, fontWeight: '900', marginTop: 20, marginBottom: 15 },
  handCount: { color: '#A93831' },
  handGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  buttonDisabled: { opacity: 0.42 },
  ruleHint: { color: '#786C5E', fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: 8 },
  resetButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  resetButtonText: { color: '#7A211D', fontSize: 13, fontWeight: '700' },
});
