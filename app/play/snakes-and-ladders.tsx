import { useLoungeCount } from '@/src/lounge/useLoungeMatch';
import { useComputerTimer } from '@/src/hooks/matchClock';
import { useAvatars } from '@/src/components/AvatarProfile';
import { useWallet } from '@/src/arcade/WalletProvider';
import { nameBadge, playerHighlight } from '@/src/components/playerHighlight';
import { COLORS } from '@/src/games/ludo/engine';
import { GameSetup, SetupChoice, SetupPlayers, SetupDifficulty, SetupOptions, setupStyles } from '@/src/components/GameSetup';
import { BoardArt, SnakeFace, themes, snakeColor, type Theme } from '@/src/components/snakes/BoardArt';
import { pieces } from '@/src/components/ludo/LudoStyles';
import { useGameMenu } from '@/src/components/useGameMenu';
import { useCompletedGame } from '@/src/arcade/ProgressProvider';
import { TableResult } from '@/src/components/TableResult';
import { useWidePlay } from '@/src/components/PlayColumns';
import { ResultDetails, ResultPanel } from '@/src/components/GamePanels';
import { useInitialSolo } from '@/src/hooks/useInitialSolo';
import { Stack, useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, Image, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FINISHES, cellPosition, createGame, boardFor, nextHeadStep, snakeHead, type Finish, type Game, type Level } from '@/src/games/snakes/engine';
import { BOARD_WIDTH, CELL, HEAD_MOVE_MS, START_HEIGHT, squareCenter, type Point } from '@/src/games/snakes/paths';
import { DiceTray, DiceCup } from '@/src/components/dice/DiceTray';
import { TableSeatAvatar } from '@/src/components/TableSeatAvatar';
import type { CardDragPoint } from '@/src/components/CardDragGesture';
import { measureAnchor } from '@/src/components/CardTransfer';
import { Pieces, playerColors, TokenFace, TOKEN_SIZE, PieceStyle } from '@/src/components/snakes/TurnGraphics';
import { useTurnPlayback } from '@/src/components/snakes/useTurnPlayback';
import { useTableDrag } from '@/src/components/useTableDrag';
import { contains } from '@/src/games/handLayout';

const COMPUTER_TURN_DELAY_MS = 300;

const MovingHead = memo(function MovingHead({ square, origin, finish, color, animate }: {
  square: number;
  origin: number;
  finish: Finish;
  animate: boolean;
  color: string;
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
    <Animated.View style={[s.neck, { backgroundColor: color,
      left: -CELL / 2, top: baseY - 4.5, width: CELL, height: 9,
      transform: [{ translateX: Animated.multiply(Animated.add(position.x, baseX), 0.5) }, { scaleX: stretch(position.x, baseX) }],
    }]} />
    <Animated.View style={[s.neck, { backgroundColor: color,
      left: baseX - 4.5, top: -CELL / 2, width: 9, height: CELL,
      transform: [{ translateY: Animated.multiply(Animated.add(position.y, baseY), 0.5) }, { scaleY: stretch(position.y, baseY) }],
    }]} />
    <Animated.View style={[s.head, { transform: position.getTranslateTransform() }]}><SnakeFace color={color} /></Animated.View>
  </View>;
});

export default function SnakesScreen() {
  const { avatarForSeat } = useAvatars();
  const [count,setCount]=useState(useLoungeCount(2, 4)),[exact,setExact]=useState(true);
  const [autoMove, setAutoMove] = useState(false);
  const [held, setHeld] = useState(false);
  const initialSolo = useInitialSolo();
  const [solo, setSolo] = useState(initialSolo);
  const [names,setNames]=useState(['Player 1','Player 2','Player 3','Player 4']);
  const [finish, setFinish] = useState<Finish>(100);
  const [level, setLevel] = useState<Level>('medium');
  const [expanded, setExpanded] = useState(false);
  const {gear} = useWallet();
  const [themeOverride, setTheme] = useState<Theme>();
  const theme = themeOverride ?? gear.snakes;
  const [piece, setPiece] = useState<keyof typeof pieces>('Pawn');
  const [game,setGame]=useState<Game>();
  const menu = useGameMenu(!!game);
  const boardRef=useRef<ComponentRef<typeof ScrollView>>(null);
  const sceneRef = useRef<ComponentRef<typeof View>>(null);
  const viewportRef = useRef<ComponentRef<typeof View>>(null);
  const landingRef = useRef<ComponentRef<typeof View>>(null);
  const dragPan = useRef<object | undefined>(undefined);
  const { wide, availableWidth, short } = useWidePlay();
  const [area, setArea] = useState({ width: 320, height: 320 });
  const board = useMemo(() => boardFor(finish, level), [finish, level]);
  const boardFinish = board.finish;
  const fullHeight = board.finish / 10 * CELL + START_HEIGHT;
  const scale = Math.min(area.width / BOARD_WIDTH, board.finish === 100 ? Math.max(.56,area.height / fullHeight) : 1.35, 1.35);
  const compactSeat = availableWidth < (wide ? 780 : 350);
  const boardHeight = Math.min(area.height, fullHeight * scale);
  const follow = useCallback(([, y]: Point, animated = true) => {
    boardRef.current?.scrollTo({ y: Math.max(0, y * scale - boardHeight / 2), animated });
  }, [scale, boardHeight]);
  const currentFollow = useRef(follow);
  currentFollow.current = follow;
  // A resize must not restart a turn that is waiting for a manual drop.
  const followMotion = useCallback((point: Point) => currentFollow.current(point), []);
  const jumpTo = (square: number) => follow(squareCenter(square, boardFinish));
  const onSettled = useCallback((before: Game, after: Game) => {
    setGame(current => current === before ? after : current);
  }, []);
  const { frame, playing, roll, moveToken } = useTurnPlayback(onSettled, followMotion);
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
  useEffect(() => {
    if (!game || (playing && landing === undefined)) return;
    // The manual move button changes the viewport height. Recenter after layout
    // so the token stays reachable even on the bottom row of a long board.
    const square = positions?.[game.current] ?? game.positions[game.current];
    follow(squareCenter(square, boardFinish), landing === undefined && game.lastPlayer !== undefined);
  }, [game, boardFinish, playing, landing, positions, follow]);
  useCompletedGame('snakes-and-ladders', solo, game?.winner === undefined ? undefined : { won: game.winner === 0 });
  const computerTurn = solo && game !== undefined && game.current !== 0 && game.winner === undefined;
  const computerTimer = useComputerTimer(Boolean(computerTurn) && !menu.paused);
  useFocusEffect(useCallback(() => {
    if (!game || !computerTurn || playing || menu.paused) return;
    const timer = computerTimer(() => roll(game), COMPUTER_TURN_DELAY_MS);
    return () => clearTimeout(timer);
  }, [game, computerTurn, playing, menu.paused, roll]));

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
      ? ['You', ...Array.from({ length: count - 1 }, (_, i) => avatarForSeat(i + 1).label)]
      : names.slice(0, count);
    setGame(createGame(seats, board, exact));
    setExpanded(false);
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
  const boardViewport = game && <View style={s.area} onLayout={({nativeEvent:{layout}}) =>
    setArea({width:layout.width,height:layout.height})}>
    <View ref={viewportRef} collapsable={false} testID="snakes-board-viewport"
      style={[s.viewport,{width:BOARD_WIDTH*scale,height:boardHeight}]}>
      <ScrollView ref={boardRef} scrollEnabled={!held && dragged === undefined} bounces={false}
        onContentSizeChange={()=>follow(squareCenter(game.positions[game.current], boardFinish), false)}>
        <View style={{height:fullHeight*scale,overflow:'hidden'}}>
          <View style={{width:BOARD_WIDTH,height:fullHeight,transformOrigin:'top left', transform:[{scale}]}}>
            <BoardArt board={board} theme={theme}/>
            {board.jumps.map((jump,index) => jump.to < jump.from && <MovingHead key={jump.from}
              origin={jump.from} square={snakeHead(jump, headStep)} finish={board.finish} animate={hard} color={snakeColor(index)}/>)}
            {hard && board.jumps.map(jump => {
              if (jump.from < jump.to) return null;
              const [col,row] = cellPosition(snakeHead(jump,nextHeadStep(headStep)),boardFinish);
              return <View key={jump.from} accessibilityLabel="Next snake head" pointerEvents="none"
                style={[s.cell,s.warning,{left:col*CELL,top:row*CELL}]} />;
            })}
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
        </View>
      </ScrollView>
    </View>
  </View>;
  if (!game) return <GameSetup title="Snakes &amp; Ladders" solo={solo} setSolo={setSolo}
    start="Play this board" onStart={startGame}>
    <SetupPlayers solo={solo} count={count} max={4} onChange={setCount} names={names} setNames={setNames} />
    <Text style={setupStyles.heading}>Board length</Text>
    <Pressable accessibilityRole="button" accessibilityState={{expanded}} onPress={()=>setExpanded(!expanded)}
      style={setupStyles.dropdown}><Text style={setupStyles.choiceText}>{finish} squares</Text><Text style={setupStyles.choiceText}>{expanded?'▲':'▼'}</Text></Pressable>
    {expanded && <View style={setupStyles.row}>{FINISHES.map(n=><SetupChoice key={n} label={String(n)} selected={finish===n}
      onPress={()=>{setFinish(n);setExpanded(false);}} />)}</View>}
    <SetupDifficulty value={level} onChange={setLevel} />
    <SetupOptions title="Board theme" options={Object.keys(themes) as Theme[]} value={theme} onChange={setTheme}
      sample={t=><View style={s.swatch}>{themes[t].tiles.map(color=><View key={color} style={{flex:1,backgroundColor:color}}/>)}</View>} />
    <SetupOptions title="Pieces" options={Object.keys(pieces) as (keyof typeof pieces)[]} value={piece} onChange={setPiece}
      sample={p=>pieces[p]?<Image source={pieces[p][0]} style={{width:32,height:38}} resizeMode="contain"/>:<View style={s.disc}/>} />
    <View style={setupStyles.row}>
      <SetupChoice label="Exact finish" selected={exact} onPress={()=>setExact(!exact)} />
      <SetupChoice label="Auto-move" selected={autoMove} onPress={toggleAutoMove} />
    </View>
  </GameSetup>;

  return <SafeAreaView style={s.page} edges={['left','right','bottom']}><PieceStyle.Provider value={piece}>
    <Stack.Screen options={{title:'Snakes & Ladders'}}/>
    {menu.dialog(button(`Auto-move: ${autoMove?'on':'off'}`,toggleAutoMove,playing && landing===undefined))}
    <DiceTray toss={frame?.toss} face={frame?.face ?? game.die}>
      <View style={[s.arena,wide && s.wide]}>
        {boardViewport}
        <View style={[s.dock,wide && s.side,short && {gap:2}]}>
          <View style={s.players}>
            {game.names.map((name,i)=>{
              const active = game.current===i;
              const square = positions?.[i] ?? game.positions[i];
              return <Pressable key={i} accessibilityRole="button" disabled={playing}
                accessibilityLabel={`${name}, ${COLORS[i]}, square ${square}${active?', current turn':''}`}
                onPress={()=>jumpTo(square)} style={[s.seat,short && {padding:0},active && s.active]}>
                <TableSeatAvatar compact active={active} seat={i}/>
                <View style={{flex:1,minWidth:0,alignItems:'flex-start'}}>
                  <Text numberOfLines={1} style={[s.name, nameBadge, playerHighlight[COLORS[i]]]}>{compactSeat && solo && i ? 'CPU '+i : name}</Text>
                  <Text numberOfLines={1} style={s.score}>{active?'Turn · ':''}{compactSeat ? square : square || 'Start'}</Text>
                </View>
                {!compactSeat && <TokenFace seat={i}/>}
              </Pressable>;
            })}
          </View>
          <DiceCup enabled={!computerTurn && !menu.paused && !playing && game.winner===undefined}
            face={frame?.toss ? game.die : frame?.face ?? game.die} rolling={!!frame?.toss || !!frame?.rolling}
            onRoll={launch => roll(game, !autoMove, launch)} />
        </View>
      </View>
    </DiceTray>
    <View ref={sceneRef} collapsable={false} pointerEvents="none" style={s.dragLayer}>
      {dragged !== undefined && landing !== undefined && <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        testID="snakes-drag-preview" style={[s.dragToken, { transform: dragPosition.getTranslateTransform() }]}>
        <TokenFace seat={dragged} glowing />
      </Animated.View>}
    </View>
    {game?.winner !== undefined && <TableResult leave={menu.leave} castWinner={solo} surface="board" winnerSeat={game.winner}>
      <ResultPanel title={solo && game.winner === 0 ? 'You win!' : `${game.names[game.winner]} wins!`}
        detail={game.message} score={`Square ${board.finish.toLocaleString()} reached`} />
      <ResultDetails label="Final player positions">{standings}</ResultDetails>
      {button('Play again', startGame)}
    </TableResult>}
  </PieceStyle.Provider></SafeAreaView>;
}
const s = StyleSheet.create({
  page:{flex:1,backgroundColor:'#171537'},
  swatch:{height:22,width:'72%',borderRadius:6,overflow:'hidden',flexDirection:'row'},
  disc:{width:29,height:29,marginVertical:4,borderRadius:16,backgroundColor:'#bf2935',borderWidth:2,borderColor:'white'},
  button:{minHeight:46,paddingHorizontal:12,alignItems:'center',justifyContent:'center',backgroundColor:'#ffbd3c',borderRadius:14},
  buttonText:{fontWeight:'900',color:'#241a50'},
  disabled:{opacity:.55},
  arena:{flex:1,padding:7,gap:8,alignSelf:'center',width:'100%',maxWidth:1050},
  wide:{flexDirection:'row'},
  area:{flex:1,minHeight:0,justifyContent:'center',alignItems:'center'},
  viewport:{borderRadius:10,overflow:'hidden',backgroundColor:'#332d65'},
  cell:{position:'absolute',width:CELL,height:CELL},
  head:{position:'absolute',left:-16,top:-15},
  neck:{position:'absolute',borderRadius:6,borderWidth:1,borderColor:'#211739'},
  landing:{borderWidth:4,borderColor:'#622fec',backgroundColor:'#fffcad77',borderRadius:7},
  warning:{borderWidth:2,borderColor:'#eb5539',borderStyle:'dashed'},
  dragLayer:{...StyleSheet.absoluteFill,zIndex:4}, dragToken:{position:'absolute',top:0,left:0},
  startStrip:{position:'absolute',left:0,right:0,height:START_HEIGHT,backgroundColor:'#332d65',justifyContent:'center',paddingLeft:178},
  startLabel:{fontWeight:'900',color:'#ffda75'},
  player:{flexDirection:'row',justifyContent:'space-between',padding:10,backgroundColor:'#FFF'},
  dock:{gap:7,justifyContent:'center',width:'100%',maxWidth:648,alignSelf:'center'},
  side:{width:'42%',minWidth:236,maxWidth:380},
  players:{flexDirection:'row',gap:5,flexWrap:'wrap'},
  seat:{flexBasis:'47%',flexGrow:1,alignItems:'center',flexDirection:'row',padding:3,gap:5,borderWidth:2,borderColor:'transparent',borderRadius:14,backgroundColor:'#332e66'},
  active:{borderColor:'#ffc349',backgroundColor:'#51449e'},
  name:{fontSize:13},
  score:{fontSize:12,fontWeight:'800',color:'#ffe09c'},
});
