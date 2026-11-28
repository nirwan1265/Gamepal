import { Stack, useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FINISHES, LEVELS, cellPosition, createGame, generateBoard, nextHeadStep, snakeHead, takeTurn, type Board, type Finish, type Game, type Jump, type Level } from '@/src/games/snakes/engine';

const CELL=48,WIDTH=CELL*10;
const COMPUTER_TURN_DELAY_MS = 650;
const colors=['#AC2424','#174DB4','#166635','#683597'];
const levelNames: Record<Level, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

function Connection({jump,finish,moving}:{jump:Jump;finish:number;moving:boolean}) {
  const [ax,ay]=cellPosition(jump.from,finish),[bx,by]=cellPosition(jump.to,finish);
  const x1=(ax+.5)*CELL,y1=(ay+.65)*CELL,x2=(bx+.5)*CELL,y2=(by+.65)*CELL;
  const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
  const ladder=jump.to>jump.from;
  const line=(x:number,y:number,w:number,h:number,color:string,rotation:number,key:string)=><View key={key} style={{position:'absolute',left:x-w/2,top:y-h/2,width:w,height:h,backgroundColor:color,borderRadius:ladder?0:8,transform:[{rotate:`${rotation}rad`}]}}/>;
  const parts=[];
  if(ladder) {
    for(const sign of [-1,1]) parts.push(line((x1+x2)/2-sign*Math.sin(angle)*7,(y1+y2)/2+sign*Math.cos(angle)*7,length,2,'#216FA1',angle,`rail${sign}`));
    for(let d=0;d<=length;d+=13) parts.push(line(x1+dx*d/length,y1+dy*d/length,16,2,'#216FA1',angle+Math.PI/2,`rung${d}`));
  } else {
    const steps=Math.ceil(length/7);
    for(let i=0;i<=steps;i++) {const t=i/steps,wave=Math.sin(t*Math.PI*4)*10*Math.sin(t*Math.PI);parts.push(line(x1+dx*t-Math.sin(angle)*wave,y1+dy*t+Math.cos(angle)*wave,11,11,i%3===0?'#245B2C':'#438944',0,`body${i}`));}
    if (!moving) parts.push(<Text key="head" style={{position:'absolute',left:x1-9,top:y1-12,fontSize:18}}>🐍</Text>);
  }
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>{parts}</View>;
}

const BoardArt = memo(function BoardArt({ board }: { board: Board }) {
  return <>
    {Array.from({ length: board.finish }, (_, i) => {
      const [x, y] = cellPosition(i + 1, board.finish);
      return <View key={i} style={[s.cell, {
        left: x * CELL, top: y * CELL, backgroundColor: (x + y) % 2 === 0 ? '#FFF59A' : '#FFD938',
      }]}/>;
    })}
    {board.jumps.map(jump => <Connection key={jump.from} jump={jump} finish={board.finish} moving={board.level === 'hard'}/>)}
  </>;
});

const MovingHead = memo(function MovingHead({ square, finish, animate }: {
  square: number;
  finish: Finish;
  animate: boolean;
}) {
  const [col, row] = cellPosition(square, finish);
  const x = (col + 0.5) * CELL;
  const y = (row + 0.65) * CELL;
  const [position] = useState(() => new Animated.ValueXY({ x, y }));
  useEffect(() => {
    if (!animate) {
      position.setValue({ x, y });
      return;
    }
    const animation = Animated.timing(position, {
      toValue: { x, y },
      duration: 380,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [animate, position, x, y]);
  return <Animated.Text pointerEvents="none" style={[s.head, {
    transform: position.getTranslateTransform(),
  }]}>🐍</Animated.Text>;
});

export default function SnakesScreen() {
  const [count,setCount]=useState(2),[exact,setExact]=useState(true);
  const [solo, setSolo] = useState(true);
  const [names,setNames]=useState(['Player 1','Player 2','Player 3','Player 4']);
  const [preview,setPreview]=useState(()=>generateBoard(100));
  const [game,setGame]=useState<Game>();const [showLinks,setShowLinks]=useState(false),[confirm,setConfirm]=useState(false);
  const boardRef=useRef<ComponentRef<typeof ScrollView>>(null);
  const board=game?.board ?? preview;
  const boardFinish = board.finish;
  const headStep = game?.headStep ?? 0;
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
  const computerTurn = solo && game !== undefined && game.current !== 0 && game.winner === undefined;
  const jumpTo = useCallback((square: number) => {
    const [, row] = cellPosition(Math.max(1, square), boardFinish);
    boardRef.current?.scrollTo({ y: Math.max(0, row * CELL - 180), animated: true });
  }, [boardFinish]);
  const roll = useCallback((turn: Game) => {
    const next = takeTurn(turn, 1 + Math.floor(Math.random() * 6));
    setGame(current => current === turn ? next : current);
  }, []);

  useFocusEffect(useCallback(() => {
    if (!game || !computerTurn || confirm) return;
    const timer = setTimeout(() => roll(game), COMPUTER_TURN_DELAY_MS);
    return () => clearTimeout(timer);
  }, [game, computerTurn, confirm, roll]));

  useEffect(() => {
    if (game?.lastPlayer !== undefined) jumpTo(game.positions[game.lastPlayer]);
  }, [game, jumpTo]);

  function startGame() {
    const seats = solo
      ? ['You', ...Array.from({ length: count - 1 }, (_, i) => `Computer ${i + 1}`)]
      : names.slice(0, count);
    setGame(createGame(seats, preview, exact));
    setConfirm(false);
    jumpTo(1);
  }

  function returnToSetup() {
    setGame(undefined);
    setConfirm(false);
    setPreview(generateBoard(board.finish, board.level));
  }

  function button(label:string,fn:()=>void) {return <Pressable accessibilityRole="button" onPress={fn} style={s.button}><Text style={s.buttonText}>{label}</Text></Pressable>;}
  return <SafeAreaView style={s.page}><Stack.Screen options={{title:'Snakes & Ladders'}}/><ScrollView contentContainerStyle={s.content}>
    <Text style={s.title}>साँप र सिँढी</Text><Text style={s.title}>Snakes & Ladders</Text>
    {!game ? <>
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
      {button('Play this board', startGame)}
    </> : <>
      <Text style={s.title}>{game.winner !== undefined
        ? solo && game.winner === 0 ? 'You win!' : `${game.names[game.winner]} wins!`
        : solo && game.current === 0 ? 'Your turn' : `${game.names[game.current]}'s turn`}</Text>
      <Text accessibilityLiveRegion="polite" style={s.notice}>{solo && game.lastPlayer === undefined ? 'Everyone starts before square 1.' : game.message}</Text>
      {game.winner === undefined && !confirm && (computerTurn
        ? <Text style={s.copy}>Rolling automatically…</Text>
        : button(`Roll dice${game.die ? ` · last roll ${game.die}` : ''}`, () => roll(game)))}
      {game.names.map((name,i)=><View key={i} style={s.player}><Text style={{color:colors[i],fontWeight:'800'}}>P{i+1} · {name}</Text><Text>{game.positions[i]===0?'Start':`${game.positions[i]} / ${board.finish}`}</Text></View>)}
    </>}
    <Text style={s.copy}>{levelNames[board.level]} · {board.finish.toLocaleString()} squares · {board.jumps.length - snakes.length} ladders · {snakes.length} snakes</Text>
    {hard && <Text style={s.copy}>Before each roll, snake heads move one square. Tokens on a head or its next square (⚠) get bitten. If it’s your turn, roll from the tail.</Text>}
    <View style={s.options}>{button('Start ↓',()=>jumpTo(1))}{button('Finish ↑',()=>jumpTo(board.finish))}{game && button('Current player',()=>jumpTo(game.positions[game.current]))}</View>
    <Text style={s.copy}>Scroll the board vertically and sideways. Blue ladders climb; green snakes slide. Labels show every destination.</Text>
    <ScrollView horizontal style={s.viewport} nestedScrollEnabled><ScrollView ref={boardRef} style={{height:440,width:WIDTH}} nestedScrollEnabled onContentSizeChange={()=>jumpTo(1)}>
      <View style={{width:WIDTH,height:board.finish/10*CELL,backgroundColor:'#FFE900'}}>
        <BoardArt board={board}/>
        {hard && snakes.map(jump => <MovingHead key={jump.from} square={snakeHead(jump, headStep)} finish={board.finish} animate={game !== undefined}/>)}
        {Array.from({length:board.finish},(_,i)=>{const n=i+1,[x,y]=cellPosition(n,board.finish),link=activeLinks.get(n),tokens=game?.positions.flatMap((p,i)=>p===n?[i]:[])??[];return <View pointerEvents="none" key={n} style={[s.cell,incomingHeads.has(n) && s.warningCell,{left:x*CELL,top:y*CELL}]}>
          <Text style={s.number}>{n===board.finish?'🏁 ':''}{n}</Text>
          {link && <Text style={s.link}>{link.to>n?'↑':'↓'}{link.to}</Text>}
          {incomingHeads.has(n) && <Text style={[s.link, s.warning]} accessibilityLabel="Snake head moves here before the next roll">⚠</Text>}
          {!!tokens.length && <Text style={s.tokens}>{tokens.map(t=>`P${t+1}`).join(' ')}</Text>}
        </View>;})}
      </View>
    </ScrollView></ScrollView>
    {button(showLinks?'Hide snakes & ladders list':'Show snakes & ladders list',()=>setShowLinks(!showLinks))}
    {showLinks && <Text style={s.copy}>{Array.from(activeLinks, ([from, jump]) => {
      if (jump.to > from) return `Ladder ${from} → ${jump.to}`;
      const next = hard ? ` · next head ${snakeHead(jump, nextHeadStep(headStep))}` : '';
      return `Snake ${from} → ${jump.to}${next}`;
    }).join('\n')}</Text>}
    {game && (game.winner!==undefined ? button('New random game', returnToSetup) : confirm ? <>{button('Confirm end game', returnToSetup)}{button('Keep playing',()=>setConfirm(false))}</> : button('End game',()=>setConfirm(true)))}
  </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#FFF8DE'},content:{padding:16,gap:12},title:{fontSize:25,fontWeight:'900',color:'#173B29'},copy:{fontSize:14,lineHeight:21,color:'#304437'},button:{minHeight:48,padding:12,alignItems:'center',justifyContent:'center',backgroundColor:'#E9BB42',borderRadius:12},buttonText:{fontWeight:'800',color:'#173B29'},selected:{backgroundColor:'#F7D56D',borderWidth:2,borderColor:'#173B29'},input:{minHeight:48,borderWidth:1,borderColor:'#8B7950',padding:12,borderRadius:10},options:{flexDirection:'row',flexWrap:'wrap',gap:8},viewport:{height:444,flexGrow:0,borderWidth:2,borderColor:'#AC8D23'},cell:{position:'absolute',width:CELL,height:CELL,padding:2},number:{fontSize:11,fontWeight:'800',color:'#202719',alignSelf:'flex-start',backgroundColor:'#FFF8C9'},link:{fontSize:10,fontWeight:'800',color:'#173B29',alignSelf:'flex-end',backgroundColor:'#FFF8C9'},head:{position:'absolute',left:-9,top:-12,fontSize:18},warningCell:{borderWidth:1,borderColor:'#B54730'},warning:{color:'#85321D'},tokens:{fontSize:11,fontWeight:'900',backgroundColor:'#FFF',color:'#16263B',borderWidth:1,borderColor:'#17261F',borderRadius:5,textAlign:'center'},player:{flexDirection:'row',justifyContent:'space-between',padding:10,backgroundColor:'#FFF'},notice:{fontSize:16,lineHeight:23,fontWeight:'700',color:'#173B29'}});
