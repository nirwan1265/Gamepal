import { useComputerTimer } from '@/src/hooks/matchClock';
import { useAvatars } from '@/src/components/AvatarProfile';
import { useFriendMatch, type OnlineMatch } from '@/src/account/useFriendMatch';
import { GameSetup, SetupDifficulty, SetupOptions, setupStyles } from '@/src/components/GameSetup';
import { useGameMenu } from '@/src/components/useGameMenu';
import { useCompletedGame } from '@/src/arcade/ProgressProvider';
import { TableResult } from '@/src/components/TableResult';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Color, Square } from 'chess.js';
import { ChessBoard, ChessPiece } from '@/src/components/chess/ChessBoard';
import { ResultDetails, ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { PlayColumns, useWidePlay } from '@/src/components/PlayColumns';
import { CHESS_DIFFICULTIES, chooseChessMove, type ChessDifficulty } from '@/src/games/chess/computer';
import { COLOR_NAMES, PIECE_NAMES, PROMOTIONS, chessView, createChessGame, opposite, playChess,
  type ChessGame, type ChessMove } from '@/src/games/chess/engine';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';

function Action({ label, onPress, selected, primary }: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  primary?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
    style={[styles.action, selected && styles.active, primary && styles.primary]}>
    <Text style={[styles.actionText, selected && styles.activeText]}>{label}</Text>
  </Pressable>;
}

export default function ChessScreen() {
  const { friend } = useLocalSearchParams<{ friend?: string }>();
  return friend ? <FriendChess key={friend} other={friend} /> : <ChessTable />;
}

function FriendChess({ other }: { other: string }) {
  const { online, message } = useFriendMatch(other);
  if (!online) return <View style={styles.controls}><Text>{message}</Text></View>;
  return <ChessTable key={online.match.id} online={online} />;
}

function ChessTable({ online }: { online?: OnlineMatch }) {
  const { avatarForSeat } = useAvatars();
  const router = useRouter();
  const initialSolo = useInitialSolo();
  const [localSolo, setSolo] = useState(initialSolo);
  const [localHuman, setHuman] = useState<Color>('w');
  const [difficulty, setDifficulty] = useState<ChessDifficulty>('easy');
  const [localGame, setGame] = useState<ChessGame>();
  const human = online?.side ?? localHuman;
  const solo = !online && localSolo;
  const profileSide = online || solo ? human : 'w';
  const game = online?.match.game ?? localGame;
  const menu = useGameMenu(!!game);
  const [bottom, setBottom] = useState<Color>(online?.side ?? 'w');
  const [selected, setSelected] = useState<Square>();
  const [promotion, setPromotion] = useState<ChessMove[]>();
  const [botFailed, setBotFailed] = useState(false);
  const { cue } = useGameFeedback();
  const { wide, boardSize } = useWidePlay();
  const { width } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  const available = Math.min(1220, width - left - right);
  const size = Math.floor(Math.min(boardSize, wide ? (available - 24) / 2 - 12 : available - 28));
  const view = useMemo(() => game && chessView(game), [game]);
  useCompletedGame('chess', solo, online ? undefined : game?.result && { won: game.result.winner === human });
  const botTurn = !!view && !game?.result && solo && view.turn !== human;
  const enabled = !!game && !game.result && !botTurn && !promotion && !menu.paused
    && (!online || (!online.busy && view?.turn === human));

  const accept = useCallback((before: ChessGame, move: ChessMove) => {
    if (online) {
      online.send(move);
      setSelected(undefined);
      setPromotion(undefined);
      return;
    }
    const next = playChess(before, move);
    cue('piece');
    setGame(current => current === before ? next : current);
    setSelected(undefined);
    setPromotion(undefined);
  }, [cue, online]);

  const computerTimer = useComputerTimer(Boolean(botTurn) && !menu.paused);
  useFocusEffect(useCallback(() => {
    if (!game || !botTurn || menu.paused || botFailed) return;
    const controller = new AbortController();
    const timer = computerTimer(async () => {
      try {
        const move = await chooseChessMove(game, difficulty, controller.signal);
        if (controller.signal.aborted) return;
        if (move) accept(game, move);
        else setBotFailed(true);
      } catch {
        if (!controller.signal.aborted) setBotFailed(true);
      }
    }, 260);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [game, botTurn, menu.paused, botFailed, difficulty, accept]));

  function start() {
    setGame(createChessGame());
    setBottom(solo ? human : 'w');
    setSelected(undefined);
    setPromotion(undefined);
    setBotFailed(false);
  }

  function move(from: Square, to: Square) {
    if (!game || !view || !enabled) return;
    const candidates = view.moves.filter(candidate => candidate.from === from && candidate.to === to);
    if (candidates.length === 1) accept(game, candidates[0]);
    else if (candidates.length > 1) setPromotion(candidates);
  }

  function tap(square: Square) {
    if (!enabled || !view) return;
    const piece = view.squares.find(item => item.square === square)?.piece;
    if (piece?.color === view.turn) {
      setSelected(previous => previous === square ? undefined : square);
    } else if (selected) {
      move(selected, square);
    }
  }

  function returnToSetup() {
    setGame(undefined);
    setSelected(undefined);
    setPromotion(undefined);
    setBotFailed(false);
  }

  if (!game || !view) return <GameSetup title="Chess" solo={solo} setSolo={setSolo}
    start="Start game" onStart={start}>
    {solo && <SetupDifficulty value={difficulty} onChange={setDifficulty} />}
    {solo && <SetupOptions title="Play as" options={['w','b'] as const} value={human}
      label={v => v === 'w' ? 'White' : 'Black'} onChange={setHuman} />}
    {solo && <Text style={setupStyles.hint}>{CHESS_DIFFICULTIES[difficulty].description}</Text>}
  </GameSetup>;


  const turnName = online ? (view.turn === human ? 'Your turn' : online.name + '’s turn') : solo ? botTurn ? avatarForSeat(1).label + '’s turn' : 'Your turn' : `${COLOR_NAMES[view.turn]} to move`;
  const instruction = online?.error || (online?.busy ? 'Sending move…' :
    online && view.turn !== human ? 'Waiting for ' + online.name + '…' : botFailed ? 'The computer move was interrupted.' : botTurn ? 'Thinking…'
    : view.checkedKing ? `${COLOR_NAMES[view.turn]} is in check.` : selected
    ? view.moves.some(candidate => candidate.from === selected) ? 'Choose a highlighted square.' : 'That piece has no legal moves.'
    : 'Tap a piece then a square, or drag to move.');
  const winner = game.result?.winner;
  const resultTitle = winner === 'draw' ? 'Draw' : winner && solo ? winner === human ? 'You win!' : avatarForSeat(1).label + ' wins!'
    : winner ? `${COLOR_NAMES[winner]} wins!` : '';
  const moveTargets = enabled ? [...new Map(view.moves.map(candidate =>
    [`${candidate.from} → ${candidate.to}`, candidate])).entries()] : [];

  return <SafeAreaView style={styles.page} edges={['left', 'right', 'bottom']}>
    <Stack.Screen options={{ title: online ? 'Chess · ' + online.name : solo ? `Chess · ${CHESS_DIFFICULTIES[difficulty].label}` : 'Chess' }} />
    {menu.dialog()}
    <PlayColumns square contentStyle={styles.controls} board={<ChessBoard key={bottom} game={game} view={view}
      size={size} bottom={bottom} selected={selected} enabled={enabled} onSquare={tap} onMove={move} />}>
      {game.result ? null : <>
        <TurnPanel side={view.turn === 'w' ? 'white' : 'black'} seat={view.turn === profileSide ? 0 : 1} player={turnName} instruction={instruction}>
          {online && <Text style={styles.copy}>You play {COLOR_NAMES[human]}</Text>}
          {solo && <Text style={styles.copy}>{COLOR_NAMES[view.turn]} to move</Text>}
          {game.lastMove && <Text style={styles.copy}>Last move · {game.lastMove.san}</Text>}
          {botFailed && <Action label="Retry computer move" onPress={() => setBotFailed(false)} />}
        </TurnPanel>
        <View style={styles.row}>
          <Action label="Flip board" onPress={() => setBottom(opposite(bottom))} />
        </View>
        {!!moveTargets.length && <ResultDetails label="Legal move list">
          <View style={[styles.row, styles.moveList]}>
            {moveTargets.map(([label, candidate]) => <Action key={label} label={label}
              onPress={() => move(candidate.from, candidate.to)} />)}
          </View>
        </ResultDetails>}
      </>}
    </PlayColumns>
    {game.result && <TableResult leave={online ? undefined : menu.leave} castWinner={solo} surface="board" celebrate={winner !== 'draw'}
      winnerSeat={winner === 'draw' ? undefined : winner === profileSide ? 0 : 1}>
        <ResultPanel title={resultTitle} detail={game.result.reason} />
        {online ? <Action label="Back to profile" primary onPress={() => router.canGoBack() ? router.back() : router.replace('/profile')} /> : <>
          <Action label="Play again" primary onPress={start} />
          {solo && <Action label="Play again · swap sides" onPress={() => {
            const next = human === 'w' ? 'b' : 'w';
            start(); setHuman(next); setBottom(next);
          }} />}
          <Action label="Game setup" onPress={returnToSetup} />
        </>}
    </TableResult>}
    <Modal supportedOrientations={['portrait', 'landscape']} visible={!!promotion} transparent animationType="fade" onRequestClose={() => setPromotion(undefined)}>
      {!!promotion && <View style={styles.scrim}>
        <View style={styles.promotion} accessibilityViewIsModal>
          <Text accessibilityRole="header" style={styles.label}>Promote pawn</Text>
          <View style={styles.row}>
            {PROMOTIONS.map(type => {
              const choice = promotion.find(candidate => candidate.promotion === type);
              return choice && <Pressable key={type} accessibilityRole="button"
                accessibilityLabel={`Promote to ${PIECE_NAMES[type]}`} style={styles.promotionChoice} onPress={() => accept(game, choice)}>
                <ChessPiece piece={{ color: view.turn, type }} size={32} />
              </Pressable>;
            })}
          </View>
          <Action label="Cancel" onPress={() => setPromotion(undefined)} />
        </View>
      </View>}
    </Modal>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#EEF2FF' },
  controls: { padding: 8, gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  moveList: { marginTop: 8 },
  label: { color: '#273B31', fontSize: 15, fontWeight: '800' },
  copy: { color: '#47594D', fontSize: 15, fontWeight: '600' },
  action: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 4, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#E9DEC7', borderRadius: 9, borderWidth: 1, borderColor: '#D0B99D' },
  active: { backgroundColor: '#225443', borderColor: '#225443' },
  primary: { alignSelf: 'stretch', backgroundColor: '#DDB362', borderColor: '#B78D43' },
  actionText: { color: '#211A54', fontWeight: '800', fontSize: 15 },
  activeText: { color: '#FFF7E6' },
  scrim: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#152019A6', padding: 10 },
  promotion: { alignItems: 'center', backgroundColor: '#FFF8EA', borderRadius: 15, padding: 14, gap: 9 },
  promotionChoice: { width: 48, height: 48, backgroundColor: '#B9875C', borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
});
