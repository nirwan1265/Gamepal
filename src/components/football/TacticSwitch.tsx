import { Pressable, StyleSheet, View } from 'react-native';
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
            style={({ pressed }) => [s.tab, pressed && s.pressed]}
          >
            <View style={[s.icon, selected && s.active]}>
              {selected && (
                <View style={s.tick}>
                  <Svg width={10} height={10} viewBox="0 0 12 12">
                    <Path
                      d="M2 6L5 9L10 3"
                      stroke={color}
                      strokeWidth={2}
                      fill="none"
                      strokeLinecap="round"
                    />
                  </Svg>
                </View>
              )}
              <Svg width={19} height={19} viewBox="0 0 20 20">
                <Path
                  d={icons[name]}
                  fill="none"
                  stroke={color}
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </Svg>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
const s = StyleSheet.create({
  strip: { width: 44 },
  faded: { opacity: 0.44 },
  tick: { position: 'absolute', right: -3, top: -3, borderRadius: 7, padding: 1, backgroundColor: '#fff5bc' },
  tab: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  icon: {
    width: 33,
    height: 33,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0a1738b0',
    borderWidth: 1,
    borderColor: '#ebffff99',
  },
  active: { backgroundColor: '#ffdf55', borderColor: '#fff6cc' },
  pressed: { transform: [{ scale: 0.92 }] },
});
