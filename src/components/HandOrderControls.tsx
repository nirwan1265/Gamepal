import { Pressable, StyleSheet, Text, View } from 'react-native';

export function HandOrderControls({ arranging, arrange, resetSuit, disabled }: {
  arranging: boolean;
  arrange: () => void;
  resetSuit: () => void;
  disabled?: boolean;
}) {
  return <View style={styles.row}>
    <Pressable accessibilityRole="button" accessibilityState={{ selected: arranging }} disabled={disabled}
      style={[styles.button, disabled && styles.disabled]} onPress={arrange}>
      <Text style={styles.label}>{arranging ? 'Done arranging' : 'Arrange hand'}</Text>
    </Pressable>
    {arranging && <>
      <Pressable accessibilityRole="button" style={styles.button} onPress={resetSuit}><Text style={styles.label}>Sort by suit</Text></Pressable>
      <Text style={styles.hint}>Tap two cards to swap their places.</Text>
    </>}
  </View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  button: { minHeight: 44, justifyContent: 'center', backgroundColor: '#EEE3C9', borderRadius: 8, paddingHorizontal: 10 },
  label: { color: '#17392F', fontWeight: '900', fontSize: 12 },
  hint: { width: '100%', color: '#3E554B', fontSize: 12 },
  disabled: { opacity: 0.45 },
});
