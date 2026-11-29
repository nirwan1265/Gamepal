import { Pressable, StyleSheet, Text, View } from 'react-native';

export function HandOrderControls({ resetSuit, disabled }: {
  resetSuit: () => void;
  disabled?: boolean;
}) {
  return <View style={styles.row}>
    <Pressable accessibilityRole="button" disabled={disabled}
      style={[styles.button, disabled && styles.disabled]} onPress={resetSuit}>
      <Text style={styles.label}>Sort by suit</Text>
    </Pressable>
    <Text style={styles.hint}>Drag cards to reorder.</Text>
  </View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  button: { minHeight: 44, justifyContent: 'center', backgroundColor: '#EEE3C9', borderRadius: 8, paddingHorizontal: 10 },
  label: { color: '#17392F', fontWeight: '900', fontSize: 12 },
  hint: { width: '100%', color: '#3E554B', fontSize: 12 },
  disabled: { opacity: 0.45 },
});
