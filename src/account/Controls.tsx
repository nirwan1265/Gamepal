import { Pressable, StyleSheet, Text } from 'react-native';
export function Button({
  label,
  onPress,
  disabled,
  primary,
  danger,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        ui.button,
        primary && ui.primary,
        danger && ui.danger,
        (pressed || disabled) && { opacity: 0.55 },
      ]}
    >
      <Text style={[ui.bold, primary && { color: '#271851' }]}>{label}</Text>
    </Pressable>
  );
}
export const ui = StyleSheet.create({
  column: { gap: 10 },
  card: {
    padding: 14,
    gap: 10,
    backgroundColor: '#302564',
    borderColor: '#5b4b9e',
    borderWidth: 1.5,
    borderRadius: 20,
  },
  title: { color: '#fff', fontSize: 22, fontFamily: 'Lilita' },
  text: { color: '#ddd9ff', fontSize: 15, lineHeight: 21 },
  bold: { color: 'white', textAlign: 'center', fontWeight: '800', fontSize: 15 },
  note: { color: '#ffdf83', fontWeight: '700', fontSize: 15, lineHeight: 21 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  input: {
    minHeight: 46,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 16,
    backgroundColor: '#f6f3ff',
    color: '#21183f',
  },
  button: {
    backgroundColor: '#514199',
    paddingHorizontal: 14,
    paddingVertical: 9,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    borderBottomWidth: 3,
    borderColor: '#19133d',
    flexGrow: 1,
  },
  primary: { backgroundColor: '#ffce49', borderColor: '#bd6b18' },
  danger: { backgroundColor: '#a92450' },
});
