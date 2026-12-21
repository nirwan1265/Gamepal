import { Pressable, StyleSheet, Text, View } from 'react-native';
import { levels, type Level } from '../../games/opponentPowers';
import { formations, type Formation } from '../../games/football/formations';

type Props = {
  level: Level;
  setLevel: (v: Level) => void;
  value: Formation;
  choose: (value: Formation) => void;
};

export function FormationPicker({ value, choose, level, setLevel }: Props) {
  return (
    <View style={s.section}>
      <Text accessibilityRole="header" style={s.heading}>
        Difficulty
      </Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Difficulty" style={s.row}>
        {levels.map((v) => (
          <Pressable
            key={v}
            accessibilityRole="radio"
            accessibilityLabel={v}
            aria-checked={level === v}
            onPress={() => setLevel(v)}
            style={[s.card, { minHeight: 44, justifyContent: 'center' }, level === v && s.chosen]}
          >
            <Text style={s.number}>
              {level === v ? '✓ ' : ''}
              {v}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.help}>
        {level === 'Easy'
          ? 'Normal shots only'
          : level === 'Medium'
            ? 'Fire, Banana and Drop'
            : 'Magic, Frost, Shadow and Thunder'}
      </Text>
      <Text accessibilityRole="header" style={s.heading}>
        Formation
      </Text>
      <Text style={s.help}>Defence · Midfield · Attack / Keeper saves automatically</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Formation" style={s.row}>
        {formations.map((name) => {
          const selected = name === value;
          const [backs, mids, forwards] = name.split('-').map(Number);
          return (
            <Pressable
              key={name}
              accessibilityRole="radio"
              aria-checked={selected}
              accessibilityLabel={name + ' formation'}
              onPress={() => choose(name)}
              style={[s.card, selected && s.chosen]}
            >
              <View style={s.pitch}>
                <View style={s.line} />
                <View style={s.centre} />
                {[1, backs, mids, forwards].map((n, i) => (
                  <View key={i} style={s.column}>
                    {Array.from({ length: n }, (_, j) => (
                      <View key={j} style={[s.dot, i === 0 && s.keeper]} />
                    ))}
                  </View>
                ))}
              </View>
              <Text style={s.number}>
                {selected ? '✓ ' : ''}
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  section: { gap: 7 },
  heading: { fontFamily: 'Lilita', fontSize: 22, color: '#211a54' },
  help: { fontSize: 14, fontWeight: '600', color: '#443965' },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  card: {
    padding: 6,
    flexBasis: 112,
    flexGrow: 1,
    alignItems: 'center',
    borderRadius: 14,
    backgroundColor: '#eeeefe',
    borderColor: '#cbc7ef',
    borderWidth: 2,
    gap: 4,
  },
  chosen: { backgroundColor: '#ffedb3', borderColor: '#e7a321' },
  pitch: {
    height: 66,
    width: '100%',
    maxWidth: 132,
    backgroundColor: '#146949',
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: { position: 'absolute', width: 1, height: '100%', backgroundColor: '#9fc8aa' },
  centre: {
    position: 'absolute',
    width: 19,
    height: 19,
    borderRadius: 10,
    borderColor: '#9fc8aa',
    borderWidth: 1,
  },
  column: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'space-evenly' },
  dot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#2546ea',
    borderColor: 'white',
    borderWidth: 1.5,
  },
  keeper: { backgroundColor: '#ffb316' },
  number: { color: '#201951', fontSize: 16, fontWeight: '900' },
});
