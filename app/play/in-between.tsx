import { useLoungeCount } from '@/src/lounge/useLoungeMatch';
import { useComputerTimer } from '@/src/hooks/matchClock';
import { useAvatars } from '@/src/components/AvatarProfile';
import { DeckStage } from '@/src/components/DeckStage';
import { useDealer } from '@/src/components/DeckPrep';
import { betweenPickup } from '@/src/games/deckPickup';
import { createFlashDeck } from '@/src/games/flash/engine';
import { GameSetup, SetupPlayers, SetupDifficulty, SetupOptions, SetupField, setupStyles } from '@/src/components/GameSetup';
import { useGameMenu } from '@/src/components/useGameMenu';
import { soleLeader } from '@/src/arcade/progress';
import { useCompletedGame } from '@/src/arcade/ProgressProvider';
import { TableResult } from '@/src/components/TableResult';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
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
  const { avatarForSeat } = useAvatars();
  const [count, setCount] = useState(useLoungeCount(4, 17));
  const [boot, setBoot] = useState('5');
  const [doublePost, setDoublePost] = useState(false);
  const [table, setTable] = useState<Table>();
  const menu = useGameMenu(!!table);
  const dealerPrep = useDealer(createFlashDeck, menu.requestHome);
  const [dealt, setDealt] = useState(false);
  const [wagered, setWagered] = useState(0);
  const [wager, setWager] = useState('5');
  const [error, setError] = useState('');
  const [solo, setSolo] = useState(useInitialSolo());
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [playback, setPlayback] = useState<WagerPlayback>();
  const pending = useRef<WagerPlayback | undefined>(undefined);
  const lastAccepted = useRef<Table | undefined>(undefined);
  const awaitingShuffle = !!table?.result && table.turn === table.names.length - 1 && table.round < preset.rounds;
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
    if (before.turn === before.names.length - 1 && before.round < preset.rounds) {
      dealerPrep.prepare(betweenPickup(before), deck => {
        setTable(advance(before, deck));
        setDealt(false);
        setWager(String(before.boot));
        setError('');
      });
      return;
    }
    const next = advance(before);
    setTable(current => current === before ? next : current);
    setDealt(false);
    setWager(String(next.boot));
    setError('');
  }, [dealerPrep.prepare]);

  useFocusEffect(useCallback(() => () => completeWager(), [completeWager]));

  const computerTimer = useComputerTimer(Boolean(botTurn) && !menu.paused);
  useFocusEffect(useCallback(() => {
    if (awaitingShuffle || dealerPrep.screen || menu.paused || !table || !botTurn || !dealt || playback || error) return;
    const timer = computerTimer(() => {
      try {
        if (table.result) nextTurn(table);
        else acceptWager(table, chooseInBetweenWager(observeInBetween(table), difficulty));
      } catch (failure) {
        setError((failure as Error).message);
      }
    }, table.result ? 1400 : 700);
    return () => clearTimeout(timer);
  }, [awaitingShuffle, dealerPrep.screen, menu.paused, acceptWager, botTurn, dealt, difficulty, error, nextTurn, playback, table]));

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
    const n = count;
    if (!Number.isInteger(n) || n < preset.minPlayers || n > preset.maxPlayers) throw new Error('Choose 2–17 players.');
    const names = Array.from({ length: n }, (_, index) => solo
      ? index === 0 ? 'You' : avatarForSeat(index).label
      : `Player ${index + 1}`);
    const amount = Number(boot);
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > 1000) throw new Error('Choose a whole boot from 1–1000.');
    dealerPrep.prepare(pickup(), deck => {
      const next = start(names, amount, doublePost, deck);
      setWagered(0);
      setTable(next);
      setWager(String(next.boot));
      setDealt(false);
    });
  }

  function endTable(current: Table) {
    if (!pending.current) setTable(value => value === current ? finish(current) : value);
  }

  function pickup() {
    return table && betweenPickup(table);
  }

  function resetTable() {
    dealerPrep.keep(pickup());
    setTable(undefined);
  }

  if (!table && dealerPrep.screen) return dealerPrep.opening;
  if (!table) return <GameSetup title="In Between" solo={solo} setSolo={setSolo}
    start="Shuffle &amp; start table" onStart={() => action(startTable)} error={error}>
    <SetupPlayers solo={solo} count={count} max={preset.maxPlayers} onChange={setCount} />
    {solo && <SetupDifficulty value={difficulty} onChange={setDifficulty} />}
    <SetupField label="Boot (1–1000 chips)" value={boot} onChange={setBoot} />
    <SetupOptions title="Post penalty" options={['Single wager','Double wager']} value={doublePost ? 'Double wager' : 'Single wager'}
      onChange={value => setDoublePost(value === 'Double wager')} />
    <Text style={setupStyles.hint}>Five rounds. Play-chip balances can go negative. Players share any remaining pot equally.</Text>
  </GameSetup>;


  let resultOverlay;
  if (table.ended) {
    const topScore = Math.max(...table.ledger);
    const leaders = table.names.filter((_, id) => table.ledger[id] === topScore);
    resultOverlay = <TableResult leave={menu.leave} castWinner={solo} summary={solo && leaders.length === 1 && table.ledger[0] === topScore ? 'You win!' : `${leaders.join(' & ')} ${leaders.length > 1 ? 'tie' : 'wins'}!`} pickup={startTable} winnerSeat={leaders.length === 1 ? table.ledger.indexOf(topScore) : undefined} celebrate={leaders.length === 1}>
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
        {button('Play again', startTable)}
        {button('New table', () => resetTable())}
    </TableResult>;
  }

  const seat = actor(table);
  const name = table.names[seat];
  const posts = table.posts[seat];
  const roundStatus = `Round ${table.round}/${preset.rounds} · Pot ${table.pot} chips`;

  const turnName = botTurn
    ? `${name} · ${table.result ? 'Result' : error ? 'Paused' : playback ? 'Revealing' : dealt ? 'Choosing a wager…' : 'Dealing'}`
    : solo ? 'Your turn' : `${name}’s turn`;
  const canBet = !table.ended && dealt && !botTurn && !playback && !table.result;
  const spreadOpen = playable(posts);
  const canWager = canBet && spreadOpen && table.pot >= table.boot;
  const amount = Number(wager);
  const validWager = Number.isSafeInteger(amount) && amount >= table.boot && amount <= table.pot;

  return <DeckStage.Provider value={dealerPrep.stage}>
    <SafeAreaView style={s.page} edges={['left', 'right', 'bottom']}>
    <Stack.Screen options={{ title: 'In Between' }} />
    {menu.dialog(!table.ended && ((!botTurn && !playback && !table.result && table.turn === 0) || (botTurn && !playback)) && button('Split pot & view results', () => { menu.close(); endTable(table); }))}
    <TableScenery />
    <InBetweenFelt navigationTools={menu.tools} key={`${table.round}:${table.turn}`} posts={posts} seatId={seat} viewer={solo ? 0 : seat}
      seats={table.names.map((player, id) => ({ id, name: player, cards: 2, status: 'Waiting' }))}
      balance={table.ledger[solo ? 0 : seat]} pot={table.pot} wager={playback?.result} result={table.result} settled={table.ended}
      betChip={canWager ? { amount: validWager ? amount : undefined, onBet: value => action(() => acceptWager(table, value)) } : undefined}
      railStatus={table.ended ? undefined : error || table.result?.text || (canBet ? undefined : turnName)}
      wagerPanel={canWager && <WagerDock label="Wager" min={table.boot} max={table.pot} value={wager} onChange={setWager}>
        <TableAction rail stretch danger label="Pass" onPress={() => acceptWager(table, 0)} />
        <TableAction rail stretch label="Bet pot" hint="Bet the pot" amount={table.pot} onPress={() => acceptWager(table, table.pot)} />
        <TableAction rail stretch label="Bet" hint="Bet & reveal" amount={validWager ? amount : undefined}
          emphasized disabled={!validWager} onPress={() => acceptWager(table, amount)} />
      </WagerDock>}
      feltActions={canBet && !canWager ? <FeltChoices title={spreadOpen ? 'Pot below the minimum wager' : 'No rank between the posts'}>
        <TableAction rail label="Pass" hint="Pass this turn" onPress={() => acceptWager(table, 0)} />
      </FeltChoices> : table.result && (!botTurn || awaitingShuffle) && !table.ended
        ? <FeltChoices><TableAction rail label="Continue" emphasized onPress={() => nextTurn(table)} /></FeltChoices> : undefined}
      onDealt={postsDealt} onSettled={completeWager}>
      {!table.ended && <TurnPanel player={turnName} instruction={`${roundStatus} · Post costs ${table.doublePost ? '2×' : '1×'}`}>
        {canBet && <Text style={s.copy}>Drag your posts to reorder.</Text>}
        {table.result && <>
          <Text accessibilityLiveRegion="polite" style={s.copy}>{table.result.text}</Text>
        </>}
        {!!error && <Text accessibilityRole="alert" style={s.copy}>{error}</Text>}
        {botTurn && error && button('Retry computer turn', () => setError(''))}
      </TurnPanel>}
      {table.names.map((player, id) => <View key={id} style={s.row}>
        <Text>{player}</Text><Text>{table.ledger[id].toFixed(2)} chips</Text>
      </View>)}
    </InBetweenFelt>
    {dealerPrep.screen ?? resultOverlay}
  </SafeAreaView></DeckStage.Provider>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#EEF2FF' },
  copy: { fontSize: 15, lineHeight: 23, color: '#393A77' },

  button: { minHeight: 48, padding: 14, backgroundColor: '#FFBA36', borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#211A54', fontWeight: '800' },
  row: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, backgroundColor: '#FFF8EA', borderRadius: 8 },
});
