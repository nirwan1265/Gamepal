import { useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type GestureResponderEvent } from 'react-native';

type Props = {
  min: number;
  max: number;
  value: string;
  onChange: (amount: string) => void;
  label: string;
  disabled?: boolean;
  children: ReactNode;
};

const radius = 11;

export function WagerDock({ min, max, value, onChange, label, disabled, children }: Props) {
  const [width, setWidth] = useState(0);
  const clamp = (n: number) => Math.max(min, Math.min(max, Math.round(n)));
  const amount = clamp(Number(value) || min);
  const fraction = max > min ? (amount - min) / (max - min) : 0;
  const fixed = disabled || min === max;
  function adjust(event: GestureResponderEvent) {
    if (fixed || width <= 2 * radius) return;
    const x = (event.nativeEvent.locationX - radius) / (width - 2 * radius);
    onChange(String(clamp(min + x * (max - min))));
  }
  return <View testID="wager-dock" style={s.dock}>
    <View style={s.row}>
      <Pressable accessibilityRole="button" accessibilityLabel="Minimum bet" disabled={disabled}
        style={s.stop} onPress={() => onChange(String(min))}>
        <Text style={s.limit}>Min</Text><Text style={s.chips}>{min}</Text>
      </Pressable>
      <View accessible accessibilityRole="adjustable" accessibilityLabel="Wager slider" testID="wager-slider"
        accessibilityState={{ disabled: fixed }} accessibilityValue={{ min, max, now: amount, text: amount + ' chips' }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={event => {
          if (!fixed) onChange(String(clamp(amount + (event.nativeEvent.actionName === 'increment' ? 1 : -1))));
        }}
        style={[s.slider, Platform.OS === 'web' && { touchAction: 'none', userSelect: 'none' } as object]} onLayout={event => setWidth(event.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => !fixed} onResponderGrant={adjust} onResponderMove={adjust}
        onResponderTerminationRequest={() => false}>
        <View pointerEvents="none" style={s.track}>
          <View style={[s.fill, { width: `${fraction * 100}%` }]} />
          <View style={[s.thumb, { left: `${fraction * 100}%` }]} />
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Maximum bet" disabled={disabled}
        style={s.stop} onPress={() => onChange(String(max))}>
        <Text style={s.limit}>Max</Text><Text style={s.chips}>{max}</Text>
      </Pressable>
      <TextInput accessibilityLabel={label} keyboardType="number-pad" editable={!disabled}
        value={value} onChangeText={onChange} selectTextOnFocus style={s.input} />
    </View>
    <View style={s.row}>{children}</View>
  </View>;
}

const s = StyleSheet.create({
  dock: { width: '100%', maxWidth: 456, padding: 5, gap: 4, backgroundColor: '#13132FF5',
    borderRadius: 17, borderColor: '#8A8CCC', borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stop: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  limit: { color: '#B7C5FA', fontWeight: '700', fontSize: 12 },
  chips: { color: 'white', fontWeight: '800', fontSize: 15 },
  input: { width: '21%', minWidth: 48, minHeight: 44, fontSize: 17, fontWeight: '800',
    textAlign: 'center', color: '#FFE384', backgroundColor: '#302D5C', borderRadius: 10 },
  slider: { flex: 1, minWidth: 44, height: 44, justifyContent: 'center' },
  track: { marginHorizontal: radius, height: 8, borderRadius: 4, backgroundColor: '#52517F' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: '#FFD35C' },
  thumb: { position: 'absolute', top: 4 - radius, marginLeft: -radius, width: radius * 2, height: radius * 2,
    borderRadius: radius, borderColor: '#FFF5E0', borderWidth: 4, backgroundColor: '#FFAE32' },
});
