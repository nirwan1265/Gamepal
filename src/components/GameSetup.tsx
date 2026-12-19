import { Stack } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TableSeatAvatar } from './TableSeatAvatar';

type SetupProps = {
  title: string;
  solo: boolean;
  setSolo: (value: boolean) => void;
  children?: ReactNode;
  start: string;
  onStart: () => void;
  error?: string;
};

export function GameSetup({ title, solo, setSolo, children, start, onStart, error }: SetupProps) {
  return <SafeAreaView style={s.page} edges={['left','right','bottom']}>
    <Stack.Screen options={{ title, headerShown: true }} />
    <ScrollView contentContainerStyle={s.setup} keyboardShouldPersistTaps="handled" testID="game-setup">
      <View style={s.row}>
        <SetupChoice label="Solo" selected={solo} onPress={() => setSolo(true)} />
        <SetupChoice label="Local players" selected={!solo} onPress={() => setSolo(false)} />
      </View>
      {children}
      {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
      <Pressable accessibilityRole="button" onPress={onStart} style={s.button}>
        <Text style={s.buttonText}>{start}</Text>
      </Pressable>
    </ScrollView>
  </SafeAreaView>;
}

export function SetupChoice({label, selected, onPress, children}: {
  label: string; selected: boolean; onPress: () => void; children?: ReactNode;
}) {
  return <Pressable accessibilityLabel={label} accessibilityRole="button"
    accessibilityState={{selected}} onPress={onPress} style={[s.choice, selected && s.selected]}>
    {children}
    <Text style={[s.choiceText, selected && s.buttonText]}>{label}</Text>
    {selected && <Text style={s.check}>✓</Text>}
  </Pressable>;
}

export function SetupOptions<T extends string | number>({title, options, value, onChange, label = String, sample}: {
  title: string; options: readonly T[]; value: T; onChange: (item: T) => void;
  label?: (item: T) => string; sample?: (item: T) => ReactNode;
}) {
  return <>
    <Text style={s.heading}>{title}</Text>
    <View style={s.row}>{options.map(item =>
      <SetupChoice key={item} label={label(item)} selected={value === item} onPress={() => onChange(item)}>
        {sample?.(item)}
      </SetupChoice>)}</View>
  </>;
}

export function SetupDifficulty({value, onChange}: {
  value: 'easy' | 'medium' | 'hard'; onChange: (value: 'easy' | 'medium' | 'hard') => void;
}) {
  return <SetupOptions title="Difficulty" options={['easy','medium','hard'] as const}
    value={value} onChange={onChange} label={v => v[0].toUpperCase()+v.slice(1)} />;
}

function portraits(first: number, count: number) {
  return <View style={[s.portraits, count > 2 && s.compact]}>{Array.from({length:Math.min(count,3)},(_,i) =>
    <View key={i} style={{marginLeft:i ? -24 : 0}}><TableSeatAvatar compact seat={first+i}/></View>)}
    {count > 3 && <Text style={s.more}>+{count-3}</Text>}
  </View>;
}

export function SetupPlayers({solo, count, max, onChange, names, setNames, maxLength, sizes}: {
  solo: boolean; count: number; max?: number; onChange?: (n: number) => void;
  names?: string[]; setNames?: (names: string[]) => void; maxLength?: number;
  sizes?: number[];
}) {
  const [expanded,setExpanded] = useState(false);
  const title = solo ? 'Computer opponents' : 'Players';
  const counts = sizes ?? Array.from({length:(max ?? count)-1},(_,i)=>i+2);
  const number = (n: number) => solo ? n-1 : n;
  const sample = (n: number) => portraits(solo ? 1 : 0, number(n));
  return <>
    {!onChange ? <View style={s.fixed}>{sample(count)}<Text style={s.choiceText}>{number(count)} {solo ? 'computers' : 'players'}</Text></View>
      : counts.length <= 5 ? <SetupOptions title={sizes ? 'Players' : title} options={counts} value={count}
        label={n=>String(sizes ? n : number(n))} sample={sizes ? n=>portraits(0,n) : sample} onChange={onChange}/>
      : <>
        <Text style={s.heading}>{title}</Text>
        <Pressable style={s.dropdown} accessibilityLabel={`${title}, ${number(count)}`} accessibilityRole="button" accessibilityState={{expanded}}
          onPress={()=>setExpanded(!expanded)}>
          {sample(count)}<Text style={s.choiceText}>{number(count)}</Text>
          <Text style={s.choiceText}>{expanded?'▲':'▼'}</Text>
        </Pressable>
        {expanded && <View style={s.row}>{counts.map(n=><SetupChoice key={n} label={String(number(n))}
          selected={n===count} onPress={()=>{onChange(n);setExpanded(false);}}/>)}</View>}
      </>}
    {!solo && names && setNames && names.slice(0,count).map((name,i)=>
      <TextInput key={i} accessibilityLabel={`Player ${i+1} name`} style={s.input} value={name}
        maxLength={maxLength} selectTextOnFocus onChangeText={text=>setNames(names.map((v,j)=>i===j?text:v))}/>)}
  </>;
}

export function SetupField({label, value, onChange, decimal=false}: {
  label: string; value: string; onChange: (text: string) => void; decimal?: boolean;
}) {
  return <>
    <Text style={s.heading}>{label}</Text>
    <TextInput accessibilityLabel={label} style={s.input} value={value} selectTextOnFocus
      keyboardType={decimal?'decimal-pad':'number-pad'} onChangeText={onChange}/>
  </>;
}

export const setupStyles = StyleSheet.create({
  page:{flex:1,backgroundColor:'#171537'},
  setup:{width:'100%',maxWidth:570,alignSelf:'center',padding:14,gap:9},
  row:{flexDirection:'row',flexWrap:'wrap',gap:7},
  heading:{color:'#eeeaff',fontWeight:'800',fontSize:16,marginTop:5},
  hint:{color:'#d1cced',fontSize:14,lineHeight:20},
  error:{color:'#ffb9ac',fontWeight:'700'},
  choice:{flexGrow:1,flexBasis:68,minHeight:46,paddingVertical:7,paddingHorizontal:3,alignItems:'center',justifyContent:'center',gap:4,
    backgroundColor:'#312e60',borderWidth:1.5,borderColor:'#5d5797',borderRadius:13},
  choiceText:{color:'white',fontWeight:'800',fontSize:13,textAlign:'center'},
  selected:{backgroundColor:'#fff1c6',borderColor:'#ffc349'},
  check:{position:'absolute',right:4,top:1,color:'#834609',fontWeight:'900'},
  portraits:{flexDirection:'row',alignItems:'center'},
  fixed:{flexDirection:'row',alignItems:'center',gap:10,justifyContent:'center',paddingVertical:6},
  compact:{transform:[{scale:0.82}]},
  more:{color:'white',backgroundColor:'#312e60',borderRadius:8,padding:2,fontWeight:'800',marginLeft:-6},
  dropdown:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingHorizontal:16,minHeight:46,backgroundColor:'#312e60',borderRadius:12},
  button:{minHeight:46,paddingHorizontal:12,alignItems:'center',justifyContent:'center',backgroundColor:'#ffbd3c',borderRadius:14},
  buttonText:{fontWeight:'900',color:'#241a50',textAlign:'center'},
  input:{minHeight:46,paddingHorizontal:12,borderRadius:10,backgroundColor:'#fffdfa',color:'#241a50',fontSize:16},
});
const s = setupStyles;
