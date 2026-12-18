import { soleLeader } from '@/src/arcade/progress';
import { useCompletedGame } from '@/src/arcade/ProgressProvider';
import { TableResult } from '@/src/components/TableResult';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { InBetweenFelt } from '@/src/components/InBetweenFelt';
import { FeltChoices } from '@/src/components/FeltChoices';
import { WagerDock } from '@/src/components/WagerDock';
import { TableAction } from '@/src/components/TableAction';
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
  const [wagered, setWagered] = useState(0);
  const [wager, setWager] = useState('5');
  const [error, setError] = useState('');
  const [solo, setSolo] = useState(useInitialSolo());
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [playback, setPlayback] = useState<WagerPlayback>();
  const pending = useRef<WagerPlayback | undefined>(undefined);
  const lastAccepted = useRef<Table | undefined>(undefined);
  const botTurn = !!table && !table.ended && solo && actor(table) !== 0;

  useCompletedGame('in-between', solo, table?.ended && table.round === preset.rounds && table.turn === table.names.length - 1 && table.result
    ? { won: soleLeader(table.ledger), change: table.ledger[0], wagered } : undefined);
  const postsDealt = useCallback(() => setDealt(true), []);

  const acceptWager = useCallback((before: Table, amount: number) => {
    if (pending.current || lastAccepted.current === before) return;
    const after = bet(before, amount);
    if (actor(before) === 0) setWagered(total => total + amount);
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
    setWagered(0);
    setTable(next);
    setWager(String(next.boot));
    setReady(false);
    setDealt(false);
  }

  function endTable(current: Table) {
    if (!pending.current) setTable(value => value === current ? finish(current) : value);
  }

  if (!table) {
    return <SafeAreaView style={s.page} edges={['left', 'right', 'bottom']}>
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

  let resultOverlay;
  if (table.ended) {
    const topScore = Math.max(...table.ledger);
    const leaders = table.names.filter((_, id) => table.ledger[id] === topScore);
    resultOverlay = <TableResult winnerSeat={leaders.length === 1 ? table.ledger.indexOf(topScore) : undefined} celebrate={leaders.length === 1}>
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
    </TableResult>;
  }

  const seat = actor(table);
  const name = table.names[seat];
  const posts = table.posts[seat];
  const roundStatus = `Round ${table.round}/${preset.rounds} · Pot ${table.pot} chips`;

  const waitingForReveal = !table.ended && !ready && !botTurn;
  const turnName = botTurn
    ? `${name} · ${table.result ? 'Result' : error ? 'Paused' : playback ? 'Revealing' : dealt ? 'Choosing a wager…' : 'Dealing'}`
    : solo ? 'Your turn' : `${name}’s turn`;
  const canBet = !table.ended && dealt && !botTurn && !playback && !table.result;
  const spreadOpen = playable(posts);
  const canWager = canBet && spreadOpen && table.pot >= table.boot;
  const amount = Number(wager);
  const validWager = Number.isSafeInteger(amount) && amount >= table.boot && amount <= table.pot;

  return <SafeAreaView style={s.page} edges={['left', 'right', 'bottom']}>
    <Stack.Screen options={{ title: 'In Between' }} />
    <TableScenery />
    <InBetweenFelt key={`${table.round}:${table.turn}`} posts={posts} seatId={seat} viewer={solo ? 0 : seat}
      seats={table.names.map((player, id) => ({ id, name: player, cards: 2, status: 'Waiting' }))}
      balance={table.ledger[solo ? 0 : seat]} pot={table.pot} wager={playback?.result} result={table.result} settled={table.ended}
      betChip={canWager ? { amount: validWager ? amount : undefined, onBet: value => action(() => acceptWager(table, value)) } : undefined}
      railStatus={table.ended ? undefined : error || table.result?.text || (canBet || waitingForReveal ? undefined : turnName)}
      handoff={waitingForReveal ? <FeltChoices title={solo ? 'Your turn' : `Pass to ${name}`}>
        <TableAction rail label="Reveal my posts" emphasized onPress={() => setReady(true)} />
      </FeltChoices> : undefined}
      wagerPanel={canWager && <WagerDock label="Wager" min={table.boot} max={table.pot} value={wager} onChange={setWager}>
        <TableAction rail stretch danger label="Pass" onPress={() => acceptWager(table, 0)} />
        <TableAction rail stretch label="Bet pot" hint="Bet the pot" amount={table.pot} onPress={() => acceptWager(table, table.pot)} />
        <TableAction rail stretch label="Bet" hint="Bet & reveal" amount={validWager ? amount : undefined}
          emphasized disabled={!validWager} onPress={() => acceptWager(table, amount)} />
      </WagerDock>}
      feltActions={canBet && !canWager ? <FeltChoices title={spreadOpen ? 'Pot below the minimum wager' : 'No rank between the posts'}>
        <TableAction rail label="Pass" hint="Pass this turn" onPress={() => acceptWager(table, 0)} />
      </FeltChoices> : table.result && !botTurn && !table.ended
        ? <FeltChoices><TableAction rail label="Continue" emphasized onPress={() => nextTurn(table)} /></FeltChoices> : undefined}
      onDealt={postsDealt} onSettled={completeWager}>
      {!table.ended && <TurnPanel player={turnName} instruction={`${roundStatus} · Post costs ${table.doublePost ? '2×' : '1×'}`}>
        {canBet && <Text style={s.copy}>Drag your posts to reorder.</Text>}
        {table.result && <>
          <Text accessibilityLiveRegion="polite" style={s.copy}>{table.result.text}</Text>
        </>}
        {waitingForReveal && table.turn === 0 && button('End table & split pot', () => endTable(table))}
        {!!error && <Text accessibilityRole="alert" style={s.copy}>{error}</Text>}
        {botTurn && error && button('Retry computer turn', () => setError(''))}
        {botTurn && !playback && button('End table & split pot', () => endTable(table))}
      </TurnPanel>}
      {table.names.map((player, id) => <View key={id} style={s.row}>
        <Text>{player}</Text><Text>{table.ledger[id].toFixed(2)} chips</Text>
      </View>)}
    </InBetweenFelt>
    {resultOverlay}
  </SafeAreaView>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#EEF2FF' },
  content: { padding: 20, gap: 12 },
  title: { fontSize: 25, fontWeight: '800', color: '#211A54' },
  copy: { fontSize: 15, lineHeight: 23, color: '#393A77' },
  input: { minHeight: 48, borderWidth: 1, borderColor: '#88765C', borderRadius: 10, padding: 12, backgroundColor: '#FFF8EA' },

  button: { minHeight: 48, padding: 14, backgroundColor: '#FFBA36', borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#211A54', fontWeight: '800' },
  row: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, backgroundColor: '#FFF8EA', borderRadius: 8 },
});
