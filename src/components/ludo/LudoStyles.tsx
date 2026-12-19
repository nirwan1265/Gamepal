import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

const inlay = [
  require('../../../assets/ludo/inlay0.png'),
  require('../../../assets/ludo/inlay1.png'),
  require('../../../assets/ludo/inlay2.png'),
  require('../../../assets/ludo/inlay3.png'),
  require('../../../assets/ludo/inlay4.png'),
  require('../../../assets/ludo/inlay5.png'),
];
const crown = [
  require('../../../assets/ludo/crown0.png'),
  require('../../../assets/ludo/crown1.png'),
  require('../../../assets/ludo/crown2.png'),
  require('../../../assets/ludo/crown3.png'),
  require('../../../assets/ludo/crown4.png'),
  require('../../../assets/ludo/crown5.png'),
];
const pawn = [
  require('../../../assets/ludo/pawn0.png'),
  require('../../../assets/ludo/pawn1.png'),
  require('../../../assets/ludo/pawn2.png'),
  require('../../../assets/ludo/pawn3.png'),
  require('../../../assets/ludo/pawn4.png'),
  require('../../../assets/ludo/pawn5.png'),
];
const tower = [
  require('../../../assets/ludo/tower0.png'),
  require('../../../assets/ludo/tower1.png'),
  require('../../../assets/ludo/tower2.png'),
  require('../../../assets/ludo/tower3.png'),
  require('../../../assets/ludo/tower4.png'),
  require('../../../assets/ludo/tower5.png'),
];
export const yards = inlay;
export const boards = {
  Original: { base: '#CCE0DF', edge: '#24443C', tile: '#FFFDF6', line: '#38443C' },
  Palace: { base: '#161221', edge: '#edc570', tile: '#171626', line: '#c49a5e' },
  Slate: { base: '#222637', edge: '#abc7df', tile: '#f9f7ed', line: '#222637' },
};
export const pieces = { Round: undefined, Crown: crown, Pawn: pawn, Dharahara: tower };
type Look = { board: keyof typeof boards; piece: keyof typeof pieces };
const original: Look = { board: 'Original', piece: 'Round' };
export const LudoLook = createContext(original);
const key = 'gamepal.ludo.look.v1';

export function useLudoLook() {
  const [look, setLook] = useState(original);
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    const initial = writes.current;
    AsyncStorage.getItem(key).then(raw => {
      if (!active || !raw || initial !== writes.current) return;
      const saved = JSON.parse(raw);
      if (Object.hasOwn(boards, saved?.board) && Object.hasOwn(pieces, saved?.piece)) setLook(saved);
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  function choose(next: Look) {
    setLook(next);
    writes.current = writes.current.then(() => AsyncStorage.setItem(key, JSON.stringify(next))).catch(() => {});
  }
  return { look, choose };
}

export function LudoStyles({ look, choose }: ReturnType<typeof useLudoLook>) {
  function options(field: keyof Look, choices: typeof boards | typeof pieces) {
    return <View style={s.row}>{Object.keys(choices).map(name => {
      const selected = look[field] === name;
      const theme = boards[name as keyof typeof boards];
      const sprite = pieces[name as keyof typeof pieces];
      return <Pressable key={name} accessibilityRole="button" accessibilityLabel={name}
        accessibilityState={{ selected }} onPress={() => choose({ ...look, [field]: name })}
        style={[s.option, selected && s.chosen]}>
        {theme ? <View style={[s.sample, { backgroundColor: theme.base, borderColor: theme.edge }]}>
          {name === 'Palace' ? <Image source={yards[0]} style={{ width: 32, height: 32 }} /> :
            ['#ed4242','#24ab42','#2686ee','#ffd326'].map(color =>
              <View key={color} style={{ width: 16, height: 16, backgroundColor: color, borderRadius: name === 'Slate' ? 5 : 0 }} />)}
        </View> : sprite ? <Image source={sprite[0]} style={{ width: 32, height: 40 }} /> :
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: '#bd2626', borderWidth: 1 }} />}
        <Text style={s.name}>{name}</Text>
        {selected && <Text style={s.check}>✓</Text>}
      </Pressable>;
    })}</View>;
  }
  return <>
    <Text style={s.name}>Board finish</Text>{options('board', boards)}
    <Text style={s.name}>Pieces</Text>{options('piece', pieces)}
  </>;
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  option: { flexGrow: 1, flexBasis: 74, paddingVertical: 6, gap: 4, justifyContent: 'flex-end', alignItems: 'center', borderRadius: 12, borderWidth: 2, borderColor: '#d4d9f3', backgroundColor: 'white' },
  chosen: { backgroundColor: '#fff1c6', borderColor: '#ae650b' },
  check: { position: 'absolute', right: 4, top: 1, color: '#783c00', fontWeight: '900' },
  name: { color: '#211a54', fontWeight: '800', fontSize: 13 },
  sample: { width: 40, height: 40, borderWidth: 4, borderRadius: 5, flexDirection: 'row', flexWrap: 'wrap' },
});
