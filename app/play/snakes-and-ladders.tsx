import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FINISHES, cellPosition, createGame, generateBoard, takeTurn, type Finish, type Game, type Jump } from '@/src/games/snakes/engine';

const CELL=48,WIDTH=CELL*10;
const COMPUTER_TURN_DELAY_MS = 650;
const colors=['#AC2424','#174DB4','#166635','#683597'];
function Connection({jump,finish}:{jump:Jump;finish:number}) {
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
    parts.push(<Text key="head" style={{position:'absolute',left:x1-9,top:y1-12,fontSize:18}}>🐍</Text>);
  }
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>{parts}</View>;
}
export default function SnakesScreen() {
  const [finish,setFinish]=useState<Finish>(100),[count,setCount]=useState(2),[exact,setExact]=useState(true);
  const [solo, setSolo] = useState(true);
  const [names,setNames]=useState(['Player 1','Player 2','Player 3','Player 4']);
  const [preview,setPreview]=useState(()=>generateBoard(100));
  const [game,setGame]=useState<Game>();const [showLinks,setShowLinks]=useState(false),[confirm,setConfirm]=useState(false);
  const boardRef=useRef<ComponentRef<typeof ScrollView>>(null);
  const board=game?.board ?? preview;
  const boardFinish = board.finish;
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

  function button(label:string,fn:()=>void) {return <Pressable accessibilityRole="button" onPress={fn} style={s.button}><Text style={s.buttonText}>{label}</Text></Pressable>;}
  return <SafeAreaView style={s.page}><Stack.Screen options={{title:'Snakes & Ladders'}}/><ScrollView contentContainerStyle={s.content}>
    <Text style={s.title}>साँप र सिँढी</Text><Text style={s.title}>Snakes & Ladders</Text>
    {!game ? <>
      <Text style={s.copy}>Choose your finish. Each new board has random snakes and ladders. One roll per turn, shared squares allowed, no six needed to start.</Text>
      <View style={s.options}>
        {button(`Solo${solo ? ' ✓' : ''}`, () => setSolo(true))}
        {button(`Local players${solo ? '' : ' ✓'}`, () => setSolo(false))}
      </View>
      <View style={s.options}>{FINISHES.map(n=><View key={n}>{button(`${n}${finish===n?' ✓':''}`,()=>{setFinish(n);setPreview(generateBoard(n));})}</View>)}</View>
      <View style={s.options}>{[2, 3, 4].map(n => {
        const label = solo ? `${n - 1} computer${n === 2 ? '' : 's'}` : `${n} players`;
        return <View key={n}>{button(`${label}${count === n ? ' ✓' : ''}`, () => setCount(n))}</View>;
      })}</View>
      {!solo && names.slice(0,count).map((name,i)=><TextInput key={i} accessibilityLabel={`Player ${i+1} name`} style={s.input} value={name} onChangeText={text=>setNames(old=>old.map((n,j)=>i===j?text:n))}/>)}
      {button(`Finish: ${exact?'exact roll':'reach or pass'} · switch`,()=>setExact(!exact))}
      {button('Randomize board',()=>setPreview(generateBoard(finish)))}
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
    <View style={s.options}>{button('Start ↓',()=>jumpTo(1))}{button('Finish ↑',()=>jumpTo(board.finish))}{game && button('Current player',()=>jumpTo(game.positions[game.current]))}</View>
    <Text style={s.copy}>Scroll the board vertically and sideways. Blue ladders climb; green snakes slide. Labels show every destination.</Text>
    <ScrollView horizontal style={s.viewport} nestedScrollEnabled><ScrollView ref={boardRef} style={{height:440,width:WIDTH}} nestedScrollEnabled onContentSizeChange={()=>jumpTo(1)}>
      <View style={{width:WIDTH,height:board.finish/10*CELL,backgroundColor:'#FFE900'}}>
        {Array.from({length:board.finish},(_,i)=>{const n=i+1,[x,y]=cellPosition(n,board.finish);return <View key={n} style={[s.cell,{left:x*CELL,top:y*CELL,backgroundColor:(x+y)%2===0?'#FFF59A':'#FFD938'}]}/>;})}
        {board.jumps.map(j=><Connection key={j.from} jump={j} finish={board.finish}/>)}
        {Array.from({length:board.finish},(_,i)=>{const n=i+1,[x,y]=cellPosition(n,board.finish),link=board.jumps.find(j=>j.from===n),tokens=game?.positions.flatMap((p,i)=>p===n?[i]:[])??[];return <View pointerEvents="none" key={n} style={[s.cell,{left:x*CELL,top:y*CELL}]}>
          <Text style={s.number}>{n===board.finish?'🏁 ':''}{n}</Text>
          {link && <Text style={s.link}>{link.to>n?'↑':'↓'}{link.to}</Text>}
          {!!tokens.length && <Text style={s.tokens}>{tokens.map(t=>`P${t+1}`).join(' ')}</Text>}
        </View>;})}
      </View>
    </ScrollView></ScrollView>
    {button(showLinks?'Hide snakes & ladders list':'Show snakes & ladders list',()=>setShowLinks(!showLinks))}
    {showLinks && <Text style={s.copy}>{board.jumps.map(j=>`${j.to>j.from?'Ladder':'Snake'} ${j.from} → ${j.to}`).join('\n')}</Text>}
    {game && (game.winner!==undefined ? button('New random game',()=>{setGame(undefined);setPreview(generateBoard(finish));}) : confirm ? <>{button('Confirm end game',()=>{setGame(undefined);setPreview(generateBoard(finish));setConfirm(false);})}{button('Keep playing',()=>setConfirm(false))}</> : button('End game',()=>setConfirm(true)))}
  </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#FFF8DE'},content:{padding:16,gap:12},title:{fontSize:25,fontWeight:'900',color:'#173B29'},copy:{fontSize:14,lineHeight:21,color:'#304437'},button:{minHeight:48,padding:12,alignItems:'center',justifyContent:'center',backgroundColor:'#E9BB42',borderRadius:12},buttonText:{fontWeight:'800',color:'#173B29'},input:{minHeight:48,borderWidth:1,borderColor:'#8B7950',padding:12,borderRadius:10},options:{flexDirection:'row',flexWrap:'wrap',gap:8},viewport:{height:444,flexGrow:0,borderWidth:2,borderColor:'#AC8D23'},cell:{position:'absolute',width:CELL,height:CELL,padding:2},number:{fontSize:11,fontWeight:'800',color:'#202719',alignSelf:'flex-start',backgroundColor:'#FFF8C9'},link:{fontSize:10,fontWeight:'800',color:'#173B29',alignSelf:'flex-end',backgroundColor:'#FFF8C9'},tokens:{fontSize:11,fontWeight:'900',backgroundColor:'#FFF',color:'#16263B',borderWidth:1,borderColor:'#17261F',borderRadius:5,textAlign:'center'},player:{flexDirection:'row',justifyContent:'space-between',padding:10,backgroundColor:'#FFF'},notice:{fontSize:16,lineHeight:23,fontWeight:'700',color:'#173B29'}});
