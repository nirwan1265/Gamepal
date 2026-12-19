import { useCompletedGame } from '@/src/arcade/ProgressProvider';
import { TableResult } from '@/src/components/TableResult';
import { PlayColumns, useWidePlay } from '@/src/components/PlayColumns';
import { ResultDetails, ResultPanel } from '@/src/components/GamePanels';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FINISHES, LEVELS, cellPosition, createGame, generateBoard, nextHeadStep, snakeHead, type Board, type Finish, type Game, type Jump, type Level } from '@/src/games/snakes/engine';
import { BOARD_WIDTH, CELL, HEAD_MOVE_MS, START_HEIGHT, connectionPath, squareCenter, type Point } from '@/src/games/snakes/paths';
import { DiceTray, DiceCup } from '@/src/components/dice/DiceTray';
import { TableSeatAvatar } from '@/src/components/TableSeatAvatar';
import type { CardDragPoint } from '@/src/components/CardDragGesture';
import { measureAnchor } from '@/src/components/CardTransfer';
import { Pieces, playerColors, TokenFace, TOKEN_SIZE } from '@/src/components/snakes/TurnGraphics';
import { useTurnPlayback } from '@/src/components/snakes/useTurnPlayback';
import { useTableDrag } from '@/src/components/useTableDrag';
import { contains } from '@/src/games/handLayout';

const COMPUTER_TURN_DELAY_MS = 300;
const levelNames: Record<Level, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

function SnakeFace() {
  return <View style={s.snakeFace}><View style={s.eye}/><View style={s.eye}/></View>;
}

function Connection({ jump, finish, moving }: { jump: Jump; finish: number; moving: boolean }) {
  const [x1, y1] = squareCenter(jump.from, finish);
  const [x2, y2] = squareCenter(jump.to, finish);
  const dx = x2 - x1, dy = y2 - y1, length = Math.hypot(dx, dy), angle = Math.atan2(dy, dx);
  const ladder = jump.to > jump.from;
  const line = (x: number, y: number, w: number, h: number, color: string, rotation: number, key: string) =>
    <View key={key} style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h,
      backgroundColor: color, borderRadius: ladder ? 1 : 8, transform: [{ rotate: `${rotation}rad` }] }}/>;
  const endpoint = (x: number, y: number, label: string) =>
    <View style={[s.endpoint, !ladder && s.tail, { left: x - 9, top: y - 9 }]}><Text style={s.endpointText}>{label}</Text></View>;

  if (ladder) {
    return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {[-1, 1].map(sign => line((x1 + x2) / 2 - sign * Math.sin(angle) * 7, (y1 + y2) / 2 + sign * Math.cos(angle) * 7,
        length, 3, '#24658D', angle, `rail${sign}`))}
      {Array.from({ length: Math.ceil(length / 12) }, (_, i) => line(x1 + dx * i * 12 / length, y1 + dy * i * 12 / length,
        16, 2.5, '#24658D', angle + Math.PI / 2, `rung${i}`))}
      {endpoint(x1, y1, '↑')}
      {endpoint(x2, y2, '◆')}
    </View>;
  }

  const path = connectionPath(jump, finish);
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    {path.map(([x, y], i) => {
      const width = 12 - 4 * i / path.length;
      return line(x, y, width, width, i % 4 === 0 ? '#286044' : '#458654', 0, `body${i}`);
    })}
    {endpoint(x2, y2, '▼')}
    {!moving && <View style={[s.head, { left: x1 - 11, top: y1 - 9 }]}><SnakeFace/></View>}
  </View>;
}

const BoardArt = memo(function BoardArt({ board }: { board: Board }) {
  return <>
    {Array.from({ length: board.finish }, (_, i) => {
      const [x, y] = cellPosition(i + 1, board.finish);
      return <View key={i} style={[s.cell, s.printedCell, {
        left: x * CELL, top: y * CELL, backgroundColor: (x + y) % 2 === 0 ? '#FFF4B8' : '#FFD966',
      }]}/>;
    })}
    {board.jumps.map(jump => <Connection key={jump.from} jump={jump} finish={board.finish} moving={board.level === 'hard'}/>)}
  </>;
});

const MovingHead = memo(function MovingHead({ square, origin, finish, animate }: {
  square: number;
  origin: number;
  finish: Finish;
  animate: boolean;
}) {
  const [x, y] = squareCenter(square, finish);
  const [baseX, baseY] = squareCenter(origin, finish);
  const [position] = useState(() => new Animated.ValueXY({ x, y }));
  useEffect(() => {
    if (!animate) {
      position.setValue({ x, y });
      return;
    }
    const animation = Animated.timing(position, {
      toValue: { x, y },
      duration: HEAD_MOVE_MS,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [animate, position, x, y]);
  const stretch = (axis: Animated.Value, base: number) => axis.interpolate({
    inputRange: [base - CELL, base, base + CELL], outputRange: [1, 0, 1], extrapolate: 'clamp',
  });

  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <Animated.View style={[s.neck, {
      left: -CELL / 2, top: baseY - 4.5, width: CELL, height: 9,
      transform: [{ translateX: Animated.multiply(Animated.add(position.x, baseX), 0.5) }, { scaleX: stretch(position.x, baseX) }],
    }]} />
    <Animated.View style={[s.neck, {
      left: baseX - 4.5, top: -CELL / 2, width: 9, height: CELL,
      transform: [{ translateY: Animated.multiply(Animated.add(position.y, baseY), 0.5) }, { scaleY: stretch(position.y, baseY) }],
    }]} />
    <Animated.View style={[s.head, { transform: position.getTranslateTransform() }]}><SnakeFace /></Animated.View>
  </View>;
});

const BoardLabels = memo(function BoardLabels({ size, links, incomingHeads }: {
  size: Finish;
  links: Map<number, Jump>;
  incomingHeads: Set<number>;
}) {
  return Array.from({ length: size }, (_, i) => {
    const square = i + 1;
    const [col, row] = cellPosition(square, size);
    const link = links.get(square);
    const warning = incomingHeads.has(square);
    return <View pointerEvents="none" key={square} style={[s.cell, warning && s.warningCell, { left: col * CELL, top: row * CELL }]}>
      <Text style={s.number}>{square === size ? '🏁 ' : ''}{square}</Text>
      {link && <Text style={s.link}>{link.to > square ? '↑' : '↓'}{link.to}</Text>}
      {warning && <Text style={[s.link, s.warning]} accessibilityLabel="Snake head moves here before the next roll">⚠</Text>}
    </View>;
  });
});

export default function SnakesScreen() {
  const [count,setCount]=useState(2),[exact,setExact]=useState(true);
  const [autoMove, setAutoMove] = useState(false);
  const [held, setHeld] = useState(false);
  const initialSolo = useInitialSolo();
  const [solo, setSolo] = useState(initialSolo);
  const [names,setNames]=useState(['Player 1','Player 2','Player 3','Player 4']);
  const [preview,setPreview]=useState(()=>generateBoard(100));
  const [game,setGame]=useState<Game>();const [showLinks,setShowLinks]=useState(false),[confirm,setConfirm]=useState(false);
  const boardRef=useRef<ComponentRef<typeof ScrollView>>(null);
  const horizontalRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const sceneRef = useRef<ComponentRef<typeof View>>(null);
  const viewportRef = useRef<ComponentRef<typeof View>>(null);
  const landingRef = useRef<ComponentRef<typeof View>>(null);
  const dragPan = useRef<object | undefined>(undefined);
  const { width, height } = useWindowDimensions();
  const { wide, boardSize } = useWidePlay();
  const boardHeight = wide ? Math.min(460, boardSize - 4) : Math.min(440, Math.max(220, height - 350));
  const visibleWidth = useRef(BOARD_WIDTH);
  const visibleHeight = useRef(boardHeight);
  if (!wide) visibleWidth.current = Math.min(BOARD_WIDTH, Math.max(1, width - (game ? 20 : 36)));
  visibleHeight.current = boardHeight;
  const board=game?.board ?? preview;
  const boardFinish = board.finish;
  const follow = useCallback(([x, y]: Point, animated = true) => {
    const maxX = BOARD_WIDTH - visibleWidth.current;
    horizontalRef.current?.scrollTo({ x: Math.max(0, Math.min(maxX, x - visibleWidth.current / 2)), animated });
    boardRef.current?.scrollTo({ y: Math.max(0, y - visibleHeight.current / 2), animated });
  }, []);
  const jumpTo = (square: number) => follow(squareCenter(square, boardFinish));
  const onSettled = useCallback((before: Game, after: Game) => {
    setGame(current => current === before ? after : current);
  }, []);
  const { frame, playing, roll, moveToken } = useTurnPlayback(onSettled, follow);
  const landing = frame?.landing;
  const { source: dragged, position: dragPosition, move, drop, cancel } = useTableDrag<number>(
    landing === undefined ? undefined : game, () => sceneRef.current ?? undefined, landingRef, TOKEN_SIZE,
  );
  useFocusEffect(useCallback(() => () => {
    dragPan.current = undefined;
    cancel();
    setHeld(false);
  }, [cancel]));
  const headStep = frame?.headStep ?? game?.headStep ?? 0;
  const positions = frame?.positions ?? game?.positions;
  const hard = board.level === 'hard';
  const snakes = useMemo(() => board.jumps.filter(jump => jump.to < jump.from), [board]);
  const { activeLinks, incomingHeads } = useMemo(() => {
    const activeLinks = new Map<number, Jump>();
    const incomingHeads = new Set<number>();
    for (const jump of board.jumps) {
      const moving = board.level === 'hard' && jump.to < jump.from;
      activeLinks.set(moving ? snakeHead(jump, headStep) : jump.from, jump);
      if (moving) incomingHeads.add(snakeHead(jump, nextHeadStep(headStep)));
    }
    return { activeLinks, incomingHeads };
  }, [board, headStep]);
  useCompletedGame('snakes-and-ladders', solo, game?.winner === undefined ? undefined : { won: game.winner === 0 });
  const computerTurn = solo && game !== undefined && game.current !== 0 && game.winner === undefined;
  useFocusEffect(useCallback(() => {
    if (!game || !computerTurn || playing || confirm) return;
    const timer = setTimeout(() => roll(game), COMPUTER_TURN_DELAY_MS);
    return () => clearTimeout(timer);
  }, [game, computerTurn, playing, confirm, roll]));

  function confirmMove() {
    dragPan.current = undefined;
    cancel();
    setHeld(false);
    moveToken();
  }

  function toggleAutoMove() {
    setAutoMove(!autoMove);
    if (!autoMove && landing !== undefined) confirmMove();
  }

  function dragToken(seat: number, point: CardDragPoint, square: number) {
    move(seat, point);
    if (dragPan.current) return;
    const request = {};
    dragPan.current = request;
    void Promise.all([
      measureAnchor(landingRef.current ?? undefined), measureAnchor(viewportRef.current ?? undefined),
    ]).then(([target, viewport]) => {
      if (dragPan.current === request && (!target || !contains(viewport, { x: target.x + target.w / 2, y: target.y + target.h / 2 }))) {
        follow(squareCenter(square, boardFinish), false);
      }
    });
  }

  async function releaseToken(seat: number, point?: CardDragPoint) {
    dragPan.current = undefined;
    const [release, viewport, scene] = await Promise.all([
      drop(seat, point), measureAnchor(viewportRef.current ?? undefined), measureAnchor(sceneRef.current ?? undefined),
    ]);
    if (release && contains(viewport, release.point) && contains(scene, release.point)) confirmMove();
    else if (positions) jumpTo(positions[seat]);
  }

  function startGame() {
    const seats = solo
      ? ['You', ...Array.from({ length: count - 1 }, (_, i) => `Computer ${i + 1}`)]
      : names.slice(0, count);
    setGame(createGame(seats, preview, exact));
    setConfirm(false);
    follow(squareCenter(0, boardFinish), false);
  }

  function returnToSetup() {
    setGame(undefined);
    setConfirm(false);
    setPreview(generateBoard(board.finish, board.level));
  }

  function button(label: string, fn: () => void, disabled = false) {
    return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={fn}
      style={[s.button, disabled && s.disabled]}><Text style={s.buttonText}>{label}</Text></Pressable>;
  }
  const standings = game && positions && game.names.map((name, i) => (
    <View key={i} style={s.player}>
      <Text style={{ color: playerColors[i], fontWeight: '800' }}>P{i + 1} · {name}</Text>
      <Text>{positions[i] === 0 ? 'Start' : `${positions[i]} / ${board.finish}`}</Text>
    </View>
  ));

  const landingPosition = landing === undefined ? undefined : cellPosition(landing, boardFinish);
  const boardViewport = <View ref={viewportRef} collapsable={false} testID="snakes-board-viewport" style={!wide && { width: '100%', maxWidth: BOARD_WIDTH + 4, alignSelf: 'center' }}>
    <ScrollView ref={horizontalRef} horizontal onLayout={event => {
      visibleWidth.current = Math.min(BOARD_WIDTH, event.nativeEvent.layout.width);
      follow(squareCenter(positions?.[game?.current ?? 0] ?? 0, boardFinish), false);
    }} style={[s.viewport, { height: boardHeight + 4 }]} nestedScrollEnabled><ScrollView ref={boardRef} style={{height:boardHeight,width:BOARD_WIDTH}} nestedScrollEnabled onContentSizeChange={()=>follow(squareCenter(0, boardFinish), false)}>
      <View style={{width:BOARD_WIDTH,height:board.finish/10*CELL+START_HEIGHT,backgroundColor:'#FFE900'}}>
        <BoardArt board={board}/>
        {hard && snakes.map(jump => <MovingHead key={jump.from} origin={jump.from} square={snakeHead(jump, headStep)} finish={board.finish} animate={game !== undefined}/>)}
        <BoardLabels size={board.finish} links={activeLinks} incomingHeads={incomingHeads}/>
        {landingPosition && <View ref={landingRef} collapsable={false} pointerEvents="none" testID="snakes-landing-square"
          accessibilityLabel={`Landing square ${landing}`}
          style={[s.cell, s.landing, { left: landingPosition[0] * CELL, top: landingPosition[1] * CELL }]} />}
        <View style={[s.startStrip, { top: board.finish / 10 * CELL }]}><Text style={s.startLabel}>Start</Text></View>
        {game && positions && <Pieces names={game.names} positions={positions} finish={boardFinish} motion={frame?.motion}
          manual={landing === undefined ? undefined : {
            seat: game.current, held, dragged: dragged !== undefined, onContact: setHeld, onMove: confirmMove,
            onDrag: point => dragToken(game.current, point, landing), onDrop: point => void releaseToken(game.current, point),
          }} />}
      </View>
    </ScrollView></ScrollView>
  </View>;
  return <SafeAreaView style={s.page} edges={['left', 'right', 'bottom']}><Stack.Screen options={{title:'Snakes & Ladders'}}/>
    <DiceTray toss={frame?.toss} face={frame?.face ?? game?.die}>
    <PlayColumns key={game ? 'match' : 'setup'} board={wide ? boardViewport : undefined} contentStyle={game && !wide ? s.match : s.content}>
    {!game ? <>
      <Text style={s.title}>साँप र सिँढी</Text><Text style={s.title}>Snakes & Ladders</Text>
      <Text style={s.copy}>Choose the board length and level. Tap a level again for a fresh layout.</Text>
      <View style={s.options}>
        {button(`Solo${solo ? ' ✓' : ''}`, () => setSolo(true))}
        {button(`Local players${solo ? '' : ' ✓'}`, () => setSolo(false))}
      </View>
      <View style={s.options}>{FINISHES.map(n=><View key={n}>{button(`${n}${preview.finish===n?' ✓':''}`,()=>setPreview(generateBoard(n, preview.level)))}</View>)}</View>
      <View style={s.options}>
        {LEVELS.map(level => <Pressable key={level} accessibilityRole="button"
          accessibilityState={{ selected: preview.level === level }}
          style={[s.button, preview.level === level && s.selected]}
          onPress={() => setPreview(generateBoard(preview.finish, level))}>
          <Text style={s.buttonText}>{levelNames[level]}{preview.level === level ? ' ✓' : ''}</Text>
        </Pressable>)}
      </View>
      <View style={s.options}>{[2, 3, 4].map(n => {
        const label = solo ? `${n - 1} computer${n === 2 ? '' : 's'}` : `${n} players`;
        return <View key={n}>{button(`${label}${count === n ? ' ✓' : ''}`, () => setCount(n))}</View>;
      })}</View>
      {!solo && names.slice(0,count).map((name,i)=><TextInput key={i} accessibilityLabel={`Player ${i+1} name`} style={s.input} value={name} onChangeText={text=>setNames(old=>old.map((n,j)=>i===j?text:n))}/>)}
      {button(`Finish: ${exact?'exact roll':'reach or pass'} · switch`,()=>setExact(!exact))}
      {button(`Auto-move: ${autoMove ? 'on' : 'off'}`, toggleAutoMove)}
      {button('Play this board', startGame)}
    </> : <>
      {!wide && boardViewport}
      {game.winner === undefined && <>
        <View style={s.players}>
          {game.names.map((name, seat) => {
            const active = seat === game.current;
            return <View key={seat} accessible accessibilityLabel={`${name}, square ${positions?.[seat]}${active ? ', current turn' : ''}`}
              style={[s.seat, active && s.activeSeat]}>
              <TableSeatAvatar seat={seat} active={active} compact />
              <Text numberOfLines={1} style={s.seatName}>{active ? '▶ ' : ''}{name}</Text>
            </View>;
          })}
        </View>
        <DiceCup enabled={!computerTurn && !confirm && !playing}
          face={frame?.toss ? game.die : frame?.face ?? game.die} rolling={!!frame?.toss || !!frame?.rolling}
          onRoll={launch => roll(game, !autoMove, launch)} />
        {!computerTurn && !confirm && <View style={s.options}>
          {landing !== undefined && button(`Move to square ${landing}`, confirmMove)}
          {button(`Auto-move: ${autoMove ? 'on' : 'off'}`, toggleAutoMove, playing && landing === undefined)}
        </View>}
      </>}
    </>}
    <Text style={s.copy}>{levelNames[board.level]} · {board.finish.toLocaleString()} squares · {board.jumps.length - snakes.length} ladders · {snakes.length} snakes</Text>
    <View style={s.legend}>
      <View style={s.legendItem}><SnakeFace/><Text style={s.legendText}>Head</Text></View>
      <Text style={s.legendText}>▼ Tail</Text>
      <Text style={s.ladderText}>↑ Ladder start</Text>
      <Text style={s.ladderText}>◆ Ladder top</Text>
    </View>
    <View style={s.options}>{button('Start ↓',()=>jumpTo(0),playing)}{button('Finish ↑',()=>jumpTo(board.finish),playing)}{game && positions && button('Current player',()=>jumpTo(positions[game.current]),playing && landing === undefined)}</View>
    {!wide && !game && boardViewport}
    {hard && <Text style={s.copy}>Before each roll, snake heads move one square. Tokens on a head or its next square (⚠) get bitten. If it’s your turn, roll from the tail.</Text>}
    {game?.winner === undefined && standings}
    {button(showLinks?'Hide snakes & ladders list':'Show snakes & ladders list',()=>setShowLinks(!showLinks))}
    {showLinks && <Text style={s.copy}>{Array.from(activeLinks, ([from, jump]) => {
      if (jump.to > from) return `Ladder ${from} → ${jump.to}`;
      const next = hard ? ` · next head ${snakeHead(jump, nextHeadStep(headStep))}` : '';
      return `Snake ${from} → ${jump.to}${next}`;
    }).join('\n')}</Text>}
    {game && (game.winner!==undefined ? null : confirm ? <>{button('Confirm end game', returnToSetup)}{button('Keep playing',()=>setConfirm(false))}</> : button('End game',()=>setConfirm(true),playing))}
  </PlayColumns>
    </DiceTray>
    <View ref={sceneRef} collapsable={false} pointerEvents="none" style={s.dragLayer}>
      {dragged !== undefined && landing !== undefined && <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        testID="snakes-drag-preview" style={[s.dragToken, { transform: dragPosition.getTranslateTransform() }]}>
        <TokenFace seat={dragged} glowing />
      </Animated.View>}
    </View>
    {game?.winner !== undefined && <TableResult surface="board" winnerSeat={game.winner}>
      <ResultPanel title={solo && game.winner === 0 ? 'You win!' : `${game.names[game.winner]} wins!`}
        detail={game.message} score={`Square ${board.finish.toLocaleString()} reached`} />
      <ResultDetails label="Final player positions">{standings}</ResultDetails>
      {button('New random game', returnToSetup)}
    </TableResult>}
  </SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#FFF8DE'},match:{padding:8,gap:8},content:{padding:16,gap:12},title:{fontSize:25,fontWeight:'900',color:'#22205A'},copy:{fontSize:14,lineHeight:21,color:'#304437'},button:{minHeight:48,padding:12,alignItems:'center',justifyContent:'center',backgroundColor:'#E9BB42',borderRadius:12},buttonText:{fontWeight:'800',color:'#22205A'},selected:{backgroundColor:'#F7D56D',borderWidth:2,borderColor:'#22205A'},input:{minHeight:48,borderWidth:1,borderColor:'#8B7950',padding:12,borderRadius:10},options:{flexDirection:'row',flexWrap:'wrap',gap:8},viewport:{flexGrow:0,borderWidth:2,borderColor:'#9B7D2B',borderRadius:8},cell:{position:'absolute',width:CELL,height:CELL,padding:2},printedCell:{borderRightWidth:1,borderBottomWidth:1,borderColor:'#BD943B66'},number:{fontSize:13,fontWeight:'800',color:'#202719',alignSelf:'flex-start',backgroundColor:'#FFF8C9'},link:{fontSize:12,fontWeight:'800',color:'#22205A',alignSelf:'flex-end',backgroundColor:'#FFF8C9'},head:{position:'absolute',left:-11,top:-9},
neck:{position:'absolute',borderRadius:6,backgroundColor:'#458654'},
landing:{borderWidth:3,borderColor:'#174B71',backgroundColor:'#64BDF04A',borderRadius:7},
dragLayer:{...StyleSheet.absoluteFill,zIndex:4}, dragToken:{position:'absolute',top:0,left:0},
snakeFace:{width:22,height:18,borderRadius:8,borderWidth:2,borderColor:'#453BAB',backgroundColor:'#3D7A4B',flexDirection:'row',alignItems:'center',justifyContent:'space-evenly'},
eye:{width:5,height:5,borderWidth:1,borderColor:'#142C23',borderRadius:3,backgroundColor:'#FFFBE6'},
endpoint:{position:'absolute',width:18,height:18,borderRadius:4,backgroundColor:'#205E87',borderColor:'#FFF9DE',borderWidth:1,alignItems:'center',justifyContent:'center'},
endpointText:{color:'#FFF9DE',fontSize:13,fontWeight:'900',lineHeight:14},
tail:{backgroundColor:'#453BAB'},
legend:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:10,padding:8,backgroundColor:'#FFF9E5',borderRadius:8},
legendItem:{flexDirection:'row',alignItems:'center',gap:4},
legendText:{color:'#453BAB',fontSize:12,fontWeight:'800'},
ladderText:{color:'#205E87',fontSize:12,fontWeight:'800'},warningCell:{borderWidth:1,borderColor:'#B54730'},warning:{color:'#85321D'},startStrip:{position:'absolute',left:0,right:0,height:START_HEIGHT,backgroundColor:'#F8E8A1',justifyContent:'center',paddingLeft:54},startLabel:{fontSize:14,fontWeight:'800',color:'#22205A'},disabled:{opacity:.55},player:{flexDirection:'row',justifyContent:'space-between',padding:10,backgroundColor:'#FFF'},
players: { flexDirection: 'row', gap: 5 },
seat: { flex: 1, minWidth: 0, alignItems: 'center', padding: 3, borderWidth: 2, borderColor: 'transparent', borderRadius: 12, backgroundColor: '#39355c' },
activeSeat: { borderColor: '#ffbc25', backgroundColor: '#5740a1' },
seatName: { maxWidth: '100%', fontSize: 13, fontWeight: '800', color: '#fff' },
});
