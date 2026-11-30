import { Pressable, StyleSheet, Text } from 'react-native';

export function TableAction({ icon, label, hint, disabled, active, emphasized, expanded, compact, onPress }: {
  icon?: string;
  label: string;
  hint?: string;
  disabled?: boolean;
  active?: boolean;
  emphasized?: boolean;
  expanded?: boolean;
  compact?: boolean;
  onPress: () => void;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={hint ?? label}
    accessibilityState={{ disabled, selected: active, expanded }} disabled={disabled} onPress={onPress}
    style={[styles.button, compact && styles.compactButton, (active || emphasized) && compact && styles.compactActive, disabled && styles.disabled]}>
    {!!icon && <Text style={compact ? styles.compactIcon : [styles.icon, (active || emphasized) && styles.active]}>{icon}</Text>}
    <Text style={styles.label}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  button: { minWidth: 54, minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 3 },
  icon: { width: 42, height: 42, lineHeight: 38, borderRadius: 21, borderWidth: 2, borderColor: '#F5D993', backgroundColor: '#17382E', textAlign: 'center', color: '#FFF4D5', fontSize: 24, fontWeight: '900', overflow: 'hidden' },
  active: { backgroundColor: '#F4D490', color: '#17382E' },
  label: { color: '#17382E', fontWeight: '900', fontSize: 11, textAlign: 'center' },
  disabled: { opacity: 0.44 },
  compactButton: { flexDirection: 'row', minWidth: 44, paddingHorizontal: 5, paddingVertical: 3, borderRadius: 8 },
  compactActive: { backgroundColor: '#F4D490' },
  compactIcon: { color: '#17382E', fontSize: 16, fontWeight: '900' },
});
