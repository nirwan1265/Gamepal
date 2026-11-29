import { PlayColumns, useWidePlay } from '@/src/components/PlayColumns';
import { ResultDetails, ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { coordinates, EDGES, jumpMiddle, pointName } from '@/src/games/baghchal/board';
import { createBaghchal, legalMoves, play, trappedTigers, type Baghchal, type Move, type Side } from '@/src/games/baghchal/engine';
import { BAGHCHAL_HELP, BAGHCHAL_RULES } from '@/src/games/baghchal/rules';
import { chooseComputerMove, DIFFICULTIES, type Difficulty } from '@/src/games/baghchal/computer';

type Playback = { before: Baghchal; after: Baghchal; progress: Animated.Value };

function pointPosition(point: number) {
  const { row, col } = coordinates(point);
  return { left: `${10 + col * 20}%` as const, top: `${10 + row * 20}%` as const };
}

function PieceMotion({ move, progress }: { move: NonNullable<Baghchal['lastMove']>; progress: Animated.Value }) {
  const start = pointPosition(move.from ?? move.to);
  const finish = pointPosition(move.to);
  const placing = move.from === null;
  const jumping = move.capturedAt !== undefined;
  const tiger = move.side === 'tigers';
  const rise = placing ? { inputRange: [0, 1], outputRange: [-19, 0] }
    : { inputRange: [0, 0.5, 1], outputRange: [0, jumping ? -26 : 0, 0] };

  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    {move.capturedAt !== undefined && <Animated.View accessible
      accessibilityLabel={`Goat at ${pointName(move.capturedAt)} being captured`}
      style={[s.piece, s.goat, s.movingPiece, pointPosition(move.capturedAt), {
        opacity: progress.interpolate({ inputRange: [0, 0.5, 0.86, 1], outputRange: [1, 1, 0, 0] }),
        transform: [{ scale: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1, 0.55] }) }],
      }]}><Text style={s.symbol}>G</Text></Animated.View>}
    <Animated.View accessible
      accessibilityLabel={`${tiger ? 'Tiger' : 'Goat'} ${placing ? 'being placed at' : jumping ? 'jumping to' : 'moving to'} ${pointName(move.to)}`}
      style={[s.piece, tiger ? s.tiger : s.goat, s.movingPiece, {
        left: progress.interpolate({ inputRange: [0, 1], outputRange: [start.left, finish.left] }),
        top: progress.interpolate({ inputRange: [0, 1], outputRange: [start.top, finish.top] }),
        opacity: placing ? progress.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.25, 1, 1] }) : 1,
        transform: [
          { translateY: progress.interpolate(rise) },
          { scale: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [placing ? 0.65 : 1, jumping ? 1.21 : 1, 1] }) },
        ],
      }]}>
      <Text style={[s.symbol, tiger && s.light]}>{tiger ? 'T' : 'G'}</Text>
    </Animated.View>
  </View>;
}

export default function BaghchalScreen() {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const { wide, boardSize } = useWidePlay();
  const [names, setNames] = useState({ goats: 'Player 1', tigers: 'Player 2' });
  const [game, setGame] = useState<Baghchal>();
  const initialSolo = useInitialSolo();
  const { cue } = useGameFeedback();
  const [mode, setMode] = useState<'computer' | 'local'>(initialSolo ? 'computer' : 'local');
  const [humanSide, setHumanSide] = useState<Side>('goats');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [retry, setRetry] = useState(0);
  const [botFailed, setBotFailed] = useState(false);
  const [selected, setSelected] = useState<number>();
  const [help, setHelp] = useState(false);
  const [end, setEnd] = useState(false);
  const [error, setError] = useState('');
  const [playback, setPlayback] = useState<Playback>();
  const activePlayback = useRef<Playback | null>(null);
  const lastAccepted = useRef<Baghchal | null>(null);
  const animating = playback?.after.lastMove;
  const computerTurn = !!game && !game.result && mode === 'computer' && game.turn !== humanSide;
  const boardLocked = !!game?.result || computerTurn || end || !!playback;
  const moves = game && !boardLocked ? legalMoves(game) : [];
  const placing = game?.turn === 'goats' && game.placed < BAGHCHAL_RULES.goats;
  const destinations = moves.filter(m => placing ? m.from === null : m.from === selected);
  const name = (side: Side) => mode === 'computer' ? side === humanSide ? 'You' : 'Computer' : names[side].trim() || (side === 'goats' ? 'Player 1' : 'Player 2');

  const acceptMove = useCallback((before: Baghchal, move: Move) => {
    if (activePlayback.current || lastAccepted.current === before) return;
    const action = { before, after: play(before, move), progress: new Animated.Value(0) };
    cue('piece');
    activePlayback.current = action;
    lastAccepted.current = before;
    setPlayback(action);
    setSelected(undefined);
    setError('');
  }, [cue]);

  const settle = useCallback((action: Playback) => {
    if (activePlayback.current !== action) return;
    activePlayback.current = null;
    setGame(current => current === action.before ? action.after : current);
    setPlayback(undefined);
  }, []);

  // A route blur skips the visuals while preserving an accepted move.
  useFocusEffect(useCallback(() => () => {
    if (activePlayback.current) settle(activePlayback.current);
  }, [settle]));

  useFocusEffect(useCallback(() => {
    if (!playback || !animating || activePlayback.current !== playback) return;
    const duration = animating.from === null ? 300 : animating.capturedAt === undefined ? 280 : 540;
    let focused = true;
    const animation = Animated.timing(playback.progress, {
      toValue: 1,
      duration,
      easing: Easing.inOut(Easing.quad),
      // Percent anchors stay aligned with the board on every screen size.
      useNativeDriver: false,
    });
    animation.start(() => {
      if (focused) settle(playback);
    });
    return () => {
      focused = false;
      animation.stop();
    };
  }, [animating, playback, settle]));

  useFocusEffect(useCallback(() => {
    if (!game || !computerTurn || end || playback) return;
    const controller = new AbortController();
    setBotFailed(false);
    const timer = setTimeout(() => {
      chooseComputerMove(game, difficulty, controller.signal).then(choice => {
        if (controller.signal.aborted || !choice) return;
        acceptMove(game, choice.move);
      }).catch(() => {
        if (!controller.signal.aborted) { setBotFailed(true); setError('The computer could not finish its move. Please retry.'); }
      });
    }, 350);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [acceptMove, game, computerTurn, end, playback, difficulty, retry]));
  function start(swap = false) {
    if (swap) {
      if (mode === 'computer') setHumanSide(side => side === 'goats' ? 'tigers' : 'goats');
      else setNames(n => ({ goats: n.tigers, tigers: n.goats }));
    }
    setGame(createBaghchal()); setSelected(undefined); setEnd(false); setError(''); setBotFailed(false);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  function setup() { setGame(undefined); setEnd(false); setSelected(undefined); setError(''); scroll.current?.scrollTo({ y: 0, animated: false }); }
  function tap(point: number) {
    if (!game || boardLocked) return;
    const move = destinations.find(m => m.to === point);
    if (move) {
      try { acceptMove(game, move); }
      catch (e) { setError((e as Error).message); }
    } else if (!placing && game.board[point] === game.turn) {
      setSelected(point === selected ? undefined : point);
      setError(moves.some(m => m.from === point) ? '' : 'That piece is blocked. Choose another of your pieces.');
    } else {
      setError(placing ? 'Place your next goat on an empty point. Existing goats cannot move yet.' :
        selected === undefined ? 'Choose one of your own pieces first.' : 'Follow a drawn line to a highlighted empty point.');
    }
  }
  function button(label: string, action: () => void, active = false, disabled = false) {
    return <Pressable accessibilityRole="button" accessibilityState={{ selected: active, disabled }} disabled={disabled} onPress={action}
      style={[s.button, active && s.activeButton, disabled && s.disabled]}><Text style={[s.buttonText, active && s.light]}>{label}</Text></Pressable>;
  }
  const stats = game && (
        <View style={s.stats}>
          <View style={s.stat}><Text style={s.number}>{20 - game.placed}</Text><Text style={s.statLabel}>Goats to place</Text></View>
          <View style={s.stat}><Text style={s.number}>{game.captured}/5</Text><Text style={s.statLabel}>Goats captured</Text></View>
          <View style={s.stat}><Text style={s.number}>{trappedTigers(game)}/4</Text><Text style={s.statLabel}>Tigers trapped</Text></View>
        </View>
  );

  return <SafeAreaView edges={['left', 'right', 'bottom']} style={s.page}><Stack.Screen options={{ title: 'Baghchal' }}/>
    <PlayColumns controlsRef={scroll} square contentStyle={s.content} board={game && (
        <View style={[s.board, wide && { maxWidth: boardSize }]}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Image source={require('../../assets/boards/painted-wood.jpg')} style={s.surface} />
            <View style={s.boardInset} />
          </View>
          {EDGES.map(([a, b]) => {
            const p = coordinates(a), q = coordinates(b);
            const ax = .1 + p.col * .2, ay = .1 + p.row * .2, bx = .1 + q.col * .2, by = .1 + q.row * .2;
            const length = Math.hypot(bx - ax, by - ay);
            return <View key={a + '-' + b} pointerEvents="none" style={{ position: 'absolute', left: ((ax + bx - length) * 50) + '%' as `${number}%`, top: ((ay + by) * 50) + '%' as `${number}%`, marginTop: -1, width: (length * 100) + '%' as `${number}%`, height: 2, backgroundColor: '#385247', transform: [{ rotate: Math.atan2(by - ay, bx - ax) + 'rad' }] }}/>;
          })}
          {game.board.map((piece, point) => {
            const destination = destinations.find(m => m.to === point);
            const capture = destination?.from != null && jumpMiddle(destination.from, point) !== undefined;
            const chosen = selected === point;
            const last = game.lastMove?.to === point;
            const label = pointName(point) + ', ' + (piece === 'tigers' ? 'Tiger' : piece === 'goats' ? 'Goat' : 'empty') + (chosen ? ', selected' : '') + (destination ? capture ? ', capture here' : placing ? ', place goat here' : ', move here' : '');
            const moving = animating?.from === point || animating?.capturedAt === point;
            return <Pressable key={point} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: chosen, disabled: boardLocked }} disabled={boardLocked} onPress={() => tap(point)} style={[s.point, pointPosition(point), chosen && s.selected]}>
              <View style={[s.piece, piece === 'tigers' ? s.tiger : piece === 'goats' ? s.goat : destination ? s.destination : s.empty, last && s.last, moving && s.hidden]}>
                <Text style={[s.symbol, (!piece && destination || piece === 'tigers') && s.light]}>{piece === 'tigers' ? 'T' : piece === 'goats' ? 'G' : destination ? capture ? '×' : '+' : '·'}</Text>
              </View>
              <Text style={s.coordinate}>{pointName(point)}</Text>
            </Pressable>;
          })}
          {playback && animating && <PieceMotion move={animating} progress={playback.progress}/>}
        </View>
    )}>
      {!game ? <>
        <Text style={s.eyebrow}>बाघचाल · TIGERS & GOATS</Text>
        <Text style={s.title}>Four hunters. One herd.</Text>
        <Text style={s.copy}>Learn against the computer, or share this device with a friend. No dice, no hidden hands: every move is your choice.</Text>
        <View style={s.choices}><View style={s.grow}>{button('Play computer', () => setMode('computer'), mode === 'computer')}</View><View style={s.grow}>{button('Two players', () => setMode('local'), mode === 'local')}</View></View>
        {mode === 'computer' && <View style={s.card}>
          <Text style={s.section}>Choose your side</Text>
          <View style={s.choices}>{(['goats', 'tigers'] as const).map(side => <View key={side} style={s.grow}>{button(side === 'goats' ? 'Goats · place first' : 'Tigers · hunt', () => setHumanSide(side), humanSide === side)}</View>)}</View>
          <Text style={s.section}>Difficulty</Text>
          <View style={s.choices}>{(Object.keys(DIFFICULTIES) as Difficulty[]).map(level => <View key={level} style={s.grow}>{button(DIFFICULTIES[level].label, () => setDifficulty(level), difficulty === level)}</View>)}</View>
          <Text style={s.copy}>{DIFFICULTIES[difficulty].description}</Text>
        </View>}
        <View style={s.card}><Text style={s.section}>G · Goats build the trap</Text><Text style={s.copy}>Place twenty goats, one at a time. Then move them along the lines. Block every tiger’s steps and jumps to win.</Text>
          {mode === 'local' && <TextInput accessibilityLabel="Goat player name" value={names.goats} onChangeText={goats => setNames(n => ({ ...n, goats }))} style={s.input}/>}
        </View>
        <View style={s.card}><Text style={s.section}>T · Tigers hunt</Text><Text style={s.copy}>Move one of four tigers, or jump over one goat into the empty point beyond. Capture five goats to win.</Text>
          {mode === 'local' && <TextInput accessibilityLabel="Tiger player name" value={names.tigers} onChangeText={tigers => setNames(n => ({ ...n, tigers }))} style={s.input}/>}
        </View>
        <Text style={s.copy}>Goats start. Legal destinations light up when you select a piece. A third repeated movement position or 400 total turns ends in a draw.</Text>
        {button('Start game · goats first', () => start())}
      </> : <>
        {game.result ? <ResultPanel
          title={game.result.winner === 'draw' ? 'Game drawn' : name(game.result.winner) === 'You' ? 'You win!' : `${name(game.result.winner)} wins!`}
          detail={game.lastMove ? `${game.result.reason} Last move to ${pointName(game.lastMove.to)}.` : game.result.reason}
          score={`${game.captured} goats captured · ${trappedTigers(game)} tigers trapped`} />
        : <TurnPanel player={`${name(game.turn)} · ${game.turn === 'goats' ? 'Goats' : 'Tigers'}`}
          instruction={end ? 'Game paused.' : animating ? animating.capturedAt !== undefined
            ? `Tiger jumps over the goat at ${pointName(animating.capturedAt)}.` : `Moving to ${pointName(animating.to)}…`
            : computerTurn ? botFailed ? 'Retry the computer move below.' : 'Computer is thinking…'
            : placing ? 'Tap an empty + point to place a goat.'
            : selected === undefined ? `Choose a ${game.turn === 'goats' ? 'goat' : 'tiger'}, then a highlighted point.`
            : `${pointName(selected)} selected. + is a step and × is a capture.`}>
          <Text style={s.phase}>Turn {game.ply + 1} · {20 - game.placed} goats to place · {game.captured}/5 captured · {trappedTigers(game)}/4 tigers trapped</Text>
        </TurnPanel>}
        <Text style={s.copy}>T Tigers · G Goats · + Legal step/place · × Capture{'\n'}Outlined point = last move. Pieces sit on the intersections.</Text>
        <Text accessibilityLiveRegion="polite" style={s.message}>{mode === 'computer' && game.lastMove && game.lastMove.side !== humanSide ? 'Computer: ' : ''}{game.message}</Text>
        {game.result && <ResultDetails label="Board statistics">{stats}</ResultDetails>}
        {!!error && <Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text>}
        {computerTurn && botFailed && !end && button('Retry computer move', () => { setError(''); setRetry(n => n + 1); })}
        {!game.result && <Text style={s.tip}>{(mode === 'computer' ? humanSide : game.turn) === 'goats' ? 'Goat tip: a goat blocks a tiger only if the landing point behind it is blocked too. Watch for jumps!' : 'Tiger tip: captures are optional. Keep escape routes open, even if a goat looks tempting.'}</Text>}
        {game.result ? <>{button('Play again · same sides', () => start())}{button('Play again · swap sides', () => start(true))}{button('Back to setup', setup)}</> :
          end ? <View style={s.card}><Text style={s.copy}>End this unfinished game? No winner will be recorded.</Text>{button('End game', setup)}{button('Keep playing', () => setEnd(false))}</View> : button('Leave game', () => setEnd(true), false, !!playback)}
      </>}
      {button(help ? 'Hide how to play' : 'How to play · beginner guide', () => setHelp(h => !h))}
      {help && <View style={s.card}>{BAGHCHAL_HELP.map((text, i) => <Text key={text} style={s.copy}>{i + 1}. {text}</Text>)}</View>}
    </PlayColumns>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F4ECDD' }, content: { padding: 16, gap: 12, maxWidth: 680, width: '100%', alignSelf: 'center' },
  eyebrow: { color: '#8C3A2B', fontSize: 12, fontWeight: '800', letterSpacing: 1.3 }, title: { fontSize: 28, fontWeight: '900', color: '#17261F' },
  copy: { fontSize: 15, lineHeight: 22, color: '#33443A' }, section: { fontSize: 20, fontWeight: '800', color: '#17261F' },
  card: { padding: 16, gap: 12, borderRadius: 16, backgroundColor: '#FFFBF3' }, input: { minHeight: 48, padding: 12, borderWidth: 1, borderColor: '#88765C', borderRadius: 10, color: '#17261F' },
  button: { minHeight: 48, padding: 12, borderRadius: 12, backgroundColor: '#D5A94E', alignItems: 'center', justifyContent: 'center' }, buttonText: { color: '#17261F', fontWeight: '800', fontSize: 15 },
  choices: { flexDirection: 'row', gap: 8 }, grow: { flex: 1 }, activeButton: { backgroundColor: '#21634D' },
  phase: { color: '#566348', fontWeight: '800', fontSize: 11 }, stats: { flexDirection: 'row', gap: 6 }, stat: { flex: 1, padding: 10, backgroundColor: '#FFFBF3', borderRadius: 12, alignItems: 'center' }, number: { fontSize: 23, fontWeight: '900', color: '#17261F' }, statLabel: { fontSize: 11, color: '#425047', textAlign: 'center' },
  board: { width: '100%', maxWidth: 520, aspectRatio: 1, alignSelf: 'center', backgroundColor: '#C8D2A9', borderRadius: 16, overflow: 'hidden' },
  surface: { width: '100%', height: '100%' },
  boardInset: { ...StyleSheet.absoluteFill, borderColor: '#496753', borderWidth: 6, borderRadius: 16 },
  point: { position: 'absolute', width: 44, height: 44, marginLeft: -22, marginTop: -22, alignItems: 'center', justifyContent: 'center', borderRadius: 12 }, selected: { backgroundColor: '#196B52' },
  movingPiece: { position: 'absolute', marginLeft: -15.5, marginTop: -15.5 },
  hidden: { opacity: 0 }, disabled: { opacity: 0.55 },
  piece: { width: 31, height: 31, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1 }, tiger: { backgroundColor: '#8D3C19', borderColor: '#572713' }, goat: { backgroundColor: '#FFFDF4', borderColor: '#756340' }, empty: { backgroundColor: 'transparent', borderColor: 'transparent' }, destination: { backgroundColor: '#21634D', borderColor: '#164932' }, last: { borderWidth: 3, borderColor: '#244E94' },
  symbol: { fontSize: 20, fontWeight: '900', color: '#17261F' }, light: { color: '#FFFDF4' }, coordinate: { position: 'absolute', top: 38, fontSize: 9, color: '#17261F', backgroundColor: '#DBE2C7', paddingHorizontal: 2 },
  message: { fontSize: 14, lineHeight: 21, color: '#33443A' }, error: { color: '#9C2020', fontSize: 14 }, tip: { padding: 12, backgroundColor: '#FFF8EA', borderRadius: 12, color: '#68502A', fontSize: 14, lineHeight: 21 },
});
