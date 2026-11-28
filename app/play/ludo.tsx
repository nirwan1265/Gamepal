import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, boardRules, createLudo, legalTokens, move, roll, square, type Ludo, type BoardSize } from '@/src/games/ludo/engine';
import { LudoBoard, LUDO_COLORS as colors } from '@/src/components/LudoBoard';
import { chooseToken, type Difficulty } from '@/src/games/ludo/computer';

export default function LudoScreen() {
  const [count,setCount]=useState(2);
  const [names,setNames]=useState(['Player 1','Player 2','Player 3','Player 4','Player 5','Player 6']);
  const [solo,setSolo]=useState(true);
  const [difficulty,setDifficulty]=useState<Difficulty>('medium');
  const [boardSize,setBoardSize]=useState<BoardSize>(4);
  const [error,setError]=useState('');
  const [game,setGame]=useState<Ludo>();
  const [confirmExit,setConfirmExit]=useState(false);
  const bot=Boolean(game && solo && game.current!==0 && game.winner===undefined);
  const {lane,finish,safe}=boardRules(game?.boardSize ?? boardSize);
  useFocusEffect(useCallback(()=>{
    if(!bot || !game || error || confirmExit) return;
    const timer=setTimeout(()=>{
      try { setGame(game.die ? move(game,chooseToken(game,difficulty)) : roll(game,1+Math.floor(Math.random()*6))); }
      catch(e) { setError(e instanceof Error ? e.message : 'Computer turn failed.'); }
    },650);
    return ()=>clearTimeout(timer);
  },[game,bot,difficulty,error,confirmExit]));
  const legal=game ? legalTokens(game):[];
  function button(label:string,action:()=>void,disabled=false) {return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={action} style={[s.button,disabled && s.disabled]}><Text style={s.buttonText}>{label}</Text></Pressable>;}
  return <SafeAreaView style={s.page}><Stack.Screen options={{title:'Ludo'}}/><ScrollView contentContainerStyle={s.content}>
    <Text style={s.title}>लुडो · Ludo</Text>
    {!game ? <>
      <Text style={s.copy}>Race all four tokens home. Six to enter; stars are safe. Exact roll to finish. Six, capture, or home earns another roll. Third consecutive six forfeits the turn. No blockades.</Text>
      <View style={s.actions}>{button(`Solo practice${solo ? ' ✓':''}`,()=>setSolo(true))}{button(`Local players${!solo ? ' ✓':''}`,()=>setSolo(false))}</View>
      {solo && <><View style={s.actions}>{(['easy','medium','hard'] as const).map(d=><View key={d} style={s.grow}>{button(`${d}${difficulty===d ? ' ✓':''}`,()=>setDifficulty(d))}</View>)}</View><Text style={s.copy}>Easy: random moves. Medium: progress and safety. Hard: captures, escape threats and safe squares. Dice are equally random at every level.</Text></>}
      <View style={s.actions}>{([4,6] as const).map(size=><View key={size} style={s.grow}>{button(`${size===4 ? 'Classic' : 'Six-arm'} board${boardSize===size ? ' ✓':''}`,()=>{setBoardSize(size);setCount(n=>Math.min(n,size));})}</View>)}</View>
      {boardSize===6 && <Text style={s.copy}>Gamepal six-arm variant · 78 track squares and 12 safe stars. Same movement rules, longer race.</Text>}
      <View style={[s.actions,{flexWrap:'wrap'}]}>{Array.from({length:boardSize-1},(_,i)=>i+2).map(n=><View key={n} style={s.grow}>{button(`${n} players${count===n ? ' ✓':''}`,()=>setCount(n))}</View>)}</View>
      {!solo && names.slice(0,count).map((name,i)=><TextInput key={i} accessibilityLabel={`Player ${i+1} name`} value={name} onChangeText={text=>setNames(old=>old.map((n,j)=>i===j ? text:n))} style={s.input}/>)}
      {button('Start game · random first player',()=>{setGame(createLudo(solo ? Array.from({length:count},(_,i)=>i===0 ? 'You' : `Computer ${i}`) : names.slice(0,count),Math.floor(Math.random()*count),boardSize));setConfirmExit(false);setError('');})}
    </> : <>
      <Text style={s.title}>{game.winner!==undefined ? `${game.players[game.winner].name} wins!` : `${game.players[game.current].name} · ${COLORS[game.players[game.current].color]}`}</Text>
      <LudoBoard game={game}/>
      <Text style={s.copy}>★ Safe squares · Tokens show colour initials and numbers. Stacked tokens show +count; all positions are listed below.</Text>
      <Text accessibilityLiveRegion="polite" style={s.notice}>{game.message}</Text>
      {bot && <Text accessibilityLiveRegion="polite" style={s.copy}>Computer thinking… {difficulty} · {game.die ? `Rolled ${game.die}` : 'Rolling next'}</Text>}
      {!!error && <><Text style={s.copy}>{error}</Text>{button('Retry computer turn',()=>setError(''))}</>}
      {game.winner===undefined && !bot && <>
        {button(game.die ? `Rolled ${game.die} · choose a token below` : 'Roll dice ⚄',()=>setGame(g=>g ? roll(g,1+Math.floor(Math.random()*6)):g),game.die!==undefined)}
        {game.players[game.current].tokens.map((p,i)=><View key={i}>{button(`Token ${i+1} · ${p===-1 ? 'Yard' : p===finish ? 'Home' : p>=lane ? `Home lane ${p-lane+1}/5` : `Track ${p+1}/${lane}`}${legal.includes(i) ? ' · Move':''}`,()=>setGame(g=>g ? move(g,i):g),!legal.includes(i))}</View>)}
      </>}
      {game.players.map(p=><View key={p.color} style={s.score}><Text style={{color:colors[p.color],fontWeight:'800'}}>{p.name} · {COLORS[p.color]}</Text><Text>{p.tokens.filter(t=>t===finish).length}/4 home</Text><Text>{p.tokens.map((t,i)=>`${i+1}: ${t===-1 ? 'yard' : t===finish ? 'home' : t>=lane ? `lane ${t-lane+1}` : `track ${t+1}${safe.has(square(p.color,t,game.boardSize)) ? ' ★ safe' : ''}`}`).join(' · ')}</Text></View>)}
      {game.winner!==undefined ? button('Play again',()=>setGame(undefined)) : confirmExit ? <>{button('Confirm end game',()=>{setGame(undefined);setConfirmExit(false);})}{button('Keep playing',()=>setConfirmExit(false))}</> : button('End game',()=>setConfirmExit(true))}
    </>}
  </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#F4ECDD'},content:{padding:16,gap:12,alignItems:'stretch'},title:{fontSize:25,fontWeight:'800',color:'#17261F'},copy:{fontSize:14,lineHeight:21,color:'#33443A'},input:{minHeight:48,padding:12,borderWidth:1,borderColor:'#88765C',borderRadius:10},button:{minHeight:48,justifyContent:'center',alignItems:'center',padding:12,borderRadius:12,backgroundColor:'#D5A94E'},buttonText:{fontWeight:'800',color:'#17261F'},disabled:{backgroundColor:'#DDD5C4'},actions:{flexDirection:'row',gap:8},grow:{flex:1},notice:{fontSize:16,fontWeight:'700',color:'#17261F',padding:12,backgroundColor:'#FFF8EA',borderRadius:10},score:{padding:12,gap:4,backgroundColor:'#FFF8EA',borderRadius:10}});
