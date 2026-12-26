import { Platform, Pressable, StyleSheet, Text } from 'react-native';
export function Button({
  title,
  onPress,
  active = false,
  disabled = false,
  label,
}: {
  title: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        ui.button,
        active && ui.active,
        pressed && { opacity: 0.72 },
        disabled && { opacity: 0.45 },
      ]}
    >
      <Text style={[ui.text, active && { color: '#301525' }]}>{title}</Text>
    </Pressable>
  );
}
export const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });
export const ui = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 7, justifyContent: 'center', flexWrap: 'wrap' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'space-between' },
  text: { fontSize: 14, fontWeight: '700', textAlign: 'center', color: '#ffeed1' },
  title: { color: '#ffdf9c', fontSize: 22, fontFamily: serif, fontWeight: 'bold', textAlign: 'center' },
  sub: { fontSize: 13, fontWeight: '500', color: '#e5d6c7', textAlign: 'center' },
  button: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ae825a',
    backgroundColor: '#211330ef',
  },
  active: { backgroundColor: '#ffd584', borderColor: '#fff0be' },
  panel: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 860,
    maxHeight: '100%',
    borderWidth: 1.5,
    borderRadius: 21,
    borderColor: '#deb271',
    padding: 12,
    gap: 9,
    backgroundColor: '#231329',
  },
  cover: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#100918bd',
    padding: 9,
  },
  badge: {
    paddingHorizontal: 15,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: '#170e23eb',
    borderWidth: 1,
    borderColor: '#bd905d',
  },
});
