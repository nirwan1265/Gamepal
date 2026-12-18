import { useCompletedGame } from '@/src/arcade/ProgressProvider';
import { TableResult } from '@/src/components/TableResult';
import { PlayColumns, useWidePlay } from '@/src/components/PlayColumns';
import { CardDragGesture, type CardDragPoint } from '@/src/components/CardDragGesture';
import { ResultDetails, ResultPanel, TurnPanel } from '@/src/components/GamePanels';
import { useGameFeedback } from '@/src/components/GameFeedback';
import { useTableDrag } from '@/src/components/useTableDrag';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EDGES, jumpMiddle, pointAt, pointName, pointPercent } from '@/src/games/baghchal/board';
import { createBaghchal, legalMoves, play, trappedTigers, type Baghchal, type Move, type Side } from '@/src/games/baghchal/engine';
import { BAGHCHAL_HELP, BAGHCHAL_RULES } from '@/src/games/baghchal/rules';
import { chooseComputerMove, DIFFICULTIES, type Difficulty } from '@/src/games/baghchal/computer';

type Playback = { before: Baghchal; after: Baghchal; progress: Animated.Value };
const PIECE = { width: 31, height: 31 };
const POINT_SIZE = 44;

function pointPosition(point: number) {
  const { x, y } = pointPercent(point);
  return { left: `${x}%` as const, top: `${y}%` as const };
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
  const [pressed, setPressed] = useState<number | null>();
  const [help, setHelp] = useState(false);
  const [end, setEnd] = useState(false);
  const [error, setError] = useState('');
  const [playback, setPlayback] = useState<Playback>();
  const activePlayback = useRef<Playback | null>(null);
  const lastAccepted = useRef<Baghchal | null>(null);
  const animating = playback?.after.lastMove;
  useCompletedGame('baghchal', mode === 'computer', game?.result && { won: game.result.winner === humanSide });
  const computerTurn = !!game && !game.result && mode === 'computer' && game.turn !== humanSide;
  const boardLocked = !!game?.result || computerTurn || end || !!playback;
  const moves = game && !boardLocked ? legalMoves(game) : [];
  const placing = game?.turn === 'goats' && game.placed < BAGHCHAL_RULES.goats;
  const sceneRef = useRef<ComponentRef<typeof View>>(null);
  const boardRef = useRef<ComponentRef<typeof View>>(null);
  const { source: dragged, position: dragPosition, move: dragPiece, drop, cancel } = useTableDrag<number | null>(
    boardLocked ? undefined : game, () => sceneRef.current ?? undefined, boardRef, PIECE,
  );
  const highlighted = dragged ?? pressed ?? selected;
  const destinations = moves.filter(move => move.from === (placing ? null : highlighted));
  const dragSide = dragged === null ? 'goats' : dragged !== undefined ? game?.board[dragged] : undefined;
  const name = (side: Side) => mode === 'computer' ? side === humanSide ? 'You' : 'Computer' : names[side].trim() || (side === 'goats' ? 'Player 1' : 'Player 2');

  const acceptMove = useCallback((before: Baghchal, move: Move) => {
    if (activePlayback.current || lastAccepted.current === before) return;
    const action = { before, after: play(before, move), progress: new Animated.Value(0) };
    cancel();
    cue('piece');
    activePlayback.current = action;
    lastAccepted.current = before;
    setPlayback(action);
    setSelected(undefined);
    setError('');
  }, [cancel, cue]);

  const settle = useCallback((action: Playback) => {
    if (activePlayback.current !== action) return;
    activePlayback.current = null;
    setGame(current => current === action.before ? action.after : current);
    setPlayback(undefined);
  }, []);

  // A route blur skips the visuals while preserving an accepted move.
  useFocusEffect(useCallback(() => () => {
    cancel();
    setPressed(undefined);
    if (activePlayback.current) settle(activePlayback.current);
  }, [cancel, settle]));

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
  function submit(move: Move) {
    if (!game || boardLocked) return;
    try { acceptMove(game, move); }
    catch (e) { setError((e as Error).message); }
  }

  function contact(source: number | null, active: boolean) {
    setPressed(previous => active ? source : previous === source ? undefined : previous);
  }

  async function releasePiece(source: number | null, point?: CardDragPoint) {
    const release = await drop(source, point);
    if (!release) return;
    const { x, y, w, h } = release.bounds;
    const destination = pointAt(release.point.x - x, release.point.y - y, w, h, POINT_SIZE / 2);
    const move = moves.find(move => move.from === source && move.to === destination);
    if (move) submit(move);
  }

  function tap(point: number) {
    if (!game || boardLocked) return;
    const move = moves.find(m => m.from === (placing ? null : selected) && m.to === point);
    if (move) {
      submit(move);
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
        <View ref={boardRef} collapsable={false} testID="baghchal-board" style={[s.board, wide && { maxWidth: boardSize }]}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Image source={require('../../assets/boards/painted-wood.jpg')} style={s.surface} />
            <View style={s.boardInset} />
          </View>
          {EDGES.map(([a, b]) => {
            const p = pointPercent(a), q = pointPercent(b);
            const ax = p.x / 100, ay = p.y / 100, bx = q.x / 100, by = q.y / 100;
            const length = Math.hypot(bx - ax, by - ay);
            return <View key={a + '-' + b} pointerEvents="none" style={{ position: 'absolute', left: ((ax + bx - length) * 50) + '%' as `${number}%`, top: ((ay + by) * 50) + '%' as `${number}%`, marginTop: -1, width: (length * 100) + '%' as `${number}%`, height: 2, backgroundColor: '#385247', transform: [{ rotate: Math.atan2(by - ay, bx - ax) + 'rad' }] }}/>;
          })}
          {game.board.map((piece, point) => {
            const destination = destinations.find(m => m.to === point);
            const capture = destination?.from != null && jumpMiddle(destination.from, point) !== undefined;
            const chosen = selected === point;
            const last = game.lastMove?.to === point;
            const label = pointName(point) + ', ' + (piece === 'tigers' ? 'Tiger' : piece === 'goats' ? 'Goat' : 'empty') + (chosen ? ', selected' : '') + (destination ? capture ? ', capture here' : placing ? ', place goat here' : ', move here' : '');
            const moving = animating?.from === point || animating?.capturedAt === point || dragged === point;
            const canDrag = moves.some(move => move.from === point);
            const position = [s.point, pointPosition(point)];
            const control = <Pressable key={point} accessibilityRole="button" accessibilityLabel={label}
              accessibilityState={{ selected: chosen, disabled: boardLocked }} disabled={boardLocked} onPress={() => tap(point)}
              style={[canDrag ? s.pointTouch : position, chosen && s.selected]} testID={`baghchal-point-${point}`}>
              {({ pressed: touching }) => {
                const glowing = !!piece && (touching || pressed === point);
                return <>
                  <View testID={glowing ? 'baghchal-piece-glow' : undefined} style={[s.piece,
                    piece === 'tigers' ? s.tiger : piece === 'goats' ? s.goat : destination ? s.destination : s.empty,
                    last && s.last, glowing && s.glow, moving && s.hidden]}>
                    <Text style={[s.symbol, (!piece && destination || piece === 'tigers') && s.light]}>{piece === 'tigers' ? 'T' : piece === 'goats' ? 'G' : destination ? capture ? '×' : '+' : '·'}</Text>
                  </View>
                  <Text style={s.coordinate}>{pointName(point)}</Text>
                </>;
              }}
            </Pressable>;
            return canDrag ? <CardDragGesture key={point} enabled style={position} onTap={() => tap(point)}
              onContact={active => contact(point, active)} onDrag={location => dragPiece(point, location)}
              onEnd={location => void releasePiece(point, location)}>{control}</CardDragGesture> : control;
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
        {game.result ? null
        : <TurnPanel seat={game.turn === 'goats' ? 0 : 1} player={`${name(game.turn)} · ${game.turn === 'goats' ? 'Goats' : 'Tigers'}`}
          instruction={end ? 'Game paused.' : animating ? animating.capturedAt !== undefined
            ? `Tiger jumps over the goat at ${pointName(animating.capturedAt)}.` : `Moving to ${pointName(animating.to)}…`
            : computerTurn ? botFailed ? 'Retry the computer move below.' : 'Computer is thinking…'
            : placing ? 'Drag a goat from the reserve or tap a + point to place it.'
            : selected === undefined ? `Drag a ${game.turn === 'goats' ? 'goat' : 'tiger'} to a highlighted point, or tap the piece and then the point.`
            : `${pointName(selected)} selected. + is a step and × is a capture.`}>
          {placing && !boardLocked && <CardDragGesture enabled onTap={() => {}} onContact={active => contact(null, active)}
            onDrag={location => dragPiece(null, location)} onEnd={location => void releasePiece(null, location)}>
            <View accessible accessibilityLabel="Goat reserve. Drag a goat to a highlighted point." style={s.reserve} testID="baghchal-goat-reserve">
              <View style={[s.piece, s.goat, pressed === null && s.glow, dragged === null && s.hidden]}><Text style={s.symbol}>G</Text></View>
              <Text style={s.reserveLabel}>Drag a goat</Text>
            </View>
          </CardDragGesture>}
          <Text style={s.phase}>Turn {game.ply + 1} · {20 - game.placed} goats to place · {game.captured}/5 captured · {trappedTigers(game)}/4 tigers trapped</Text>
        </TurnPanel>}
        <Text style={s.copy}>T Tigers · G Goats · + Legal step/place · × Capture{'\n'}Outlined point = last move. Pieces sit on the intersections.</Text>
        <Text accessibilityLiveRegion="polite" style={s.message}>{mode === 'computer' && game.lastMove && game.lastMove.side !== humanSide ? 'Computer: ' : ''}{game.message}</Text>
        {!!error && <Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text>}
        {computerTurn && botFailed && !end && button('Retry computer move', () => { setError(''); setRetry(n => n + 1); })}
        {!game.result && <Text style={s.tip}>{(mode === 'computer' ? humanSide : game.turn) === 'goats' ? 'Goat tip: a goat blocks a tiger only if the landing point behind it is blocked too. Watch for jumps!' : 'Tiger tip: captures are optional. Keep escape routes open, even if a goat looks tempting.'}</Text>}
        {game.result ? null :
          end ? <View style={s.card}><Text style={s.copy}>End this unfinished game? No winner will be recorded.</Text>{button('End game', setup)}{button('Keep playing', () => setEnd(false))}</View> : button('Leave game', () => setEnd(true), false, !!playback)}
      </>}
      {button(help ? 'Hide how to play' : 'How to play · beginner guide', () => setHelp(h => !h))}
      {help && <View style={s.card}>{BAGHCHAL_HELP.map((text, i) => <Text key={text} style={s.copy}>{i + 1}. {text}</Text>)}</View>}
    </PlayColumns>
    <View ref={sceneRef} collapsable={false} pointerEvents="none" style={s.dragLayer}>
      {dragSide && !boardLocked && <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        testID="baghchal-drag-preview" style={[s.piece, dragSide === 'tigers' ? s.tiger : s.goat, s.glow, s.preview,
          { transform: dragPosition.getTranslateTransform() }]}>
        <Text style={[s.symbol, dragSide === 'tigers' && s.light]}>{dragSide === 'tigers' ? 'T' : 'G'}</Text>
      </Animated.View>}
    </View>
    {game?.result && <TableResult surface="board" celebrate={game.result.winner !== 'draw'}
      winnerSeat={game.result.winner === 'draw' ? undefined : game.result.winner === 'goats' ? 0 : 1}>
      <ResultPanel
          title={game.result.winner === 'draw' ? 'Game drawn' : name(game.result.winner) === 'You' ? 'You win!' : `${name(game.result.winner)} wins!`}
          detail={game.lastMove ? `${game.result.reason} Last move to ${pointName(game.lastMove.to)}.` : game.result.reason}
          score={`${game.captured} goats captured · ${trappedTigers(game)} tigers trapped`} />
      <ResultDetails label="Board statistics">{stats}</ResultDetails>
      {button('Play again · same sides', () => start())}
      {button('Play again · swap sides', () => start(true))}
      {button('Back to setup', setup)}
    </TableResult>}
  </SafeAreaView>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#EEF2FF' }, content: { padding: 16, gap: 12, maxWidth: 680, width: '100%', alignSelf: 'center' },
  dragLayer: { ...StyleSheet.absoluteFill, zIndex: 3 },
  eyebrow: { color: '#8C3A2B', fontSize: 12, fontWeight: '800', letterSpacing: 1.3 }, title: { fontSize: 28, fontWeight: '900', color: '#211A54' },
  copy: { fontSize: 15, lineHeight: 22, color: '#393A77' }, section: { fontSize: 20, fontWeight: '800', color: '#211A54' },
  card: { padding: 16, gap: 12, borderRadius: 16, backgroundColor: '#FFFFFF' }, input: { minHeight: 48, padding: 12, borderWidth: 1, borderColor: '#88765C', borderRadius: 10, color: '#211A54' },
  button: { minHeight: 48, padding: 12, borderRadius: 12, backgroundColor: '#FFBA36', alignItems: 'center', justifyContent: 'center' }, buttonText: { color: '#211A54', fontWeight: '800', fontSize: 15 },
  choices: { flexDirection: 'row', gap: 8 }, grow: { flex: 1 }, activeButton: { backgroundColor: '#21634D' },
  phase: { color: '#566348', fontWeight: '800', fontSize: 14 }, stats: { flexDirection: 'row', gap: 6 }, stat: { flex: 1, padding: 10, backgroundColor: '#FFFFFF', borderRadius: 12, alignItems: 'center' }, number: { fontSize: 23, fontWeight: '900', color: '#211A54' }, statLabel: { fontSize: 14, color: '#44476B', textAlign: 'center' },
  board: { width: '100%', maxWidth: 520, aspectRatio: 1, alignSelf: 'center', backgroundColor: '#C8D2A9', borderRadius: 16, overflow: 'hidden' },
  surface: { width: '100%', height: '100%' },
  boardInset: { ...StyleSheet.absoluteFill, borderColor: '#496753', borderWidth: 6, borderRadius: 16 },
  point: { position: 'absolute', width: POINT_SIZE, height: POINT_SIZE, marginLeft: -POINT_SIZE / 2, marginTop: -POINT_SIZE / 2, alignItems: 'center', justifyContent: 'center', borderRadius: 12 }, selected: { backgroundColor: '#196B52' },
  pointTouch: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  movingPiece: { position: 'absolute', marginLeft: -15.5, marginTop: -15.5 },
  hidden: { opacity: 0 }, disabled: { opacity: 0.55 },
  piece: { ...PIECE, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1 }, tiger: { backgroundColor: '#8D3C19', borderColor: '#572713' }, goat: { backgroundColor: '#FFFDF4', borderColor: '#756340' }, empty: { backgroundColor: 'transparent', borderColor: 'transparent' }, destination: { backgroundColor: '#21634D', borderColor: '#164932' }, last: { borderWidth: 3, borderColor: '#244E94' },
  glow: { borderColor: '#FFF9DA', borderWidth: 2, shadowColor: '#FFDB5A', shadowOpacity: 1, shadowRadius: 7, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  preview: { position: 'absolute', top: 0, left: 0 },
  reserve: { flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44, alignSelf: 'flex-start', backgroundColor: '#F0E3C5', borderRadius: 10, paddingHorizontal: 8 },
  reserveLabel: { color: '#393A77', fontSize: 13, fontWeight: '800' },
  symbol: { fontSize: 20, fontWeight: '900', color: '#211A54' }, light: { color: '#FFFDF4' }, coordinate: { position: 'absolute', top: 38, fontSize: 11, color: '#211A54', backgroundColor: '#DBE2C7', paddingHorizontal: 2 },
  message: { fontSize: 14, lineHeight: 21, color: '#393A77' }, error: { color: '#9C2020', fontSize: 14 }, tip: { padding: 12, backgroundColor: '#FFF8EA', borderRadius: 12, color: '#68502A', fontSize: 14, lineHeight: 21 },
});
