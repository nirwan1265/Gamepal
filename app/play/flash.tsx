import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlayingCard } from '@/src/components/PlayingCard';
import { compareFlashHands, dealFlash, flashHandLabels, legalBetRange, rankFlashHand, type FlashCard, type FlashSequenceRule } from '@/src/games/flash/engine';

type PlayerStatus = 'blind' | 'seen' | 'folded' | 'out';
type FlashPlayer = {
  id: number;
  name: string;
  hand: FlashCard[];
  status: PlayerStatus;
  balance: number;
  roundStartBalance: number;
  contribution: number;
};
type ResultRow = { id: number; name: string; status: PlayerStatus; hand: FlashCard[]; handLabel: string; contribution: number; change: number; balance: number };
type FlashRound = {
  players: FlashPlayer[];
  dealer: number;
  currentPlayer: number;
  pot: number;
  currentStake: number;
  turnReady: boolean;
  winnerId?: number;
  result?: ResultRow[];
  endReason?: string;
};

export default function FlashPlayScreen() {
  const [playerCount, setPlayerCount] = useState(4);
  const [names, setNames] = useState(Array.from({ length: 17 }, (_, index) => `Player ${index + 1}`));
  const [bootInput, setBootInput] = useState('10');
  const [sequenceRule, setSequenceRule] = useState<FlashSequenceRule>('a23-high');
  const [wallets, setWallets] = useState<number[]>([]);
  const [round, setRound] = useState<FlashRound>();
  const [betInput, setBetInput] = useState('');
  const [message, setMessage] = useState<string>();

  const activePlayer = round?.players[round.currentPlayer];
  const activePlayers = useMemo(() => round?.players.filter((player) => player.status === 'blind' || player.status === 'seen') ?? [], [round]);
  const betRange = round && activePlayer ? legalBetRange(round.currentStake, activePlayer.status === 'seen', Number.POSITIVE_INFINITY) : undefined;

  function changePlayerCount(next: number) {
    setPlayerCount(Math.min(17, Math.max(2, next)));
  }

  function beginRound(preserveWallets = false, requestedDealer = playerCount - 1) {
    const boot = Math.max(1, Math.floor(Number(bootInput) || 10));
    const balances = preserveWallets ? wallets.slice(0, playerCount) : Array.from({ length: playerCount }, () => 0);
    const eligibleIds = balances.map((_, id) => id);

    const hands = dealFlash(eligibleIds.length);
    const dealer = findSeat(eligibleIds, requestedDealer, true);
    const players: FlashPlayer[] = balances.map((balance, id) => {
      const handIndex = eligibleIds.indexOf(id);
      const participating = handIndex >= 0;
      return {
        id,
        name: names[id].trim() || `Player ${id + 1}`,
        hand: participating ? hands[handIndex] : [],
        status: participating ? 'blind' : 'out',
        balance: participating ? balance - boot : balance,
        roundStartBalance: balance,
        contribution: participating ? boot : 0,
      };
    });
    const currentPlayer = findSeat(eligibleIds, dealer);
    if (!preserveWallets) setWallets(balances);
    setRound({ players, dealer, currentPlayer, pot: boot * eligibleIds.length, currentStake: boot, turnReady: false });
    setBetInput(boot.toString());
    setMessage(undefined);
  }

  function beginTurn() {
    if (!round || !activePlayer) return;
    const range = legalBetRange(round.currentStake, activePlayer.status === 'seen', Number.POSITIVE_INFINITY);
    setBetInput((range?.min ?? 0).toString());
    setRound({ ...round, turnReady: true });
    setMessage(undefined);
  }

  function seeCards() {
    if (!round || !activePlayer || activePlayer.status !== 'blind') return;
    const players = round.players.map((player) => player.id === activePlayer.id ? { ...player, status: 'seen' as const } : player);
    const range = legalBetRange(round.currentStake, true, Number.POSITIVE_INFINITY);
    setBetInput((range?.min ?? 0).toString());
    setRound({ ...round, players });
    setMessage('You are now seen for the rest of this deal.');
  }

  function placeBet() {
    if (!round || !activePlayer || !betRange) return;
    const amount = Math.floor(Number(betInput));
    if (!Number.isFinite(amount) || amount < betRange.min || amount > betRange.max) {
      setMessage(`Choose a bet from ${formatChips(betRange.min)} to ${formatChips(betRange.max)}.`);
      return;
    }
    const players = round.players.map((player) => player.id === activePlayer.id ? { ...player, balance: player.balance - amount, contribution: player.contribution + amount } : player);
    const currentStake = activePlayer.status === 'seen' ? amount / 2 : amount;
    advanceTurn({ ...round, players, pot: round.pot + amount, currentStake });
  }

  function fold() {
    if (!round || !activePlayer) return;
    const players = round.players.map((player) => player.id === activePlayer.id ? { ...player, status: 'folded' as const } : player);
    const survivors = players.filter((player) => player.status === 'blind' || player.status === 'seen');
    if (survivors.length === 1) finishRound({ ...round, players }, survivors[0].id, 'Everyone else packed.');
    else advanceTurn({ ...round, players });
  }

  function requestShow() {
    if (!round || !activePlayer || activePlayers.length !== 2) return;
    const opponent = activePlayers.find((player) => player.id !== activePlayer.id)!;
    if (activePlayer.status === 'seen' && opponent.status === 'blind') {
      setMessage('A seen player cannot demand a show from a blind player. Keep betting or pack.');
      return;
    }
    const cost = round.currentStake * (activePlayer.status === 'seen' ? 2 : 1);
    const players = round.players.map((player) => player.id === activePlayer.id ? { ...player, balance: player.balance - cost, contribution: player.contribution + cost } : player);
    const comparison = compareFlashHands(activePlayer.hand, opponent.hand, sequenceRule);
    const winnerId = comparison > 0 ? activePlayer.id : opponent.id;
    const tieNote = comparison === 0 ? ' Exact tie: the player who paid for the show loses.' : '';
    finishRound({ ...round, players, pot: round.pot + cost }, winnerId, `Cards shown.${tieNote}`);
  }

  function advanceTurn(nextRound: FlashRound) {
    const eligibleIds = nextRound.players.filter((player) => player.status === 'blind' || player.status === 'seen').map((player) => player.id);
    const nextPlayer = findSeat(eligibleIds, nextRound.currentPlayer);
    setRound({ ...nextRound, currentPlayer: nextPlayer, turnReady: false });
    setBetInput('');
    setMessage(undefined);
  }

  function finishRound(nextRound: FlashRound, winnerId: number, endReason: string) {
    const players = nextRound.players.map((player) => player.id === winnerId ? { ...player, balance: player.balance + nextRound.pot } : player);
    const result = players.map((player): ResultRow => ({
      id: player.id,
      name: player.name,
      status: player.status,
      hand: player.hand,
      handLabel: player.hand.length ? flashHandLabels[rankFlashHand(player.hand, sequenceRule).category] : 'Sat out',
      contribution: player.contribution,
      change: player.balance - player.roundStartBalance,
      balance: player.balance,
    }));
    const nextWallets = players.map((player) => player.balance);
    setWallets(nextWallets);
    setRound({ ...nextRound, players, winnerId, result, endReason, turnReady: false });
    setMessage(undefined);
  }

  function startNextDeal() {
    if (!round) return;
    const eligibleIds = round.players.map((player) => player.id);
    const nextDealer = findSeat(eligibleIds, round.dealer);
    beginRound(true, nextDealer);
  }

  if (!round) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Flash table' }} />
        <ScrollView contentContainerStyle={styles.setupPage}>
          <Text style={styles.eyebrow}>FLASH · THREE PATTI</Text>
          <Text style={styles.setupTitle}>Deal a local table</Text>
          <Text style={styles.setupText}>Three cards each. Stay blind for cheaper bets, look and pay double, or pack.</Text>

          <Text style={styles.label}>Players</Text>
          <View style={styles.stepper}><Pressable style={styles.stepButton} onPress={() => changePlayerCount(playerCount - 1)}><Text style={styles.stepText}>−</Text></Pressable><Text style={styles.stepValue}>{playerCount}</Text><Pressable style={styles.stepButton} onPress={() => changePlayerCount(playerCount + 1)}><Text style={styles.stepText}>+</Text></Pressable></View>
          <Text style={styles.hint}>2–17 players fit in one 52-card deck. Three to six is the comfortable table size.</Text>

          <Text style={styles.label}>Boot / ante</Text><TextInput value={bootInput} onChangeText={setBootInput} keyboardType="number-pad" style={styles.input} />

          <Text style={styles.label}>Best sequence</Text>
          <View style={styles.choiceRow}><Choice selected={sequenceRule === 'a23-high'} label="A-2-3" onPress={() => setSequenceRule('a23-high')} /><Choice selected={sequenceRule === 'akq-high'} label="A-K-Q" onPress={() => setSequenceRule('akq-high')} /></View>

          <Text style={styles.label}>Player names</Text>
          {names.slice(0, playerCount).map((name, index) => <TextInput key={index} value={name} onChangeText={(value) => setNames((current) => current.map((item, itemIndex) => itemIndex === index ? value : item))} style={styles.input} />)}
          {!!message && <Text style={styles.error}>{message}</Text>}
          <Pressable style={styles.goldButton} onPress={() => beginRound(false)}><Text style={styles.goldButtonText}>Pay boot & deal</Text></Pressable>
          <Text style={styles.playMoney}>The boot sets the chip value. The table keeps a zero-sum win/loss ledger—no deposits, wallets, or real-money value.</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (round.result) {
    const winner = round.players.find((player) => player.id === round.winnerId)!;
    return (
      <SafeAreaView style={styles.resultSafeArea} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Flash result' }} />
        <ScrollView contentContainerStyle={styles.resultPage}>
          <Text style={styles.winnerMark}>फ्लास</Text><Text style={styles.eyebrow}>POT WON · {formatChips(round.pot)}</Text><Text style={styles.resultTitle}>{winner.name} wins!</Text><Text style={styles.resultReason}>{round.endReason}</Text>
          <View style={styles.resultTable}>
            {round.result.map((row) => <View key={row.id} style={[styles.resultRow, row.id === round.winnerId && styles.winnerRow]}><View style={styles.resultName}><Text style={styles.resultNameText}>{row.name}{row.id === round.winnerId ? ' · Winner' : ''}</Text><Text style={styles.resultMeta}>{row.handLabel} · wagered {formatChips(row.contribution)}</Text></View><View style={styles.miniCards}>{row.hand.map((card) => <PlayingCard key={card.id} card={card} compact />)}</View><View><Text style={[styles.change, row.change >= 0 ? styles.positive : styles.negative]}>{row.change >= 0 ? '+' : ''}{formatChips(row.change)}</Text><Text style={styles.balance}>{formatSigned(row.balance)} ledger</Text></View></View>)}
          </View>
          <Pressable style={styles.goldButton} onPress={startNextDeal}><Text style={styles.goldButtonText}>Rotate dealer & deal again</Text></Pressable>
          <Pressable style={styles.linkButton} onPress={() => setRound(undefined)}><Text style={styles.linkText}>New table</Text></Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!round.turnReady) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <Stack.Screen options={{ title: `${activePlayer?.name}'s turn` }} />
        <View style={styles.handoffPage}><Text style={styles.winnerMark}>फ्लास</Text><Text style={styles.eyebrow}>PASS THE PHONE</Text><Text style={styles.handoffTitle}>{activePlayer?.name}</Text><Text style={styles.handoffText}>Your cards and choices are private. Make sure nobody else can see the screen.</Text><Pressable style={styles.goldButton} onPress={beginTurn}><Text style={styles.goldButtonText}>Begin my turn</Text></Pressable></View>
      </SafeAreaView>
    );
  }

  const opponent = activePlayers.length === 2 ? activePlayers.find((player) => player.id !== activePlayer?.id) : undefined;
  const showCost = activePlayer ? round.currentStake * (activePlayer.status === 'seen' ? 2 : 1) : 0;
  const canRequestShow = !!activePlayer && activePlayers.length === 2 && !(activePlayer.status === 'seen' && opponent?.status === 'blind');

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <Stack.Screen options={{ title: `${activePlayer?.name}'s turn` }} />
      <ScrollView contentContainerStyle={styles.tablePage}>
        <View style={styles.tableHeader}><Stat label="Pot" value={formatChips(round.pot)} /><Stat label="Stake" value={formatChips(round.currentStake)} /><Stat label="Your ledger" value={formatSigned(activePlayer?.balance ?? 0)} /><Stat label="Deal wager" value={formatChips(activePlayer?.contribution ?? 0)} /></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.playerStrip}>{round.players.map((player) => <View key={player.id} style={[styles.playerPill, player.id === activePlayer?.id && styles.currentPill, (player.status === 'folded' || player.status === 'out') && styles.inactivePill]}><Text style={styles.playerName}>{player.name}</Text><Text style={styles.playerStatus}>{player.status === 'folded' ? 'Packed' : player.status === 'out' ? 'Sitting out' : player.status}</Text></View>)}</ScrollView>

        <View style={styles.handArea}>
          <Text style={styles.handLabel}>{activePlayer?.status === 'blind' ? 'YOUR CARDS ARE BLIND' : flashHandLabels[rankFlashHand(activePlayer!.hand, sequenceRule).category].toUpperCase()}</Text>
          <View style={styles.cards}>{activePlayer?.hand.map((card) => <PlayingCard key={card.id} card={activePlayer.status === 'seen' ? card : undefined} faceDown={activePlayer.status === 'blind'} />)}</View>
          {activePlayer?.status === 'blind' && <Pressable style={styles.seeButton} onPress={seeCards}><Text style={styles.seeButtonText}>Look at my cards</Text></Pressable>}
        </View>

        <View style={styles.betCard}>
          <Text style={styles.betTitle}>{activePlayer?.status === 'blind' ? 'Blind bet · 1× to 2× stake' : 'Seen bet · 2× to 4× stake'}</Text>
          {betRange ? <><Text style={styles.betRange}>You may gamble {formatChips(betRange.min)}–{formatChips(betRange.max)} this turn.</Text><View style={styles.betInputRow}><TextInput value={betInput} onChangeText={setBetInput} keyboardType="number-pad" style={[styles.input, styles.betInput]} /><Pressable style={styles.quickButton} onPress={() => setBetInput(betRange.min.toString())}><Text style={styles.quickText}>Min</Text></Pressable><Pressable style={styles.quickButton} onPress={() => setBetInput(betRange.max.toString())}><Text style={styles.quickText}>Max</Text></Pressable></View><Pressable style={styles.goldButton} onPress={placeBet}><Text style={styles.goldButtonText}>Put chips in</Text></Pressable></> : <Text style={styles.error}>Your wallet cannot cover the minimum bet. You must pack.</Text>}
          {!!message && <Text style={styles.message}>{message}</Text>}
          {activePlayers.length === 2 && <Pressable disabled={!canRequestShow} style={[styles.showButton, !canRequestShow && styles.disabled]} onPress={requestShow}><Text style={styles.showButtonText}>{activePlayer?.status === 'seen' && opponent?.status === 'blind' ? 'Cannot show a blind player' : `Pay ${formatChips(showCost)} for show`}</Text></Pressable>}
          <Pressable style={styles.foldButton} onPress={fold}><Text style={styles.foldButtonText}>Pack / fold</Text></Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Choice({ selected, label, onPress }: { selected: boolean; label: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[styles.choice, selected && styles.choiceSelected]}><Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text></Pressable>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return <View style={styles.stat}><Text style={styles.statLabel}>{label}</Text><Text style={styles.statValue}>{value}</Text></View>;
}

function findSeat(eligibleIds: number[], from: number, includeFrom = false): number {
  const sorted = [...eligibleIds].sort((left, right) => left - right);
  if (includeFrom && sorted.includes(from)) return from;
  return sorted.find((id) => id > from) ?? sorted[0];
}

function formatChips(amount: number): string {
  return `${amount.toLocaleString()} chips`;
}

function formatSigned(amount: number): string {
  return `${amount >= 0 ? '+' : ''}${amount.toLocaleString()}`;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4ECDD' },
  setupPage: { padding: 20, paddingBottom: 48 },
  eyebrow: { color: '#D5A94E', fontSize: 11, fontWeight: '900', letterSpacing: 1.4, textAlign: 'center' },
  setupTitle: { color: '#17261F', fontSize: 34, fontWeight: '900', textAlign: 'center', marginTop: 7 },
  setupText: { color: '#425047', fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8, marginBottom: 18 },
  label: { color: '#17261F', fontSize: 12, fontWeight: '900', marginTop: 14, marginBottom: 7, textTransform: 'uppercase', letterSpacing: 0.6 },
  hint: { color: '#786C5E', fontSize: 11, lineHeight: 16, marginTop: 7 },
  stepper: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#FFF8EA', borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: '#DCCFB9' },
  stepButton: { width: 54, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E7DDC9' },
  stepText: { color: '#17261F', fontSize: 25, fontWeight: '800' },
  stepValue: { color: '#17261F', width: 58, textAlign: 'center', fontSize: 19, fontWeight: '900' },
  inputRow: { flexDirection: 'row', gap: 10 }, inputHalf: { flex: 1 },
  input: { minHeight: 48, backgroundColor: '#FFF8EA', borderWidth: 1, borderColor: '#DCCFB9', borderRadius: 12, paddingHorizontal: 13, color: '#17261F', fontSize: 15, marginBottom: 8 },
  choiceRow: { flexDirection: 'row', gap: 9 },
  choice: { flex: 1, minHeight: 48, backgroundColor: '#E7DDC9', borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  choiceSelected: { backgroundColor: '#F4DCA6', borderColor: '#D5A94E' }, choiceText: { color: '#603B16', fontWeight: '800' }, choiceTextSelected: { color: '#17261F' },
  goldButton: { minHeight: 52, backgroundColor: '#D5A94E', borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 16, paddingHorizontal: 15 },
  goldButtonText: { color: '#17261F', fontSize: 15, fontWeight: '900' },
  playMoney: { color: '#786C5E', fontSize: 10, textAlign: 'center', marginTop: 10 },
  error: { color: '#A93831', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 10, fontWeight: '700' },
  handoffPage: { flex: 1, backgroundColor: '#17261F', alignItems: 'center', justifyContent: 'center', padding: 25 },
  winnerMark: { color: '#D5A94E', fontSize: 30, fontWeight: '900', textAlign: 'center', marginBottom: 20 },
  handoffTitle: { color: '#FFF8EA', fontSize: 37, fontWeight: '900', marginTop: 8, textAlign: 'center' },
  handoffText: { color: '#C8D3CC', fontSize: 15, lineHeight: 23, maxWidth: 360, textAlign: 'center', marginTop: 10 },
  tablePage: { padding: 12, paddingBottom: 45 },
  tableHeader: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  stat: { flexGrow: 1, minWidth: '23%', backgroundColor: '#17261F', borderRadius: 12, padding: 10 }, statLabel: { color: '#C8D3CC', fontSize: 8, fontWeight: '800', textTransform: 'uppercase' }, statValue: { color: '#FFF8EA', fontSize: 13, fontWeight: '900', marginTop: 3 },
  playerStrip: { gap: 7, paddingVertical: 10 }, playerPill: { backgroundColor: '#FFF8EA', borderRadius: 10, borderWidth: 1, borderColor: '#DCCFB9', paddingHorizontal: 12, paddingVertical: 8, minWidth: 92 }, currentPill: { backgroundColor: '#F4DCA6', borderColor: '#D5A94E' }, inactivePill: { opacity: 0.45 }, playerName: { color: '#17261F', fontSize: 11, fontWeight: '900' }, playerStatus: { color: '#786C5E', fontSize: 8, textTransform: 'uppercase', marginTop: 2 },
  handArea: { backgroundColor: '#246B57', borderRadius: 20, padding: 18, alignItems: 'center' }, handLabel: { color: '#FFF8EA', fontSize: 11, fontWeight: '900', letterSpacing: 1, marginBottom: 15 }, cards: { flexDirection: 'row', gap: 9 },
  seeButton: { minHeight: 45, backgroundColor: '#FFF8EA', borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 25, marginTop: 16 }, seeButtonText: { color: '#17261F', fontWeight: '900' },
  betCard: { backgroundColor: '#FFF8EA', borderRadius: 18, borderWidth: 1, borderColor: '#DCCFB9', padding: 16, marginTop: 10 },
  betTitle: { color: '#17261F', fontSize: 17, fontWeight: '900' }, betRange: { color: '#603B16', fontSize: 12, marginTop: 5 },
  betInputRow: { flexDirection: 'row', gap: 7, alignItems: 'center', marginTop: 12 }, betInput: { flex: 1, marginBottom: 0 }, quickButton: { minHeight: 48, minWidth: 54, backgroundColor: '#E7DDC9', borderRadius: 11, alignItems: 'center', justifyContent: 'center' }, quickText: { color: '#603B16', fontWeight: '900', fontSize: 12 },
  message: { color: '#603B16', fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 9 },
  showButton: { minHeight: 48, backgroundColor: '#246B57', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 10 }, showButtonText: { color: '#FFF8EA', fontWeight: '900' },
  foldButton: { minHeight: 48, backgroundColor: '#A93831', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 9 }, foldButtonText: { color: '#FFF8EA', fontWeight: '900' }, disabled: { opacity: 0.4 },
  resultSafeArea: { flex: 1, backgroundColor: '#17261F' }, resultPage: { padding: 16, paddingBottom: 45 }, resultTitle: { color: '#FFF8EA', fontSize: 36, fontWeight: '900', textAlign: 'center', marginTop: 7 }, resultReason: { color: '#C8D3CC', fontSize: 13, textAlign: 'center', marginTop: 6 },
  resultTable: { backgroundColor: '#FFF8EA', borderRadius: 16, overflow: 'hidden', marginTop: 22 }, resultRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: '#E3D7C2', padding: 10 }, winnerRow: { backgroundColor: '#F4DCA6' }, resultName: { flex: 1 }, resultNameText: { color: '#17261F', fontSize: 11, fontWeight: '900' }, resultMeta: { color: '#786C5E', fontSize: 8, marginTop: 2 }, miniCards: { flexDirection: 'row', gap: 2, transform: [{ scale: 0.72 }], marginHorizontal: -18 }, change: { textAlign: 'right', fontSize: 11, fontWeight: '900' }, balance: { color: '#786C5E', textAlign: 'right', fontSize: 8, marginTop: 2 }, positive: { color: '#246B57' }, negative: { color: '#A93831' },
  linkButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 }, linkText: { color: '#D5A94E', fontWeight: '900' },
});
