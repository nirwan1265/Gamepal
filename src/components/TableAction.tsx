import { target } from '../tutorial/targets';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

export function useTableButtonHeight() {
  const { width, height } = useWindowDimensions();
  return width >= 1100 && height >= 520 ? 58 : width >= 760 && height >= 355 ? 50 : 44;
}

export function TableAction({ icon, label, hint, disabled, active, emphasized, expanded, iconOnly, rail, onPress,
  danger, stretch, amount, checked, numeric, mark }: {
  icon?: string;
  label: string;
  hint?: string;
  disabled?: boolean;
  active?: boolean;
  emphasized?: boolean;
  expanded?: boolean;
  iconOnly?: boolean;
  rail?: boolean;
  danger?: boolean;
  stretch?: boolean;
  amount?: number;
  checked?: boolean;
  numeric?: boolean;
  /** Its name for the tutorial's ring. */
  mark?: string;
  onPress: () => void;
}) {
  const buttonHeight = useTableButtonHeight();
  const roomy = buttonHeight >= 50;
  const large = buttonHeight >= 58;
  const highlight = active || emphasized;
  return <Pressable ref={target(mark)} accessibilityRole={checked === undefined ? 'button' : 'checkbox'} accessibilityLabel={hint ?? label}
    accessibilityState={{ disabled, selected: active, expanded, checked }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, iconOnly && styles.iconButton, rail && [
      styles.railButton, numeric && styles.numberButton, roomy && styles.roomy, large && styles.large,
      stretch && [styles.stretch, { minHeight: Math.max(48, buttonHeight) }],
      danger && styles.danger, highlight && styles.active, disabled && styles.disabledRail,
    ], !rail && disabled && styles.disabled, pressed && styles.pressed]}>
    {rail && <View pointerEvents="none" style={styles.shine} />}
    {!!icon && <Text style={[rail ? styles.railIcon : iconOnly ? styles.glyph : styles.icon,
      rail && !iconOnly && styles.inlineIcon, highlight && styles.activeLabel, disabled && rail && styles.muted]}>{icon}</Text>}
    {!iconOnly && <View style={styles.copy}>
      <Text style={[styles.label, rail && styles.railLabel, rail && roomy && styles.roomyLabel, rail && large && styles.largeLabel,
        numeric && styles.number, rail && highlight && styles.activeLabel, disabled && rail && styles.muted]}>{label}</Text>
      {amount !== undefined && <Text numberOfLines={1} adjustsFontSizeToFit
        style={[styles.amount, highlight && styles.activeLabel, disabled && styles.muted]}>{amount.toLocaleString()}</Text>}
    </View>}
  </Pressable>;
}

const styles = StyleSheet.create({
  button: { minWidth: 54, minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 3 },
  icon: { width: 42, height: 42, lineHeight: 38, borderRadius: 21, borderWidth: 2, borderColor: '#F5D993', backgroundColor: '#17382E', textAlign: 'center', color: '#FFF4D5', fontSize: 24, fontWeight: '900', overflow: 'hidden' },
  active: { backgroundColor: '#FFD15A', borderColor: '#FFF2B3', borderBottomColor: '#BC701E' },
  danger: { backgroundColor: '#BC2452', borderColor: '#FF8096', borderBottomColor: '#781338' },
  copy: { flexShrink: 1 },
  label: { color: '#17382E', fontWeight: '900', fontSize: 14, textAlign: 'center' },
  disabled: { opacity: 0.44 },
  iconButton: { minWidth: 44, minHeight: 44 },
  glyph: { width: 40, height: 40, lineHeight: 37, overflow: 'hidden', borderRadius: 20, borderWidth: 1, borderColor: '#C8A66C',
    backgroundColor: '#14392F', color: '#FFF4D5', textAlign: 'center', fontSize: 24, fontWeight: '800' },
  railButton: { minWidth: 48, flexDirection: 'row', paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden',
    borderWidth: 1, borderBottomWidth: 4, borderColor: '#889AFF', borderBottomColor: '#181454', backgroundColor: '#353495', borderRadius: 12 },
  roomy: { minWidth: 58, minHeight: 50, paddingHorizontal: 11 },
  large: { minWidth: 78, minHeight: 58, paddingHorizontal: 16, gap: 6 },
  stretch: { flex: 1, minWidth: 44, paddingHorizontal: 3 },
  shine: { position: 'absolute', top: 0, height: '45%', left: 0, right: 0, backgroundColor: '#FFFFFF12' },
  railLabel: { color: 'white', fontSize: 15, fontFamily: 'Lilita', fontWeight: 'normal' },
  numberButton: { minWidth: 54 },
  number: { fontSize: 21 },
  roomyLabel: { fontSize: 17 },
  largeLabel: { fontSize: 20 },
  amount: { fontWeight: '800', color: '#F1EFFF', fontSize: 14, textAlign: 'center', fontVariant: ['tabular-nums'] },
  railIcon: { fontSize: 24, fontWeight: '900', color: 'white', textAlign: 'center' },
  inlineIcon: { fontSize: 18 },
  activeLabel: { color: '#251650' },
  disabledRail: { backgroundColor: '#29334A', borderColor: '#64708B', borderBottomColor: '#141A2C' },
  muted: { color: '#BAC3D1' },
  pressed: { transform: [{ translateY: 2 }, { scale: 0.97 }] },
});
