import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CardTable } from '@/src/components/CardTable';
import { ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { InBetweenFelt } from '@/src/components/InBetweenFelt';
import { ScoreTable } from '@/src/components/ScoreTable';
import { TableScenery } from '@/src/components/TableScenery';
import { chooseInBetweenWager, observeInBetween, type Difficulty } from '@/src/games/inbetween/computer';
import { actor, advance, bet, finish, playable, preset, start, type Table, type WagerResult } from '@/src/games/inbetween/engine';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';

type WagerPlayback = { before: Table; after: Table; result: WagerResult };

export default function InBetween() {
  const [count, setCount] = useState('4');
  const [boot, setBoot] = useState('5');
  const [doublePost, setDoublePost] = useState(false);
  const [table, setTable] = useState<Table>();
  const [ready, setReady] = useState(false);
  const [dealt, setDealt] = useState(false);
  const [wager, setWager] = useState('5');
  const [error, setError] = useState('');
  const [solo, setSolo] = useState(useInitialSolo());
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [playback, setPlayback] = useState<WagerPlayback>();
  const pending = useRef<WagerPlayback | undefined>(undefined);
  const lastAccepted = useRef<Table | undefined>(undefined);
  const botTurn = !!table && !table.ended && solo && actor(table) !== 0;

  const postsDealt = useCallback(() => setDealt(true), []);

  const acceptWager = useCallback((before: Table, amount: number) => {
    if (pending.current || lastAccepted.current === before) return;
    const after = bet(before, amount);
    Keyboard.dismiss();
    lastAccepted.current = before;
    setError('');
    if (!after.result?.card) {
      setTable(current => current === before ? after : current);
      return;
    }
    const accepted = { before, after, result: after.result };
    pending.current = accepted;
    setPlayback(accepted);
  }, []);

  const completeWager = useCallback(() => {
    const accepted = pending.current;
    if (!accepted) return;
    pending.current = undefined;
    setTable(current => current === accepted.before ? accepted.after : current);
    setPlayback(undefined);
  }, []);

  const nextTurn = useCallback((before: Table) => {
    const next = advance(before);
    setTable(current => current === before ? next : current);
    setReady(false);
    setDealt(false);
    setWager(String(next.boot));
    setError('');
  }, []);

  useFocusEffect(useCallback(() => () => completeWager(), [completeWager]));

  useFocusEffect(useCallback(() => {
    if (!table || !botTurn || !dealt || playback || error) return;
    const timer = setTimeout(() => {
      try {
        if (table.result) nextTurn(table);
        else acceptWager(table, chooseInBetweenWager(observeInBetween(table), difficulty));
      } catch (failure) {
        setError((failure as Error).message);
      }
    }, table.result ? 1400 : 700);
    return () => clearTimeout(timer);
  }, [acceptWager, botTurn, dealt, difficulty, error, nextTurn, playback, table]));

  function action(fn: () => void) {
    try {
      fn();
      setError('');
    } catch (failure) {
      setError((failure as Error).message);
    }
  }

  const button = (label: string, fn: () => void) => (
    <Pressable accessibilityRole="button" style={s.button} onPress={() => action(fn)}>
      <Text style={s.buttonText}>{label}</Text>
    </Pressable>
  );

  function startTable() {
    const n = Number(count);
    if (!Number.isInteger(n) || n < preset.minPlayers || n > preset.maxPlayers) throw new Error('Choose 2–17 players.');
    const names = Array.from({ length: n }, (_, index) => solo
      ? index === 0 ? 'You' : `Computer ${index}`
      : `Player ${index + 1}`);
    const next = start(names, Number(boot), doublePost);
    setTable(next);
    setWager(String(next.boot));
    setReady(false);
    setDealt(false);
  }

  function endTable(current: Table) {
    if (!pending.current) setTable(value => value === current ? finish(current) : value);
  }

  if (!table) {
    return <SafeAreaView style={s.page} edges={['bottom']}>
      <Stack.Screen options={{ title: 'In Between' }} />
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title}>इन बिट्विन · In Between</Text>
        <Text style={s.copy}>Two posts, one wager: will the next card fall strictly between? Aces high. Five rounds. Boot-only play-chip ledger; balances can go negative. Remaining pot is shared equally when the table ends.</Text>
        {button(solo ? 'Solo · switch to local friends' : 'Local friends · switch to solo', () => setSolo(!solo))}
        {solo && <>
          {button(`Difficulty: ${difficulty} · tap to change`, () => setDifficulty(value => value === 'easy' ? 'medium' : value === 'medium' ? 'hard' : 'easy'))}
          <Text style={s.copy}>You and 1–16 computers. Easy bets casually; Medium favors wide gaps; Hard calculates odds and post penalties. Computers cannot see the next card.</Text>
        </>}
        <Text>Players (2–17; 2–6 recommended)</Text>
        <TextInput accessibilityLabel="Player count" style={s.input} keyboardType="number-pad" value={count} onChangeText={setCount} />
        <Text>Boot (whole chips, 1–1000)</Text>
        <TextInput accessibilityLabel="Boot" style={s.input} keyboardType="number-pad" value={boot} onChangeText={setBoot} />
        {button(`Post penalty: ${doublePost ? 'double wager' : 'single wager'} · tap to switch`, () => setDoublePost(!doublePost))}
        {button('Shuffle & start table', startTable)}
        {!!error && <Text accessibilityRole="alert" style={s.copy}>{error}</Text>}
      </ScrollView>
    </SafeAreaView>;
  }

  if (table.ended) {
    const topScore = Math.max(...table.ledger);
    const leaders = table.names.filter((_, id) => table.ledger[id] === topScore);
    return <SafeAreaView style={s.page} edges={['bottom']}>
      <Stack.Screen options={{ title: 'In Between' }} />
      <ScrollView contentContainerStyle={s.content}>
        <ResultPanel title={solo && leaders.length === 1 && table.ledger[0] === topScore ? 'You win!' : `${leaders.join(' & ')} ${leaders.length > 1 ? 'tie' : 'wins'}!`}
          detail="Final standings after the remaining pot was shared."
          score={`${topScore >= 0 ? '+' : ''}${topScore.toFixed(2)} chips`} />
        <ScoreTable title="Final chip ledger" columns={['Net chips']} rows={table.names.map((name, id) => ({
          id,
          name,
          status: table.ledger[id] === topScore ? leaders.length === 1 ? 'Winner' : 'Tied first' : undefined,
          highlighted: table.ledger[id] === topScore,
          cells: [{ value: `${table.ledger[id] > 0 ? '+' : ''}${table.ledger[id].toFixed(2)}`, change: table.ledger[id] }],
        }))} />
        {button('New table', () => setTable(undefined))}
      </ScrollView>
    </SafeAreaView>;
  }

  const seat = actor(table);
  const name = table.names[seat];
  const posts = table.posts[seat];
  const roundStatus = `Round ${table.round}/${preset.rounds} · Pot ${table.pot} chips`;

  if (!ready && !botTurn) {
    return <SafeAreaView style={s.page} edges={['bottom']}>
      <Stack.Screen options={{ title: 'In Between' }} />
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title}>{solo ? 'Your turn' : `Pass to ${name}`}</Text>
        <Text style={s.copy}>{roundStatus}</Text>
        {button('Reveal my posts', () => setReady(true))}
        {table.turn === 0 && button('End table & split pot', () => endTable(table))}
      </ScrollView>
    </SafeAreaView>;
  }

  const turnName = botTurn
    ? `${name} · ${table.result ? 'Result' : error ? 'Paused' : playback ? 'Revealing' : dealt ? 'Choosing a wager…' : 'Dealing'}`
    : solo ? 'Your turn' : `${name}’s turn`;
  const canBet = dealt && !botTurn && !playback && !table.result;
  const spreadOpen = playable(posts);

  return <SafeAreaView style={s.page} edges={['bottom']}>
    <Stack.Screen options={{ title: 'In Between' }} />
    <TableScenery />
    <View style={s.board}>
      <CardTable viewer={seat} current={seat}
        seats={table.names.map((player, id) => ({ id, name: player, cards: 2, status: 'Waiting' }))}>
        <InBetweenFelt key={`${table.round}:${table.turn}`} posts={posts} player={name} seatId={seat}
          balance={table.ledger[seat]} pot={table.pot} wager={playback?.result} result={table.result}
          onDealt={postsDealt} onSettled={completeWager} />
      </CardTable>
    </View>
    <ScrollView contentContainerStyle={s.controls} keyboardShouldPersistTaps="handled">
      <TurnPanel player={turnName} instruction={`${roundStatus} · Post costs ${table.doublePost ? '2×' : '1×'}`}>
        {table.result && <>
          <Text accessibilityLiveRegion="polite" style={s.copy}>{table.result.text}</Text>
          {!botTurn && button('Continue', () => nextTurn(table))}
        </>}
        {canBet && spreadOpen && table.pot >= table.boot && <>
          <Text>Wager: {table.boot}–{table.pot} whole chips</Text>
          <TextInput accessibilityLabel="Wager" style={s.input} keyboardType="number-pad" value={wager} onChangeText={setWager} />
          {button('Bet & reveal', () => acceptWager(table, Number(wager)))}
          {button('Bet the pot', () => acceptWager(table, table.pot))}
          {button('Pass', () => acceptWager(table, 0))}
        </>}
        {canBet && (!spreadOpen || table.pot < table.boot) && <>
          <Text style={s.copy}>{spreadOpen ? 'The pot is below the minimum wager.' : 'Equal or consecutive posts leave no rank between them.'}</Text>
          {button('Pass this turn', () => acceptWager(table, 0))}
        </>}
        {!!error && <Text accessibilityRole="alert" style={s.copy}>{error}</Text>}
        {botTurn && error && button('Retry computer turn', () => setError(''))}
        {botTurn && !playback && button('End table & split pot', () => endTable(table))}
      </TurnPanel>
      {table.names.map((player, id) => <View key={id} style={s.row}>
        <Text>{player}</Text><Text>{table.ledger[id].toFixed(2)} chips</Text>
      </View>)}
    </ScrollView>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F4ECDD' },
  content: { padding: 20, gap: 12 },
  board: { width: '100%', maxWidth: 690, alignSelf: 'center', paddingHorizontal: 12, paddingVertical: 8 },
  controls: { width: '100%', maxWidth: 690, alignSelf: 'center', paddingHorizontal: 12, paddingBottom: 24, gap: 8 },
  title: { fontSize: 25, fontWeight: '800', color: '#17261F' },
  copy: { fontSize: 15, lineHeight: 23, color: '#33443A' },
  input: { minHeight: 48, borderWidth: 1, borderColor: '#88765C', borderRadius: 10, padding: 12, backgroundColor: '#FFF8EA' },
  button: { minHeight: 48, padding: 14, backgroundColor: '#D5A94E', borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#17261F', fontWeight: '800' },
  row: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, backgroundColor: '#FFF8EA', borderRadius: 8 },
});
