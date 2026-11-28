import { Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SAFE, createLudo, legalTokens, move, roll, type Ludo } from '@/src/games/ludo/engine';
import { TRACK, position, rotate } from '@/src/games/ludo/board';

const colors=['#A52828','#186B3A','#8B6200','#205DAD'];
const pale=['#F8DADA','#DCEEE0','#FFF0BD','#DDE9FB'];
export default function LudoScreen() {
  const [count,setCount]=useState(2);
  const [names,setNames]=useState(['Player 1','Player 2','Player 3','Player 4']);
  const [game,setGame]=useState<Ludo>();
  const [confirmExit,setConfirmExit]=useState(false);
  const legal=game ? legalTokens(game):[];
  function button(label:string,action:()=>void,disabled=false) {return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={action} style={[s.button,disabled && s.disabled]}><Text style={s.buttonText}>{label}</Text></Pressable>;}
  return <SafeAreaView style={s.page}><Stack.Screen options={{title:'Ludo'}}/><ScrollView contentContainerStyle={s.content}>
    <Text style={s.title}>लुडो · Ludo</Text>
    {!game ? <>
      <Text style={s.copy}>Race all four tokens home. Six to enter; stars are safe. Exact roll to finish. Six, capture, or home earns another roll. Third consecutive six forfeits the turn. No blockades.</Text>
      <View style={s.actions}>{[2,3,4].map(n=><View key={n} style={s.grow}>{button(`${n} players${count===n ? ' ✓':''}`,()=>setCount(n))}</View>)}</View>
      {names.slice(0,count).map((name,i)=><TextInput key={i} accessibilityLabel={`Player ${i+1} name`} value={name} onChangeText={text=>setNames(old=>old.map((n,j)=>i===j ? text:n))} style={s.input}/>)}
      {button('Start game · random first player',()=>{setGame(createLudo(names.slice(0,count),Math.floor(Math.random()*count)));setConfirmExit(false);})}
    </> : <>
      <Text style={s.title}>{game.winner!==undefined ? `${game.players[game.winner].name} wins!` : `${game.players[game.current].name} · ${COLORS[game.players[game.current].color]}`}</Text>
      <View style={s.board} accessibilityLabel="Ludo board. Token positions are also listed below.">
        {Array.from({length:225},(_,i)=>{
          const row=Math.floor(i/15), col=i%15;
          const track=TRACK.findIndex(p=>p[0]===row && p[1]===col);
          let background='#FAF7EF';
          for(let c=0;c<4;c++) { const [r,k]=rotate([row,col],(4-c)%4); if(r<6 && k<6 || r===7 && k>=1 && k<=5) background=pale[c]; }
          const occupants=game.players.flatMap(p=>p.tokens.flatMap((progress,t)=>{const [r,c]=position(p.color,t,progress);return r===row && c===col ? [{color:p.color,t}]:[];}));
          return <View key={i} style={[s.cell,{backgroundColor:background,borderWidth:track>=0 ? 0.5:0}]}>
            {occupants.length ? <Text adjustsFontSizeToFit numberOfLines={2} style={[s.token,{color:colors[occupants[0].color]}]}>{occupants.map(p=>`${COLORS[p.color][0]}${p.t+1}`).join(' ')}</Text> : <Text style={s.star}>{track>=0 && SAFE.has(track) ? '★' : row===7 && col===7 ? 'HOME':''}</Text>}
          </View>;
        })}
      </View>
      <Text style={s.copy}>★ Safe squares · R Red · G Green · Y Yellow · B Blue</Text>
      <Text accessibilityLiveRegion="polite" style={s.notice}>{game.message}</Text>
      {game.winner===undefined && <>
        {button(game.die ? `Rolled ${game.die} · choose a token below` : 'Roll dice ⚄',()=>setGame(g=>g ? roll(g,1+Math.floor(Math.random()*6)):g),game.die!==undefined)}
        {game.players[game.current].tokens.map((p,i)=><View key={i}>{button(`Token ${i+1} · ${p===-1 ? 'Yard' : p===56 ? 'Home' : p>=51 ? `Home lane ${p-50}/5` : `Track ${p+1}/51`}${legal.includes(i) ? ' · Move':''}`,()=>setGame(g=>g ? move(g,i):g),!legal.includes(i))}</View>)}
      </>}
      {game.players.map(p=><View key={p.color} style={s.score}><Text style={{color:colors[p.color],fontWeight:'800'}}>{p.name} · {COLORS[p.color]}</Text><Text>{p.tokens.filter(t=>t===56).length}/4 home</Text><Text>{p.tokens.map((t,i)=>`${i+1}: ${t===-1 ? 'yard' : t===56 ? 'home' : t>=51 ? `lane ${t-50}` : `track ${t+1}`}`).join(' · ')}</Text></View>)}
      {game.winner!==undefined ? button('Play again',()=>setGame(undefined)) : confirmExit ? <>{button('Confirm end game',()=>{setGame(undefined);setConfirmExit(false);})}{button('Keep playing',()=>setConfirmExit(false))}</> : button('End game',()=>setConfirmExit(true))}
    </>}
  </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#F4ECDD'},content:{padding:16,gap:12,alignItems:'stretch'},title:{fontSize:25,fontWeight:'800',color:'#17261F'},copy:{fontSize:14,lineHeight:21,color:'#33443A'},input:{minHeight:48,padding:12,borderWidth:1,borderColor:'#88765C',borderRadius:10},button:{minHeight:48,justifyContent:'center',alignItems:'center',padding:12,borderRadius:12,backgroundColor:'#D5A94E'},buttonText:{fontWeight:'800',color:'#17261F'},disabled:{backgroundColor:'#DDD5C4'},actions:{flexDirection:'row',gap:8},grow:{flex:1},board:{width:'100%',maxWidth:540,aspectRatio:1,alignSelf:'center',flexDirection:'row',flexWrap:'wrap',borderWidth:2,borderColor:'#17261F'},cell:{width:'6.666666%',height:'6.666666%',alignItems:'center',justifyContent:'center',borderColor:'#817765'},token:{fontSize:11,fontWeight:'900',textAlign:'center'},star:{fontSize:10,color:'#4D473D'},notice:{fontSize:16,fontWeight:'700',color:'#17261F',padding:12,backgroundColor:'#FFF8EA',borderRadius:10},score:{padding:12,gap:4,backgroundColor:'#FFF8EA',borderRadius:10}});
