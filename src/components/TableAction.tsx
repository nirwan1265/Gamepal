import { Pressable, StyleSheet, Text } from 'react-native';

export function TableAction({ icon, label, hint, disabled, active, emphasized, expanded, iconOnly, rail, onPress }: {
  icon?: string;
  label: string;
  hint?: string;
  disabled?: boolean;
  active?: boolean;
  emphasized?: boolean;
  expanded?: boolean;
  iconOnly?: boolean;
  rail?: boolean;
  onPress: () => void;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={hint ?? label}
    accessibilityState={{ disabled, selected: active, expanded }} disabled={disabled} onPress={onPress}
    style={[styles.button, iconOnly && styles.iconButton, rail && styles.railButton, rail && (active || emphasized) && styles.active, disabled && styles.disabled]}>
    {!!icon && <Text style={[iconOnly ? styles.glyph : styles.icon, (active || emphasized) && styles.active]}>{icon}</Text>}
    {!iconOnly && <Text style={[styles.label, rail && styles.railLabel, rail && (active || emphasized) && styles.activeLabel]}>{label}</Text>}
  </Pressable>;
}

const styles = StyleSheet.create({
  button: { minWidth: 54, minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 3 },
  icon: { width: 42, height: 42, lineHeight: 38, borderRadius: 21, borderWidth: 2, borderColor: '#F5D993', backgroundColor: '#17382E', textAlign: 'center', color: '#FFF4D5', fontSize: 24, fontWeight: '900', overflow: 'hidden' },
  active: { backgroundColor: '#F4D490', color: '#17382E' },
  label: { color: '#17382E', fontWeight: '900', fontSize: 14, textAlign: 'center' },
  disabled: { opacity: 0.44 },
  iconButton: { minWidth: 44, minHeight: 44 },
  glyph: { width: 40, height: 40, lineHeight: 37, overflow: 'hidden', borderRadius: 20, borderWidth: 1, borderColor: '#C8A66C',
    backgroundColor: '#14392F', color: '#FFF4D5', textAlign: 'center', fontSize: 24, fontWeight: '800' },
  railButton: { minWidth: 44, paddingHorizontal: 6, borderWidth: 1, borderColor: '#B29164', backgroundColor: '#243D32', borderRadius: 10 },
  railLabel: { color: '#FFF4D5', fontSize: 13 },
  activeLabel: { color: '#17382E' },
});
