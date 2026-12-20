import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { tactics, type Tactic } from '../../games/football/formations';

const icons = {
  Defend: 'M10 2L17 5V10Q17 15 10 19Q3 15 3 10V5ZM10 5V15',
  Balance: 'M3 6H17M3 14H17M7 3V9M13 11V17',
  Attack: 'M3 4L9 10L3 16M11 4L17 10L11 16',
};
type Props = { value: Tactic; choose: (value: Tactic) => void; disabled: boolean; faded: boolean };

export function TacticSwitch({ value, choose, disabled, faded }: Props) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Team tactics"
      style={[s.strip, faded && s.faded]}
    >
      {tactics.map((name) => {
        const selected = value === name;
        const color = selected ? '#151335' : '#f6f9ff';
        return (
          <Pressable
            key={name}
            accessibilityRole="radio"
            accessibilityLabel={name}
            aria-checked={selected}
            disabled={disabled}
            onPress={() => choose(name)}
            style={({ pressed }) => [s.tab, selected && s.active, pressed && s.pressed]}
          >
            {selected && (
              <View style={s.tick}>
                <Svg width={12} height={12} viewBox="0 0 12 12">
                  <Path d="M2 6L5 9L10 3" stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" />
                </Svg>
              </View>
            )}
            <Svg width={18} height={18} viewBox="0 0 20 20">
              <Path
                d={icons[name]}
                fill="none"
                stroke={color}
                strokeWidth={2.4}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </Svg>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[s.label, { color }]}>
              {name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
const s = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 17,
    borderWidth: 1,
    backgroundColor: '#0b122bd9',
    borderColor: '#baddff80',
    width: '100%',
  },
  faded: { opacity: 0.38 },
  tick: { position: 'absolute', right: 5, top: 4 },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 13, gap: 2 },
  active: { backgroundColor: '#ffdf55', borderBottomWidth: 3, borderBottomColor: '#df9135' },
  pressed: { opacity: 0.8 },
  label: { fontFamily: 'Lilita', fontSize: 14 },
});
